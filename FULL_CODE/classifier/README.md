# R5 Classification Engine

This package predicts `issue_type_id`, `severity`, and `actionable` for all feedback records using a reproducible, offline scikit-learn pipeline.

## Setup

Run commands from the project package folder.

```powershell
python -m pip install -r FULL_CODE/classifier/requirements.txt
```

## Train

```powers
python FULL_CODE/classifier/train_model.py
```

Training joins labels to feedback by `feedback_id`, uses a fixed grouped outer holdout (grouping normalized duplicate text), performs hyperparameter selection inside the training portion only, and reports metrics once on the untouched outer holdout. Stacked severity/actionable features are generated as out-of-fold issue predictions. The deployable model is then retrained on all labelled rows and saved to `models/r5_classifier.joblib`.

## Predict

```powershell
python FULL_CODE/classifier/predict_all.py
```

This loads every row in `data/feedback.csv` and writes `submission/R5_predictions.csv` in original row order.

## Evaluate

```powershell
python FULL_CODE/classifier/train_model.py
python FULL_CODE/classifier/predict_all.py
python evaluate.py --submission submission/R5_predictions.csv --truth data/feedback_labels_train.csv
```

The held-out validation report is `FULL_CODE/classifier/VALIDATION_REPORT.md`. The official evaluator command above evaluates every labeled training record using a model trained on all those same records, so its classification metrics are in-sample diagnostics, not generalization estimates or hidden-test performance.

## Test

```powershell
python -m unittest FULL_CODE/classifier/test_classifier.py
```

## Model files

- `models/r5_classifier.joblib`: fitted issue, severity, actionable models and TF-IDF vectorizers.
- `submission/R5_predictions.csv`: final 39,769-row submission.
- `FULL_CODE/classifier/validation_predictions.csv`: raw and post-processed validation predictions.
