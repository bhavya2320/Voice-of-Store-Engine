from pathlib import Path

SEED = 42
VALIDATION_SIZE = 0.20
VALIDATION_SPLIT = "first StratifiedGroupKFold fold, then training-only char-TF-IDF screen moves near duplicates"
INNER_VALIDATION_SPLIT = "first fold of StratifiedGroupKFold on outer training rows, seed SEED + 1"
STACKING_SPLIT = "5-fold StratifiedGroupKFold out-of-fold issue predictions"

ISSUE_TYPES = [f"IT{i:02d}" for i in range(1, 31)] + ["NI01", "NI02", "NI03"]
SEVERITIES = ["low", "medium", "high", "critical"]
ACTIONABLE_VALUES = [0, 1]

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = PROJECT_ROOT / "data"
MODEL_DIR = PROJECT_ROOT / "models"
MODEL_PATH = MODEL_DIR / "r5_classifier.joblib"
SUBMISSION_DIR = PROJECT_ROOT / "submission"
PREDICTION_PATH = SUBMISSION_DIR / "R5_predictions.csv"

FEEDBACK_PATH = DATA_DIR / "feedback.csv"
TRAIN_LABELS_PATH = DATA_DIR / "feedback_labels_train.csv"
TAXONOMY_PATH = DATA_DIR / "issue_taxonomy.csv"
