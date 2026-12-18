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

## Team Contributions

- Dashboard, UI/UX and integration
- Backend development
- Classifier development
- Emerging issue detection
- Submission generation and regional reporting

## Project Structure

```text
FULL_CODE/
├── backend/       FastAPI application and API routes
├── classifier/    Training and feedback classification code
├── dashboard/     React and Vite dashboard
└── detector/      Detector, scorer, exploration, trend, and regional brief scripts

submission/
├── R5_predictions.csv
├── R5_emerging_flags.csv
├── detector_cmd.txt
└── regional_briefs/
```

## Dataset

Place the original hackathon dataset in the project `data/` directory. The public repository ignores `data/`, downloaded models, virtual environments, and local evaluation output.

## Setup

Python 3.9+ is required. Install the Python dependencies listed in `FULL_CODE/classifier/requirements.txt` and `FULL_CODE/backend/requirements.txt`.

```powershell
python -m pip install -r FULL_CODE/classifier/requirements.txt
python -m pip install -r FULL_CODE/backend/requirements.txt
```

Start the dashboard from `FULL_CODE/dashboard/`:

```powershell
cd FULL_CODE/dashboard
npm install
npm run dev
```

## R5 Submission Commands

Generate all submission files:

```powershell
python FULL_CODE/detector/baseline.py
```

Generate the one-page regional briefs:

```powershell
python FULL_CODE/detector/regional_briefs.py
```

Run the public official scorer:

```powershell
python FULL_CODE/detector/evaluate.py --submission submission/R5_predictions.csv --truth data/feedback_labels_train.csv --feedback data/feedback.csv --stores data/store_master.csv --out score.json
```

Run the causal detector rerun:

```powershell
python FULL_CODE/detector/baseline.py --feedback data/feedback.csv --as-of 2026-05-04 --out rerun_check.csv
```

The rerun uses feedback only through the Sunday of the requested week.

## Detector Folder

`FULL_CODE/detector/` contains:

- `baseline.py`: baseline classifier and emerging-issue detector
- `evaluate.py`: official public scorer
- `explore_data.py`: feedback dataset overview
- `feedback_explored.csv`: exploration output
- `regional_briefs.py`: regional brief generator
- `store_analysis.py` and `store_analysis.csv`: store-level feedback analysis
- `weekly_trend_analysis.py` and `weekly_trends.csv`: weekly store trend analysis

## Project Status

The dashboard, backend, classifier, detector, regional briefs, and submission outputs are implemented. Data and generated local artifacts follow the repository `.gitignore` rules.

<!-- Documentation formatting update -->
