from __future__ import annotations

import argparse
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from scipy.sparse import hstack
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.pipeline import FeatureUnion
from sklearn.preprocessing import OneHotEncoder
from sklearn.svm import LinearSVC

from config import (
    FEEDBACK_PATH,
    ISSUE_TYPES,
    MODEL_DIR,
    MODEL_PATH,
    SEED,
    TAXONOMY_PATH,
    TRAIN_LABELS_PATH,
    VALIDATION_SIZE,
)
from preprocessing import normalize_text, prepare_joined_labels, validate_feedback
from classifier import postprocess_predictions
from evaluate_model import (
    actionable_f1,
    evaluate_models,
    issue_macro_f1,
    severity_weighted_f1,
    write_validation_report,
)

ISSUE_CONFIGS = [
    {"feature": feature, "C": c, "class_weight": weight}
    for feature in ("word", "char", "hybrid")
    for c in (0.5, 1.0, 2.0, 4.0)
    for weight in ("none", "balanced")
]
SEVERITY_CONFIGS = [
    {"C": c, "class_weight": weight}
    for c in (0.5, 1.0, 2.0, 4.0)
    for weight in ("none", "balanced")
]
ACTIONABLE_CONFIGS = [
    {"C": c, "class_weight": weight, "issue_feature": issue_feature}
    for c in (0.5, 1.0, 2.0, 4.0)
    for weight in ("none", "balanced")
    for issue_feature in (False, True)
]


def make_vectorizer(feature: str) -> object:
    word = TfidfVectorizer(
        analyzer="word", ngram_range=(1, 2), min_df=2, sublinear_tf=True, max_features=50000,
    )
    char = TfidfVectorizer(
        analyzer="char_wb", ngram_range=(3, 5), min_df=2, sublinear_tf=True, max_features=50000,
    )
    if feature == "word":
        return word
    if feature == "char":
        return char
    return FeatureUnion([("word", word), ("char", char)], n_jobs=1)


def make_issue_encoder() -> OneHotEncoder:
    encoder = OneHotEncoder(categories=[ISSUE_TYPES], handle_unknown="ignore")
    encoder.fit(pd.DataFrame({"issue_type_id": ISSUE_TYPES}))
    return encoder


def duplicate_group_keys(frame: pd.DataFrame) -> np.ndarray:
    return (
        frame["normalized_text"]
        .str.replace(r"[^a-z0-9]+", " ", regex=True)
        .str.strip()
        .to_numpy()
    )


def group_split(frame: pd.DataFrame, seed: int) -> tuple[pd.DataFrame, pd.DataFrame]:
    groups = duplicate_group_keys(frame)
    splitter = StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=seed)
    train_idx, heldout_idx = next(
        splitter.split(frame, frame["issue_type_id"], groups=groups)
    )
    train = frame.iloc[train_idx].reset_index(drop=True)
    validation = frame.iloc[heldout_idx].reset_index(drop=True)

    while len(validation):
        similarity_vectorizer = TfidfVectorizer(
            analyzer="char", ngram_range=(3, 5), min_df=1, max_features=50000,
        )
        train_features = similarity_vectorizer.fit_transform(train["normalized_text"])
        validation_features = similarity_vectorizer.transform(validation["normalized_text"])
        nearest = cosine_similarity(validation_features, train_features).max(axis=1)
        near_duplicate_mask = nearest >= 0.95
        if not near_duplicate_mask.any():
            break
        train = pd.concat(
            [train, validation.loc[near_duplicate_mask]],
            ignore_index=True,
        )
        validation = validation.loc[~near_duplicate_mask].reset_index(drop=True)
    return train, validation


def fit_issue_model(train: pd.DataFrame, config: dict) -> tuple[object, LinearSVC]:
    vectorizer = make_vectorizer(config["feature"])
    x_train = vectorizer.fit_transform(train["normalized_text"])
    model = LinearSVC(
        C=config["C"],
        class_weight=None if config["class_weight"] == "none" else "balanced",
        random_state=SEED,
    )
    model.fit(x_train, train["issue_type_id"])
    return vectorizer, model


def predict_issue(model_pair: tuple[object, LinearSVC], frame: pd.DataFrame) -> np.ndarray:
    vectorizer, model = model_pair
    return model.predict(vectorizer.transform(frame["normalized_text"]))


def oof_issue_predictions(train: pd.DataFrame, config: dict, seed: int) -> np.ndarray:
    predictions = np.empty(len(train), dtype=object)
    groups = duplicate_group_keys(train)
    splitter = StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=seed)
    for fit_idx, heldout_idx in splitter.split(
        train, train["issue_type_id"], groups=groups
    ):
        fit_frame = train.iloc[fit_idx].reset_index(drop=True)
        heldout_frame = train.iloc[heldout_idx].reset_index(drop=True)
        fitted = fit_issue_model(fit_frame, config)
        predictions[heldout_idx] = predict_issue(fitted, heldout_frame)
    if pd.isna(predictions).any():
        raise RuntimeError("Out-of-fold issue predictions are incomplete")
    return predictions.astype(str)


def task_features(
    vectorizer: object,
    frame: pd.DataFrame,
    predicted_issues: np.ndarray,
    encoder: OneHotEncoder,
) -> object:
    text_features = vectorizer.transform(frame["normalized_text"])
    issue_features = encoder.transform(pd.DataFrame({"issue_type_id": predicted_issues}))
    return hstack([text_features, issue_features], format="csr")


def fit_secondary_models(
    train: pd.DataFrame,
    train_issue_predictions: np.ndarray,
    severity_config: dict,
    actionable_config: dict,
) -> dict:
    encoder = make_issue_encoder()

    severity_vectorizer = make_vectorizer("hybrid")
    severity_text = severity_vectorizer.fit_transform(train["normalized_text"])
    severity_issue = encoder.transform(pd.DataFrame({"issue_type_id": train_issue_predictions}))
    severity_train_x = hstack([severity_text, severity_issue], format="csr")
    severity_model = LinearSVC(
        C=severity_config["C"],
        class_weight=None if severity_config["class_weight"] == "none" else "balanced",
        random_state=SEED,
    )
    severity_model.fit(severity_train_x, train["severity"])

    actionable_vectorizer = make_vectorizer("hybrid")
    actionable_text = actionable_vectorizer.fit_transform(train["normalized_text"])
    if actionable_config["issue_feature"]:
        actionable_issue = encoder.transform(pd.DataFrame({"issue_type_id": train_issue_predictions}))
        actionable_train_x = hstack([actionable_text, actionable_issue], format="csr")
    else:
        actionable_train_x = actionable_text
    actionable_model = LogisticRegression(
        C=actionable_config["C"],
        class_weight=None if actionable_config["class_weight"] == "none" else "balanced",
        max_iter=3000,
        random_state=SEED,
    )
    actionable_model.fit(actionable_train_x, train["actionable"].astype(int))
    return {
        "severity_vectorizer": severity_vectorizer,
        "severity_model": severity_model,
        "actionable_vectorizer": actionable_vectorizer,
        "actionable_model": actionable_model,
        "issue_encoder": encoder,
        "actionable_issue_feature": actionable_config["issue_feature"],
    }


def predict_secondary(
    models: dict,
    frame: pd.DataFrame,
    predicted_issues: np.ndarray,
) -> tuple[np.ndarray, np.ndarray]:
    severity_x = task_features(
        models["severity_vectorizer"], frame, predicted_issues, models["issue_encoder"]
    )
    severity = models["severity_model"].predict(severity_x)
    actionable_text = models["actionable_vectorizer"].transform(frame["normalized_text"])
    if models["actionable_issue_feature"]:
        actionable_issue = models["issue_encoder"].transform(
            pd.DataFrame({"issue_type_id": predicted_issues})
        )
        actionable_x = hstack([actionable_text, actionable_issue], format="csr")
    else:
        actionable_x = actionable_text
    actionable = models["actionable_model"].predict(actionable_x)
    return severity, actionable


def select_issue_config(train: pd.DataFrame, selection: pd.DataFrame) -> tuple[dict, list[dict]]:
    results = []
    for config in ISSUE_CONFIGS:
        fitted = fit_issue_model(train, config)
        prediction = predict_issue(fitted, selection)
        score = issue_macro_f1(selection["issue_type_id"].to_numpy(), prediction)
        results.append({**config, "macro_f1": score})
    best = max(results, key=lambda row: row["macro_f1"])
    return {key: best[key] for key in ("feature", "C", "class_weight")}, results


def select_secondary_configs(
    train: pd.DataFrame,
    selection: pd.DataFrame,
    train_issue_oof: np.ndarray,
    selection_issue_predictions: np.ndarray,
) -> tuple[dict, dict, list[dict], list[dict]]:
    encoder = make_issue_encoder()
    severity_vectorizer = make_vectorizer("hybrid")
    severity_text = severity_vectorizer.fit_transform(train["normalized_text"])
    severity_issue = encoder.transform(pd.DataFrame({"issue_type_id": train_issue_oof}))
    severity_train_x = hstack([severity_text, severity_issue], format="csr")
    severity_selection_x = task_features(
        severity_vectorizer, selection, selection_issue_predictions, encoder
    )

    severity_results = []
    for config in SEVERITY_CONFIGS:
        model = LinearSVC(
            C=config["C"],
            class_weight=None if config["class_weight"] == "none" else "balanced",
            random_state=SEED,
        )
        model.fit(severity_train_x, train["severity"])
        severity_pred = model.predict(severity_selection_x)
        raw = pd.DataFrame({
            "issue_type_id": selection_issue_predictions,
            "severity": severity_pred,
            "actionable": np.zeros(len(selection), dtype=int),
        })
        post = postprocess_predictions(selection, raw)
        score = severity_weighted_f1(selection["severity"].to_numpy(), post["severity"].to_numpy())
        severity_results.append({**config, "weighted_f1": score})

    actionable_vectorizer = make_vectorizer("hybrid")
    actionable_text = actionable_vectorizer.fit_transform(train["normalized_text"])
    selection_actionable_text = actionable_vectorizer.transform(selection["normalized_text"])
    actionable_train_issue = encoder.transform(pd.DataFrame({"issue_type_id": train_issue_oof}))
    actionable_selection_issue = encoder.transform(
        pd.DataFrame({"issue_type_id": selection_issue_predictions})
    )
    actionable_results = []
    for config in ACTIONABLE_CONFIGS:
        if config["issue_feature"]:
            x_train = hstack([actionable_text, actionable_train_issue], format="csr")
            x_selection = hstack(
                [selection_actionable_text, actionable_selection_issue], format="csr"
            )
        else:
            x_train = actionable_text
            x_selection = selection_actionable_text
        model = LogisticRegression(
            C=config["C"],
            class_weight=None if config["class_weight"] == "none" else "balanced",
            max_iter=3000,
            random_state=SEED,
        )
        model.fit(x_train, train["actionable"].astype(int))
        actionable_pred = model.predict(x_selection)
        raw = pd.DataFrame({
            "issue_type_id": selection_issue_predictions,
            "severity": np.full(len(selection), "low"),
            "actionable": actionable_pred,
        })
        post = postprocess_predictions(selection, raw)
        score = actionable_f1(
            selection["actionable"].to_numpy(dtype=int),
            post["actionable"].to_numpy(dtype=int),
        )
        actionable_results.append({**config, "f1": score})
    best_severity = max(severity_results, key=lambda row: row["weighted_f1"])
    best_actionable = max(actionable_results, key=lambda row: row["f1"])
    return (
        {key: best_severity[key] for key in ("C", "class_weight")},
        {key: best_actionable[key] for key in ("C", "class_weight", "issue_feature")},
        severity_results,
        actionable_results,
    )


def fit_experiment(joined: pd.DataFrame) -> dict:
    train, validation = group_split(joined, SEED)
    inner_train, inner_selection = group_split(train, SEED + 1)

    issue_config, issue_results = select_issue_config(inner_train, inner_selection)
    inner_issue_model = fit_issue_model(inner_train, issue_config)
    inner_selection_issue = predict_issue(inner_issue_model, inner_selection)
    inner_train_issue_oof = oof_issue_predictions(inner_train, issue_config, SEED + 2)
    severity_config, actionable_config, severity_results, actionable_results = (
        select_secondary_configs(
            inner_train,
            inner_selection,
            inner_train_issue_oof,
            inner_selection_issue,
        )
    )

    issue_oof = oof_issue_predictions(train, issue_config, SEED + 3)
    issue_model = fit_issue_model(train, issue_config)
    validation_issue = predict_issue(issue_model, validation)
    secondary = fit_secondary_models(train, issue_oof, severity_config, actionable_config)
    validation_severity, validation_actionable = predict_secondary(
        secondary, validation, validation_issue
    )

    exact_overlap = len(set(train["normalized_text"]) & set(validation["normalized_text"]))
    char_audit = TfidfVectorizer(
        analyzer="char", ngram_range=(3, 5), min_df=1, max_features=50000
    )
    audit_train = char_audit.fit_transform(train["normalized_text"])
    audit_validation = char_audit.transform(validation["normalized_text"])
    max_sim = cosine_similarity(audit_validation, audit_train).max(axis=1)
    near_duplicate_rows = int(np.sum(max_sim >= 0.95))

    return {
        "train": train,
        "validation": validation,
        "issue_config": issue_config,
        "severity_config": severity_config,
        "actionable_config": actionable_config,
        "issue_model": issue_model[1],
        "issue_vectorizer": issue_model[0],
        **secondary,
        "validation_issue": validation_issue,
        "validation_severity": validation_severity,
        "validation_actionable": validation_actionable,
        "issue_candidates": issue_results,
        "severity_candidates": severity_results,
        "actionable_candidates": actionable_results,
        "split_audit": {
            "train_count": len(train),
            "validation_count": len(validation),
            "id_overlap": len(set(train["feedback_id"]) & set(validation["feedback_id"])),
            "exact_normalized_text_overlap": exact_overlap,
            "near_duplicate_validation_rows_at_0_95": near_duplicate_rows,
        },
    }


def train_full(joined: pd.DataFrame, experiment: dict) -> dict:
    issue_oof = oof_issue_predictions(joined, experiment["issue_config"], SEED + 4)
    issue_vectorizer, issue_model = fit_issue_model(joined, experiment["issue_config"])
    secondary = fit_secondary_models(
        joined,
        issue_oof,
        experiment["severity_config"],
        experiment["actionable_config"],
    )
    return {
        "issue_model": issue_model,
        "issue_vectorizer": issue_vectorizer,
        "severity_model": secondary["severity_model"],
        "severity_vectorizer": secondary["severity_vectorizer"],
        "actionable_model": secondary["actionable_model"],
        "actionable_vectorizer": secondary["actionable_vectorizer"],
        "issue_encoder": secondary["issue_encoder"],
        "actionable_issue_feature": secondary["actionable_issue_feature"],
        "issue_config": experiment["issue_config"],
        "severity_config": experiment["severity_config"],
        "actionable_config": experiment["actionable_config"],
        "seed": SEED,
        "training_feedback_ids": joined["feedback_id"].astype(str).tolist(),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Train and validate the R5 classification engine")
    parser.add_argument("--feedback", type=Path, default=FEEDBACK_PATH)
    parser.add_argument("--labels", type=Path, default=TRAIN_LABELS_PATH)
    parser.add_argument("--taxonomy", type=Path, default=TAXONOMY_PATH)
    parser.add_argument("--model", type=Path, default=MODEL_PATH)
    args = parser.parse_args()

    feedback = pd.read_csv(args.feedback, dtype={"store_id": str})
    validate_feedback(feedback)
    labels = pd.read_csv(args.labels)
    joined = prepare_joined_labels(feedback, labels)
    experiment = fit_experiment(joined)

    validation = experiment["validation"]
    report = evaluate_models(
        validation,
        experiment["validation_issue"],
        experiment["validation_severity"],
        experiment["validation_actionable"],
        issue_candidates=experiment["issue_candidates"],
        severity_candidates=experiment["severity_candidates"],
        actionable_candidates=experiment["actionable_candidates"],
    )
    report["split_audit"] = experiment["split_audit"]
    report["n_labelled"] = len(joined)
    report["n_issue_classes"] = joined["issue_type_id"].nunique()

    artifact = train_full(joined, experiment)
    args.model.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(artifact, args.model, compress=3)
    write_validation_report(report, PROJECT_ROOT=MODEL_DIR.parent)

    print(f"Saved full-data model: {args.model}")
    print(
        "Split: "
        f"{experiment['split_audit']['train_count']} train / "
        f"{experiment['split_audit']['validation_count']} held-out validation"
    )
    print(f"Combined held-out classification score: {report['combined_score']:.6f}")
    print(f"Issue macro-F1: {report['issue_macro_f1']:.6f}")
    print(f"Severity weighted-F1: {report['severity_weighted_f1']:.6f}")
    print(f"Actionable F1: {report['actionable_f1']:.6f}")


if __name__ == "__main__":
    main()
