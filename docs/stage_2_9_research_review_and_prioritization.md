# Stage 2.9 — Research Review and Experiment Prioritization

Date: 2026-11-28  
Scope: research review and planning only. No feature was implemented, no model was trained or evaluated, no threshold, model configuration, or fusion rule was changed, no dataset or external material was acquired, no network request was made, and no Stage 3 work was started. The Stage 2.8 report was read and verified but not modified.

## A. Executive summary

- Stage 2.8 remains a sound planning document: it preserves the Stage 2.5 root-path correction, treats the corrected model as a research baseline rather than a validated detector, requires identical grouped folds, and forbids promotion from in-dataset gains alone.
- The review recommends **Experiment A — hostname structure** as the first experiment to conduct. The strongest reason is evidential fit: Stage 2.7 observed that corrected false negatives had slightly fewer hostname labels (3.04 vs 3.18) and shorter longest labels (11.52 vs 13.87), while the existing `dot_count` cannot represent label order or placement. This is a direct, local, falsifiable gap in the current representation.
- Experiment A is not recommended merely because it is easier. It is first because it tests a specific inherited limitation with data already present, without live network evidence, and because its failure modes can be separated with ablations and grouped leakage controls.
- **Experiment C — URL structure and obfuscation** ranks second. It is locally feasible and can improve interpretability, but its strongest subfeatures (query strings, ports, userinfo, percent encoding) have very weak support among corrected false negatives, and path-derived features carry a material risk of recreating the Stage 2.5 shortcut.
- **Experiment F — evidence-fusion complementarity analysis** ranks third despite its importance. Stage 2.8 describes it as “analysis only,” but a reproducible complementarity study requires a persisted, labelled, per-URL evidence matrix. The repository currently contains no such log: deeper analysis returns evidence JSON at request time, and multiple sources require live network access. F is therefore dependency-blocked until evidence capture, rights, privacy, and missing-evidence semantics are approved.
- Stage 2.8 needs several qualifications, not replacement: its “moderate aggregate support” for hostname structure is better described as **suggestive**; its claim that legitimate hosts are often shallow is an unmeasured assumption; and its “data availability” rating for F overstates readiness.
- Every future result from A or C would still be **in-dataset diagnostic evidence**. No real-world generalization, universal brand coverage, calibrated probability, or autonomous-detection claim is supported without a locked, independently labelled cohort.

## B. Research baseline and inherited limitations

### B.1 Authoritative baseline

The promoted research artifact is a `StandardScaler` → `LogisticRegression` pipeline with ten URL-derived features in a fixed order: `url_length`, `hostname_length`, `path_length`, `dot_count`, `hyphen_count`, `at_symbol_count`, `digit_count`, `uses_https`, `uses_ip_address`, `suspicious_keyword_count`. Stage 2.5 canonicalization maps a raw root `/` to an empty path and `_meaningful_path_length()` maps both `""` and `/` to 0. That correction is fixed and must not be reversed to recover in-dataset metrics.

Stage 2.6 five-fold grouped results, inherited unchanged:

- Accuracy: **0.952386 ± 0.000470**
- Phishing precision: **0.974312 ± 0.001706**
- Phishing recall: **0.912575 ± 0.001746**
- Phishing F1: **0.942431 ± 0.000583**
- Pooled confusion matrix, rows actual `[0=legitimate, 1=phishing]`, columns predicted `[0, 1]`: **`[[132431, 2419], [8788, 91732]]`**

The dominant error concentration is structural within PhiUSIIL: 7,582 of 8,788 corrected false negatives (86.3%) had an exact raw `/` path. All 32,722 exact-slash rows and all 27,284 non-root rows are phishing in this archive, while all 134,850 legitimate rows are root-no-slash URLs. This is an observed collection association, not a causal or universal law.

### B.2 Observed findings, interpretations, assumptions, and proposals

| Category | Examples from Stage 2.5–2.8 | Proper status |
|---|---|---|
| Observed | Fold metrics, pooled confusion matrix, FN path concentrations, correlations, Stage 2.7 derived label-length and count statistics | Direct measurements within PhiUSIIL under the corrected feature definition |
| Interpretation | The slash/path pattern is a collection artifact interacting with removal of a shortcut | Strong local inference; not proof about real URLs or label correctness |
| Assumption | Label order/placement carries portable information; legitimate hosts are often shallow; evidence sources may be complementary | Untested premises that experiments must test, not facts |
| Proposal | Add hostname structure features, add URL structure features, measure fusion complementarity | Plans with acceptance gates; no expected improvement has been demonstrated |

### B.3 Inherited limitations

- All evidence comes from one dataset and one label policy; no URL was visited or independently labelled.
- PhiUSIIL has no per-record timestamp; grouped holdout is neither external nor temporal validation.
- `Domain` grouping prevents exact `Domain` overlap but not all hostname, family, or template overlap: Stage 2.7 found 36 `Domain`/hostname mismatches, 3–6 exact-host overlaps per test fold, and substantial coarse-family overlap.
- Coefficient magnitudes and correlations are associational; `uses_https` is negative because every legitimate row is HTTPS in this archive.
- Raw logistic-regression output must not be described as calibrated real-world probability.
- The heuristic `risk_score` is a signal-weight sum, not a probability.
- The archive's 53 unused columns may be label-proximate or collected after labelling and are not safe features by default.
- No independent labelled dataset is established as available; no temporal validation has been completed.

## C. Critical review of Stage 2.8

### C.1 Strengths retained

- Correct preservation of the Stage 2.5 root canonicalization and explicit rejection of slash sensitivity.
- Correct treatment of the original model's higher metrics as a shortcut diagnostic rather than evidence of superior real-world detection.
- Explicit comparison of A–F, a three-experiment shortlist, acquisition checklist, grouped evaluation protocol, counterfactual robustness, and acceptance criteria.
- Explicit separation of published background research from MimicTrace AI hypotheses.
- Correct bibliographic author names after the Stage 2.8 correction: R8 names A. Costello and R9 names J. Klensin.

### C.2 Statements requiring qualification or correction

These qualifications are recorded here; the Stage 2.8 file is not modified.

1. **“Moderate aggregate support” for hostname structure is too strong.** Stage 2.7 found small aggregate differences (hostname label count 3.04 vs 3.18; longest label 11.52 vs 13.87) and explicitly rejected a broad “dot-heavy false negative” rule. The evidence is suggestive of a representation gap, not confirmatory of a hostname-feature gain.
2. **“Legitimate hosts often have stable, shallow registrable structures” is an assumption.** It was not measured as a portable property. It must be tested against legitimate controls and regional/new-gTLD examples before being used as a rule.
3. **Hostname label count is not independent of `dot_count`.** For standard hostnames, label count is essentially `dot_count + 1`. A defensible Experiment A must test residual, non-redundant structure: label-length distribution, placement relative to the registrable domain, token order, and per-label density—not merely re-encode dot count.
4. **Brand-token and public-suffix features are not trivial add-ons.** They introduce list provenance, version, licence, regional-bias, and double-counting questions. Stage 2.7 already classifies brand-to-domain evidence as a hypothesis requiring a frozen list.
5. **Stage 2.8 overstates F data readiness.** Its matrix says “Available signals locally; external evidence not cleared.” The code confirms that signals are wired into `/api/analyze/deeper`, but no persisted labelled evidence log was found. A complementarity experiment cannot be measured from ephemeral responses or synthetic assumptions.
6. **F is not merely “analysis only.”** Analysing complementarity requires reproducible per-URL evidence capture, source statuses, timestamps, and rights/privacy approval for any live or cached evidence. Calling it analysis-only understates dependency burden.
7. **Expected-value wording is prospective.** Statements such as “moderate gain” are hypotheses; no candidate feature or fusion change has produced a measured gain.
8. **R11 and R12 remain incompletely pinned.** Unicode UTR #39 revision and Public Suffix List version/licence are not fixed locally. They must be pinned before any experiment that uses them.
9. **Stage 2.8 acceptance margins are correctly symbolic.** They must be frozen from deployment constraints and validation variability before any candidate evaluation; no numeric gate should be invented retrospectively.

### C.3 Overall judgment

Stage 2.8 is valid as a research plan. The qualifications above change readiness ratings and protocol detail, not the scientific direction. A remains the best first test because its hypothesis is tied to a measured representational gap; C and F remain necessary but should not lead.

## D. Experiment A assessment — Hostname structure

### D.1 Research question and hypothesis

Question: can hostname label structure provide incremental phishing-detection information beyond the existing ten features without restoring the root-path shortcut?

Primary hypothesis: a prespecified set of non-redundant hostname-structure features improves out-of-fold phishing F1 relative to the corrected baseline under identical `Domain`-grouped folds, with no false-positive budget regression and no root-invariance failure.

Null hypothesis: the incremental F1 change is zero or below a predeclared practical-improvement margin. The numeric margin is unresolved and must be set before evaluation.

### D.2 Expected research contribution

The contribution is a representation-level test: determine whether information lost by `dot_count` and `hostname_length`—label order, longest-label structure, label-length dispersion, and placement of digit/hyphen-bearing labels—carries incremental signal. A positive result would guide feature design; a negative result would bound what URL-only lexical structure can achieve in this archive. No deployment or generalization contribution follows from in-dataset results alone.

### D.3 Relationship to Stage 2.5–2.7

- Stage 2.5 fixed the root-slash defect; A must inherit that canonicalization unchanged.
- Stage 2.6 showed that `path_length`, `url_length`, and `digit_count` dominate corrected coefficient mass and are highly correlated, while `dot_count` has associational but coarse meaning.
- Stage 2.7 showed false negatives had slightly fewer labels and shorter longest labels, but similar `dot_count` to true positives. It also showed that brand-like descriptions were supported by examples, not by aggregate dot-count separation.

### D.4 Potential to address current limitations

A can address representation blindness to label order and placement. It cannot, by itself, resolve the 7,582 exact-slash false negatives that were missed because the corrected canonical form removed a near-perfect in-dataset separator. It also cannot establish brand impersonation without frozen brand evidence, nor real-world validity without external data.

### D.5 Data availability and data-quality requirements

URL strings, `Domain`, and labels are available in the approved archive for an in-dataset grouped study. No new acquisition is needed for that limited purpose. An optional public-suffix list requires version and licence review. Brand-token features require a frozen, provenance-documented list and should be treated as a separate ablation because they overlap Experiment F concerns. An independent labelled cohort remains unresolved.

### D.6 Risk of leakage or shortcut learning

Risk is medium. `Domain` grouping is necessary but insufficient; family/template overlap remains. Features based on terminal labels or TLDs can memorize archive-specific templates. Label count alone duplicates `dot_count`. Brand-token rules can leak if built from held-out errors or bias against legitimate partners and regional domains. All preprocessing, lists, and parsing rules must be frozen before folds are opened.

### D.7 Experimental complexity and implementation effort

Deterministic label statistics are low effort. Registrable-domain-aware placement features are medium effort because they require a pinned offline suffix list. Brand-token variants add list governance and per-brand false-positive analysis. Reusing the existing grouped pipeline keeps training effort modest, but no implementation is authorized by this review.

### D.8 Evaluation methodology and appropriate baselines

Baseline: the corrected ten-feature pipeline on identical folds, fixed 0.5 threshold, same scaler and classifier settings. Candidate: baseline plus prespecified feature families, evaluated as complete family additions and ablations. Fold-level and pooled results must be reported; pooled-only improvement is insufficient.

### D.9 Required statistical analysis

Report paired fold-level ΔF1 and pooled out-of-fold ΔF1 with uncertainty from a domain-preserving bootstrap. Report precision, recall, FP, FN, PR-AUC (supplementary), and ROC-AUC (ranking only). Predeclare the fold-consistency requirement and multiplicity handling for secondary analyses. Five folds alone provide limited power; uncertainty must accompany any improvement claim.

### D.10 Reproducibility

Reproducibility is high relative to C and F: inputs are local and deterministic. Record dataset hash, model hash, parser version, suffix-list version if used, feature definitions, fold IDs, seeds, library versions, commands, and generated metric files. No candidate artifact may be promoted by this experiment.

### D.11 Expected failure modes

- No incremental signal after conditioning on existing length/count features.
- Gain confined to exact-slash or non-root artifact strata.
- Gain driven by a single TLD, brand, or domain family.
- Increased false positives on legitimate deep or regional hostnames.
- Redundant re-encoding of `dot_count` misread as improvement.
- Root-invariance failure through accidental raw-URL handling.

### D.12 Dependencies and blockers

Required before execution: frozen feature families, parser version, decision margins, FP budget, grouped-fold IDs, leakage checks, and a slash/no-slash invariance harness. Optional brand/PSL features require rights and version approval. Independent evaluation is a blocker for any generalization claim, not for the in-dataset diagnostic itself.

### D.13 Continue, revise, or abandon

- **Continue** if invariance passes, leakage checks pass, the primary improvement exceeds the predeclared margin with uncertainty excluding no improvement, FP stays within budget, and the gain survives non-artifact strata and leave-family/TLD sensitivity checks.
- **Revise** if the gain is concentrated in one stratum, family, TLD, or redundant feature, or if FP rises materially on legitimate deep-host controls.
- **Abandon** if invariance fails, leakage is found, no incremental value remains after ablation, or an independent locked cohort contradicts the in-dataset result.

## E. Experiment C assessment — URL structure and obfuscation

### E.1 Research question and hypothesis

Question: can explicit URL component structure improve detection or error interpretability without recreating the Stage 2.5 slash shortcut?

Hypothesis: deterministic structure and encoding features add incremental information beyond length/count features, while preserving slash/no-slash invariance.

### E.2 Expected research contribution

The contribution is mainly representational and diagnostic: identify whether authority, encoding, query-shape, and path-token structure explain errors that coarse counts cannot. It may also improve robustness analysis under controlled URL transformations. It is not expected, on current evidence, to resolve the dominant exact-slash error concentration.

### E.3 Relationship to Stage 2.5–2.7

Stage 2.6 showed that queries are visible only through length and digit count. Stage 2.7 found 20 query-bearing false negatives, 26 phishing URLs with ports, 10 with userinfo, and no false negatives in those groups; percent encoding appeared in 883 phishing rows and no false negatives. Non-root path presence is perfectly class-separated in this archive, making generic path indicators a shortcut risk.

### E.4 Potential to address current limitations

C can make error analysis more faithful to URL semantics and may expose obfuscation patterns invisible to substring keyword counting. It cannot validate adversarial robustness from PhiUSIIL alone because local coverage is sparse. Any controlled transformation used here must be a counterfactual robustness test, not a source of synthetic performance results.

### E.5 Data availability and data-quality requirements

Raw URL strings are available locally. The challenge is definitional rather than volumetric: canonicalization order, percent-decoding equivalence, default-port normalization, userinfo parsing, IPv6 literals, and repeated encoding require a pinned parser and explicit rules. Query values may contain personal data and must not be retained in reports.

### E.6 Risk of leakage or shortcut learning

Risk is medium-high. A generic “has non-root path” feature would directly restore the removed shortcut. Encoded-separator or keyword features can be archive-specific. Transformations that change parsing semantics must not be treated as label-preserving. Root canonicalization invariance is therefore a hard gate.

### E.7 Experimental complexity and implementation effort

Effort is medium. Superficial counts are easy, but careful parser-preserving feature definitions and equivalence rules are not. The experiment requires more semantic review than A and more counterfactual testing than F at the feature level.

### E.8 Evaluation methodology and appropriate baselines

Baseline is the corrected ten-feature pipeline on identical folds. Candidate feature families should be added separately: authority anomalies, encoding, query shape, and path tokens. Path-token features must be stratified by root/exact-slash/non-root and tested for shortcut reintroduction.

### E.9 Required statistical analysis

Use the same paired grouped protocol as A. Because many subfeatures have tiny support, report counts first and suppress rate-based interpretation where support is inadequate. Do not admit a feature supported by only a handful of rows.

### E.10 Reproducibility

Reproducibility is medium-high if the parser revision, decoding order, normalization table, and canonicalization rules are pinned. Without those pins, results are not reproducible across parser versions.

### E.11 Expected failure modes

- Reintroduction of slash or non-root path sensitivity.
- Ambiguous percent-decoding changing the parsed host or authority.
- False positives from legitimate encoding, ports, redirects, or query complexity.
- No measurable gain because the target error group lacks the relevant structures.
- Privacy leakage through raw query values in logs or reports.

### E.12 Dependencies and blockers

Required: pinned parser, explicit equivalence rules, root-invariance harness, support thresholds for sparse strata, and a privacy rule for query values. Enriched adversarial or encoded cohorts are required before robustness claims.

### E.13 Continue, revise, or abandon

- **Continue** if invariance holds, features have adequate support, and incremental value survives ablation and non-artifact stratification.
- **Revise** if gains come from only one sparse subfeature or if decoded forms create inconsistent parsing.
- **Abandon** if any slash/path shortcut returns or if FP increases on legitimate encoded/query-rich URLs.

### E.14 Legitimate complexity versus malicious intent

Encoding, ports, userinfo-like tokens, query parameters, and multi-segment paths are common in legitimate applications. They are evidence of structure, not intent. A feature may be retained only if its incremental relationship to the label is measured under grouped, leakage-controlled evaluation; it must not be treated as suspicious merely because it is unusual.

## F. Experiment F assessment — Evidence-fusion complementarity

### F.1 Research question and hypothesis

Question: do existing evidence sources contribute independent or complementary information to the URL-model prediction, and where do they double-count the same underlying fact?

Hypothesis: some evidence sources provide incremental information conditional on others; this is plausible but unmeasured. The null hypothesis is that apparent contributions are redundant or driven by missingness patterns and correlated signals.

### F.2 Expected research contribution

The contribution is methodological and safety-relevant: it can determine whether fusion confidence is justified, identify correlated evidence groups, and define honest handling of inconclusive assessments. It must not be presented as improved detection performance unless measured on labelled data.

### F.3 Relationship to Stage 2.5–2.7

Stage 2.8 identifies double-counting risks between hostname/brand signals, HTTPS/TLS signals, path/HTML signals, and domain-age/graph novelty. Stage 2.7 classifies infrastructure evidence as long-term and warns that timing can leak labels. F inherits these cautions.

### F.4 What the code currently shows

Read-only inspection of the current working tree shows:

- `/api/analyze/lite` uses URL features, the optional local model, and `fuse_evidence()`; it makes no target-site network evidence collection.
- `/api/analyze/deeper` assembles `html`, `dns`, `domain`, `tls`, `brand`, `visual`, and derived `relationships`, then calls `fuse_evidence()` with URL features and model prediction.
- `EvidenceRecord` supports `observed`, `unavailable`, `error`, and `not_run` statuses with explicit uncertainty lists.
- Fusion converts source observations into signal IDs, de-duplicates them, applies group caps, computes a heuristic 0–100 `risk_score`, and uses source availability to produce `sufficient`, `partial`, or `limited` evidence sufficiency and possible `inconclusive` verdicts.
- `risk_score` is explicitly not a probability.

### F.5 Data availability and reproducibility

No persisted labelled evidence matrix was found. Candidate data files are limited to the PhiUSIIL archive, manifests, and provenance metadata; evidence results are returned at request time and are not stored. Deeper evidence can require live network access and may be unavailable or error. Therefore F currently has low data readiness. A reproducible study needs a frozen log with URL ID, label, fold ID, source name, status, observation, uncertainty, collection timestamp, collection mode, fusion signal IDs, sufficiency, verdict, and rights/provenance fields.

### F.6 Risk of leakage or shortcut learning

Risk is medium-high. Infrastructure observations collected after labelling may encode the outcome; cached snapshots may have unequal coverage; brand, TLS, and graph signals can be correlated with URL text. Missing evidence is not equivalent to benign evidence. Conditional analyses must model missingness explicitly and preserve `unavailable`/`error`/`not_run` distinctions.

### F.7 Experimental complexity and implementation effort

Effort is high relative to A and C because the prerequisite is instrumentation and governance, not merely model fitting. It requires approval for evidence capture, privacy review, terms-of-use review, safe sandboxing for any live source, and a locked labelled cohort. No synthetic evidence values may be substituted.

### F.8 Evaluation methodology and appropriate baselines

Baseline is the URL-model prediction alone, then incremental conditional models adding evidence groups. Evaluate per-source availability, pairwise association, conditional incremental value, and changes in inconclusive verdicts. Do not change production weights, thresholds, or verdicts as part of this experiment.

### F.9 Required statistical analysis

Use grouped evaluation and report uncertainty. Analyse missingness patterns, conditional associations, and incremental discrimination/calibration only where labels and coverage are adequate. Report sparse strata as counts without rate interpretation.

### F.10 Reproducibility

Reproducibility is currently low because no evidence log exists. It becomes feasible only after a pinned capture schema, source versions, timestamps, and collection rules are approved and recorded.

### F.11 Expected failure modes

- Evidence sources are correlated and add no incremental value.
- Missingness, not signal, drives apparent complementarity.
- Live collection changes the URL or target state.
- Privacy, terms, or SSRF constraints prevent lawful capture.
- Inconclusive outputs are misread as safe or as model confidence.

### F.12 Dependencies and blockers

Critical blockers: no persisted evidence log, no approved labelled evidence cohort, unresolved rights/retention for external sources, unresolved privacy and sandboxing for live evidence, and no predeclared mapping from evidence statuses to analysis variables. These blockers make F unsuitable as the first executed experiment.

### F.13 Continue, revise, or abandon

- **Continue** if a locked labelled evidence matrix exists with documented rights, timestamps, statuses, and coverage, and conditional value is measured without fusion changes.
- **Revise** if coverage is skewed or missingness dominates.
- **Abandon** for now if rights, privacy, or capture reproducibility cannot be established.

## G. Comparative prioritization matrix

No weighted score is used. Ratings are qualitative planning judgments derived from Stage 2.6–2.8 evidence and read-only code review; they are not experimental results. For leakage risk, lower is better.

| Criterion | A: Hostname structure | C: URL structure/obfuscation | F: Evidence-fusion complementarity |
|---|---|---|---|
| Research value | Medium–High: directly tests a measured representation gap | Medium: improves structural diagnosis; weak link to dominant errors | High in principle: tests fusion safety, but currently conditional |
| Feasibility | High for deterministic features; Medium with PSL/brand variants | Medium: requires careful parsing and equivalence rules | Low: requires evidence capture and approvals |
| Data readiness | High for in-dataset diagnostic; external cohort unresolved | Medium–High: URLs available, but target strata sparse | Low / insufficient: no persisted labelled evidence log |
| Leakage risk | Medium: family/template and brand/TLD memorization | Medium–High: slash, non-root, and encoding shortcuts | Medium–High: correlated evidence, post-label timing, missingness |
| Novelty or contribution | Medium: conditional value of non-redundant hostname structure | Medium: semantic URL representation and robustness | Medium–High: complementarity and double-counting diagnosis; no novelty claim |
| Reproducibility | High with frozen parser/definitions | Medium–High with pinned parser and decoding rules | Low until capture schema and timestamps exist |
| Expected implementation effort | Low–Medium; Medium if PSL/brand evidence is used | Medium; semantic rules add effort | High; instrumentation and governance precede analysis |
| Dependency burden | Low–Medium; external generalization unresolved | Medium; parser pin and support checks required | High; rights, privacy, sandboxing, labelled evidence log, and capture approval |

### Rating explanations

- **A research value:** rated above C because Stage 2.7 measured a small but concrete hostname-structure difference and identified label-order blindness; rated below F's theoretical value because A addresses only one URL-only representation gap.
- **A feasibility and reproducibility:** deterministic parsing of local URLs is directly repeatable. The rating drops if PSL or brand-list features are included without frozen provenance.
- **C data readiness:** raw URLs exist, but the false-negative subgroups that motivate encoding, port, userinfo, and query features are sparse. Support, not file availability, is the limiting factor.
- **C leakage risk:** rated higher than A because non-root path presence is perfectly class-separated in PhiUSIIL and because decoding can change URL semantics.
- **F data readiness and feasibility:** rated low because the repository has no labelled evidence log and deeper analysis is request-time and partly network-dependent. This is the decisive difference from Stage 2.8's more optimistic framing.
- **F contribution:** high in principle because double-counting can corrupt confidence, but no performance benefit is assumed.

### Overall ranking

1. **A — Hostname structure**
2. **C — URL structure and obfuscation**
3. **F — Evidence-fusion complementarity analysis**

### Strongest reason for first-place selection

A is the only candidate that combines a direct local observation, immediately available inputs, deterministic reproducibility, and a clean falsification design. It tests whether the representation gap identified in Stage 2.7 is real and incremental, without inventing external evidence or risking the root-path shortcut.

### Main reason each alternative is not first

- **C:** the dominant error group is ordinary root URLs with few queries, ports, userinfo strings, or encoded characters; C is more about representation completeness and robustness than the measured gap. Its shortcut risk is also higher.
- **F:** complementarity cannot be measured without a labelled, reproducible evidence matrix. The required capture and approval work is a prerequisite, not an experiment that can begin now.

### Conditions that could change the ranking

- A locked, labelled evidence matrix with timestamps and rights becomes available: F could move first because fusion safety gates every later combination.
- An enriched obfuscation/IDN/adversarial cohort becomes available: C could move above A.
- A's gain disappears under non-redundancy and family/template controls: A should be deprioritized in favour of C or F.
- PSL/brand-list rights cannot be resolved: A remains executable in a narrower deterministic form, but its expected contribution falls.
- The deployment FP budget is set so tightly that any structural-feature false-positive increase is unacceptable: the ranking should be revisited before execution.

### Critical blockers before execution

- Predeclared practical-improvement margin and FP budget.
- Frozen parser version and canonicalization/feature definitions.
- Verified grouped-fold IDs and stricter hostname/family overlap checks.
- Root-invariance harness operational.
- PSL/brand-list provenance and licence if those variants are included.
- Independent labelled cohort before any promotion or generalization claim.
- For F only: approved evidence-capture schema, rights, privacy, sandboxing, and labelled evidence log.

## H. Recommended experiment and justification

**Recommendation: conduct Experiment A first.**

This is not an ease-based choice. The decision follows a three-part evidential chain:

1. **Measured gap:** Stage 2.7 found that false negatives differ modestly in hostname label count and longest-label length, and Stage 2.8 correctly identifies that `dot_count` cannot encode label order or placement.
2. **Falsifiable mechanism:** non-redundant hostname-structure features can be defined in advance, added to the corrected baseline, and tested under identical grouped folds with ablations that isolate redundancy and template effects.
3. **Contained risk:** A stays local, deterministic, and URL-only. Its main risks—family/template leakage, brand/TLD overfit, and false positives on legitimate deep hostnames—are measurable and can be predeclared as rejection gates.

C is a valid second experiment because it addresses semantic URL representation, but its evidence is weaker and its shortcut risk is higher. F is scientifically important but cannot yet produce reproducible evidence; it should be prepared in parallel as a prerequisite track, not run as the first experiment.

A positive A result would justify a follow-up on placement/brand evidence, conditional on frozen provenance and independent validation. A null or negative result would still be useful: it would show that the observed aggregate hostname differences do not translate into incremental grouped detection signal.

## I. Proposed first-experiment protocol — Experiment A

This protocol is a proposal only. No step in this section is authorized for execution by Stage 2.9.

### I.1 Research objective

Test whether prespecified, non-redundant hostname-structure features add incremental phishing-detection signal to the corrected ten-feature logistic baseline under identical five-fold `Domain`-grouped evaluation, while preserving root-path invariance and controlling false positives.

### I.2 Hypotheses

- **H1:** adding the frozen hostname-structure feature family F_A to the baseline produces a positive out-of-fold ΔF1 exceeding a predeclared practical-improvement margin δ_F1, with no FP-budget regression and no invariance failure.
- **H0:** ΔF1 ≤ δ_F1, or the apparent gain is explained by redundant features, artifact strata, or leakage.
- **Secondary H2:** any gain persists in root-no-slash and non-root strata, not only in exact-root-slash rows.
- **Secondary H3:** the gain is not driven by a single TLD, brand, domain family, or hostname template.

δ_F1, the fold-consistency count, and FP budget are **unresolved**; they must be set before evaluation from validation variability and deployment constraints.

### I.3 Independent and dependent variables

Independent variable: presence/absence of frozen feature family F_A, tested through:

- **L1:** label-length distribution measures (longest label length, label-length dispersion) excluding raw label count alone.
- **L2:** placement measures (position of longest/numeric/hyphen-bearing label relative to registrable structure) only if a pinned offline suffix list is approved.
- **L3:** deterministic IDN/punycode presence flag; sparse and reported separately.
- **Optional L4:** frozen brand-token placement evidence, deferred until provenance, licence, and per-brand FP analysis are approved.

Existing ten features, classifier family, hyperparameters, and threshold are held fixed.

Dependent variables: primary pooled OOF F1 and paired fold ΔF1. Secondary: precision, recall, FP, FN, confusion matrices, PR-AUC, ROC-AUC, and stratified metrics. Calibration is not part of this experiment.

### I.4 Dataset and label requirements

Approved PhiUSIIL archive, deduplicated as in Stage 2.6/2.7; fields `URL`, `Domain`, and `label` only. Source labels map to model labels as previously recorded. No unused 53-column archive fields are admitted. An independent labelled cohort is required before any generalization claim and is currently unresolved.

### I.5 Inclusion and exclusion criteria

- Remove exact duplicate URLs using the frozen Stage 2.5–2.7 rule; report counts.
- Include parseable HTTP/HTTPS URLs; count and report parse failures under a frozen rule.
- Retain all path strata for diagnostics; do not exclude exact-slash rows, but never use raw slash as a feature.
- Exclude rows with unusable `Domain` or label only under a frozen rule; report exclusion counts.
- Do not retain raw query values or personal data in reports.

### I.6 Baseline comparison

Baseline: corrected ten-feature pipeline on the same folds, same scaler, same classifier settings, fixed 0.5 threshold. Candidate arms: baseline + L1; baseline + L1+L2; baseline + L1+L2+L3; optional baseline + L4 reported separately. No threshold or calibration tuning on held-out folds.

### I.7 Data preprocessing rules

- Use Stage 2.5 canonical URL semantics; raw `/` and no-slash roots must be equivalent.
- Pin parser/library versions before execution.
- Fit scaler and any imputation on training folds only.
- Freeze suffix lists, brand lists, and IDN handling before folds are opened.
- Do not learn lists, thresholds, or token rules from test errors.

### I.8 Domain-grouped evaluation strategy

Use `StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=42)` grouped by `Domain`, identical to Stage 2.6. Verify zero `Domain` and URL overlap. Additionally report exact-hostname overlap and registrable-family overlap where a validated offline list is available. Report fold sizes and class support.

### I.9 Leakage-prevention strategy

Freeze hypotheses, feature definitions, parser version, lists, folds, and metrics before candidate evaluation. No test-derived brand/TLD lists. No hyperparameter search on test folds; use nested validation if any choice remains. No calibration or threshold fitting on evaluation folds. Run leave-large-family and leave-high-frequency-TLD sensitivity analyses before accepting a gain.

### I.10 Metrics and statistical uncertainty

For every fold and pooled OOF: accuracy, phishing precision, recall, F1, FP, FN, confusion matrix, PR-AUC, and ROC-AUC. Use paired baseline-versus-candidate comparisons with domain-preserving bootstrap confidence intervals for ΔF1 and key secondary metrics. Report mean ± standard deviation and support. Define the fold-consistency requirement before evaluation.

### I.11 Ablation and sensitivity analysis

- Compare each feature family separately to isolate incremental value.
- Show that label count alone adds nothing beyond `dot_count`.
- Repeat with exact-slash rows removed or reported separately.
- Restrict to root-no-slash and non-root strata.
- Repeat without brand/PSL-derived features.
- Test sensitivity to suffix-list version and to high-frequency TLD/family groups.

### I.12 Root-path invariance regression requirement

For every validated slash/no-slash pair, candidate predictions must be identical after Stage 2.5 canonicalization. Zero prediction changes is a hard requirement; any failure rejects the candidate regardless of aggregate F1. No feature may use raw path slash presence as an input.

### I.13 Reproducibility requirements

Record report and source hashes, dataset hash, artifact hash, library versions, parser revision, fold IDs, seeds, feature definitions, exclusion counts, commands, and generated metric files. Preserve the promoted model and all existing work. No candidate artifact is promoted.

### I.14 Predeclared acceptance criteria

Acceptance requires all of:

1. Root-invariance test passes with zero prediction changes.
2. Leakage checks pass: no exact URL or `Domain` overlap; exact-host/family overlap reported; preprocessing training-only.
3. ΔF1 exceeds the predeclared δ_F1 with uncertainty excluding no improvement.
4. Fold-level improvement meets the predeclared consistency count.
5. FP rate remains within the predeclared deployment budget.
6. Gain persists outside the exact-slash artifact stratum.
7. No single brand, TLD, family, or template accounts for the gain.
8. Optional L2/L4 features have documented provenance, licence, and frozen versions.
9. Independent locked evaluation is completed before any promotion or real-world claim.

Numeric values for δ_F1, fold count, and FP budget are unresolved and must not be chosen after seeing results.

### I.15 Revision and rejection criteria

Revise if the gain is confined to one stratum, family, TLD, or redundant feature; if FP rises materially on legitimate deep-host controls; or if brand/PSL provenance is inadequate. Reject if invariance fails, leakage is found, no incremental value survives ablation, or an independent locked cohort contradicts the in-dataset result.

### I.16 Conditions requiring the experiment to be stopped

Stop and report if test-fold information is used to build or tune features, if the root-invariance gate fails, if a leakage or overlap check fails, if a required list's licence/provenance cannot be established, if the predeclared metrics or margins were not frozen before evaluation, or if any external validation or network step is attempted without explicit approval.

## J. Data and infrastructure prerequisites

### J.1 Cross-cutting prerequisites

- Freeze artifact hashes, dataset hash, fold IDs, feature schema, label mapping, parser version, and threshold.
- Operationalize root/no-slash counterfactual tests and root/non-root stratification.
- Predeclare primary metric, practical improvement margin, FP budget, fold-consistency count, and multiplicity handling.
- Establish stricter hostname/family overlap reporting where an approved offline list exists.
- Keep raw URLs local; redact query values; preserve all existing work.
- Resolve independent dataset rights, labels, timestamps, and overlap before generalization claims.

### J.2 Experiment A prerequisites

- Frozen non-redundant feature definitions; deterministic parser version.
- Optional PSL and brand-list version, licence, and provenance.
- Baseline pipeline and identical folds.
- Sensitivity sets for families, TLDs, and artifact strata.
- Independent labelled cohort for later validation, not for the initial diagnostic.

### J.3 Experiment C prerequisites

- Pinned parser revision and explicit canonicalization/decoding order.
- Defined equivalence rules for percent encoding, default ports, case, and authority handling.
- Support thresholds for sparse query/port/userinfo/encoding strata.
- Privacy rule prohibiting raw query-value storage.
- Enriched labelled obfuscation cohort before robustness claims.

### J.4 Experiment F prerequisites

- A persisted, labelled evidence log: URL ID, label, fold ID, source, status (`observed`, `unavailable`, `error`, `not_run`), observation, uncertainty, timestamp, collection mode, fusion signal IDs, sufficiency, verdict, and provenance/rights fields.
- Approval for any live or cached evidence collection; privacy, retention, terms-of-use, rate-limit, and SSRF review.
- Locked cohort with source-specific exclusion counts.
- Explicit missingness policy: unavailable or error evidence must not be imputed as observed or benign.
- No production fusion change; no synthetic evidence results.

### J.5 Confirmed current gap

The repository contains the PhiUSIIL archive, manifests, and provenance metadata, but no labelled evidence log for F. The application returns evidence JSON at request time; deeper evidence assembly can perform live network operations. F therefore requires new, separately approved capture work before it can be measured.

## K. Risks, unresolved questions, and decision gates

| Risk / unresolved question | Current status | Decision gate |
|---|---|---|
| In-dataset gains may not generalize | All evidence is PhiUSIIL-only | Independent locked cohort before promotion or real-world claim |
| δ_F1, FP budget, fold count not set | Unresolved by design | Freeze before candidate evaluation |
| Hostname family/template overlap | Stage 2.7 found residual overlap | Stricter overlap checks and sensitivity analysis |
| PSL/brand-list licence and version | Unresolved | Required only if L2/L4 features are used |
| Root shortcut reintroduction | Known historical defect | Zero-change invariance gate |
| Sparse C subgroups | Observed in Stage 2.7 | Report counts; do not interpret tiny strata |
| F has no evidence log | Confirmed by read-only review | Do not execute F until capture is approved |
| External evidence rights/privacy/timing | Unresolved | Source-specific legal, privacy, and timing review |
| Calibration and thresholds | Raw probabilities are not real-world calibrated | Separate calibration protocol; never use final test |
| Stage 2.8 readiness ratings | Require qualification | Use Stage 2.9 ratings for prioritization |

## L. Final recommendation and explicit execution boundary

The recommended first experiment is **A — hostname structure**, followed by **C — URL structure and obfuscation**, then **F — evidence-fusion complementarity analysis**. A is selected for evidential fit and falsifiability, not ease. C and F remain valuable but are respectively weaker in local support and blocked by data readiness.

Stage 2.9 ends at research review and protocol design. No experiment, feature implementation, model training, retraining, evaluation, threshold change, fusion change, dataset acquisition, network request, extension change, or Stage 3 work was started. Writing this protocol is not permission to execute it.

## M. References

No new external source was accessed in Stage 2.9. Bibliographic details below are carried from Stage 2.8, whose R8 and R9 author corrections were verified at Stage 2.8 close; exact revisions not pinned locally remain explicitly unresolved.

### M.1 Internal authoritative records

- `docs/stage_2_5_ml_feature_correction.md` — root-path defect and correction rationale.
- `docs/stage_2_6_model_robustness_evaluation.md` — authoritative five-fold metrics, feature analysis, calibration diagnostics, and limitations.
- `docs/stage_2_7_feature_research.md` — false-negative investigation, derived feature statistics, candidate-feature audit, and evaluation protocol.
- `docs/stage_2_8_experiment_design.md` — reviewed experiment design; SHA-256 `2D617061D0D5FAE18B76550F6408E2F84A7D9AD2C90AC98A78A07369B28EED5E` at Stage 2.9 preflight.
- `docs/research_notes.md` — external-source rights, licence, timestamp, and legitimate-label caveats.
- `models/training_runs/f460ed90-86d6-4c87-a60a-107f3bcf7ecb/provenance.json` — promoted artifact and dataset provenance.
- Read-only source files used for F readiness: `app/routes.py`, `detection/evidence.py`, `detection/evidence_fusion.py`, `detection/html_fetcher.py`, and `intelligence/relationship_graph.py`.

### M.2 External references inherited from Stage 2.8

| Ref | Title | Authors / year / source | Relevance and limitation |
|---|---|---|---|
| R1 | PhiUSIIL Phishing URL Dataset, UCI dataset 967 | Individual authors not available in local metadata; retrieved 2026-11-15; UCI URL recorded locally; CC BY 4.0 per local metadata | Only approved local labelled URLs; no per-record timestamps; not external validation. |
| R2 | A New Dataset and Methodology for Malicious URL Classification | Schvartzman, I., Sarussi, R., Ashkenazi, M., Kringel, I., Tocker, Y., & Furman Shohet, T. (2025); arXiv:2501.00356; DOI `10.48550/arXiv.2501.00356` | Timestamped historical benchmark; vendor non-detection `benign` label and source terms remain unresolved; not acquired. |
| R3 | PhishTank developer feed documentation and current terms notice | Official documentation, reviewed 2026-11-16; `https://www.phishtank.com/developer_info.php`; `https://www.phishtank.org/terms.php` | Timestamped phishing-positive candidate; rights/retention unresolved; community verification is not infallible ground truth. |
| R4 | OpenPhish Academic Use Program and terms | Official documentation, reviewed 2026-11-16; `https://openphish.com/academic_use.html`; `https://openphish.com/terms.html` | Academic, non-commercial, time-limited, attribution and no-sharing constraints; schema/retention unresolved. |
| R5 | Tranco historical top-domain lists and attribution | Official site, reviewed 2026-11-16; `https://tranco-list.eu/` | Dated sampling frame only; popularity is not a benign label; upstream terms differ. |
| R6 | Common Crawl URL index and terms of use | Official documentation, reviewed 2026-11-16; `https://index.commoncrawl.org/`; `https://commoncrawl.org/terms-of-use` | Timestamped URL records; crawl presence is not a label; underlying content rights vary. |
| R7 | Uniform Resource Identifier (URI): Generic Syntax | T. Berners-Lee, R. Fielding, L. Masinter (2005); RFC 3986; DOI `10.17487/RFC3986` | Authoritative syntax basis for URL parsing and equivalence; does not establish malicious intent. |
| R8 | Punycode: A Bootstring encoding of Unicode for IDNA | A. Costello (2003); RFC 3492; DOI `10.17487/RFC3492` | Basis for `xn--` labels; encoding detection is not homoglyph judgement. |
| R9 | Internationalized Domain Names in Applications: Definitions and Document Framework | J. Klensin (2010); RFC 5890; DOI `10.17487/RFC5890` | IDNA terminology; does not label impersonation. |
| R10 | URL Standard | Anne van Kesteren (editor), WHATWG; living standard; `https://url.spec.whatwg.org/` | Browser-compatible parsing and default-port/root behavior; pin a revision before experimental use. |
| R11 | Unicode Security Mechanisms | Unicode Consortium / Unicode Security Working Group; ongoing technical report | Confusable-character background; exact revision not pinned locally; confusables are not proof of impersonation. |
| R12 | Public Suffix List | Mozilla Foundation and PSL maintainers; community-maintained | Registrable-domain grouping background; version and licence must be reviewed and pinned before use. |
