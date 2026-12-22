# Stage 2.5 — ML Feature Correction, Retraining and Evaluation

Date: 2026-11-28  
Scope: ML feature correction only. No extension files were modified. No Stage 3 work was started.

## 1. Original defect

The read-only investigation established that root URLs with and without a trailing slash reached the model as different feature vectors:

| URL | Old `url_length` | Old `path_length` | Old prediction |
|---|---:|---:|---|
| `https://example.com` | 19 | 0 | legitimate |
| `https://example.com/` | 20 | 1 | phishing |

The difference was not only `path_length`. `url_length` also changed by one character. The Stage 2 extension normalizes bare domains using JavaScript `URL` semantics, which adds a trailing slash to root URLs, so legitimate domains such as `example.com`, `www.google.com`, `www.wikipedia.org`, and `www.microsoft.com` were presented to the model in the phishing-associated form.

Root cause: the original `path_length = len(parsed.path)` treated a semantically empty root slash as one meaningful path character. The pinned model had a standardized `path_length` coefficient of approximately `70.05`. In the local UCI PhiUSIIL archive, HTTPS rows with raw `path_length = 1` numbered 26,933 and were all phishing-labeled, so the model learned a spurious root-slash correlation.

Label mapping was verified as correct and was not changed:

- Original UCI: `0 = phishing`, `1 = legitimate`.
- Model target: `0 = legitimate`, `1 = phishing`.
- Application: class `1` maps to `is_phishing = True`.

## 2. Corrected feature definition

The ten-feature schema was preserved:

```text
url_length, hostname_length, path_length, dot_count, hyphen_count,
at_symbol_count, digit_count, uses_https, uses_ip_address,
suspicious_keyword_count
```

Corrections in `detection/url_analyzer.py`:

1. After scheme/default-scheme validation, if `urlsplit(url).path == "/"`, the root slash is removed with `urlunsplit()` before any feature is computed.
2. `_meaningful_path_length()` maps `""` and `"/"` to `0`; non-root paths keep their real length.
3. `normalized_url` is now the canonical URL without the empty root slash.

This preserves non-root paths, query strings, fragments, ports, credentials, IP detection, hostname-derived features, and dangerous-scheme rejection.

Examples after correction:

| Input | Canonical `normalized_url` | `path_length` |
|---|---|---:|
| `https://example.com` | `https://example.com` | 0 |
| `https://example.com/` | `https://example.com` | 0 |
| `https://example.com/login` | `https://example.com/login` | 6 |
| `https://example.com/login/` | `https://example.com/login/` | 7 |
| `https://example.com/?q=12345` | `https://example.com?q=12345` | 0 |

Query strings remain represented through `url_length` and `digit_count`; for the query example, `digit_count = 5`.

Training, evaluation, API inference, and tests all use the same `analyze_url()` implementation. The training provenance records `canonicalize_root_slash: true` and `root_path_length: 0`.

## 3. Dataset, artifact and training configuration

Pinned values verified before training:

```text
Dataset: datasets/raw/phiusiil_phishing_url_dataset.zip
SHA-256: 0A639FD03AEA6308C5B1C10C92AA23C2CE1505447A9137271865CD0BADC9A59A

Original production artifact: models/phishing_url_model.joblib
SHA-256: 80B646B4AE1B90EE2A80D0214D2A175A05B0E75562FF1FD85D26AE32CD4FEE3E
```

Training command:

```powershell
$env:PYTHONDONTWRITEBYTECODE='1'
.\.venv\Scripts\python.exe -m models.train_model --confirm-approved-dataset
```

Training configuration:

- Run ID: `f460ed90-86d6-4c87-a60a-107f3bcf7ecb`
- Candidate artifact: `models/training_runs/f460ed90-86d6-4c87-a60a-107f3bcf7ecb/phishing_url_model.joblib`
- Candidate SHA-256: `F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371`
- Promoted artifact SHA-256: `F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371`
- Original artifact backup: `models/phishing_url_model.original.joblib`
- Backup SHA-256: `80B646B4AE1B90EE2A80D0214D2A175A05B0E75562FF1FD85D26AE32CD4FEE3E`
- Split: `StratifiedGroupKFold`, 5 splits, fold 0, `shuffle=True`, `random_state=42`, grouped by `Domain`
- Train rows/domains: 188,296 / 176,072
- Test rows/domains: 47,074 / 44,014
- Train classes: 107,880 legitimate, 80,416 phishing
- Test classes: 26,970 legitimate, 20,104 phishing
- URL/domain overlap: 0 / 0
- Pipeline: `StandardScaler` → `LogisticRegression`
- Logistic regression: `class_weight="balanced"`, `max_iter=1000`, `random_state=42`
- Environment (from provenance): Python 3.13.9, joblib 1.6.0, numpy 2.5.5, pandas 3.1.1, scikit-learn 1.9.1
- Timestamps are computer-clock observations with `trust_status = observed_unattested`.

## 4. Before/after evaluation metrics

All figures are grouped-holdout metrics for fold 0. They are not an independent external evaluation and not a temporal evaluation.

### Original artifact, original features

| Metric | Value |
|---|---:|
| Accuracy | 0.994061 |
| Precision (phishing) | 0.998438 |
| Recall (phishing) | 0.985724 |
| F1 (phishing) | 0.992040 |
| Confusion matrix `[[TN, FP], [FN, TP]]` | `[[26939, 31], [287, 19817]]` |
| False positives | 31 |
| False negatives | 287 |

### Candidate/promoted artifact, corrected features

| Metric | Value |
|---|---:|
| Accuracy | 0.951672 |
| Precision (phishing) | 0.972341 |
| Recall (phishing) | 0.912803 |
| F1 (phishing) | 0.941632 |
| Confusion matrix | `[[26448, 522], [1753, 18351]]` |
| False positives | 522 |
| False negatives | 1,753 |

Per-class candidate performance:

| Class | Precision | Recall | F1 | Support |
|---|---:|---:|---:|---:|
| Legitimate (0) | 0.937839 | 0.980645 | 0.958765 | 26,970 |
| Phishing (1) | 0.972341 | 0.912803 | 0.941632 | 20,104 |

### Investigation of the decline

The candidate's stored holdout metrics are materially lower than the original's. This was not hidden. The decline is explained by the removal of a spurious feature:

- In the held-out fold, 6,582 rows had an original raw root slash path, and all 6,582 were phishing-labeled.
- After canonicalization, 41,552 test rows have `path_length = 0`: 26,970 legitimate and 14,582 phishing.
- The old model therefore loses its strongest shortcut for those phishing rows.

Diagnostic only: applying the original artifact to corrected features produced precision `0.998190`, recall `0.850279`, F1 `0.918316`, `[[26939, 31], [3010, 17094]]`, i.e. 3,010 false negatives. The candidate improves on the stale original model under the corrected feature distribution, but the honest comparison against the original's own stored metrics remains a decline.

The standardized `path_length` coefficient fell from approximately `70.05` to `16.45`; the remaining coefficient reflects non-root path length, which is still informative. No threshold was changed.

## 5. Required URL regression evaluation

No website was visited. All evaluations were local and in-memory.

| Original URL | Canonical URL | Host | Feature vector | Class | Label | P(legitimate) | P(phishing) | Decision |
|---|---|---|---|---:|---|---:|---:|---:|
| `https://example.com` | `https://example.com` | `example.com` | `[19,11,0,1,0,0,0,1,0,0]` | 0 | legitimate | 0.944893 | 0.055107 | -2.841791 |
| `https://example.com/` | `https://example.com` | `example.com` | `[19,11,0,1,0,0,0,1,0,0]` | 0 | legitimate | 0.944893 | 0.055107 | -2.841791 |
| `https://www.google.com` | `https://www.google.com` | `www.google.com` | `[22,14,0,2,0,0,0,1,0,0]` | 0 | legitimate | 0.976751 | 0.023249 | -3.737955 |
| `https://www.google.com/` | `https://www.google.com` | `www.google.com` | `[22,14,0,2,0,0,0,1,0,0]` | 0 | legitimate | 0.976751 | 0.023249 | -3.737955 |
| `https://www.wikipedia.org` | `https://www.wikipedia.org` | `www.wikipedia.org` | `[25,17,0,2,0,0,0,1,0,0]` | 0 | legitimate | 0.961544 | 0.038456 | -3.219019 |
| `https://www.wikipedia.org/` | `https://www.wikipedia.org` | `www.wikipedia.org` | `[25,17,0,2,0,0,0,1,0,0]` | 0 | legitimate | 0.961544 | 0.038456 | -3.219019 |
| `https://www.microsoft.com` | `https://www.microsoft.com` | `www.microsoft.com` | `[25,17,0,2,0,0,0,1,0,0]` | 0 | legitimate | 0.961544 | 0.038456 | -3.219019 |
| `https://www.microsoft.com/` | `https://www.microsoft.com` | `www.microsoft.com` | `[25,17,0,2,0,0,0,1,0,0]` | 0 | legitimate | 0.961544 | 0.038456 | -3.219019 |

Each pair has identical feature vectors and predictions. These domains are regression probes, not a labelled independent evaluation dataset.

## 6. Tests and endpoint verification

Targeted suites:

| Suite | Result |
|---|---|
| `tests.test_root_path_features` | 8 passed |
| `tests.test_model_utils` | 4 passed |
| `tests.test_predict_model` | 6 passed |
| `tests.test_url_analyzer` | 13 passed |
| `tests.test_evidence_fusion` | 112 passed |
| `tests.test_routes` | 31 passed |

Complete suite:

```text
python -m unittest discover -v
Ran 407 tests
OK (skipped=2)
```

Baseline was 399 tests, OK (skipped=2). The count increased by 8 because of the new `tests/test_root_path_features.py`; the two skips remain the pre-existing Windows symlink-privilege skips. The pinned model-hash test was renamed from `test_original_model_hash_remains_unchanged` to `test_promoted_model_hash_remains_unchanged` and updated to the promoted artifact hash; the original hash is preserved in a comment and in this report. No assertion was weakened.

Extension verification (read-only):

- `extension/shared/protocol.js` still defines `LITE_ENDPOINT_PATH = '/api/analyze/lite'`.
- `extension/tests/api-client.test.mjs` still verifies `POST http://127.0.0.1:5000/api/analyze/lite` and `http://localhost:5000/api/analyze/lite`.
- Node test run: 15 pass, 0 fail, 0 skipped.
- No extension file was modified.

In-memory `/api/analyze/lite` reproduction for both slash variants now returns `prediction.status = available`, `label = legitimate`, `is_phishing = false`, `risk_score = 0`, no contributing indicators, and `ml_predicts_legitimate` as a negative indicator. The verdict remains `inconclusive` because evidence sufficiency is still `limited`; this stage did not change fusion logic.

## 7. Promotion decision

The candidate was promoted because all required promotion checks passed:

- All regression tests passed.
- Feature schema, order, dimension, and types matched model metadata.
- Label mapping remained `0 = legitimate`, `1 = phishing`.
- Grouped evaluation completed with zero URL/domain overlap.
- Legitimate and phishing performance were both reported.
- The original artifact was backed up and remains recoverable.

The grouped-holdout metric decline was investigated and reported above. Promotion resolves the confirmed root-URL defect without changing extension code, fusion thresholds, label mapping, or the API contract. It is not evidence of universal phishing detection or perfect accuracy.

## 8. Limitations and remaining research questions

- No independent external evaluation or temporal split was run; all metrics are a single grouped holdout fold.
- The four probed domains are not labelled ground truth in the local dataset.
- Removing the root-slash shortcut increased false negatives substantially within the source dataset. Richer semantic features are needed to recover phishing detection without restoring the defect.
- Query strings are only represented indirectly through length and digit count; explicit query features may be more defensible.
- Multi-fold grouped evaluation should be run before treating the candidate metrics as stable.
- Calibration of `predict_proba()` was not assessed.
- The heuristic `risk_score` remains a signal-weight sum, not a probability, and no confidence field was added.
- Provenance timestamps are unattested computer-clock observations.

Stopping after Stage 2.5. Stage 3 was not started.
