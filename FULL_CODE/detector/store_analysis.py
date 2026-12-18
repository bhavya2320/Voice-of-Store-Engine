
import pandas as pd
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

feedback = pd.read_csv(ROOT / "data" / "feedback.csv")
stores = pd.read_csv(ROOT / "data" / "store_master.csv")

# Count feedback records for each store
store_counts = (
    feedback.groupby("store_id")
    .size()
    .reset_index(name="feedback_count")
)

# Add store information
result = store_counts.merge(stores, on="store_id", how="left")

# Calculate feedback volume per 1,000 weekly visitors
result["feedback_per_1000_visitors"] = (
    result["feedback_count"] /
    (result["avg_weekly_footfall"] * 26)
) * 1000

# Sort stores by feedback rate
result = result.sort_values(
    "feedback_per_1000_visitors",
    ascending=False
)

print("\n===== TOP 15 STORES BY FEEDBACK RATE =====")
print(
    result[
        ["store_id", "region", "feedback_count",
         "avg_weekly_footfall", "feedback_per_1000_visitors"]
    ].head(15).to_string(index=False)
)

print("\n===== MISSING STORE IDs =====")
print(feedback["store_id"].isna().sum())

# Save results
result.to_csv(
    Path(__file__).resolve().parent / "store_analysis.csv",
    index=False
)

print("\nStore analysis completed!")
