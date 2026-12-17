from __future__ import annotations

import re
import unicodedata
from typing import Iterable

import pandas as pd

REQUIRED_FEEDBACK_COLUMNS = {"feedback_id", "channel", "created_at", "store_id", "rating", "text"}
URL_RE = re.compile(r"https?://\S+|www\.\S+", re.I)
PHONE_RE = re.compile(r"(?<!\d)(?:\+91[- ]?)?\d{10}(?!\d)")
WHITESPACE_RE = re.compile(r"\s+")
PUNCT_RE = re.compile(r"[!?.]{2,}")


def normalize_text(value: object) -> str:
    if value is None or pd.isna(value):
        return ""
    text = unicodedata.normalize("NFKC", str(value)).replace("\u2019", "'").replace("\u2018", "'")
    text = text.replace("\r", " ").replace("\n", " ")
    text = URL_RE.sub(" url ", text)
    text = PHONE_RE.sub(" phone ", text)
    text = PUNCT_RE.sub(" ", text)
    text = text.lower()
    return WHITESPACE_RE.sub(" ", text).strip()


def validate_feedback(frame: pd.DataFrame) -> None:
    missing = REQUIRED_FEEDBACK_COLUMNS.difference(frame.columns)
    if missing:
        raise ValueError(f"Missing required feedback columns: {sorted(missing)}")
    if frame["feedback_id"].isna().any() or (frame["feedback_id"].astype(str).str.strip() == "").any():
        raise ValueError("feedback_id contains missing or empty values")
    if frame["feedback_id"].duplicated().any():
        dup = int(frame["feedback_id"].duplicated().sum())
        raise ValueError(f"feedback_id contains {dup} duplicate row(s)")


def build_metadata(frame: pd.DataFrame) -> pd.DataFrame:
    text = frame["text"].map(normalize_text)
    channel = frame["channel"].fillna("unknown").astype(str).str.lower()
    rating = pd.to_numeric(frame["rating"], errors="coerce")
    rating = rating.fillna(rating.median() if rating.notna().any() else 3.0)
    store_known = frame["store_id"].notna() & frame["store_id"].astype(str).str.strip().ne("")
    return pd.DataFrame({
        "channel": channel,
        "rating": rating.clip(1, 5),
        "store_known": store_known.astype(int),
        "text_length": text.str.len().clip(upper=2000),
        "question_mark": text.str.contains(r"\?", regex=True).astype(int),
    })


def prepare_joined_labels(feedback: pd.DataFrame, labels: pd.DataFrame) -> pd.DataFrame:
    required = {"feedback_id", "issue_type_id", "severity", "actionable"}
    missing = required.difference(labels.columns)
    if missing:
        raise ValueError(f"Missing required label columns: {sorted(missing)}")
    joined = labels.merge(feedback, on="feedback_id", how="inner", validate="one_to_one")
    if len(joined) != len(labels):
        raise ValueError("Some labelled feedback IDs were not found exactly once in feedback.csv")
    joined["normalized_text"] = joined["text"].map(normalize_text)
    return joined
