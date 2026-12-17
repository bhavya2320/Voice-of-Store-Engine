from __future__ import annotations

import argparse
from pathlib import Path

import pandas as pd

from config import FEEDBACK_PATH, PREDICTION_PATH, MODEL_PATH
from classifier import ClassificationService
from preprocessing import validate_feedback


def main() -> None:
    parser = argparse.ArgumentParser(description="Predict all R5 feedback rows")
    parser.add_argument("--feedback", type=Path, default=FEEDBACK_PATH)
    parser.add_argument("--model", type=Path, default=MODEL_PATH)
    parser.add_argument("--out", type=Path, default=PREDICTION_PATH)
    args = parser.parse_args()

    feedback = pd.read_csv(args.feedback, dtype={"store_id": str})
    validate_feedback(feedback)
    predictions = ClassificationService(args.model).predict(feedback)

    expected_columns = ["feedback_id", "issue_type_id", "severity", "actionable"]
    predictions = predictions[expected_columns]
    if len(predictions) != len(feedback):
        raise RuntimeError("Prediction row count differs from input row count")
    args.out.parent.mkdir(parents=True, exist_ok=True)
    predictions.to_csv(args.out, index=False)
    print(f"Wrote {len(predictions)} predictions to {args.out}")


if __name__ == "__main__":
    main()
