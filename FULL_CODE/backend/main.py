from __future__ import annotations

from contextlib import asynccontextmanager
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import pandas as pd
from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware


PROJECT_ROOT = Path(__file__).resolve().parents[2]
DATA_DIRECTORY = PROJECT_ROOT / "data"

REQUIRED_COLUMNS = {
    "feedback.csv": {
        "feedback_id",
        "channel",
        "created_at",
        "store_id",
        "rating",
        "text",
    },
    "feedback_labels_train.csv": {
        "feedback_id",
        "issue_type_id",
        "severity",
        "actionable",
    },
    "emerging_incidents_train.csv": {
        "incident_id",
        "store_ids",
        "store_first_week_starts",
        "issue_type_id",
        "onset_week_start",
        "naive_detect_week_start",
        "last_week_start",
    },
    "issue_taxonomy.csv": {
        "issue_type_id",
        "issue_type",
        "owner_function",
        "description",
        "policy_severity_floor",
        "policy_reason",
        "is_actionable_category",
        "examples",
    },
    "store_master.csv": {
        "store_id",
        "store_name",
        "city",
        "state",
        "region",
        "format",
        "size_sqft",
        "avg_weekly_footfall",
        "opened_date",
    },
    "week_calendar.csv": {"week_index", "week_start", "week_end", "labelled_period"},
}


@dataclass(frozen=True)
class Datasets:
    feedback: pd.DataFrame
    labels: pd.DataFrame
    incidents: pd.DataFrame
    taxonomy: pd.DataFrame
    stores: pd.DataFrame
    calendar: pd.DataFrame


def load_datasets() -> Datasets:
    loaded: dict[str, pd.DataFrame] = {}
    for filename, required_columns in REQUIRED_COLUMNS.items():
        path = DATA_DIRECTORY / filename
        try:
            frame = pd.read_csv(path)
        except (OSError, pd.errors.EmptyDataError, pd.errors.ParserError) as exc:
            raise RuntimeError(f"Unable to read required dataset {path}: {exc}") from exc

        missing_columns = required_columns.difference(frame.columns)
        if missing_columns:
            missing = ", ".join(sorted(missing_columns))
            raise RuntimeError(f"Dataset {path} is missing required columns: {missing}")
        loaded[filename] = frame

    return Datasets(
        feedback=loaded["feedback.csv"],
        labels=loaded["feedback_labels_train.csv"],
        incidents=loaded["emerging_incidents_train.csv"],
        taxonomy=loaded["issue_taxonomy.csv"],
        stores=loaded["store_master.csv"],
        calendar=loaded["week_calendar.csv"],
    )


def clean_value(value: Any) -> Any:
    if value is None or value is pd.NA:
        return None
    if isinstance(value, pd.Timestamp):
        return value.isoformat()
    if pd.isna(value):
        return None
    if hasattr(value, "item"):
        return value.item()
    return value


def dataframe_records(frame: pd.DataFrame) -> list[dict[str, Any]]:
    return [
        {key: clean_value(value) for key, value in row.items()}
        for row in frame.to_dict(orient="records")
    ]


def get_datasets(request: Request) -> Datasets:
    datasets = getattr(request.app.state, "datasets", None)
    if datasets is None:
        raise HTTPException(status_code=503, detail="Dataset service is not ready")
    return datasets


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.datasets = load_datasets()
    yield


app = FastAPI(
    title="Voice of Store API",
    description="Read-only analytics API for the supplied Saffron Retail Group CSV data.",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health(request: Request) -> dict[str, str]:
    datasets = getattr(request.app.state, "datasets", None)
    if datasets is None:
        raise HTTPException(status_code=503, detail="Dataset service is not ready")
    return {"status": "ok"}


@app.get("/api/overview")
def overview(datasets: Datasets = Depends(get_datasets)) -> dict[str, int]:
    feedback = datasets.feedback
    known_store = feedback["store_id"].notna() & feedback["store_id"].astype(str).str.strip().ne("")
    supplied_feedback_ids = set(datasets.labels["feedback_id"].dropna().astype(str))
    labelled = feedback["feedback_id"].astype(str).isin(supplied_feedback_ids)

    return {
        "total_feedback": int(len(feedback)),
        "feedback_with_store_id": int(known_store.sum()),
        "feedback_without_store_id": int((~known_store).sum()),
        "labelled_records": int(labelled.sum()),
        "records_without_supplied_labels": int((~labelled).sum()),
        "stores": int(datasets.stores["store_id"].nunique(dropna=True)),
        "regions": int(datasets.stores["region"].nunique(dropna=True)),
    }


@app.get("/api/channels")
def channels(datasets: Datasets = Depends(get_datasets)) -> dict[str, Any]:
    counts = datasets.feedback["channel"].fillna("Unknown channel").value_counts(dropna=False)
    total = int(len(datasets.feedback))
    result = [
        {
            "channel": str(channel),
            "count": int(count),
            "percentage": round((int(count) / total * 100), 2) if total else 0.0,
        }
        for channel, count in counts.items()
    ]
    return {"total_feedback": total, "channels": result}


@app.get("/api/regions")
def regions(datasets: Datasets = Depends(get_datasets)) -> dict[str, Any]:
    feedback_regions = datasets.feedback[["feedback_id", "store_id"]].merge(
        datasets.stores[["store_id", "region"]],
        on="store_id",
        how="left",
        validate="many_to_one",
    )
    feedback_regions["region"] = feedback_regions["region"].fillna("Unknown region")
    counts = feedback_regions["region"].value_counts(dropna=False)
    total = int(len(feedback_regions))

    result = [
        {
            "region": str(region),
            "count": int(count),
            "percentage": round((int(count) / total * 100), 2) if total else 0.0,
        }
        for region, count in counts.items()
        if region != "Unknown region"
    ]
    unknown_count = int(counts.get("Unknown region", 0))
    result.append(
        {
            "region": "Unknown region",
            "count": unknown_count,
            "percentage": round((unknown_count / total * 100), 2) if total else 0.0,
        }
    )
    return {"total_feedback": total, "regions": result}


@app.get("/api/weekly-trends")
def weekly_trends(datasets: Datasets = Depends(get_datasets)) -> dict[str, Any]:
    calendar = datasets.calendar.copy()
    calendar["week_start_parsed"] = pd.to_datetime(calendar["week_start"], errors="coerce").dt.normalize()
    calendar["week_end_parsed"] = pd.to_datetime(calendar["week_end"], errors="coerce").dt.normalize()
    calendar = calendar.dropna(subset=["week_start_parsed", "week_end_parsed"])
    calendar = calendar.sort_values(["week_start_parsed", "week_index"])

    feedback = datasets.feedback.copy()
    feedback["feedback_date"] = pd.to_datetime(
        feedback["created_at"], errors="coerce"
    ).dt.normalize()
    dated_feedback = feedback.dropna(subset=["feedback_date"]).sort_values("feedback_date")

    if calendar.empty:
        return {
            "weeks": [],
            "unmapped_feedback_count": int(len(feedback)),
        }

    if dated_feedback.empty:
        matched = pd.DataFrame(columns=["week_index"])
    else:
        assigned = pd.merge_asof(
            dated_feedback[["feedback_id", "feedback_date"]],
            calendar[["week_index", "week_start_parsed", "week_end_parsed"]],
            left_on="feedback_date",
            right_on="week_start_parsed",
            direction="backward",
        )
        matched = assigned[
            assigned["week_end_parsed"].notna()
            & (assigned["feedback_date"] <= assigned["week_end_parsed"])
        ]

    counts = matched["week_index"].value_counts()
    weeks = []
    for _, week in calendar.iterrows():
        week_index = week["week_index"]
        weeks.append(
            {
                "week_index": clean_value(week_index),
                "week_start": clean_value(week["week_start"]),
                "week_end": clean_value(week["week_end"]),
                "labelled_period": clean_value(week["labelled_period"]),
                "feedback_count": int(counts.get(week_index, 0)),
            }
        )

    return {
        "weeks": weeks,
        "unmapped_feedback_count": int(len(feedback) - len(matched)),
    }


@app.get("/api/feedback")
def feedback(
    datasets: Datasets = Depends(get_datasets),
    channel: str | None = Query(default=None, min_length=1, max_length=100),
    store_id: str | None = Query(default=None, min_length=1, max_length=100),
    search: str | None = Query(default=None, min_length=1, max_length=200),
    limit: int = Query(default=50, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
) -> dict[str, Any]:
    records = datasets.feedback
    filtered = records

    if channel is not None:
        filtered = filtered[filtered["channel"].eq(channel)]
    if store_id is not None:
        filtered = filtered[filtered["store_id"].eq(store_id)]
    if search is not None:
        search_text = search.strip()
        if search_text:
            text = filtered["text"].fillna("").astype(str)
            filtered = filtered[text.str.contains(search_text, case=False, regex=False)]

    selected = filtered.iloc[offset : offset + limit][
        ["feedback_id", "created_at", "channel", "store_id", "rating", "text"]
    ]
    return {
        "total": int(len(filtered)),
        "limit": limit,
        "offset": offset,
        "items": dataframe_records(selected),
    }


@app.get("/api/taxonomy")
def taxonomy(datasets: Datasets = Depends(get_datasets)) -> dict[str, Any]:
    return {"categories": dataframe_records(datasets.taxonomy)}


@app.get("/api/incidents")
def incidents(datasets: Datasets = Depends(get_datasets)) -> dict[str, Any]:
    store_lookup = {
        str(row["store_id"]): row
        for row in dataframe_records(datasets.stores)
        if row.get("store_id") is not None
    }
    taxonomy_lookup = {
        str(row["issue_type_id"]): row
        for row in dataframe_records(datasets.taxonomy)
        if row.get("issue_type_id") is not None
    }

    result = []
    for incident in dataframe_records(datasets.incidents):
        raw_store_ids = incident.get("store_ids")
        store_key = str(raw_store_ids).strip() if raw_store_ids is not None else ""
        issue_type_id = incident.get("issue_type_id")
        result.append(
            {
                **incident,
                "store_details": store_lookup.get(store_key),
                "taxonomy": (
                    taxonomy_lookup.get(str(issue_type_id))
                    if issue_type_id is not None
                    else None
                ),
            }
        )
    return {"incidents": result}
