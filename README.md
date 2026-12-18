# R5 Voice-of-Store Engine

## Setup

Requires Python 3.9+ with `pandas`, `numpy`, and `scikit-learn` available.

Place the challenge data in `data/`. The pack README is retained as `PACK_README.md`.

## Run

Generate the complete submission:

```powershell
python baseline/baseline.py
```

This writes:

- `submission/R5_predictions.csv`
- `submission/R5_emerging_flags.csv`
- `submission/detector_cmd.txt`

Create weekly regional briefs:

```powershell
python FULL_CODE/regional_briefs.py
```

## Evaluate

```powershell
python FULL_CODE/evaluate.py --submission submission/R5_predictions.csv --truth data/feedback_labels_train.csv --feedback data/feedback.csv --stores data/store_master.csv --out score.json
```

`FULL_CODE/evaluate.py` is a copy of the official scorer in this workspace.

## Causal detector rerun

```powershell
python baseline/baseline.py --feedback data/feedback.csv --as-of 2026-05-04 --out rerun_check.csv
```

The rerun cuts feedback strictly at the Sunday's end for the requested week. It does not inspect later records.

## Routing and escalation

Issue owners and severity floors come from `data/issue_taxonomy.csv`. Escalate immediately for `critical` or `high` severity findings, especially safety, hygiene, allergens, staff misconduct, and actual harm. For `medium` findings, route to the owning function for review during the weekly operating cycle. `low` findings remain in the trend brief unless repeated or linked to an emerging-store flag.

## Outputs

Regional one-page briefs are generated in `submission/regional_briefs/`. Prediction and emerging-issue outputs are retained in git.
