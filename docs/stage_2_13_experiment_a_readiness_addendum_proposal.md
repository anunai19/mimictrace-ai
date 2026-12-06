# Stage 2.13 — Proposed Experiment A Pre-Evaluation Addendum

Date: 2026-11-28  
Status: **PROPOSAL ONLY — NOT AN APPROVED PREREGISTRATION**  
Scope: research planning only. No experiment was executed; no model was trained, retrained, evaluated, cross-validated, or promoted; no candidate feature was extracted; no candidate metric was calculated; no implementation, test, Flask, extension, production artifact, dataset, or prior report was modified; no network access occurred.

Evidence labels used below:

- **Fact** — directly observable in a cited local document, source file, hash, or read-only dataset inspection.
- **Recommendation** — a proposed method or contract; not approval to execute.
- **Owner decision** — a choice that cannot be made on the project owner's behalf.
- **PENDING OWNER APPROVAL** — a required value or decision that is deliberately left unset.

This document does not amend the scientific question or the frozen eight-feature set in `docs/stage_2_10_experiment_a_protocol.md`. It prepares a coherent proposed addendum only. No owner approval is claimed.

## A. Research question and frozen eight features

### A.1 Frozen research question

**Fact.** Stage 2.10 froze the confirmatory question as whether a small, prespecified set of non-redundant hostname-structure features adds incremental out-of-fold phishing F1 to the corrected ten-feature logistic baseline under identical folds and a fixed operating point. (Evidence: `docs/stage_2_10_experiment_a_protocol.md`, executive summary and §§C, D, I.)

**Recommendation.** Preserve that question unchanged. Do not substitute a new research question after evidence is reviewed.

### A.2 Frozen baseline and operating point

**Fact.** The reference baseline is the corrected ten-feature `StandardScaler` → `LogisticRegression` pipeline with fixed feature order, `class_weight='balanced'`, `max_iter=1000`, `random_state=42`, `C=1.0`, `solver='lbfgs'`, and fixed decision threshold `0.5`. (Evidence: `docs/stage_2_6_model_robustness_evaluation.md` §§D–E; `docs/stage_2_10_experiment_a_protocol.md` §§C, I.5; `models/training_runs/f460ed90-86d6-4c87-a60a-107f3bcf7ecb/provenance.json`.)

**Fact.** The corrected grouped baseline reported accuracy `0.952386 ± 0.000470`, phishing precision `0.974312 ± 0.001706`, phishing recall `0.912575 ± 0.001746`, phishing F1 `0.942431 ± 0.000583`, and pooled confusion `[[132431, 2419], [8788, 91732]]`. (Evidence: `docs/stage_2_10_experiment_a_protocol.md` §C.1; `docs/stage_2_6_model_robustness_evaluation.md` §§D.2, E.)

**Recommendation.** Use the same baseline, fold assignments, feature order, label mapping, threshold, and evaluation population for the baseline and candidate in each reported arm.

### A.3 Frozen eight confirmatory features

**Fact.** Stage 2.10 froze the confirmatory primary arm as exactly these eight features, defined only from a frozen hostname string `H` and its labels `L`:

1. maximum label length;
2. label-length population standard deviation;
3. label-length range;
4. longest-label normalized position from the right, using the frozen mean-over-ties rule;
5. hostname digit ratio;
6. maximum per-label digit ratio;
7. hostname hyphen ratio;
8. maximum per-label hyphen ratio.

Raw hostname label count is mandatory as a diagnostic and redundancy control only. Brand, PSL, TLD-class, IDN/Punycode, decoded-script, composite, and weighted features are outside this confirmatory arm. (Evidence: `docs/stage_2_10_experiment_a_protocol.md` §D.3.)

**Recommendation.** The eight features must read only `H` and `L`. They must never read scheme, port, userinfo, path, query, or fragment. This is how the Stage 2.5 invariant is preserved without restoring the removed slash shortcut.

### A.4 Permanent Stage 2.5 invariant

**Fact.** Stage 2.5 permanently established that `https://example.com` and `https://example.com/` are equivalent and both produce `path_length = 0`. (Evidence: `docs/stage_2_5_ml_feature_correction.md` §2; `docs/stage_2_10_experiment_a_protocol.md` §§C.2, J.)

**Recommendation.** A future invariance harness must verify identical eight-feature vectors and identical candidate predictions for validated root slash/no-slash pairs. Any failure is an automatic rejection.

## B. δ_F1 framework and proposed decision

### B.1 Locally supported facts

**Fact.** The observed corrected F1 fold standard deviation is `0.000583`; per-fold F1 values range from `0.941632` to `0.942969`. This is fold variability, not a confidence interval. (Evidence: `docs/stage_2_6_model_robustness_evaluation.md` §§D.2, E; `docs/stage_2_12_readiness_resolution.md` §D.1.)

**Fact.** Stage 2.6's threshold sweep found a descriptive `+0.1197` percentage-point F1 difference near threshold `0.45` and explicitly warned that selecting an operating point from that sweep would fit the threshold on held-out data. (Evidence: `docs/stage_2_6_model_robustness_evaluation.md` §I.1.)

**Fact.** Stage 2.8, Stage 2.9, Stage 2.10, Stage 2.11, and Stage 2.12 all require a predeclared practical margin or explicitly mark it unresolved. Stage 2.7's `4/5 folds` and `10% FP` line is a proposal only and is not an owner-approved gate. (Evidence: `docs/stage_2_8_experiment_design.md` §H; `docs/stage_2_9_research_review_and_prioritization.md` §§I.2, I.14; `docs/stage_2_10_experiment_a_protocol.md` §§I.5, L, M; `docs/stage_2_11_readiness_stoppage_report.md` §§D, L; `docs/stage_2_12_readiness_resolution.md` §D.)

### B.2 Distinctions that must not be collapsed

- **Fold variability** describes how the corrected baseline F1 moved across the five reference partitions.
- **Statistical uncertainty** is assigned by Stage 2.10 to paired fold deltas and a domain-preserving paired bootstrap; fold SD is not a confidence interval.
- **Practical significance** is the smallest gain worth implementation and review burden. It is an owner/deployment choice.
- **Operational value** depends on manual-review workload, missed-phishing cost, and advisory-manual-check context, none of which is recorded locally.
- **Deployment requirements** must be supplied by the owner; they cannot be inferred from baseline performance alone.

### B.3 Proposed decision framework

**Recommendation.** The signed addendum must state a numeric absolute `δ_F1` in F1 units at the fixed `0.5` operating point, with:

1. owner identity and timestamp;
2. workload/manual-review rationale;
3. missed-phishing cost rationale;
4. relation to the observed `0.000583` fold SD and the paired bootstrap interval;
5. dataset and model hashes;
6. an explicit statement that the value was fixed before candidate results were observed.

**Owner decision — PENDING OWNER APPROVAL:** the numeric absolute `δ_F1` value and its supporting workload/cost justification.

**Defensible alternatives:**

| Option | Interpretation | Trade-off |
|---|---|---|
| Workload/cost-derived absolute margin | Direct operational meaning | Requires deployment facts absent locally |
| Variability-anchored margin using an owner-justified multiplier of observed fold SD | Statistically grounded | Multiplier is risk tolerance, not derivable locally |
| Bootstrap-only decision | Avoids arbitrary constants | Does not encode practical value and conflicts with Stage 2.10 unless formally amended |
| Stage 2.7 proposal | Already written locally | Not approved and insufficient |

**Recommendation.** Prefer the workload/cost-derived margin, supported by variability and bootstrap evidence. No numeric value is proposed here.

## C. False-positive constraint framework and proposed decision

### C.1 Locally supported facts

**Fact.** The corrected pooled confusion matrix gives `2,419` false positives among `134,850` legitimate URLs, an observed false-positive rate of approximately `1.793845%`. Per-fold corrected FP counts were `522`, `503`, `497`, `453`, and `444`. (Evidence: `docs/stage_2_6_model_robustness_evaluation.md` §§D.2, E; `docs/stage_2_12_readiness_resolution.md` §E.1.)

**Fact.** This rate is an observed baseline, not an approved tolerance. Stage 2.8 requires explicit approval because the intended use is advisory manual checking. Stage 2.10 marks the FP budget blocked. Stage 2.7's `10%` is a proposal only. (Evidence: `docs/stage_2_8_experiment_design.md` §H.5; `docs/stage_2_10_experiment_a_protocol.md` §§I.5, L; `docs/stage_2_11_readiness_stoppage_report.md` §E; `docs/stage_2_12_readiness_resolution.md` §E.)

**Fact.** The extension is documented as a manual-check client with no automatic interception, and no manual-review capacity value is recorded locally. (Evidence: `extension/README.md`; `app/routes.py` lite-analysis comments; `docs/stage_2_12_readiness_resolution.md` §E.1.)

### C.2 Possible constraint forms and consequences

| Constraint | Consequence |
|---|---|
| Absolute FP count | Simple to audit against `2,419`, but tied to one dataset size and not transferable |
| FP rate among legitimate URLs | Comparable across cohorts with a clear denominator, but needs an approved margin and prevalence context |
| FP rate among all evaluated rows | Easy to compute, but mixes classes and can hide class-specific burden |
| Maximum relative increase over baseline | Directly asks whether FPs worsened, but needs an approved margin and baseline reference |
| Non-inferiority margin | Statistically clear when predeclared, but needs owner-chosen margin and grouping-aware uncertainty |
| Operational manual-review capacity | Strongest real-world basis, but requires capacity data absent locally |

### C.3 Proposed decision framework

**Recommendation.** Choose exactly one primary FP metric and denominator, applied identically to baseline and candidate. Recommended shape:

- **Primary metric:** FP rate among legitimate URLs in the frozen evaluation population.
- **Primary denominator:** all legitimate URLs in that same frozen population.
- **Baseline reference:** corrected ten-feature model on the identical folds and threshold.
- **Corroborating report:** FP count on the fixed evaluation sample and FPs per a deployment-relevant review interval if the owner supplies that basis.
- **Allowed increase or non-inferiority margin:** **PENDING OWNER APPROVAL**.
- **Operational justification:** manual-review capacity and false-alert cost must be stated by the owner.

**Owner decision — PENDING OWNER APPROVAL:** primary FP metric, denominator, baseline reference, allowed increase or non-inferiority margin, and operational justification.

No arbitrary percentage or count is proposed. Dataset performance must not be used to infer acceptable false-positive cost.

## D. Fold-consistency framework

### D.1 Frozen reference design

**Fact.** The reference splitter is `StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=42)` grouped by `Domain.strip().lower()`, with zero exact URL and group overlap in every fold. (Evidence: `models/model_utils.py` `domain_group_split` and `check_split_overlap`; `docs/stage_2_10_experiment_a_protocol.md` §§G.1, I.3; read-only revalidation in `docs/stage_2_13_readiness_resolution.md` §H.)

**Fact.** Stage 2.10 freezes paired fold-level `ΔF1`, pooled out-of-fold `ΔF1`, domain-preserving paired bootstrap intervals, descriptive fold mean ± SD, and 95% two-sided intervals as reporting conventions. Formal fold-level significance tests with five folds are low power and exploratory. (Evidence: `docs/stage_2_10_experiment_a_protocol.md` §I.3.)

**Fact.** Stage 2.7's `4/5 folds` is a proposal only. Stage 2.9, Stage 2.10, Stage 2.11, and Stage 2.12 mark the fold-consistency requirement unresolved. (Evidence: `docs/stage_2_7_feature_research.md` §G.1; `docs/stage_2_9_research_review_and_prioritization.md` §I.14; `docs/stage_2_10_experiment_a_protocol.md` §I.5; `docs/stage_2_11_readiness_stoppage_report.md` §F; `docs/stage_2_12_readiness_resolution.md` §F.)

### D.2 Statistical safeguards versus owner acceptance criteria

**Statistical safeguards, resolved for design:**

- identical baseline and candidate folds;
- paired fold-level deltas reported for all five folds;
- pooled out-of-fold delta reported as corroboration;
- bootstrap resampling by the arm's grouping unit;
- training-only scaler and transformation fitting;
- fold mean ± SD reported descriptively, never as a confidence interval;
- exploratory ablations handled separately with a frozen multiplicity method if claims are made.

**Owner-selected acceptance criteria, not resolved locally:**

- whether fold consistency is a hard gate, descriptive stability reporting, or both;
- if hard, the minimum number of folds;
- whether improvement means `ΔF1 > 0` or `ΔF1 >= δ_F1`;
- risk-tolerance justification for the chosen count and direction.

### D.3 Proposed decision framework

**Recommendation.** Report all five paired `ΔF1` values, the complete sign pattern, the paired mean, the pooled out-of-fold `ΔF1`, and the grouped bootstrap interval. Make the primary statistical gate the predeclared `δ_F1`, paired mean effect, and bootstrap interval excluding no improvement. Add a hard fold-count gate only if the owner supplies a justified count and direction.

**Owner decision — PENDING OWNER APPROVAL:** fold-consistency role, count if hard, and improvement direction. No fold count is proposed here.

## E. Hostname parser/canonicalization contract

### E.1 Scope

**Fact.** The current analyzer strips whitespace, rejects dangerous schemes, requires `http`/`https` when `://` is present, prefixes `https://` when absent, uses `urlsplit`/`urlunsplit`, removes a root `/`, lowercases `parsed.hostname`, and detects IP literals with `ipaddress.ip_address`. (Evidence: `detection/url_analyzer.py` lines 25–74; `docs/stage_2_12_readiness_resolution.md` §G.1.)

**Recommendation.** The following contract applies only to the eight confirmatory hostname features. Existing baseline features remain under Stage 2.5 semantics. No parser or implementation code is authorized by this proposal.

### E.2 Proposed rule table

| # | Item | Proposed deterministic rule | Status |
|---|---|---|---|
| 1 | Lowercase normalization | Use the pinned parser's hostname extraction, then lowercase the ASCII hostname before feature or key derivation. Pin the Python/IDNA environment in the approved addendum. | Resolved from local evidence for ASCII; Unicode direction PENDING OWNER APPROVAL |
| 2 | Root path equivalence | Validate `https://example.com` ≡ `https://example.com/`; host features must not read path. | Resolved from Stage 2.5 |
| 3 | Trailing dots | Remove exactly one terminal dot for label splitting and grouping; record a diagnostic. Do not silently remove multiple dots. | PENDING OWNER APPROVAL |
| 4 | Empty hostnames | Reject and count; do not impute a hostname. | Resolved from local implementation |
| 5 | Malformed hostnames | Reject/exclude with reason counts; no error-derived sentinel feature. | PENDING OWNER APPROVAL |
| 6 | IPv4 | Detect with pinned `ipaddress.ip_address`; report separately; do not treat dotted octets as ordinary labels. A single constant/exclusion policy for all eight features must be frozen. | Detection resolved; feature policy PENDING OWNER APPROVAL |
| 7 | IPv6 | Parse bracketed literals as addresses, not colon-separated labels; apply the frozen address policy and report separately. | PENDING OWNER APPROVAL |
| 8 | Userinfo | Use `parsed.hostname` only; never include `@...` in candidate features. Existing `at_symbol_count` remains unchanged. | Resolved from local implementation |
| 9 | Ports | Use `parsed.hostname`; never use port or default-port status in candidate features. | Resolved from local implementation |
| 10 | Unicode | Preserve raw Unicode only as provenance/diagnostic metadata; core features use the frozen ASCII representation. | PENDING OWNER APPROVAL |
| 11 | Punycode/IDNA | Use the frozen ASCII representation for core features; IDN/Punycode flags remain a separate blocked arm. Never infer maliciousness from encoding. | PENDING OWNER APPROVAL |
| 12 | Scheme-relative URLs | Reject authority-less forms such as `//host/path` under the frozen validation contract. | PENDING OWNER APPROVAL |
| 13 | Empty labels/consecutive dots | Do not silently drop empty internal labels; treat them as malformed under the frozen policy. | PENDING OWNER APPROVAL |
| 14 | Label-length calculation | Compute all lengths, ratios, and positions from labels of the frozen hostname string only. Use Python `len` on ASCII labels and Stage 2.10's mean-over-ties rule. | Formula resolved; depends on items 1, 3, 10–11 |
| 15 | Missing-value representation | No test-derived imputation. Invalid rows are rejected with counts, or valid address hosts receive one frozen constant policy. | PENDING OWNER APPROVAL |
| 16 | Canonical hostname key | Use the frozen lowercase, trailing-dot-stripped ASCII hostname key for features and strict grouping. No online PSL, brand list, or reputation service. | PENDING OWNER APPROVAL |

### E.3 Local impact facts

**Fact.** Read-only revalidation found `220,077` parsed hostnames, `36` `Domain`/hostname mismatches, `606` IPv4 hosts, `151` punycode-hostname rows, `2` non-ASCII URLs, `10` userinfo rows, `0` IPv6 hosts, `0` trailing-dot hosts, and `0` scheme-relative rows. (Evidence: read-only inspection of `datasets/raw/phiusiil_phishing_url_dataset.zip` during Stage 2.12 and independently revalidated during Stage 2.13; see `docs/stage_2_13_readiness_resolution.md` §H.)

**Recommendation.** Freeze one hostname key for both feature derivation and leakage grouping. Do not let a parser choice create equivalent hostnames that fall into different folds.

## F. Leakage-control design

### F.1 Revalidated local facts

**Fact.** The approved archive contains `235,795` source rows; `425` exact URL duplicates were removed, leaving `235,370` rows. There are `220,086` distinct normalized `Domain` values and `220,077` distinct parsed hostnames. (Evidence: read-only ZIP audit; `models/model_utils.py` lines 81–93; `provenance.json` §dataset.)

**Fact.** Under the reference `Domain`-grouped split, exact `Domain` overlap is zero in all five folds, but exact parsed-hostname overlap remains in keys `[3, 4, 4, 3, 4]` and test rows `[3, 4, 5, 4, 6]`. (Evidence: Stage 2.13 read-only fold-index revalidation for overlap audit only; no model fit or candidate metric.)

**Fact.** The canonical-key audit found `234,897` keys, `473` multi-row keys covering `946` rows, and `1` mixed-label canonical-key group. There are `461` root slash/no-slash counterpart groups. Coarse last-two-label family overlap was `[1970, 1864, 1856, 1914, 1937]` keys per fold and `[15477, 15067, 14821, 14896, 15050]` test rows per fold. This heuristic is diagnostic only and is not a registrable-domain algorithm. (Evidence: `docs/stage_2_7_feature_research.md` §F; Stage 2.13 read-only revalidation.)

**Fact.** No approved PSL version/licence, brand list, family source, persisted fold-ID artefact, or frozen stricter split exists locally. (Evidence: local file review; `docs/stage_2_10_experiment_a_protocol.md` §§G.2, L; `docs/stage_2_11_readiness_stoppage_report.md` §H; `docs/stage_2_12_readiness_resolution.md` §H.)

### F.2 Proposed design

**Recommendation — primary arm:** retain the existing `Domain`-grouped reference split for comparability with Stage 2.6, with strict overlap auditing for exact URLs, `Domain`, normalized hostname, canonical-equivalent URLs, and diagnostic coarse-family keys.

**Recommendation — sensitivity arm:** add a separately labelled stricter normalized-hostname grouped sensitivity analysis. Freeze the hostname key only after the parser contract is approved. Re-evaluate the corrected ten-feature baseline under exactly the same stricter folds as the candidate. Never compare a candidate from one split with a baseline from another.

**Recommendation — family arm:** report coarse last-two-label overlap as diagnostic only. Do not call it registrable-domain independence. A composite hostname/family or PSL-backed split requires an approved offline source with pinned version, licence, and provenance.

**Recommendation — reproducibility:** before any candidate result is visible, persist fold IDs, grouping keys, fold sizes, class support, seed, overlap reports, parser version, environment, and dataset/model hashes.

**Owner decision — PENDING OWNER APPROVAL:** approve the two-arm design, the final hostname key, the bootstrap seed/configuration, and whether an approved offline family/registrable-domain source will be supplied.

### F.3 Limitation

**Fact/interpretation.** Exact-hostname disjointness does not establish website-family or registrable-domain independence. Local evidence supports a stricter hostname sensitivity arm but cannot establish family-level independence without additional approved evidence.

## G. Evaluation and uncertainty methods

**Fact.** Stage 2.10 freezes the primary endpoint as paired fold-level phishing-F1 differences and pooled out-of-fold F1 at the fixed threshold, with domain-preserving paired bootstrap confidence intervals. (Evidence: `docs/stage_2_10_experiment_a_protocol.md` §I.)

**Recommendation.** For each arm:

1. report accuracy, precision, recall, F1, FP count/rate, FN count/rate, confusion matrix, PR-AUC, ROC-AUC, and class/stratum support;
2. report all five paired metric deltas and the pooled out-of-fold delta;
3. bootstrap by the arm's frozen grouping unit, with baseline and candidate paired records moving together;
4. report intervals as uncertainty, not as calibrated probabilities;
5. fit preprocessing only on training folds;
6. treat individual ablations as exploratory and prespecify multiplicity handling if exploratory claims are made;
7. never describe raw `predict_proba()` output as a calibrated real-world probability.

**PENDING OWNER APPROVAL:** bootstrap seed, resampling count/configuration, and exploratory multiplicity method if exploratory claims are intended.

## H. Acceptance/rejection framework

**Recommendation.** The confirmatory comparison is B1 versus B0 only. Acceptance requires all Stage 2.10 conditions, with owner-controlled fields inserted before evaluation:

1. root-path invariance passes with zero prediction changes;
2. leakage and overlap checks pass under the frozen design;
3. parser, feature, gate, and fold-ID addenda were frozen before evaluation;
4. paired `ΔF1` point estimate meets or exceeds `δ_F1` — **PENDING OWNER APPROVAL**;
5. grouped bootstrap interval excludes no improvement under the frozen reporting convention;
6. fold-consistency rule passes if adopted as a hard gate — **PENDING OWNER APPROVAL**;
7. FP constraint passes under the single approved primary denominator — **PENDING OWNER APPROVAL**;
8. gain survives redundancy ablations, including label-count and count re-encoding controls;
9. gain is not confined to exact-slash rows and persists in at least one non-artifact stratum;
10. no single terminal label, family, brand, or template accounts for the gain;
11. optional external-evidence features remain excluded unless separately approved in advance;
12. independent locked evaluation is completed before any promotion, deployment, or real-world claim.

**Rejection/stop conditions:** invariance failure, leakage, unresolved parser or provenance rule, canonical-equivalent variants crossing folds, use of test-fold information to design features or lists, post-hoc gate changes, network access, or any candidate result being used to select a threshold or acceptance value.

## I. Remaining owner approvals

The following are deliberately unresolved and require explicit owner approval before preregistration:

1. numeric absolute `δ_F1` with workload/cost rationale;
2. primary FP metric, denominator, baseline reference, allowed increase or non-inferiority margin, and operational justification;
3. fold-consistency role, hard count if any, and improvement direction;
4. parser/canonicalization policy for trailing dots, malformed hosts, IPv4/IPv6 feature handling, Unicode/IDNA representation, scheme-relative URLs, empty labels, missing values, and canonical hostname key;
5. two-arm leakage design, final strict grouping key, and bootstrap seed/configuration;
6. whether an approved offline PSL/registrable-domain or family source will be supplied;
7. explicit authorization to create a separate preregistration document after the above are resolved.

## J. Additional evidence requirements

**Fact/interpretation.** The following cannot be manufactured from current local evidence without owner input or new approved artefacts:

- manual-review workload and missed-phishing cost;
- deployment FP tolerance and legitimate-domain false-alert cost;
- lightweight latency/model-size budget for the advisory client;
- approved offline PSL/brand/family provenance with version and licence;
- persisted fold IDs and overlap artefacts for the reference and strict arms;
- independent labelled cohort with timestamps and a trusted forward-time cutoff;
- pinned environment reconciliation for observed numpy `2.5.4` versus provenance `2.5.5`.

## K. Candidate results statement

**Fact.** No candidate result has been observed in Stage 2.13. No candidate feature was extracted, no model was trained or evaluated, no cross-validation metric was calculated, no threshold was selected, and no acceptance value was chosen from data.

## L. Authorization statement

**This document does not authorize Experiment A.** It is a proposed addendum for owner review only. It does not authorize preregistration, implementation, training, evaluation, model promotion, threshold changes, production changes, extension changes, Stage 3 work, network access, or dataset/dependency download.

**Stop condition:** await explicit project-owner approval and required evidence.
