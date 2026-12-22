# Experiment A — Current Status and Reproducible Pending Procedure

**Status: PENDING — NOT READY FOR EXECUTION; NO CANDIDATE RESULT EXISTS**  
**This session did not run Experiment A, fit any candidate model, retrain the production model, alter features, select thresholds, acquire data, or publish results.**

## 1. What Experiment A is

Experiment A is a proposed research study, **not an implemented production feature**, asking whether a frozen family of eight non-redundant hostname-structure features adds incremental out-of-fold phishing F1 beyond the corrected ten-feature `StandardScaler` → `LogisticRegression` baseline under identical `StratifiedGroupKFold` domain grouping, without leakage, root-path shortcut reintroduction, or false-positive regression.

Proposed candidate `F_A`, from `docs/stage_2_10_experiment_a_protocol.md`, is:

1. maximum hostname-label length;
2. label-length population standard deviation;
3. label-length range;
4. longest-label normalized position from right, mean over ties;
5. hostname digit ratio;
6. maximum per-label digit ratio;
7. hostname hyphen ratio;
8. maximum per-label hyphen ratio.

Raw label count is diagnostic/redundancy control only. Brand, TLD, PSL, IDN/Punycode, composite, and weighted features are outside the confirmatory arm. No candidate feature implementation or evaluation script is currently present. **Do not infer an expected gain.**

## 2. Precisely why it was previously NOT READY and remains pending

### Dataset availability vs. readiness

The approved local dataset **is available** at `datasets/raw/phiusiil_phishing_url_dataset.zip`, one CSV with 56 columns. Verified existing records in project documentation and read-only artifact checks state:

- source rows 235,795; exact-URL duplicates removed 425; retained 235,370;
- model targets after mapping 134,850 legitimate / 100,520 phishing; 220,086 distinct `Domain` groups;
- original source `0=phishing`, `1=legitimate`; model `0=legitimate`, `1=phishing`;
- no per-record timestamp column; no trusted forward-time model cutoff;
- only `URL`, `Domain`, `label` are currently used; other 53 columns not admitted;
- dataset SHA-256 `0A639FD03AEA6308C5B1C10C92AA23C2CE1505447A9137271865CD0BADC9A59A`, matched in current environment;
- no independently labelled external cohort is locally available; no external acquisition approval exists.

Thus **dataset availability is not the sole blocker**; protocol governance, parser freeze, leakage artifacts, implementation authorization, and absence of evaluation outputs block execution.

### Unresolved owner/supervisor gates

The latest project documents `docs/stage_2_14_owner_decision_template.md` and `docs/stage_2_15_supervisor_gate_1_decision_request.md` require dated written approval. Current blanks cannot be filled by this task. Required before execution:

1. **`δ_F1`**: numeric absolute phishing-F1 improvement at fixed threshold 0.5; workload/cost rationale; relation to observed validation variability and paired grouped bootstrap; model/dataset hashes; owner; timestamp; value fixed before candidate results; **or supervisor-approved research-only amendment**. Unset.
2. **False-positive budget**: primary FP metric; denominator; baseline; allowed increase/non-inferiority margin; operational justification; review capacity/cost; **unset**. Existing observed baseline FP `2,419/134,850 legitimate` is not a tolerance.
3. **Fold-consistency**: hard/descriptive/both; if hard count; `ΔF1 > 0` vs `ΔF1 >= δ_F1`; risk rationale; **unset**. `4/5` is a withdrawn proposal, not approval.
4. **Parser/canonicalization freeze**: parser version; normalization order; scheme-relative; trailing dot; malformed host; empty labels; IPv4/IPv6; Unicode/IDNA/Punycode; canonical key; missing value; root-path invariance; **not fully approved**.
5. **Leakage controls**: persisted fold IDs; exact URL/Domain/hostname/canonical/family overlap; stricter hostname sensitivity arm; baseline re-evaluated identically; bootstrap seed/resampling; multiplicity; no candidate-informed choices; **not satisfied**.
6. **Execution authorization**: explicit permission to implement separate experiment and create preregistration; no candidate result used to choose gates; **not granted in this task**.
7. **Independent evaluation for promotion/generalization**, if claimed; not blocker for a narrowly scoped in-dataset diagnostic, but still not present.

### Existing methodology and evaluation scripts

- `models/model_utils.py`: `prepare_dataset`, `domain_group_split`, `check_split_overlap`, `classification_metrics`, label mapping, deduplication, hash.
- `models/train_model.py`: production baseline training; **not to run**.
- `models/evaluate_model.py`: evaluates existing production artifact on matching UCI grouped fold; **not Experiment A**.
- `models/evaluate_external.py`: evaluation-only external runner; requires approved local CSV + source-specific label manifest + model cutoff + reference; synthetic tests only; **not run on external data**.
- `docs/stage_2_8_experiment_design.md`, `stage_2_9`, `stage_2_10`, `stage_2_11`, `stage_2_12`, `stage_2_13`, `stage_2_14`, `stage_2_15`: hypotheses, proposed features, metrics, gates, stoppage, decision template, supervisor request.
- **No Experiment A candidate feature extractor, candidate trainer, result JSON, confidence interval generator, or result table is present.** Protocol text is not result generation.

### No fabricated results

No accuracy, F1, precision/recall, `ΔF1`, false-positive change, calibration, significance, fold-consistency result, or independent validation is claimed for Experiment A. Existing baseline numbers in `docs/stage_2_6_model_robustness_evaluation.md` are a separate historical baseline, not evidence that hostname features improve anything.

## 3. Reproducible procedure for a future approved run

**Do not execute this section in current task or on missing approvals.** It is a checklist to make pending work reproducible later. Preserve production `models/phishing_url_model.joblib`, backup, dataset, thresholds, scoring/fusion, calibration, and source artifacts. Candidate fitting, if separately authorized, occurs only inside evaluation folds on copies/memory; production model is not overwritten.

### 3.1 Freeze and record

1. Obtain signed dated addendum for §2 gates, including numeric values before seeing candidate results.
2. Pin source revision/file hashes, Python + scikit-learn + NumPy + pandas versions, parser, `tldextract`/suffix snapshot if used, feature definitions/order, label mapping, threshold 0.5, model config, seeds, timestamps.
3. Record production model SHA-256 `F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371`, original backup `80B646...`, dataset `0A639...`, provenance; verify after run unchanged.
4. Record current `detection/url_analyzer.py` hash and note current validation-only change vs. original training provenance; no feature-extraction change.
5. Create experimental directory separate from production; no overwriting existing reports/artifacts; no network access unless separately approved.

### 3.2 Prepare data

Use existing `models.model_utils.prepare_dataset()` semantics: read local approved ZIP; validate required columns/labels; no missing URL/Domain/label; reject conflicting duplicate labels; remove exact URL duplicates once; retain `Domain.strip().lower()` group; map source labels; derive current ten baseline features without altering production. Do not use 53 extra columns. No external scans. Redact raw query values in reports. Preserve exclusion counts and reconcile input = retained + excluded.

### 3.3 Freeze folds

Use `StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=42)`, five folds, same fold assignments for baseline B0 and candidate B1. Group by `Domain`, plus stricter normalized hostname sensitivity arm approved in addendum. Verify zero exact URL overlap and zero group overlap per fold using `check_split_overlap`; record exact host, canonical, family overlaps and mismatches. Persist fold IDs, grouping keys, fold sizes, class support, seeds before results. Root slash/no-slash variants must not cross folds. Fit scaler and all transformations only on training folds. No test-derived feature/list/threshold selection.

### 3.4 Compare without changing production

- B0 corrected ten-feature baseline.
- B1 B0 + eight frozen `F_A`.
- Pre-registered ablations/redundancy controls (`dot_count`, `hostname_length`, label count re-encodings) and non-artifact strata.
- Same classifier settings, fixed threshold 0.5, one prediction per held-out row, no calibration unless separately approved.
- No use original shortcut artifact for fair corrected comparison. No production change/promotion.

### 3.5 Metrics and output

Per fold and pooled OOF report accuracy; phishing precision/recall/F1; FP/FN counts/rates; confusion matrix `[[TN,FP],[FN,TP]]` labels `[0=legitimate,1=phishing]`; class/stratum support; root-no-slash/exact-slash/non-root; HTTPS/query/IP/keyword/hostname strata; PR-AUC/ROC-AUC supplementary; paired `ΔF1`; pooled `ΔF1`; mean±SD; domain-preserving paired bootstrap 95% CI; pre-registered fold/multiplicity/FP rules; root invariance; model size/latency if approved; exclusions. Use `models.model_utils.classification_metrics` or verify equivalent independently. `predict_proba`, if available, is not calibrated real-world probability. Risk score fusion unaffected.

### 3.6 Acceptance

Only apply pre-registered rules; independent locked evaluation required for promotion/generalization; no model retraining in this task; production artifacts unchanged. If gates unavailable, stop and keep **PENDING**, not claim completion.

### 3.7 Current safe check (not Experiment A)

To reproduce **existing production baseline** without any training or feature change, run:

```powershell
cd C:\Users\anuna\mimictrace-ai-complete
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m models.evaluate_model
```

`models.evaluate_model` evaluates existing corrected production artifact on matching local UCI fold; it is not Experiment A. It uses local data and does not alter model. Do not run `models.train_model`, `models.evaluate_external`, or any training command as part of current task.

## 4. Current conclusion

**Experiment A = PENDING; previous readiness NOT READY remains accurate.** Existing production model/evidence fusion and current regression tests are independent of Experiment A. See `docs/FINAL_AUDIT.md` and `reports/FINAL_COMPLETION_REPORT.md`.
