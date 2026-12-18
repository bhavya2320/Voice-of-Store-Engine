
import pandas as pd
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

# Load data
feedback = pd.read_csv(Path(__file__).resolve().parent / "feedback_explored.csv")
stores = pd.read_csv(ROOT / "data" / "store_master.csv")
calendar = pd.read_csv(ROOT / "data" / "week_calendar.csv")

# Convert dates
feedback["week"] = pd.to_datetime(feedback["week"])
calendar["week_start"] = pd.to_datetime(calendar["week_start"])

# Count feedback per store per week
weekly = (
    feedback.dropna(subset=["store_id", "week"])
    .groupby(["store_id", "week"])
    .agg(
        weekly_feedback_count=("feedback_id", "count"),
        average_rating=("rating", "mean")
    )
    .reset_index()
)

# Create every possible store-week combination
all_combinations = (
    stores[["store_id"]]
    .assign(key=1)
    .merge(
        calendar[["week_start", "week_index"]],
        how="cross"
    )
    .drop(columns="key", errors="ignore")
)

# Join actual feedback counts
all_combinations = all_combinations.merge(
    weekly,
    left_on=["store_id", "week_start"],
    right_on=["store_id", "week"],
    how="left"
)

# Missing feedback means zero feedback
all_combinations["weekly_feedback_count"] = (
    all_combinations["weekly_feedback_count"].fillna(0)
)

# Attach store information
all_combinations = all_combinations.merge(
    stores,
    on="store_id",
    how="left",
    suffixes=("", "_store")
)

# Calculate feedback rate
all_combinations["feedback_per_1000_visitors"] = (
    all_combinations["weekly_feedback_count"]
    / all_combinations["avg_weekly_footfall"]
    * 1000
)

# Calculate previous week's feedback rate for each store
all_combinations = all_combinations.sort_values(
    ["store_id", "week_index"]
)

all_combinations["previous_week_rate"] = (
    all_combinations.groupby("store_id")[
        "feedback_per_1000_visitors"
    ].shift(1)
)

# Calculate week-on-week change
all_combinations["rate_change"] = (
    all_combinations["feedback_per_1000_visitors"]
    - all_combinations["previous_week_rate"]
)

# Save
output = Path(__file__).resolve().parent / "weekly_trends.csv"
all_combinations.to_csv(output, index=False)

print("\nCOMPLETE WEEKLY ANALYSIS FINISHED!")
print("Total store-week combinations:", len(all_combinations))
print(
    "Missing feedback weeks:",
    (all_combinations["weekly_feedback_count"] == 0).sum()
)

print("\nSample:")
print(
    all_combinations[
        [
            "store_id",
            "week_index",
            "weekly_feedback_count",
            "feedback_per_1000_visitors",
            "previous_week_rate",
            "rate_change"
        ]
    ].head(10).to_string(index=False)
)

print("\nSaved:", output)
