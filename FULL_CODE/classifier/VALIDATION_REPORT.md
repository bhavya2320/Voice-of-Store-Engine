# R5 Classification Validation Report

## Validation methodology

A fixed outer holdout uses the first fold of `StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=42)`, grouping normalized text after removing symbols. A char TF-IDF similarity screen is then fitted on provisional training text only; validation rows with cosine similarity >= 0.95 to training are transferred into training, repeating until none remain. Hyperparameters are selected only within the outer training portion using a second grouped split. All final reported metrics are computed once on the outer holdout.
Severity and actionable models use issue categories predicted out-of-fold on their training rows; held-out rows use issue predictions from a model trained only on the corresponding training partition.

## Split audit

- Labelled rows: **3000**
- Outer training rows: **2406**
- Outer validation rows: **594**
- Training/validation feedback ID overlap: **0**
- Exact normalized text overlap: **0**
- Validation rows with train-text char cosine similarity >= 0.95: **0**
- Issue categories represented across labels: **33 / 33**

## Metrics

- Issue type macro-F1: **0.898449**
- Severity weighted-F1: **0.723794**
- Actionable F1: **0.919946**
- Official-style combined classification score: **0.860160**

## Configuration experiments

Issue candidates (inner-selection macro-F1):
- {'feature': 'word', 'C': 0.5, 'class_weight': 'none', 'macro_f1': 0.8462669637534822}
- {'feature': 'word', 'C': 0.5, 'class_weight': 'balanced', 'macro_f1': 0.8637064621410774}
- {'feature': 'word', 'C': 1.0, 'class_weight': 'none', 'macro_f1': 0.8499052343460011}
- {'feature': 'word', 'C': 1.0, 'class_weight': 'balanced', 'macro_f1': 0.8667001986279125}
- {'feature': 'word', 'C': 2.0, 'class_weight': 'none', 'macro_f1': 0.8670375223818861}
- {'feature': 'word', 'C': 2.0, 'class_weight': 'balanced', 'macro_f1': 0.8656650111274292}
- {'feature': 'word', 'C': 4.0, 'class_weight': 'none', 'macro_f1': 0.8661294221914894}
- {'feature': 'word', 'C': 4.0, 'class_weight': 'balanced', 'macro_f1': 0.8646599134123021}
- {'feature': 'char', 'C': 0.5, 'class_weight': 'none', 'macro_f1': 0.8729003288761931}
- {'feature': 'char', 'C': 0.5, 'class_weight': 'balanced', 'macro_f1': 0.8772571304525719}
- {'feature': 'char', 'C': 1.0, 'class_weight': 'none', 'macro_f1': 0.8877754478626658}
- {'feature': 'char', 'C': 1.0, 'class_weight': 'balanced', 'macro_f1': 0.8837389590980927}
- {'feature': 'char', 'C': 2.0, 'class_weight': 'none', 'macro_f1': 0.8891733237562212}
- {'feature': 'char', 'C': 2.0, 'class_weight': 'balanced', 'macro_f1': 0.8870294666889589}
- {'feature': 'char', 'C': 4.0, 'class_weight': 'none', 'macro_f1': 0.8920544435796341}
- {'feature': 'char', 'C': 4.0, 'class_weight': 'balanced', 'macro_f1': 0.8885591894672124}
- {'feature': 'hybrid', 'C': 0.5, 'class_weight': 'none', 'macro_f1': 0.879655917550765}
- {'feature': 'hybrid', 'C': 0.5, 'class_weight': 'balanced', 'macro_f1': 0.874371102413799}
- {'feature': 'hybrid', 'C': 1.0, 'class_weight': 'none', 'macro_f1': 0.8819433937390238}
- {'feature': 'hybrid', 'C': 1.0, 'class_weight': 'balanced', 'macro_f1': 0.8742014725628684}
- {'feature': 'hybrid', 'C': 2.0, 'class_weight': 'none', 'macro_f1': 0.8908238118934878}
- {'feature': 'hybrid', 'C': 2.0, 'class_weight': 'balanced', 'macro_f1': 0.8897486714540372}
- {'feature': 'hybrid', 'C': 4.0, 'class_weight': 'none', 'macro_f1': 0.8891498472730364}
- {'feature': 'hybrid', 'C': 4.0, 'class_weight': 'balanced', 'macro_f1': 0.8867021427705373}

Severity candidates (weighted-F1, C):
- {'C': 0.5, 'class_weight': 'none', 'weighted_f1': 0.6947330273409604}
- {'C': 0.5, 'class_weight': 'balanced', 'weighted_f1': 0.7051748868494272}
- {'C': 1.0, 'class_weight': 'none', 'weighted_f1': 0.7040164388208888}
- {'C': 1.0, 'class_weight': 'balanced', 'weighted_f1': 0.7070760401510028}
- {'C': 2.0, 'class_weight': 'none', 'weighted_f1': 0.704565385463086}
- {'C': 2.0, 'class_weight': 'balanced', 'weighted_f1': 0.705518819018297}
- {'C': 4.0, 'class_weight': 'none', 'weighted_f1': 0.7071804772486148}
- {'C': 4.0, 'class_weight': 'balanced', 'weighted_f1': 0.7033371946660509}

Actionable candidates (F1, C):
- {'C': 0.5, 'class_weight': 'none', 'issue_feature': False, 'f1': 0.9166666666666666}
- {'C': 0.5, 'class_weight': 'none', 'issue_feature': True, 'f1': 0.9045226130653267}
- {'C': 0.5, 'class_weight': 'balanced', 'issue_feature': False, 'f1': 0.8978102189781022}
- {'C': 0.5, 'class_weight': 'balanced', 'issue_feature': True, 'f1': 0.9008695652173913}
- {'C': 1.0, 'class_weight': 'none', 'issue_feature': False, 'f1': 0.9179755671902269}
- {'C': 1.0, 'class_weight': 'none', 'issue_feature': True, 'f1': 0.9112627986348123}
- {'C': 1.0, 'class_weight': 'balanced', 'issue_feature': False, 'f1': 0.9147005444646098}
- {'C': 1.0, 'class_weight': 'balanced', 'issue_feature': True, 'f1': 0.9036777583187391}
- {'C': 2.0, 'class_weight': 'none', 'issue_feature': False, 'f1': 0.9209138840070299}
- {'C': 2.0, 'class_weight': 'none', 'issue_feature': True, 'f1': 0.918825561312608}
- {'C': 2.0, 'class_weight': 'balanced', 'issue_feature': False, 'f1': 0.920863309352518}
- {'C': 2.0, 'class_weight': 'balanced', 'issue_feature': True, 'f1': 0.9141856392294221}
- {'C': 4.0, 'class_weight': 'none', 'issue_feature': False, 'f1': 0.925531914893617}
- {'C': 4.0, 'class_weight': 'none', 'issue_feature': True, 'f1': 0.9163763066202091}
- {'C': 4.0, 'class_weight': 'balanced', 'issue_feature': False, 'f1': 0.927797833935018}
- {'C': 4.0, 'class_weight': 'balanced', 'issue_feature': True, 'f1': 0.9173989455184535}

## Per-issue performance

| issue_type_id | precision | recall | f1 | support |
|---|---|---|---|---|
| IT01 | 0.916667 | 0.916667 | 0.916667 | 24 |
| IT02 | 0.857143 | 0.923077 | 0.888889 | 13 |
| IT03 | 0.875 | 1.0 | 0.933333 | 21 |
| IT04 | 1.0 | 0.625 | 0.769231 | 8 |
| IT05 | 1.0 | 1.0 | 1.0 | 12 |
| IT06 | 0.875 | 0.636364 | 0.736842 | 11 |
| IT07 | 0.923077 | 0.857143 | 0.888889 | 14 |
| IT08 | 1.0 | 0.727273 | 0.842105 | 11 |
| IT09 | 0.888889 | 0.888889 | 0.888889 | 9 |
| IT10 | 1.0 | 0.777778 | 0.875 | 9 |
| IT11 | 0.947368 | 0.947368 | 0.947368 | 19 |
| IT12 | 0.9 | 0.818182 | 0.857143 | 11 |
| IT13 | 0.923077 | 1.0 | 0.96 | 12 |
| IT14 | 0.931034 | 1.0 | 0.964286 | 27 |
| IT15 | 0.913043 | 0.875 | 0.893617 | 24 |
| IT16 | 0.9375 | 1.0 | 0.967742 | 15 |
| IT17 | 0.818182 | 0.9 | 0.857143 | 10 |
| IT18 | 0.818182 | 1.0 | 0.9 | 9 |
| IT19 | 0.894737 | 0.944444 | 0.918919 | 18 |
| IT20 | 0.904762 | 0.904762 | 0.904762 | 21 |
| IT21 | 0.8 | 0.666667 | 0.727273 | 12 |
| IT22 | 0.866667 | 0.928571 | 0.896552 | 14 |
| IT23 | 0.891892 | 1.0 | 0.942857 | 33 |
| IT24 | 0.956522 | 0.846154 | 0.897959 | 26 |
| IT25 | 1.0 | 0.882353 | 0.9375 | 17 |
| IT26 | 0.956522 | 1.0 | 0.977778 | 22 |
| IT27 | 0.952381 | 0.952381 | 0.952381 | 21 |
| IT28 | 0.954545 | 1.0 | 0.976744 | 21 |
| IT29 | 0.9375 | 0.882353 | 0.909091 | 17 |
| IT30 | 0.894737 | 1.0 | 0.944444 | 17 |
| NI01 | 0.930233 | 0.952381 | 0.941176 | 42 |
| NI02 | 0.847826 | 0.975 | 0.906977 | 40 |
| NI03 | 1.0 | 0.571429 | 0.727273 | 14 |

## Per-severity performance

| severity | precision | recall | f1 | support |
|---|---|---|---|---|
| low | 0.939163 | 0.753049 | 0.835871 | 328 |
| medium | 0.743119 | 0.532895 | 0.62069 | 152 |
| high | 0.41629 | 0.867925 | 0.562691 | 106 |
| critical | 1.0 | 0.125 | 0.222222 | 8 |

## Per-actionable performance

| actionable | precision | recall | f1 | support |
|---|---|---|---|---|
| 0 | 0.875 | 0.863436 | 0.86918 | 227 |
| 1 | 0.916216 | 0.923706 | 0.919946 | 367 |

## Confusion matrix

Issue rows are true labels and columns are predicted labels:

| | IT01 | IT02 | IT03 | IT04 | IT05 | IT06 | IT07 | IT08 | IT09 | IT10 | IT11 | IT12 | IT13 | IT14 | IT15 | IT16 | IT17 | IT18 | IT19 | IT20 | IT21 | IT22 | IT23 | IT24 | IT25 | IT26 | IT27 | IT28 | IT29 | IT30 | NI01 | NI02 | NI03 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| IT01 | 22 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| IT02 | 0 | 12 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| IT03 | 0 | 0 | 21 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| IT04 | 1 | 1 | 1 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| IT05 | 0 | 0 | 0 | 0 | 12 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| IT06 | 0 | 0 | 0 | 0 | 0 | 7 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 1 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 |
| IT07 | 0 | 0 | 0 | 0 | 0 | 0 | 12 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| IT08 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 8 | 1 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 |
| IT09 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 8 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| IT10 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 7 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| IT11 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 18 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| IT12 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 9 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| IT13 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 12 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| IT14 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| IT15 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 21 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 |
| IT16 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 15 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| IT17 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 9 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| IT18 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 9 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| IT19 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 17 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| IT20 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 19 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| IT21 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 1 | 0 | 0 | 8 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| IT22 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 13 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 |
| IT23 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 33 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| IT24 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 22 | 0 | 1 | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| IT25 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 15 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| IT26 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 22 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| IT27 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 20 | 0 | 0 | 0 | 0 | 0 | 0 |
| IT28 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 21 | 0 | 0 | 0 | 0 | 0 |
| IT29 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 15 | 0 | 0 | 0 | 0 |
| IT30 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 17 | 0 | 0 | 0 |
| NI01 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 40 | 0 | 0 |
| NI02 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 39 | 0 |
| NI03 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 6 | 8 |

## Scope

These metrics are from a grouped held-out validation partition that was excluded from model fitting and hyperparameter selection. They are not hidden-test performance. The separate official evaluator run uses a final model fitted on all 3,000 public labels and is therefore in-sample.
