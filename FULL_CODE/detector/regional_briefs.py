from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[2]

feedback = pd.read_csv(ROOT / "data" / "feedback.csv", dtype={"store_id": str})
stores = pd.read_csv(ROOT / "data" / "store_master.csv", dtype={"store_id": str})
taxonomy = pd.read_csv(ROOT / "data" / "issue_taxonomy.csv", dtype=str).set_index("issue_type_id")
predictions = pd.read_csv(ROOT / "submission" / "R5_predictions.csv", dtype=str)

feedback["created_at"] = pd.to_datetime(feedback["created_at"])
feedback = feedback.merge(predictions, on="feedback_id", how="left")
feedback = feedback.merge(stores[["store_id", "store_name", "region"]], on="store_id", how="left")
feedback["week"] = feedback["created_at"].dt.to_period("W-SUN").dt.start_time

issues = feedback[feedback["issue_type_id"].str.startswith("IT", na=False)].copy()
week_ends = sorted(issues["week"].unique())
if len(week_ends) < 2:
    raise RuntimeError("At least two feedback weeks are required")
current_week, previous_week = week_ends[-1], week_ends[-2]

out_dir = ROOT / "submission" / "regional_briefs"
out_dir.mkdir(parents=True, exist_ok=True)

for region in sorted(stores["region"].dropna().unique()):
    regional = issues[issues["region"] == region]
    current = regional[regional["week"] == current_week]
    previous = regional[regional["week"] == previous_week]

    current_counts = current.groupby("issue_type_id").size()
    previous_counts = previous.groupby("issue_type_id").size()
    top_ids = current_counts.sort_values(ascending=False).head(5).index

    lines = [
        f"# {region} Regional Voice-of-Store Brief",
        f"Week of {pd.Timestamp(current_week).date()}",
        "",
        "| Rank | Issue | Owner | Severity | Count | Trend | Affected stores |",
        "|---:|---|---|---|---:|---|---|",
    ]

    for rank, issue_id in enumerate(top_ids, 1):
        count = int(current_counts.get(issue_id, 0))
        prior = int(previous_counts.get(issue_id, 0))
        if count > prior:
            trend = "UP"
        elif count < prior:
            trend = "DOWN"
        else:
            trend = "FLAT"

        subset = current[current["issue_type_id"] == issue_id]
        affected = "; ".join(sorted(subset["store_name"].dropna().unique()))
        owner = taxonomy.loc[issue_id, "owner_function"]
        severity = subset["severity"].dropna().mode()
        severity_text = severity.iloc[0] if len(severity) else taxonomy.loc[issue_id, "policy_severity_floor"]
        lines.append(f"| {rank} | {taxonomy.loc[issue_id, 'issue_type']} | {owner} | {severity_text} | {count} | {trend} | {affected} |")

    lines += ["", "## Evidence samples", ""]
    for issue_id in top_ids:
        subset = current[current["issue_type_id"] == issue_id].sort_values("created_at")
        lines.append(f"### {taxonomy.loc[issue_id, 'issue_type']}")
        for _, row in subset.head(2).iterrows():
            quote = " ".join(str(row["text"]).split())
            lines.append(f'- {quote} ({row["feedback_id"]}, {row["store_name"]})')

    lines += [
        "",
        "## Routing rule",
        "- Critical or high severity: immediate escalation to the named owner.",
        "- Medium severity: owner review in the current operating cycle.",
        "- Low severity: monitor unless volume rises or it appears in an emerging-store flag.",
    ]

    (out_dir / f"{region.lower()}_brief.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

print(f"Wrote {len(stores['region'].unique())} regional briefs to {out_dir}")
