# Stage 2.13 — Consolidated Experiment A Readiness Resolution

Date: 2026-11-28  
Scope: research planning, readiness resolution, and proposal preparation only. No experiment was executed; no model was trained, retrained, evaluated, cross-validated, or promoted; no candidate feature was extracted; no candidate metric was calculated; no threshold was selected; no implementation, test, Flask, extension, production artifact, dataset, or prior report was modified; no network access occurred.

Evidence labels used below:

- **Fact** — directly observable in a cited local document, source file, hash, read-only dataset inspection, or integrity check.
- **Interpretation** — reasoning from those facts; not an owner decision and not an experimental result.
- **Recommendation** — a proposed method or contract; not approval to execute.
- **Owner decision** — a choice this stage cannot make on the project owner's behalf.

## A. Executive summary

**Final readiness decision: NOT READY — BOTH OWNER DECISION AND ADDITIONAL EVIDENCE REQUIRED.**

Stage 2.13 reassessed all five Experiment A blockers using only local evidence. It resolved the technically deterministic parts of the hostname contract and confirmed that the proposed two-arm leakage design is locally supported. It did **not** resolve the owner-controlled values for `δ_F1`, the false-positive budget, or fold consistency, and it did **not** establish family-level leakage independence. No candidate result exists, no owner approval was inferred, and no preregistration was created.

Exactly two documents were created:

1. `docs/stage_2_13_experiment_a_readiness_addendum_proposal.md` — a complete proposal, explicitly not an approved preregistration.
2. `docs/stage_2_13_readiness_resolution.md` — this final status report.

The proposed addendum is internally coherent, leaves every owner-controlled numeric value as `PENDING OWNER APPROVAL`, preserves the Stage 2.10 research question and frozen eight-feature set, and explicitly states that it does not authorize Experiment A. Its SHA-256 is `FC6222B45D5F7109A4F57DDA4789BE51023BE1BDD3CB15C19E40D808775D91C7`.

Blocker outcomes:

| Blocker | Stage 2.13 classification |
|---|---|
| `δ_F1` | PROPOSED — OWNER APPROVAL REQUIRED |
| False-positive budget | PROPOSED — OWNER APPROVAL REQUIRED |
| Fold consistency | PROPOSED — OWNER APPROVAL REQUIRED |
| Hostname parser/canonicalization | PROPOSED — OWNER APPROVAL REQUIRED |
| Stricter leakage controls | UNRESOLVED — ADDITIONAL EVIDENCE REQUIRED |

**Interpretation.** Writing a coherent proposal does not satisfy Stage 2.10's frozen gates. Four blockers require explicit owner decisions; the leakage blocker additionally requires approved family provenance and persisted fold artefacts that do not exist locally. Therefore the correct stop condition is both owner decision and additional evidence, not preregistration readiness.

## B. Stage 2.12 starting position

**Fact.** Stage 2.12 concluded `NOT READY — OWNER DECISION REQUIRED` and created `docs/stage_2_12_readiness_resolution.md`, whose verified hash is `672FEC0CCF33BD7F1D81AEEF4C24368730BFFF76B3A0C02E85AE934A63DA695D`. (Evidence: Stage 2.12 completion verification; protected hash check in §C.)

**Fact.** Stage 2.12 classified `δ_F1`, FP budget, fold consistency, and parser/canonicalization as `PROPOSED — OWNER APPROVAL REQUIRED`, and stricter leakage controls as `UNRESOLVED — ADDITIONAL EVIDENCE REQUIRED`. (Evidence: `docs/stage_2_12_readiness_resolution.md` §§J–K.)

**Fact.** Stage 2.10 remains authoritative: the research question, eight confirmatory features, corrected ten-feature baseline, fixed threshold, paired evaluation design, grouped uncertainty method, and acceptance logic were frozen there, but execution remained blocked pending justified numeric gates. (Evidence: `docs/stage_2_10_experiment_a_protocol.md` §§C, D, I, L, M.)

**Fact.** Stage 2.11 stopped at Gate 1 and did not create a preregistration because no defensible owner-approved `δ_F1` existed locally. (Evidence: `docs/stage_2_11_readiness_stoppage_report.md` §§A, D, L.)

**Interpretation.** Stage 2.13 starts from a blocked protocol, not from an approved experiment. The task is to consolidate evidence and prepare a proposal, not to promote readiness by writing values.

## C. Repository and artifact integrity

### C.1 Preflight and protected hashes

**Fact.** Pre-modification Git state:

| Check | Result |
|---|---|
| Branch | `master` |
| HEAD | `91eaaafcbe0886ecfe9355c5154ce74e2054c51e` |
| Staged changes | `0` |
| Status with all untracked files | `39` entries before Stage 2.13 |
| Status with collapsed untracked directories | `25` entries before Stage 2.13 |
| Pre-existing modified tracked files | `14` |
| Fresh baseline snapshot | `C:\Users\anuna\AppData\Local\Temp\opencode\stage2_13_baseline_hashes.txt`, `84` files |

**Fact.** The 14 pre-existing modified tracked files were `app/routes.py`, `app/static/js/script.js`, `detection/brand_analyzer.py`, `detection/evidence_fusion.py`, `detection/html_fetcher.py`, `detection/url_analyzer.py`, `models/evaluate_external.py`, `models/train_model.py`, `tests/test_brand_analyzer.py`, `tests/test_dashboard_contract.py`, `tests/test_evidence_fusion.py`, `tests/test_routes.py`, `tests/test_train_model.py`, and `tests/test_url_analyzer.py`. They were preserved unchanged.

**Fact.** Protected artifact hashes were verified before modification and again after the two Stage 2.13 documents were created. All returned `True`:

| Artifact | SHA-256 |
|---|---|
| `docs/stage_2_12_readiness_resolution.md` | `672FEC0CCF33BD7F1D81AEEF4C24368730BFFF76B3A0C02E85AE934A63DA695D` |
| `docs/stage_2_11_readiness_stoppage_report.md` | `EEB34965753D86AFCAB4AD66AA43F796F76B9ABEBE31116826DFA33E0728F7A8` |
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

### C.2 Final integrity comparison

**Fact.** Final scoped comparison against the fresh pre-modification snapshot:

| Check | Result |
|---|---|
| Baseline files | `84` |
| Current files in snapshot scope | `86` |
| Missing baseline files | `0` |
| Changed baseline files | `0` |
| Added files | `2` |
| Added file 1 | `docs/stage_2_13_experiment_a_readiness_addendum_proposal.md` |
| Added file 2 | `docs/stage_2_13_readiness_resolution.md` |
| Branch unchanged | `master` |
| HEAD unchanged | `91eaaafcbe0886ecfe9355c5154ce74e2054c51e` |
| Staged changes | `0` |
| Final status with all untracked files | `41` entries: `14` pre-existing modified tracked files and `27` untracked entries |

**Fact.** No unexpected deletions, resets, cleans, stashes, checkouts, rebases, stages, commits, rewrites, network requests, dataset downloads, or dependency downloads occurred. Flask files, extension files, tests, production models, dataset archive, and provenance were unchanged.

**Fact.** Observed runtime packages during the read-only audit were Python `3.13.9`, scikit-learn `1.9.1`, pandas `3.1.1`, and numpy `2.5.4`. Provenance records numpy `2.5.5`; future execution must reconcile and freeze both. (Evidence: local version check; `provenance.json` §environment; `docs/stage_2_12_readiness_resolution.md` §C.)

## D. δ_F1 resolution

### D.1 Facts

**Fact.** The corrected grouped baseline is accuracy `0.952386 ± 0.000470`, precision `0.974312 ± 0.001706`, recall `0.912575 ± 0.001746`, F1 `0.942431 ± 0.000583`, and pooled confusion `[[132431, 2419], [8788, 91732]]`. (Evidence: `docs/stage_2_6_model_robustness_evaluation.md` §§D.2, E; `docs/stage_2_10_experiment_a_protocol.md` §C.1.)

**Fact.** Per-fold F1 values were `0.941632`, `0.942824`, `0.942969`, `0.942732`, and `0.941997`. The `0.000583` fold standard deviation is descriptive variability, not a confidence interval. (Evidence: `docs/stage_2_6_model_robustness_evaluation.md` §D.2; `docs/stage_2_10_experiment_a_protocol.md` §I.3.)

**Fact.** The Stage 2.6 threshold sweep found a descriptive `+0.1197` percentage-point F1 change and warned that choosing an operating point from that sweep would fit the threshold on held-out data. Stage 2.10 froze threshold `0.5` for primary comparisons. (Evidence: `docs/stage_2_6_model_robustness_evaluation.md` §I.1; `docs/stage_2_10_experiment_a_protocol.md` §§C, I.)

**Fact.** No local file contains a deployment-derived `δ_F1`, manual-review workload, missed-phishing cost, signed addendum, or owner-approved operational rationale. (Evidence: review of `docs/stage_2_8_experiment_design.md`, `docs/stage_2_9_research_review_and_prioritization.md`, `docs/stage_2_10_experiment_a_protocol.md`, `docs/stage_2_11_readiness_stoppage_report.md`, `docs/stage_2_12_readiness_resolution.md`, and local decision-register search.)

### D.2 Interpretation

- Fold variability is observable locally.
- Statistical uncertainty belongs to the paired grouped bootstrap, not to fold SD.
- Practical significance is a deployment judgment.
- Operational value cannot be derived from the PhiUSIIL baseline alone.
- Deployment requirements must be supplied by the owner before candidate results exist.

### D.3 Recommendation and owner decision

**Recommendation.** Require a signed, dated addendum stating a numeric absolute `δ_F1` in F1 units at threshold `0.5`, with workload/cost rationale, relation to observed variability and bootstrap uncertainty, owner identity, timestamp, dataset hash, and model hash. Prefer a workload/cost-derived margin, supported by variability evidence. Do not use candidate results, the threshold sweep, or Stage 2.7 proposals to set the value.

**Owner decision — PENDING OWNER APPROVAL.** What is the smallest absolute phishing-F1 improvement worth implementation and manual-review burden, and what workload/cost evidence justifies it?

**Classification:** PROPOSED — OWNER APPROVAL REQUIRED.

## E. False-positive budget resolution

### E.1 Facts

**Fact.** Baseline FPs are `2,419` among `134,850` legitimate URLs, an observed `1.793845%` FP rate. Per-fold FP counts were `522`, `503`, `497`, `453`, and `444`. (Evidence: `docs/stage_2_6_model_robustness_evaluation.md` §§D.2, E; arithmetic from pooled confusion matrix.)

**Fact.** Stage 2.8 requires an explicitly approved FP budget for advisory manual checking; Stage 2.10 marks it blocked; Stage 2.11 and Stage 2.12 found no owner-approved denominator, baseline reference, allowed increase, or review capacity. Stage 2.7's `10%` is a proposal only. (Evidence: `docs/stage_2_8_experiment_design.md` §H.5; `docs/stage_2_10_experiment_a_protocol.md` §I.5; `docs/stage_2_11_readiness_stoppage_report.md` §E; `docs/stage_2_12_readiness_resolution.md` §E.)

**Fact.** The extension is a manual-check client; no manual-review capacity number exists locally. (Evidence: `extension/README.md`; `app/routes.py` lite-analysis comments.)

### E.2 Constraint options and consequences

| Option | Consequence |
|---|---|
| Absolute FP count | Simple but dataset-size-bound |
| FP rate among legitimate URLs | Comparable and denominator-explicit, but needs approved margin |
| FP rate among all evaluated rows | Simple but mixes classes and can obscure legitimate-user burden |
| Relative increase over baseline | Directly compares to corrected baseline but needs approved margin |
| Non-inferiority margin | Statistically clear if predeclared, but needs owner-chosen margin and grouped uncertainty |
| Manual-review capacity | Operationally strongest but requires data absent locally |

### E.3 Recommendation and owner decision

**Recommendation.** Use one primary denominator: all legitimate URLs in the frozen evaluation population. Recommended primary metric is FP rate among legitimate URLs, with FP count as a corroborating report. The baseline reference is the corrected ten-feature model on identical folds and threshold. The allowed increase or non-inferiority margin and operational justification remain pending.

**Owner decision — PENDING OWNER APPROVAL.** Choose the primary FP metric, denominator, baseline reference, allowed increase or margin, and operational justification. Do not adopt Stage 2.7's `10%` without explicit approval.

**Classification:** PROPOSED — OWNER APPROVAL REQUIRED.

## F. Fold-consistency resolution

### F.1 Facts

**Fact.** The reference split is `StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=42)` grouped by `Domain.strip().lower()`. Read-only revalidation reproduced zero `Domain` overlap in every fold. (Evidence: `models/model_utils.py` `domain_group_split`; §H of this report.)

**Fact.** Stage 2.10 freezes paired fold-level `ΔF1`, pooled out-of-fold `ΔF1`, domain-preserving paired bootstrap intervals, and descriptive fold mean ± SD. With five folds, formal fold-level significance tests are low power and exploratory. (Evidence: `docs/stage_2_10_experiment_a_protocol.md` §I.3.)

**Fact.** Stage 2.7's `4/5 folds` was a proposal. Stage 2.9, 2.10, 2.11, and 2.12 left the fold-consistency rule unresolved. (Evidence: `docs/stage_2_7_feature_research.md` §G.1; `docs/stage_2_9_research_review_and_prioritization.md` §I.14; `docs/stage_2_10_experiment_a_protocol.md` §I.5; `docs/stage_2_11_readiness_stoppage_report.md` §F; `docs/stage_2_12_readiness_resolution.md` §F.)

### F.2 Safeguards versus acceptance criteria

**Resolved statistical safeguards:** identical folds for baseline and candidate; all five paired deltas reported; pooled OOF delta reported; grouped paired bootstrap; training-only preprocessing; fold SD descriptive only; ablations separately reported with frozen multiplicity handling if claims are made.

**Owner-selected acceptance criteria:** whether consistency is a hard gate, descriptive report, or both; if hard, the minimum fold count; whether improvement means `ΔF1 > 0` or `ΔF1 >= δ_F1`; risk-tolerance justification.

### F.3 Recommendation and owner decision

**Recommendation.** Report all five paired deltas, complete sign pattern, paired mean, pooled OOF delta, and grouped bootstrap interval. Treat `δ_F1` and the bootstrap as the primary gate. Add a hard fold-count gate only if the owner supplies a justified count and direction. Do not adopt `4/5` automatically.

**Owner decision — PENDING OWNER APPROVAL.** Choose the fold-consistency role, count if hard, and improvement direction.

**Classification:** PROPOSED — OWNER APPROVAL REQUIRED.

## G. Hostname parser contract

### G.1 Facts resolved from local evidence

**Fact.** Current analyzer behavior and Stage 2.5/2.10 requirements determine several rules unambiguously:

| Rule | Locally supported determination |
|---|---|
| Whitespace | Strip input URL strings before parsing (`detection/url_analyzer.py`). |
| Accepted schemes | Explicit `http`/`https` when `://` is present; dangerous schemes rejected (`detection/url_analyzer.py`). |
| ASCII lowercase hostname | `parsed.hostname.lower()` is existing behavior and follows from deterministic hostname extraction. |
| Root-path equivalence | `https://example.com` ≡ `https://example.com/` is permanently frozen by Stage 2.5. |
| Empty hostname | Reject/count; current analyzer rejects empty `parsed.hostname`. |
| Userinfo and ports | Candidate features use `parsed.hostname`; neither userinfo nor port belongs in hostname features. |
| IP detection | `ipaddress.ip_address` is existing deterministic detection behavior; feature semantics remain unresolved. |
| Feature inputs | The eight frozen features read only frozen `H` and `L`, never scheme, port, userinfo, path, query, or fragment. |
| Label-length formulas | Stage 2.10 froze maximum, population SD, range, normalized position, digit/hyphen ratios, and mean-over-ties. |

### G.2 Rules requiring owner approval

**Fact.** The following remain policy choices not settled by existing code or requirements: trailing-dot stripping; malformed-host accept/exclude/reason policy; IPv4 and IPv6 feature constants or exclusion; Unicode versus ASCII representation; Punycode/IDNA direction and pinned tables; scheme-relative URL rejection; empty internal labels and consecutive dots; missing-value representation; and the exact canonical hostname key. (Evidence: `docs/stage_2_10_experiment_a_protocol.md` §E.2; `docs/stage_2_11_readiness_stoppage_report.md` §G; `docs/stage_2_12_readiness_resolution.md` §G.2.)

**Fact.** Read-only dataset impact: `220,077` parsed hostnames, `36` `Domain`/hostname mismatches, `606` IPv4 hosts, `151` punycode-hostname rows, `2` non-ASCII URLs, `10` userinfo rows, `0` IPv6 hosts, `0` trailing-dot hosts, and `0` scheme-relative rows. (Evidence: Stage 2.12 audit, independently revalidated in Stage 2.13.)

**Recommendation.** Adopt the full 16-item proposed contract in `docs/stage_2_13_experiment_a_readiness_addendum_proposal.md` §E for the eight confirmatory features only, with IP and IDN strata reported separately. Freeze one hostname key for both features and strict grouping. Do not implement, add features, change the parser, use online PSL, brand lists, or reputation services.

**Owner decision — PENDING OWNER APPROVAL.** Approve the unresolved parser and canonicalization rules listed above.

**Classification:** PROPOSED — OWNER APPROVAL REQUIRED.

## H. Leakage-control findings

### H.1 Read-only revalidation method

**Fact.** The approved local archive was opened read-only. Only `URL`, `Domain`, and `label` were used. Parsed hostnames and split indices were derived solely for overlap accounting. No eight-feature extraction, model fit, prediction, candidate metric, threshold choice, or evaluation result was produced. (Evidence: Stage 2.13 read-only audit commands; no new analysis files were created.)

### H.2 Revalidated figures

**Fact.** Dataset and duplicate audit:

| Measure | Value |
|---|---|
| Source rows | `235,795` |
| Exact duplicate URL rows removed | `425` |
| Deduplicated rows | `235,370` |
| Distinct normalized `Domain` values | `220,086` |
| Distinct parsed hostnames | `220,077` |
| `Domain`/hostname mismatches | `36` |
| Multi-row exact hostnames | `5,256` keys covering `20,549` rows |
| IPv4 hosts | `606` rows |
| Punycode hostnames | `151` rows |
| Non-ASCII URLs | `2` rows |
| Userinfo rows | `10` |
| IPv6 hosts | `0` |
| Trailing-dot hostnames | `0` |
| Scheme-relative URLs | `0` |

**Fact.** Canonical-key audit:

| Measure | Value |
|---|---|
| Canonical keys | `234,897` |
| Multi-row canonical keys | `473` |
| Rows in multi-row canonical keys | `946` |
| Mixed-label canonical-key groups | `1` |
| Root slash/no-slash counterpart groups | `461` |

**Fact.** Reference `Domain`-grouped split revalidation:

| Fold | Train rows | Test rows | `Domain` overlap | Exact-host overlap keys | Exact-host overlap test rows |
|---|---:|---:|---:|---:|---:|
| 1 | `188,296` | `47,074` | `0` | `3` | `3` |
| 2 | `188,296` | `47,074` | `0` | `4` | `4` |
| 3 | `188,296` | `47,074` | `0` | `4` | `5` |
| 4 | `188,297` | `47,073` | `0` | `3` | `4` |
| 5 | `188,295` | `47,075` | `0` | `4` | `6` |

**Fact.** Canonical-key overlap across train/test was `0` keys in all five folds under the Stage 2.7-style canonical key. Coarse last-two-label family overlap was `[1970, 1864, 1856, 1914, 1937]` keys and `[15477, 15067, 14821, 14896, 15050]` test rows per fold. This is diagnostic only: naive last-two-label grouping is not a universal registrable-domain algorithm. (Evidence: `docs/stage_2_7_feature_research.md` §F.3; Stage 2.13 read-only revalidation.)

**Fact.** No approved PSL version/licence, brand list, family source, persisted fold IDs, frozen stricter split, or overlap artefact exists locally. (Evidence: local file review; `docs/stage_2_10_experiment_a_protocol.md` §L; `docs/stage_2_11_readiness_stoppage_report.md` §H; `docs/stage_2_12_readiness_resolution.md` §H.)

### H.3 Interpretation and recommendation

**Interpretation.** `Domain` grouping is reproducible and necessary for comparability with Stage 2.6, but it is insufficient for hostname-structure features. Exact hostname overlap remains under the reference split. Coarse-family overlap is large, but without an approved offline PSL or family source it cannot establish registrable-domain independence.

**Recommendation.** Retain the `Domain`-grouped reference arm with strict overlap auditing, and add a separately labelled stricter normalized-hostname grouped sensitivity arm. If a stricter split is used, the corrected ten-feature baseline must be evaluated under exactly the same split as the candidate; never compare results from different splits. Report family overlap as diagnostic only until approved provenance exists. Persist fold IDs, grouping keys, support counts, seeds, and overlap reports before candidate results are visible.

**Classification:** UNRESOLVED — ADDITIONAL EVIDENCE REQUIRED. The two-arm design is locally supported and proposed, but family-level independence and persisted strict-split artefacts are absent; owner approval alone cannot supply those evidence gaps.

## I. Cross-blocker consistency

| Requirement | Assessment |
|---|---|
| `δ_F1` uses same evaluation population as baseline | Yes in the proposal: identical frozen rows, threshold, folds, and label mapping. Numeric value remains pending. |
| FP budget has one explicit denominator | Proposed primary denominator is all legitimate URLs in the frozen evaluation population; owner must approve. |
| Fold consistency compatible with paired evaluation | Yes: all five paired deltas and grouped bootstrap are retained; hard gate remains owner-selected. |
| Uncertainty respects grouping | Yes: bootstrap resamples the arm's grouping unit with paired baseline/candidate records. |
| Parser and leakage normalization produce compatible keys | Proposed one-key rule aligns feature hostname and strict grouping key; final key requires owner approval. |
| Parser contract deterministic | Deterministic parts are listed in §G.1; unresolved policy choices are explicitly pending. |
| Fold assignments persist before evaluation | Required in proposal; no fold-ID artefact exists yet. |
| Baseline and candidate share identical folds | Required for both reference and sensitivity arms. |
| No acceptance criterion depends on candidate results | Yes. All numeric gates are pending owner approval and no candidate result exists. |
| Research question and eight features unchanged | Yes. No new feature family, brand list, PSL feature, or external reputation source was added. |
| Stage 2.7 `4/5` and `10%` contradictions | Treated as withdrawn proposals; Stage 2.10 remains authoritative. |
| Scheme-relative current behavior versus proposed rejection | Recorded contradiction; no implementation now; owner must freeze policy before execution. |

**Interpretation.** No new contradiction was introduced. The two-arm leakage design is compatible with paired evaluation if baseline and candidate are re-evaluated under each identical split and results are reported separately.

## J. Owner decision register

| Blocker | Evidence | Recommendation | Status | Owner action | Consequence |
|---|---|---|---|---|---|
| `δ_F1` | Corrected F1 `0.942431 ± 0.000583`; fold SD is descriptive; no workload/cost value locally | Workload/cost-derived absolute margin, supported by variability/bootstrap evidence | PROPOSED — OWNER APPROVAL REQUIRED | Approve numeric absolute `δ_F1`, units, rationale, owner, timestamp, dataset/model hashes | Without approval, acceptance gate 4 remains blocked and preregistration is not authorized |
| FP budget | `2,419` FPs / `134,850` legitimate URLs; observed `1.793845%`; no approved tolerance | One primary denominator: legitimate URLs; FP rate primary, count corroborating | PROPOSED — OWNER APPROVAL REQUIRED | Approve primary metric, denominator, baseline reference, allowed increase/margin, operational justification | Without approval, acceptance gate 6 remains blocked |
| Fold consistency | Five frozen `Domain`-grouped folds; paired deltas and grouped bootstrap frozen; `4/5` only proposed | Report full stability; primary gate via `δ_F1` and bootstrap; hard count only if justified | PROPOSED — OWNER APPROVAL REQUIRED | Approve hard/descriptive/both, count if hard, and `ΔF1 > 0` versus `ΔF1 >= δ_F1` | Without approval, acceptance gate 5 remains blocked |
| Parser/canonicalization | Current parser and Stage 2.5/2.10 determine ASCII lowercase, root equivalence, empty-host rejection, userinfo/port exclusion, IP detection, hostname-only inputs, label formulas | Adopt proposed 16-item contract for eight features; report IP/IDN separately | PROPOSED — OWNER APPROVAL REQUIRED | Approve trailing-dot, malformed, IP/IDN, Unicode, scheme-relative, empty-label, missing-value, and canonical-key rules | Without approval, feature derivation and strict grouping cannot be frozen |
| Leakage controls | 36 mismatches; 3–6 exact-host overlaps per fold; large coarse-family overlap; no PSL/family source or fold IDs | Primary `Domain` arm plus separately labelled stricter hostname sensitivity arm; baseline re-evaluated under same split | UNRESOLVED — ADDITIONAL EVIDENCE REQUIRED | Approve two-arm design and supply/approve offline family provenance if family arm is desired; fold IDs must be frozen before results | Family-level independence remains unproven; strict folds cannot be finalized; preregistration not authorized |

**Fact.** No owner decision was made on the owner's behalf. All pending values are marked `PENDING OWNER APPROVAL` in the proposed addendum.

**Trade-off summary:**

- Workload/cost-derived `δ_F1` is strongest but needs deployment facts.
- Variability-anchored margins are statistical but risk-tolerance-dependent.
- Rate-based FP constraints generalize but need an approved denominator and margin.
- Hard fold-count gates are easy to state but low-powered with five folds.
- Hostname-only strict grouping removes exact overlap but not family overlap.
- PSL-based grouping is semantically stronger but unavailable under current local evidence.

## K. Proposed addendum status and hash

**Fact.** `docs/stage_2_13_experiment_a_readiness_addendum_proposal.md` was created, read back completely (298 lines), and verified. It contains sections A–L as required: research question and frozen eight features; `δ_F1` framework; FP framework; fold-consistency framework; parser contract; leakage design; evaluation methods; acceptance framework; remaining owner approvals; evidence gaps; candidate-results statement; and authorization statement.

**Fact.** Proposed addendum SHA-256: `FC6222B45D5F7109A4F57DDA4789BE51023BE1BDD3CB15C19E40D808775D91C7`.

**Fact.** It is a proposal only. It does not authorize preregistration, implementation, training, evaluation, promotion, production changes, extension changes, network access, or Stage 3 work. No arbitrary numeric gate was inserted; owner-controlled values remain `PENDING OWNER APPROVAL`.

**Verification record.** This report's own SHA-256 is calculated after the final read-back and recorded in the Stage 2.13 completion response. It is not embedded in the file because embedding a self-hash would change the hashed bytes.

## L. Final readiness decision

**NOT READY — BOTH OWNER DECISION AND ADDITIONAL EVIDENCE REQUIRED.**

**Facts:** four blockers require explicit owner approval; the leakage blocker additionally lacks approved family provenance and persisted fold artefacts; no candidate result exists; no preregistration was created.

**Interpretation:** Stage 2.13 prepared a coherent proposed addendum but did not satisfy Stage 2.10's pre-evaluation gates. A proposal is not approval, and locally computable leakage diagnostics are not registrable-domain independence.

**No model promotion, product integration, Stage 3 work, real-world claim, or calibrated-probability claim is supported.**

## M. Recommended next steps

1. Owner signs a dated pre-evaluation addendum giving numeric, justified `δ_F1`; FP constraint with denominator and baseline reference; fold-consistency rule and direction; parser/canonicalization decisions; bootstrap seed/configuration; and multiplicity handling for exploratory ablations.
2. Research lead freezes and persists fold IDs, grouping keys, fold sizes, class support, overlap reports, seeds, parser/environment versions, and dataset/model hashes for both the reference and stricter arms before any candidate result is visible.
3. If a family or registrable-domain arm is desired, an approved offline source with pinned version, licence, and provenance must be supplied. Coarse last-two-label overlap must remain diagnostic only.
4. Only after steps 1–3 may a separate explicitly approved stage create a preregistration document. Stage 2.13 does not authorize that file.
5. Any future execution must follow Stage 2.10 exactly: eight confirmatory features only; identical folds; training-only preprocessing; no brand lists, PSL lookups, reputation services, external networks, post-hoc thresholds, or test-derived rules.
6. Re-evaluate the corrected ten-feature baseline under any stricter split used for the candidate and report reference and sensitivity results separately.
7. Independent labelled evaluation remains a separate prerequisite for promotion or generalization claims.

## N. Limitations and evidence gaps

- All performance evidence comes from one PhiUSIIL archive under one label policy; no per-record timestamps, trusted forward-time cutoff, or independent labelled cohort exists locally. (Evidence: `docs/stage_2_6_model_robustness_evaluation.md` §J; `docs/research_notes.md`.)
- No manual-review workload, missed-phishing cost, deployment FP tolerance, or lightweight latency/model-size budget exists locally.
- No approved PSL version/licence, brand list, family source, fold-ID artefact, addendum, or preregistration exists locally.
- The exact-hostname strict arm does not solve website-family or registrable-domain independence.
- IDN/IPv6 evidence is sparse: `151` punycode rows, `2` non-ASCII URLs, and `0` IPv6 hosts.
- Observed numpy `2.5.4` differs from provenance `2.5.5`; future runs must record and freeze both.
- Raw logistic outputs are not calibrated real-world probabilities; the corrected model remains a research baseline and advisory signal.
- Fold-index reproduction was used only for overlap auditing; it was not cross-validated modelling and produced no candidate result.
- This report does not amend Stage 2.10's research question, eight-feature definition, baselines, parser requirements, or acceptance logic.

**Stop condition:** Stage 2.13 ends here. Await explicit project-owner approval and required evidence before any preregistration, implementation, or Experiment A execution.
