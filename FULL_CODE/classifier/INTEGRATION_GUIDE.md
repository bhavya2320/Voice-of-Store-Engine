# R5 Classifier Integration Guide

## Submission for the dashboard and detector

HP and NR should consume `submission/R5_predictions.csv`. Its exact schema is:

```text
feedback_id,issue_type_id,severity,actionable
```

One row exists per feedback record and the original feedback row order is preserved.

## Reusable Python function

```python
import pandas as pd

from FULL_CODE.classifier.classifier import predict_dataframe

feedback = pd.read_csv("data/feedback.csv")
predictions = predict_dataframe(feedback)
```

For package imports, keep `FULL_CODE/classifier` on the Python path or execute from the package root. The function requires `feedback_id`, `channel`, `created_at`, `store_id`, `rating`, and `text`.

## Joining predictions

Join by `feedback_id`, never by row position:

```python
feedback = pd.read_csv("data/feedback.csv")
predictions = pd.read_csv("submission/R5_predictions.csv")
joined = feedback.merge(predictions, on="feedback_id", validate="one_to_one")
```

## Label meanings

- `issue_type_id`: IT01–IT30 operational categories or NI01–NI03 non-issues.
- `severity`: `low`, `medium`, `high`, or `critical`.
- `actionable`: integer `0` or `1`.

Non-issues are always actionable `0`. Mandatory severity floors are applied before the CSV is written.
