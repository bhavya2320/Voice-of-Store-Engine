import sys
import unittest
from pathlib import Path

import pandas as pd

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from classifier import ClassificationService, postprocess_predictions
from config import ISSUE_TYPES, SEVERITIES, MODEL_PATH, PREDICTION_PATH, FEEDBACK_PATH
from preprocessing import normalize_text, validate_feedback


def feedback_frame(text="The queue at billing is too long", store_id="ST-123"):
    return pd.DataFrame([{
        "feedback_id": "TEST-001",
        "channel": "online_review",
        "created_at": "2026-04-01T10:00:00",
        "store_id": store_id,
        "rating": 2,
        "text": text,
    }])


class ClassifierTests(unittest.TestCase):
    def test_required_columns(self):
        with self.assertRaises(ValueError):
            validate_feedback(pd.DataFrame({"feedback_id": ["A"], "text": ["hello"]}))

    def test_missing_text_is_safe(self):
        frame = feedback_frame(None)
        service = ClassificationService(MODEL_PATH)
        result = service.predict(frame)
        self.assertEqual(len(result), 1)
        self.assertEqual(normalize_text(None), "")

    def test_unknown_store_is_safe(self):
        frame = feedback_frame("App crashes during checkout", store_id=None)
        result = ClassificationService(MODEL_PATH).predict(frame)
        self.assertEqual(result.loc[0, "issue_type_id"] in ISSUE_TYPES, True)

    def test_all_allowed_issue_values(self):
        frame = feedback_frame()
        result = ClassificationService(MODEL_PATH).predict(frame)
        self.assertIn(result.loc[0, "issue_type_id"], ISSUE_TYPES)

    def test_allowed_severity_and_actionable_values(self):
        frame = feedback_frame()
        result = ClassificationService(MODEL_PATH).predict(frame)
        self.assertIn(result.loc[0, "severity"], SEVERITIES)
        self.assertIn(result.loc[0, "actionable"], [0, 1])

    def test_policy_severity_floors(self):
        floor_by_issue = {
            "IT04": "high", "IT06": "high", "IT08": "high", "IT10": "high",
            "IT16": "high", "IT17": "high", "IT18": "high", "IT21": "high",
            "IT22": "medium", "IT23": "high", "IT24": "high", "IT25": "medium",
            "IT26": "high", "IT27": "medium", "IT28": "high", "IT29": "high",
        }
        frame = pd.DataFrame([
            {"feedback_id": f"FB-{issue}", "text": "payment failed"}
            for issue in floor_by_issue
        ])
        raw = pd.DataFrame({
            "issue_type_id": list(floor_by_issue),
            "severity": ["low"] * len(floor_by_issue),
            "actionable": [1] * len(floor_by_issue),
        })
        final = postprocess_predictions(frame, raw)
        self.assertEqual(final["severity"].tolist(), list(floor_by_issue.values()))

    def test_nonissues_not_actionable(self):
        frame = pd.DataFrame([{"feedback_id": "A", "text": "great store"}])
        raw = pd.DataFrame({
            "issue_type_id": ["NI01"],
            "severity": ["critical"],
            "actionable": [1],
        })
        final = postprocess_predictions(frame, raw)
        self.assertEqual(final.loc[0, "actionable"], 0)
        self.assertEqual(final.loc[0, "severity"], "low")

    def test_specific_digital_issue_can_be_actionable_without_store(self):
        frame = pd.DataFrame([{"feedback_id": "A", "text": "Order payment failed"}])
        raw = pd.DataFrame({
            "issue_type_id": ["IT27"],
            "severity": ["medium"],
            "actionable": [1],
        })
        final = postprocess_predictions(frame, raw)
        self.assertEqual(final.loc[0, "actionable"], 1)

    def test_critical_requires_evidence(self):
        frame = pd.DataFrame([
            {"feedback_id": "A", "text": "A freezer problem"},
            {"feedback_id": "B", "text": "Customer hospitalized after allergic reaction"},
        ])
        raw = pd.DataFrame({
            "issue_type_id": ["IT10", "IT18"],
            "severity": ["critical", "critical"],
            "actionable": [1, 1],
        })
        final = postprocess_predictions(frame, raw)
        self.assertEqual(final["severity"].tolist(), ["high", "critical"])

    def test_duplicate_feedback_ids_rejected(self):
        frame = pd.concat([feedback_frame(), feedback_frame()], ignore_index=True)
        with self.assertRaises(ValueError):
            validate_feedback(frame)

    def test_all_rows_and_stable_columns(self):
        feedback = pd.read_csv(FEEDBACK_PATH, dtype={"store_id": str})
        result = ClassificationService(MODEL_PATH).predict(feedback)
        self.assertEqual(len(result), len(feedback))
        self.assertEqual(
            list(result.columns),
            ["feedback_id", "issue_type_id", "severity", "actionable"],
        )
        self.assertEqual(result["feedback_id"].tolist(), feedback["feedback_id"].astype(str).tolist())
        self.assertEqual(set(ClassificationService(MODEL_PATH).issue_model.classes_), set(ISSUE_TYPES))
        repeat = ClassificationService(MODEL_PATH).predict(feedback)
        pd.testing.assert_frame_equal(result, repeat)

    def test_saved_model_loading(self):
        self.assertTrue(MODEL_PATH.exists())
        service = ClassificationService(MODEL_PATH)
        self.assertIsNotNone(service.issue_model)

    def test_submission_schema_and_row_count(self):
        submission = pd.read_csv(PREDICTION_PATH)
        feedback = pd.read_csv(FEEDBACK_PATH)
        self.assertEqual(len(submission), len(feedback))
        self.assertEqual(
            list(submission.columns),
            ["feedback_id", "issue_type_id", "severity", "actionable"],
        )
        self.assertFalse(submission["feedback_id"].duplicated().any())


if __name__ == "__main__":
    unittest.main()
