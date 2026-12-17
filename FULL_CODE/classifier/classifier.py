from __future__ import annotations

from pathlib import Path

import joblib
import pandas as pd
from scipy.sparse import hstack

try:
    from .config import MODEL_PATH
    from .preprocessing import normalize_text, validate_feedback
except ImportError:
    from config import MODEL_PATH
    from preprocessing import normalize_text, validate_feedback

NON_ISSUES = {"NI01", "NI02", "NI03"}
POLICY_FLOORS = {
    "IT04": "high", "IT06": "high", "IT08": "high", "IT10": "high",
    "IT16": "high", "IT17": "high", "IT18": "high", "IT27": "medium",
    "IT21": "high", "IT22": "medium", "IT23": "high", "IT24": "high",
    "IT25": "medium", "IT26": "high", "IT28": "high", "IT29": "high",
}
CRITICAL_EVIDENCE = (
    r"\b(?:hospitali[sz]ed|hospital visit|injur(?:y|ies|ed)|bleed(?:ing)?|"
    r"fracture|burn(?:ed|s)?|allergic reaction|rashes? after|anaphyl(?:axis|actic)?|"
    r"food poisoning|stomach upset after|became sick|fell ill|illness|"
    r"vomit(?:ing|ed)?|ulti|vaanthi|unconscious|"
    r"assault|punched|attacked|fire broke out|store on fire|live wire|"
    r"electric shock|ceiling collapsed|shelf collapsed)\b"
)
CRITICAL_ISSUE_TYPES = {"IT04", "IT06", "IT08", "IT10", "IT16", "IT17", "IT18"}


class ClassificationService:
    def __init__(self, model_path: Path | str = MODEL_PATH):
        self.model_path = Path(model_path)
        self.artifact = joblib.load(self.model_path)
        self.issue_model = self.artifact["issue_model"]
        self.severity_model = self.artifact["severity_model"]
        self.actionable_model = self.artifact["actionable_model"]
        self.issue_vectorizer = self.artifact["issue_vectorizer"]
        self.severity_vectorizer = self.artifact["severity_vectorizer"]
        self.actionable_vectorizer = self.artifact["actionable_vectorizer"]
        self.issue_encoder = self.artifact.get("issue_encoder")
        self.actionable_issue_feature = self.artifact.get("actionable_issue_feature", False)

    def predict(self, frame: pd.DataFrame) -> pd.DataFrame:
        validate_feedback(frame)
        text = frame["text"].map(normalize_text)
        raw_issue = self.issue_model.predict(self.issue_vectorizer.transform(text))
        severity_text = self.severity_vectorizer.transform(text)
        if self.issue_encoder is not None:
            severity_issue = self.issue_encoder.transform(pd.DataFrame({"issue_type_id": raw_issue}))
            severity_features = hstack([severity_text, severity_issue], format="csr")
        else:
            severity_features = severity_text
        raw_severity = self.severity_model.predict(severity_features)

        actionable_text = self.actionable_vectorizer.transform(text)
        if self.actionable_issue_feature:
            actionable_issue = self.issue_encoder.transform(pd.DataFrame({"issue_type_id": raw_issue}))
            actionable_features = hstack([actionable_text, actionable_issue], format="csr")
        else:
            actionable_features = actionable_text
        raw_actionable = self.actionable_model.predict(actionable_features)

        issue = pd.Series(raw_issue, index=frame.index, dtype=str)
        severity = pd.Series(raw_severity, index=frame.index, dtype=str)
        actionable = pd.Series(raw_actionable, index=frame.index).astype(int).clip(0, 1)

        raw = pd.DataFrame({
            "issue_type_id": issue,
            "severity": severity,
            "actionable": actionable,
        })
        return postprocess_predictions(frame, raw)


def postprocess_predictions(frame: pd.DataFrame, predictions: pd.DataFrame) -> pd.DataFrame:
    import re

    out = predictions.copy()
    out["issue_type_id"] = out["issue_type_id"].astype(str).str.upper()
    out["severity"] = out["severity"].astype(str).str.lower()

    unknown_issue = ~out["issue_type_id"].isin(
        [f"IT{i:02d}" for i in range(1, 31)] + ["NI01", "NI02", "NI03"]
    )
    out.loc[unknown_issue, "issue_type_id"] = "NI02"
    out.loc[out["severity"].isin(["__missing__", ""]) | ~out["severity"].isin(["low", "medium", "high", "critical"]), "severity"] = "low"

    for issue, floor in POLICY_FLOORS.items():
        mask = out["issue_type_id"].eq(issue)
        rank = {"low": 0, "medium": 1, "high": 2, "critical": 3}
        floor_rank = rank[floor]
        out.loc[mask & out["severity"].map(rank).lt(floor_rank), "severity"] = floor
    out.loc[out["issue_type_id"].isin(NON_ISSUES), "severity"] = "low"

    text = frame["text"].map(normalize_text)
    critical_evidence = text.str.contains(CRITICAL_EVIDENCE, regex=True, case=False, na=False)
    out.loc[out["severity"].eq("critical") & ~critical_evidence, "severity"] = "high"
    supported_critical = critical_evidence & out["issue_type_id"].isin(CRITICAL_ISSUE_TYPES)
    out.loc[supported_critical, "severity"] = "critical"

    out.loc[out["issue_type_id"].isin(NON_ISSUES), "actionable"] = 0
    out["actionable"] = out["actionable"].astype(int).clip(0, 1)

    return pd.DataFrame({
        "feedback_id": frame["feedback_id"].astype(str).values,
        "issue_type_id": out["issue_type_id"].values,
        "severity": out["severity"].values,
        "actionable": out["actionable"].values,
    })


def predict_dataframe(frame: pd.DataFrame, model_path: Path | str = MODEL_PATH) -> pd.DataFrame:
    return ClassificationService(model_path).predict(frame)
