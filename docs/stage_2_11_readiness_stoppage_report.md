# Stage 2.11 — Experiment A Readiness Stoppage Report

Date: 2026-11-28  
Prepared UTC: 2026-11-28T08:52:18Z  
Scope: pre-evaluation readiness review and stoppage reporting only. No feature was implemented, no model was trained, retrained, evaluated, or promoted, no candidate feature values were computed, no cross-validation was executed, no threshold or model configuration was changed, no dataset was acquired or modified, no network request was made, and no Stage 3 work was started. Existing dirty source, test, extension, report, and model files were preserved unchanged.

## A. Executive decision

Stage 2.11 is **STOPPED at Gate 1**.

The first mandatory pre-evaluation gate is the minimum practical F1 margin `δ_F1`. Stage 2.10 explicitly marks `δ_F1` as **Blocked / unresolved** and states that no numeric value may be invented. Local evidence contains no owner-approved, deployment-derived `δ_F1`, no manual-review workload or missed-phishing cost derivation, and no signed pre-evaluation addendum. The only nearby local numbers are unsanctioned planning proposals in Stage 2.7 and are explicitly superseded by Stage 2.8–2.10 as unresolved.

Because Gate 1 fails, this report is created **instead of** a Stage 2.11 preregistration. No `docs/stage_2_11_experiment_a_preregistration.md` was created, no `experiments/hostname_structure/` directory was created, and no candidate evaluation was attempted.

Additional unresolved gates are documented below for owner awareness, but execution did not proceed past Gate 1.

## B. Part 1 preflight outcome

Part 1 preflight passed:

- Repository branch: `master`.
- HEAD: `91eaaafcbe0886ecfe9355c5154ce74e2054c51e`.
- Staged changes: `0` before reading and `0` before report creation.
- Protected Stage 2.10, Stage 2.9, and Stage 2.8 hashes matched their recorded values.
- Promoted model, original model, training-run model copy, dataset archive, and provenance hashes matched the recorded values.
- A fresh 100-file integrity baseline was created before modification at `C:\Users\anuna\AppData\Local\Temp\opencode\stage2_11_baseline_hashes.txt`.
- Before this report was written, comparison against that baseline showed **0 changed**, **0 missing** files; the only new report file since the prior baseline was `docs/stage_2_10_experiment_a_protocol.md`.
- The known dirty working tree was preserved. No reset, clean, stash, checkout, rebase, stage, commit, delete, or network operation was performed.

## C. Verified hashes

All hashes below were recomputed locally during Stage 2.11 and matched their expected values.

| Artefact | SHA-256 |
|---|---|
| `docs/stage_2_10_experiment_a_protocol.md` | `955BE8AB3144F167B95C532F893CD3B0F3AC56230603F0DB31FF3BDD7B5481C5` |
| `docs/stage_2_9_research_review_and_prioritization.md` | `52850EDF9A1DCE5A67E41C4BE81F92686C95E7680029C3F4BB651C32CB4331FF` |
| `docs/stage_2_8_experiment_design.md` | `2D617061D0D5FAE18B76550F6408E2F84A7D9AD2C90AC98A78A07369B28EED5E` |
| `docs/stage_2_7_feature_research.md` | `FBCB8160200E62FCC520DD4378D936188D20DE3C1D18CDF72EC530C8303D2923` |
| `docs/stage_2_6_model_robustness_evaluation.md` | `5A2F03999CE4E771FB5D6854B7B71342288FA0C4AE77D34EC552965B7EEE1880` |
| `docs/stage_2_5_ml_feature_correction.md` | `9707B78988ADF2FC5E8A6D92F4434454F3B7692AC326E4013F7D294D5F584C2E` |
| `models/phishing_url_model.joblib` | `F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371` |
| `models/phishing_url_model.original.joblib` | `80B646B4AE1B90EE2A80D0214D2A175A05B0E75562FF1FD85D26AE32CD4FEE3E` |
| `models/training_runs/f460ed90-86d6-4c87-a60a-107f3bcf7ecb/phishing_url_model.joblib` | `F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371` |
| `datasets/raw/phiusiil_phishing_url_dataset.zip` | `0A639FD03AEA6308C5B1C10C92AA23C2CE1505447A9137271865CD0BADC9A59A` |
| `models/training_runs/f460ed90-86d6-4c87-a60a-107f3bcf7ecb/provenance.json` | `96B8A81B0EB710E338D7B0EAC152492CE294C54C2D60117E0A920A9A054E8002` |
| `detection/url_analyzer.py` | `80754B03B2C8F7D6F1F125540B9A511FD27E9701030452F5F68ABC02BB2B614D` |
| `models/model_utils.py` | `85F736CE5AA837D8A4E7AD1DFA5BE90010238699910E921A931D468BFFC72C88` |
| `models/train_model.py` | `FB3852FB491BCD5D3EDF16D0DE7B191D8BAC8E0CAB571E77BFDFC7A54AA902D5` |

The SHA-256 of this stoppage report is recorded in the Stage 2.11 completion response; it is intentionally not embedded in the report itself to avoid a circular self-hash.

## D. Gate sequence and outcome

| Gate | Requirement | Outcome | Reason |
|---|---|---|---|
| 0 | Part 1 integrity preflight | **Pass** | Branch, HEAD, staged state, protected hashes, dataset/model hashes, and 100-file baseline all verified. |
| 1 | Numeric, justified `δ_F1` frozen before evaluation | **Fail — stop here** | Stage 2.10 marks it blocked; no owner-approved value or derivation exists locally. |
| 2 | Justified false-positive budget | Fail | No owner-approved count/rate, denominator, baseline reference, or allowed increase exists. |
| 3 | Fold-consistency count and improvement definition | Fail | No frozen, jointly agreed rule exists; Stage 2.10 marks it blocked. |
| 4 | Parser and canonicalization contract | Fail | Trailing-dot, malformed-hostname, IPv4/IPv6, IDNA, scheme-relative, and canonical-key rules remain unresolved. |
| 5 | Stricter leakage-control plan and frozen fold IDs | Fail | Normalized-hostname grouping, canonical-equivalent fold rule, and sensitivity split are not frozen; no persisted fold-ID artefact was found. |
| 6 | Execution/preregistration authorization | Fail | Readiness failed; no preregistration or candidate evaluation is authorized. |

Overall readiness: **NOT READY FOR EXECUTION**.

## E. Gate 1 — `δ_F1` evidence and required owner decision

Stage 2.10 is authoritative:

- Section I.5 states that `δ_F1` must be derived from manual-review workload, cost of missed phishing, and observed validation variability, and must be recorded in a signed addendum before evaluation.
- Section I.5 marks `δ_F1` as **Blocked / unresolved**.
- Section I.5 states: “No numeric value for `δ_F1`, FP budget, or fold-consistency count is invented here. If no justified value is available, Experiment A must not be executed.”
- Section L marks the F1 improvement margin as blocking execution.
- Section M.1 requires a numerical and justified `δ_F1` before execution.

Stage 2.9 independently records the same blocker:

- `δ_F1`, fold-consistency count, and FP budget are “unresolved” and “must be set before evaluation from validation variability and deployment constraints” (line 367).
- Numeric values “must not be chosen after seeing results” (line 449).
- The risk table marks them “Unresolved by design” (line 503).

Local non-values considered and rejected as gates:

- Stage 2.7 line 392 proposes that F1 and phishing recall improve in at least 4/5 folds, with FP count not worse than 10% relative to baseline. This is a planning proposal, not an owner-approved `δ_F1`; it provides no absolute F1 margin and no derivation from deployment workload or missed-phishing cost.
- Stage 2.8 section H explicitly says proposed criteria are not established requirements and must be chosen before the experiment from deployment constraints and a separate validation partition.
- Stage 2.6 threshold-sweep outputs are descriptive; selecting an operating point from out-of-fold results would fit the threshold on held-out data and is explicitly disallowed.

Required owner decision before Gate 1 can pass:

- A product/operations owner must state the smallest absolute phishing-F1 improvement worth implementation and review burden.
- The value must include units, rationale, manual-review workload or cost-of-missed-phishing justification, relationship to observed validation variability, dataset/model hashes, timestamp, and owner identity in a signed pre-evaluation addendum.
- No value is proposed here.

## F. Gates 2–3 — FP budget and fold consistency

These gates were not reached for authorization because execution stopped at Gate 1, but local evidence shows they remain unresolved.

### F.1 False-positive budget

Stage 2.10 requires an operations owner to approve the maximum acceptable FP count or rate, including any allowed increase over baseline. It must define the denominator, baseline reference, owner, rationale, and timestamp before evaluation.

Stage 2.8 section H says the FP budget must be explicitly approved rather than inferred from PhiUSIIL, because the intended mode is advisory manual checking. Stage 2.9 line 326 notes that the ranking should be revisited if the deployment FP budget is so tight that any structural-feature FP increase is unacceptable.

The Stage 2.7 “not worse than 10% relative to baseline” line is not sufficient: it is relative only, lacks a denominator and absolute/rate definition, is not owner-approved, and was not frozen in the Stage 2.10 addendum process.

Required owner decision: approve the FP budget definition and limit before evaluation; no numeric value is proposed here.

### F.2 Fold-consistency count

Stage 2.10 requires the research lead and operations owner to agree the minimum number of folds in which the candidate must improve and whether improvement means positive `ΔF1` or `ΔF1 >= δ_F1`.

Stage 2.7’s “4/5 folds” proposal is not sufficient: it was never frozen, does not define whether F1 or recall must both improve, does not define the improvement direction relative to `δ_F1`, and Stage 2.9/2.10 explicitly leave the gate unresolved.

Required owner decision: sign a pre-evaluation addendum defining the count and improvement rule; no value is proposed here.

## G. Gate 4 — parser and canonicalization evidence

Local read-only inspection of `detection/url_analyzer.py` shows the current reference behavior:

- URL strings are stripped.
- Dangerous schemes (`javascript`, `data`, `mailto`, `file`, `vbscript`, `about`) are rejected.
- URLs containing `://` must begin with `http://` or `https://`; URLs without `://` are prefixed with `https://`.
- `urllib.parse.urlsplit()` and `urlunsplit()` are used.
- A parsed path exactly equal to `/` is rewritten to an empty path before feature computation.
- The hostname is lowercased via `parsed.hostname`.
- IP literals are detected with `ipaddress.ip_address`.
- Existing counts use the parsed hostname or canonical URL as recorded in Stage 2.10.

Observed environment for parser reproducibility:

- Python: `3.13.9`
- scikit-learn: `1.9.1`
- pandas: `3.1.1`
- numpy: `2.5.4`

This pins the standard-library parser environment only in the weak sense that the Python version was observed. Stage 2.10 section E.3 still requires an explicit pre-evaluation freeze of the parser library and version, exact normalization order, trailing-dot rule, invalid-hostname policy, IP-host policy, IDNA/Unicode handling, and canonical-key rule.

Still unresolved:

- Scheme-relative URLs such as `//host/path`.
- Trailing-dot hostname handling.
- Malformed-hostname accept/exclude/sentinel policy.
- IPv4 label-feature semantics and IPv6 literal handling.
- IDNA/Unicode normalization direction and version.
- Broader canonical-equivalent URL grouping beyond exact raw URL deduplication and root slash/no-slash equivalence.
- A running root/query/fragment invariance harness.

No parser choice was invented here.

## H. Gate 5 — stricter leakage-control evidence

Stage 2.10 requires more than `Domain` grouping because Stage 2.7 found residual related-hostname overlap:

- 36 rows where `Domain` differed from the parsed hostname.
- 3–6 exact-hostname overlaps per test fold.
- Canonical-key audit: 234,897 keys, 473 multi-row keys covering 946 rows, and 1 mixed-label canonical-key group.
- Coarse last-two-label family overlap: 1,856–1,970 keys per fold, covering roughly 14,821–15,477 test rows per fold; this is diagnostic only because no approved PSL is available.

The provenance records only the promoted model’s single fold-0 split, with zero `Domain` and URL overlap. No persisted fold-ID artefact was found in the repository. Stage 2.10 section M.1 requires frozen fold IDs and a stricter hostname-overlap sensitivity plan before execution.

Still unresolved:

- Normalized-hostname grouping rule.
- Canonical-equivalent URL fold-assignment rule.
- Composite hostname/family sensitivity grouping key.
- Frozen fold IDs and overlap reports for every fold.
- Bootstrap seed/configuration for the paired grouped uncertainty calculation.

No leakage-control design was invented here.

## I. Work explicitly not performed

- No `docs/stage_2_11_experiment_a_preregistration.md` was created.
- No `experiments/hostname_structure/` directory or candidate script was created.
- No hostname feature was implemented.
- No dataset row scan for candidate feature values was run during Stage 2.11.
- No model was fitted, retrained, evaluated, cross-validated, or promoted.
- No candidate or baseline metric was recomputed.
- No threshold, fusion weight, verdict rule, Flask route, extension file, production artifact, test, or existing report was modified.
- No PSL, brand list, reputation service, DNS, WHOIS, TLS, HTTP, website, or external dataset was accessed.
- No network request was made.
- No Stage 3 work was started.

## J. Git and production-integrity statement

Before this report was created, Git status contained 14 modified tracked files and 23 untracked items, for 37 total entries. The 14 modified tracked files were the known pre-existing dirty files:

- `app/routes.py`
- `app/static/js/script.js`
- `detection/brand_analyzer.py`
- `detection/evidence_fusion.py`
- `detection/html_fetcher.py`
- `detection/url_analyzer.py`
- `models/evaluate_external.py`
- `models/train_model.py`
- `tests/test_brand_analyzer.py`
- `tests/test_dashboard_contract.py`
- `tests/test_evidence_fusion.py`
- `tests/test_routes.py`
- `tests/test_train_model.py`
- `tests/test_url_analyzer.py`

The 100-file baseline comparison showed no changed or missing files. Extension files under `extension/` and both model artifacts were included in that verification and remained unchanged. This report adds one new untracked documentation file only. Final post-creation Git verification is recorded in the Stage 2.11 completion response.

**Production model and extension unchanged:** confirmed by hash verification and baseline comparison. No model promotion, product integration, Flask change, extension change, threshold change, or production artifact change was made.

## K. Limitations and claims boundary

- No incremental predictive value has been demonstrated or refuted; no candidate result exists.
- No real-world validation, temporal validation, independent-cohort validation, universal detection claim, or calibrated-probability claim is supported.
- The corrected ten-feature model remains a research baseline and advisory signal only.
- Raw logistic outputs remain uncalibrated with respect to real-world phishing probability.
- The Stage 2.5 root-path correction remains permanent: `https://example.com` and `https://example.com/` must remain equivalent.
- Stage 2.10 remains the authoritative protocol. This stoppage report does not amend its hypotheses, features, gates, parser requirements, or acceptance logic.

## L. Required owner actions before any future execution

A future Stage 2.11 attempt may proceed only after a dated, signed, pre-evaluation addendum records all of the following:

1. Numeric, justified `δ_F1`, with units, owner, rationale, validation-variability basis, dataset/model hashes, and timestamp.
2. Approved FP budget definition, denominator, baseline reference, allowed increase, owner, rationale, and timestamp.
3. Fold-consistency count and improvement definition, agreed by research lead and operations owner.
4. Pinned parser library/version and exact normalization order.
5. Resolved trailing-dot, malformed-hostname, IPv4/IPv6, IDNA/Unicode, and canonical-equivalent grouping rules.
6. Frozen fold IDs and stricter hostname/family overlap sensitivity plan.
7. Frozen bootstrap seed/configuration and multiplicity handling for exploratory ablations.
8. Explicit confirmation that no implementation or candidate evaluation has already occurred.

Until those addenda exist, Experiment A remains blocked.

## M. Stop condition

Stage 2.11 ends here with a readiness stoppage report. No preregistration was produced because the pre-evaluation gates did not pass. No candidate was evaluated, no result was fabricated, and no production change was made. Await explicit owner decisions and a valid pre-evaluation addendum before any future implementation or experiment.
