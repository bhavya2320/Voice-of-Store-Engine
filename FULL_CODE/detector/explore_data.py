
import pandas as pd
from pathlib import Path

# Find the main project folder
ROOT = Path(__file__).resolve().parents[2]

# Load the feedback dataset
feedback_path = ROOT / "data" / "feedback.csv"
df = pd.read_csv(feedback_path)

print("\n========== DATASET OVERVIEW ==========")

# 1. Number of feedback records
print("\nTotal feedback records:", len(df))

# 2. Column names
print("\nColumns:")
print(df.columns.tolist())

# 3. Missing values
print("\nMissing values:")
print(df.isnull().sum())

# 4. Feedback by channel
print("\nFeedback by channel:")
print(df["channel"].value_counts())

# 5. Feedback by store
print("\nTop 10 stores by feedback volume:")
print(df["store_id"].value_counts().head(10))

# 6. Convert dates
df["created_at"] = pd.to_datetime(df["created_at"])

# 7. Feedback by week
df["week"] = df["created_at"].dt.to_period("W-SUN").dt.start_time

print("\nFeedback by week:")
print(df.groupby("week").size())

# 8. Save a copy with week information
output_path = Path(__file__).resolve().parent / "feedback_explored.csv"
df.to_csv(output_path, index=False)

print("\nExploration completed!")
print("Saved file:", output_path)
