from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import classification_report, confusion_matrix, f1_score, precision_recall_fscore_support

try:
    from .config import ISSUE_TYPES, SEVERITIES
    from .classifier import postprocess_predictions
except ImportError:
    from config import ISSUE_TYPES, SEVERITIES
    from classifier import postprocess_predictions


def issue_macro_f1(y_true, y_pred) -> float:
    return float(f1_score(y_true, y_pred, labels=ISSUE_TYPES, average="macro", zero_division=0))


def severity_weighted_f1(y_true, y_pred) -> float:
    return float(f1_score(y_true, y_pred, labels=SEVERITIES, average="weighted", zero_division=0))


def actionable_f1(y_true, y_pred) -> float:
    return float(f1_score(y_true, y_pred, labels=[1], average="binary", zero_division=0))


def evaluate_models(
    validation: pd.DataFrame,
    issue_pred,
    severity_pred,
    actionable_pred,
    *,
    issue_candidates=None,
    severity_candidates=None,
    actionable_candidates=None,
) -> dict:
    y_issue = validation["issue_type_id"].to_numpy()
    y_severity = validation["severity"].to_numpy()
    y_actionable = validation["actionable"].to_numpy(dtype=int)

    raw = pd.DataFrame({
        "issue_type_id": issue_pred,
        "severity": severity_pred,
        "actionable": actionable_pred,
    })
    final = postprocess_predictions(validation, raw)
    final_issue = final["issue_type_id"].to_numpy()
    final_severity = final["severity"].to_numpy()
    final_actionable = final["actionable"].to_numpy(dtype=int)

    issue_f1 = issue_macro_f1(y_issue, final_issue)
    severity_f1 = severity_weighted_f1(y_severity, final_severity)
    action_f1 = actionable_f1(y_actionable, final_actionable)

    issue_precision, issue_recall, issue_f, issue_support = precision_recall_fscore_support(
        y_issue, final_issue, labels=ISSUE_TYPES, zero_division=0
    )
    per_issue = pd.DataFrame({
        "issue_type_id": ISSUE_TYPES,
        "precision": issue_precision,
        "recall": issue_recall,
        "f1": issue_f,
        "support": issue_support,
    })

    sev_precision, sev_recall, sev_f, sev_support = precision_recall_fscore_support(
        y_severity, final_severity, labels=SEVERITIES, zero_division=0
    )
    per_severity = pd.DataFrame({
        "severity": SEVERITIES,
        "precision": sev_precision,
        "recall": sev_recall,
        "f1": sev_f,
        "support": sev_support,
    })

    actionable_precision, actionable_recall, actionable_f, actionable_support = precision_recall_fscore_support(
        y_actionable, final_actionable, labels=[0, 1], zero_division=0
    )
    per_actionable = pd.DataFrame({
        "actionable": [0, 1],
        "precision": actionable_precision,
        "recall": actionable_recall,
        "f1": actionable_f,
        "support": actionable_support,
    })

    combined = 0.5 * issue_f1 + 0.25 * severity_f1 + 0.25 * action_f1
    return {
        "issue_macro_f1": issue_f1,
        "severity_weighted_f1": severity_f1,
        "actionable_f1": action_f1,
        "combined_score": combined,
        "per_issue": per_issue,
        "per_severity": per_severity,
        "per_actionable": per_actionable,
        "issue_confusion": confusion_matrix(y_issue, final_issue, labels=ISSUE_TYPES),
        "issue_candidates": issue_candidates or [],
        "severity_candidates": severity_candidates or [],
        "actionable_candidates": actionable_candidates or [],
        "raw_and_postprocessed": pd.DataFrame({
            "feedback_id": validation["feedback_id"].astype(str),
            "raw_issue_type_id": issue_pred,
            "post_issue_type_id": final_issue,
            "raw_severity": severity_pred,
            "post_severity": final_severity,
            "raw_actionable": actionable_pred,
            "post_actionable": final_actionable,
        }),
    }


def write_validation_report(report: dict, PROJECT_ROOT: Path) -> None:
    report_dir = PROJECT_ROOT / "FULL_CODE" / "classifier"
    report_dir.mkdir(parents=True, exist_ok=True)
    report_path = report_dir / "VALIDATION_REPORT.md"

    lines = [
        "# R5 Classification Validation Report",
        "",
        "## Validation methodology",
        "",
        "A fixed outer holdout uses the first fold of `StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=42)`, grouping normalized text after removing symbols. A char TF-IDF similarity screen is then fitted on provisional training text only; validation rows with cosine similarity >= 0.95 to training are transferred into training, repeating until none remain. Hyperparameters are selected only within the outer training portion using a second grouped split. All final reported metrics are computed once on the outer holdout.",
        "Severity and actionable models use issue categories predicted out-of-fold on their training rows; held-out rows use issue predictions from a model trained only on the corresponding training partition.",
        "",
        "## Split audit",
        "",
        f"- Labelled rows: **{report.get('n_labelled', 'not recorded')}**",
        f"- Outer training rows: **{report.get('split_audit', {}).get('train_count', 'not recorded')}**",
        f"- Outer validation rows: **{report.get('split_audit', {}).get('validation_count', 'not recorded')}**",
        f"- Training/validation feedback ID overlap: **{report.get('split_audit', {}).get('id_overlap', 'not recorded')}**",
        f"- Exact normalized text overlap: **{report.get('split_audit', {}).get('exact_normalized_text_overlap', 'not recorded')}**",
        f"- Validation rows with train-text char cosine similarity >= 0.95: **{report.get('split_audit', {}).get('near_duplicate_validation_rows_at_0_95', 'not recorded')}**",
        f"- Issue categories represented across labels: **{report.get('n_issue_classes', 'not recorded')} / 33**",
        "",
        "## Metrics",
        "",
        f"- Issue type macro-F1: **{report['issue_macro_f1']:.6f}**",
        f"- Severity weighted-F1: **{report['severity_weighted_f1']:.6f}**",
        f"- Actionable F1: **{report['actionable_f1']:.6f}**",
        f"- Official-style combined classification score: **{report['combined_score']:.6f}**",
        "",
        "## Configuration experiments",
        "",
    ]
    lines.append("Issue candidates (inner-selection macro-F1):")
    for item in report["issue_candidates"]:
        lines.append(f"- {item}")
    lines.append("")
    lines.append("Severity candidates (weighted-F1, C):")
    for item in report["severity_candidates"]:
        lines.append(f"- {item}")
    lines.append("")
    lines.append("Actionable candidates (F1, C):")
    for item in report["actionable_candidates"]:
        lines.append(f"- {item}")

    def table(frame: pd.DataFrame) -> list[str]:
        columns = list(frame.columns)
        lines = ["| " + " | ".join(columns) + " |", "|" + "---|" * len(columns)]
        for row in frame.itertuples(index=False, name=None):
            rendered = [
                str(round(float(value), 6)) if isinstance(value, (float, np.floating)) else str(value)
                for value in row
            ]
            lines.append("| " + " | ".join(rendered) + " |")
        return lines

    lines += ["", "## Per-issue performance", ""] + table(report["per_issue"])
    lines += ["", "## Per-severity performance", ""] + table(report["per_severity"])
    lines += ["", "## Per-actionable performance", ""] + table(report["per_actionable"])
    lines += [
        "",
        "## Confusion matrix",
        "",
        "Issue rows are true labels and columns are predicted labels:",
        "",
        "| | " + " | ".join(ISSUE_TYPES) + " |",
        "|" + "---|" * (len(ISSUE_TYPES) + 1),
    ]
    for label, row in zip(ISSUE_TYPES, report["issue_confusion"]):
        lines.append("| " + label + " | " + " | ".join(str(int(v)) for v in row) + " |")

    lines += [
        "",
        "## Scope",
        "",
        "These metrics are from a grouped held-out validation partition that was excluded from model fitting and hyperparameter selection. They are not hidden-test performance. The separate official evaluator run uses a final model fitted on all 3,000 public labels and is therefore in-sample.",
    ]
    report_path.write_text("\n".join(lines) + "\n", encoding="utf-8")

    report["raw_and_postprocessed"].to_csv(
        PROJECT_ROOT / "FULL_CODE" / "classifier" / "validation_predictions.csv",
        index=False,
    )
