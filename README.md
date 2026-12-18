# Voice of Store Engine

An AI-powered retail intelligence platform that transforms customer and employee feedback into actionable store-level insights.

## Problem Statement

**R5 – Turning Store Chatter Into Action: The Voice-of-Store Engine**

Developed for ZENITH'26.

## Project Overview

The platform is designed to process feedback from multiple channels, identify recurring issues, classify feedback, detect emerging store-level incidents, and help retail teams take informed action.

## Core Modules

- **Dashboard:** Overview, feedback exploration, regional intelligence, emerging issues and department action centre.
- **Backend:** FastAPI-based data APIs and integration.
- **Classifier:** Feedback issue classification, severity prediction and actionability prediction.
- **Emerging Issue Detector:** Detection of unusual store-level issue patterns.

## Technology Stack

- React
- Vite
- Tailwind CSS
- Python
- FastAPI
- Pandas
- SQLite

## Project Structure

```text
VOICE-OF-STORE/
├── FULL_CODE/
│   ├── backend/
│   ├── classifier/
│   ├── dashboard/
│   └── detector/
├── submission/
├── .gitignore
└── README.md
```

## Team Contributions

- Dashboard, UI/UX and integration
- Classifier development
- Emerging issue detection

## Dataset

The original hackathon dataset is maintained separately and is not included in this public repository.

## Project Status

Under development for ZENITH'26.

## R5 Submission Setup

Requires Python 3.9+ with `pandas`, `numpy`, and `scikit-learn` available. Place the original challenge data under `data/`.

Generate the complete submission:

```powershell
python baseline/baseline.py
```

Generate the regional briefs:

```powershell
python FULL_CODE/detector/regional_briefs.py
```

Run the official scorer:

```powershell
python FULL_CODE/detector/evaluate.py --submission submission/R5_predictions.csv --truth data/feedback_labels_train.csv --feedback data/feedback.csv --stores data/store_master.csv --out score.json
```

Run the causal detector rerun:

```powershell
python FULL_CODE/detector/baseline.py --feedback data/feedback.csv --as-of 2026-05-04 --out rerun_check.csv
```

Submission outputs are written to `submission/`, including predictions, emerging flags, detector command, and regional briefs.