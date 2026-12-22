# Stage 2.8 — Research Experiment Design and Prioritization

Date: 2026-11-28  
Scope: planning and research only. No feature was implemented, no model was trained or evaluated, no threshold or fusion weight was changed, no dataset was acquired, and no DNS, WHOIS, TLS, HTTP, website, or external URL request was performed. No Stage 3 work was started.

## A. Executive summary

- This stage converts the completed Stage 2.5–2.7 research into a dependency-aware experimental roadmap. It does not add evidence about model performance; it decides what should be tested next and what evidence would be required before accepting a change.
- The authoritative baseline remains the corrected ten-feature `StandardScaler` → `LogisticRegression` pipeline. Stage 2.6 five-fold grouped means are accuracy 95.2386%, phishing precision 97.4312%, recall 91.2575%, F1 94.2431%, with 483.8 false positives and 1,757.6 false negatives per fold. Pooled out-of-fold counts are `[[132431, 2419], [8788, 91732]]`.
- The dominant error source is a PhiUSIIL collection artifact: 7,582 of 8,788 corrected false negatives (86.28%) are exact-root-slash phishing URLs, while all 32,722 exact-slash rows and all 27,284 non-root rows are phishing and all 134,850 legitimate rows are root-no-slash URLs. The Stage 2.5 root canonicalization must remain fixed; no proposal may restore the slash shortcut.
- The original model's much higher in-dataset metrics are not evidence of superior real-world detection. They depend materially on `path_length` encoding the exact slash (coefficient about 70.05 versus 16.45 after correction), and there is no independent external or temporal validation. Higher accuracy inside one biased archive is therefore a shortcut measurement, not a generalization result.
- Three experiments are recommended first: **A — hostname structure**, **C — URL structure and obfuscation**, and **F — evidence-fusion complementarity analysis**. A and C are URL-only and local; F is an analysis/protocol study that prevents correlated signals from being double-counted. Character-level models (D), internationalized/impersonation analysis (B), and infrastructure evidence (E) are deferred or conditional because local coverage, leakage risk, complexity, or privacy risk is less favourable.
- Every future comparison must use identical `Domain`-grouped folds, training-only preprocessing, locked external data, root-slash counterfactual tests, stratified error reporting, and acceptance criteria that cannot be satisfied by in-dataset F1 alone.
- No independently labelled dataset exists locally. Acquisition, licensing, legitimate-label provenance, and a trusted model fit cutoff remain unresolved and are approval-gated.

## B. Current research baseline

### B.1 Artifact and preservation state

| Item | Recorded value |
|---|---|
| Branch | `master` |
| HEAD | `91eaaafcbe0886ecfe9355c5154ce74e2054c51e` |
| Staged changes at start | none |
| Promoted model | `models/phishing_url_model.joblib` |
| Promoted SHA-256 | `F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371` |
| Original backup | `models/phishing_url_model.original.joblib` |
| Original backup SHA-256 | `80B646B4AE1B90EE2A80D0214D2A175A05B0E75562FF1FD85D26AE32CD4FEE3E` |
| Approved dataset | `datasets/raw/phiusiil_phishing_url_dataset.zip` |
| Dataset SHA-256 | `0A639FD03AEA6308C5B1C10C92AA23C2CE1505447A9137271865CD0BADC9A59A` |

All three hashes matched before planning began. The Stage 2.5, Stage 2.6, Stage 2.7 reports, `docs/research_notes.md`, `datasets/README.md`, `models/model_utils.py`, `detection/url_analyzer.py`, the promoted training provenance, and the extension manifest were inspected read-only.

### B.2 Model contract

- Architecture: `sklearn.pipeline.Pipeline` with `StandardScaler` followed by `LogisticRegression(class_weight="balanced", max_iter=1000, random_state=42, C=1.0, solver="lbfgs")`.
- Exact feature order (ten features): `url_length`, `hostname_length`, `path_length`, `dot_count`, `hyphen_count`, `at_symbol_count`, `digit_count`, `uses_https`, `uses_ip_address`, `suspicious_keyword_count`.
- Feature extraction: `detection.url_analyzer.analyze_url()`. Root canonicalization is enabled: a parsed path of `/` is rewritten to an empty path before feature computation, and `_meaningful_path_length()` maps `""` and `/` to 0.
- Label mapping: source UCI labels `0 = phishing`, `1 = legitimate`; model labels `0 = legitimate`, `1 = phishing`. The mapping was not changed.
- Decision rule: fitted `predict()` with implied threshold `P(phishing) >= 0.5`. No threshold was changed or selected from held-out data.
- The local `/api/analyze/lite` path remains URL-only plus optional local model and existing evidence fusion. The extension is manual/checker-oriented with no automatic link interception.

### B.3 Dataset identity, provenance, and limitations

- Source: UCI Machine Learning Repository dataset 967, PhiUSIIL Phishing URL Dataset; official URL recorded in `models/model_utils.py` and provenance.
- Licence: CC BY 4.0 as recorded locally. Dataset retrieved date: 2026-11-15. The local SHA-256 identifies the exact archive bytes; it is not a provider-signed release identifier.
- Archive contains one CSV with 56 columns. The model uses only `URL`, `Domain`, and derived URL features; the other 53 source columns are not model inputs.
- Rows: 235,795 before exact-URL deduplication; 425 duplicate URL rows removed; 235,370 after deduplication.
- Class distribution after deduplication: 134,850 legitimate (57.29%) and 100,520 phishing (42.71%). Distinct `Domain` groups: 220,086.
- There is no per-record timestamp column. The model artifact does not contain a trusted fit timestamp; the serialization time is only a proxy and cannot support a forward-time claim.
- Stage 2.7 found domain/family overlap limitations: 54 domains contain both classes, 36 rows have a `Domain` value differing from the parsed hostname, and a coarse last-two-label family key overlaps across folds. Domain grouping is necessary but not sufficient.
- No independent labelled dataset exists locally. `docs/research_notes.md` records source reviews only and no acquired data.

### B.4 Five-fold grouped methodology

- Splitter: `StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=42)`, grouped by `Domain.strip().lower()`.
- Each fold fits a fresh `StandardScaler` + `LogisticRegression` pipeline on training rows only and evaluates its held-out fold once.
- Stage 2.6 reported zero URL overlap and zero `Domain` overlap in every fold. Fold sizes were 188,296/47,074 rows for folds 1–3 and 188,297/47,073 or 188,295/47,075 for folds 4–5 respectively.
- Fold 1 reproduced the pinned promoted confusion matrix `[[26448, 522], [1753, 18351]]` exactly.

### B.5 Corrected baseline results

| Metric | Corrected mean ± std (five folds) | Pooled out-of-fold |
|---|---:|---:|
| Accuracy | 0.952386 ± 0.000470 | 95.2386% |
| Phishing precision | 0.974312 ± 0.001706 | 97.4307% |
| Phishing recall | 0.912575 ± 0.001746 | 91.2575% |
| Phishing F1 | 0.942431 ± 0.000583 | 94.2431% |
| False positives | 483.8 ± 33.67 | 2,419 |
| False negatives | 1,757.6 ± 35.10 | 8,788 |

Pooled confusion matrix with rows `[0=legitimate, 1=phishing]` and columns predicted `[0, 1]`: `[[132431, 2419], [8788, 91732]]`.

### B.6 False-negative concentration

| Raw path category | Rows | Phishing rows | TP | FN | FN rate among phishing | Share of all FN |
|---|---:|---:|---:|---:|---:|---:|
| Root, no slash | 175,364 | 40,514 | 39,377 | 1,137 | 2.81% | 12.94% |
| Root, exact `/` | 32,722 | 32,722 | 25,140 | 7,582 | 23.17% | 86.28% |
| Non-root | 27,284 | 27,284 | 27,215 | 69 | 0.25% | 0.79% |

The ordering is stable across all five folds. The false negatives are overwhelmingly HTTPS root URLs with short lengths, few digits, and few hyphens; 100% are HTTPS and 99.21% are root paths. Only 0.23% have queries, 0.01% have IP hosts, and 0.11% contain a suspicious keyword.

### B.7 Correlations and coefficient findings

- Corrected `path_length` coefficient: 16.447240, 33.08% of total absolute coefficient mass; original artifact: 70.050071.
- Corrected `url_length`: 8.459563, 17.01%; `digit_count`: 13.188330; `uses_https`: -7.263918, 14.61%; `suspicious_keyword_count`: 0.666881, 1.34%.
- Strong correlations: `url_length`–`digit_count` 0.8362; `path_length`–`digit_count` 0.7531; `url_length`–`path_length` 0.6300. Coefficient magnitudes are therefore associational, not independent causal effects.
- False negatives have mean `url_length` 30.32 versus 47.39 for true positives, and mean `digit_count` 0.23 versus 4.73. `dot_count` does not aggregate-separate false negatives from true positives (2.04 versus 2.18), although Stage 2.6 examples show brand-like multi-label hosts.
- `uses_https` is negative because all legitimate rows are HTTPS, not because HTTPS indicates safety.

### B.8 Why the original higher metrics are not superior real-world evidence

1. The original feature `path_length = len(parsed.path)` assigned 1 to every raw exact root slash. In this archive, all 32,722 exact-slash rows are phishing and no legitimate row has an exact slash. That is a near-perfect in-dataset separator.
2. Removing that shortcut reduces mean accuracy from 99.2369% to 95.2386% and mean F1 from 99.1003% to 94.2431%. The drop localizes exactly to the slash artifact: 86.28% of corrected false negatives still carry the raw slash.
3. Stage 2.7 found only 461 slash/no-slash counterpart groups, so the pattern is a systematic collection property rather than ordinary duplicate relabelling.
4. Corrected false positives rise to 483.8 per fold because legitimate root URLs must be separated from phishing root URLs using only coarse length/count features. This is a distribution shift caused by removing a shortcut, not proof that the corrected model is intrinsically worse at real phishing detection.
5. Neither pipeline has independent external or temporal validation. Without independently labelled data, no in-dataset accuracy comparison can establish real-world superiority.
6. The exact training cutoff is unattested. A retrospective or internally grouped result cannot establish forward-time performance.

Conclusion: the original metrics should be preserved as a shortcut diagnostic, not used as a deployment target. Any future feature that predicts differently for `https://example.com` and `https://example.com/` must be rejected.

## C. Research questions and hypotheses

| ID | Research question | Local evidence status | Hypothesis |
|---|---|---|---|
| RQ1 | Can hostname label structure improve detection of brand-like impersonation without restoring the slash shortcut? | Strong motivation from Stage 2.6 examples; moderate aggregate evidence from Stage 2.7 (label order invisible to `dot_count`) | Label depth, placement, and token structure carry more portable signal than coarse dot counts. |
| RQ2 | Do IDN, punycode, and visually confusable characters help detect impersonation? | Weak locally: 154 punycode phishing rows, 2 non-ASCII URLs, zero false negatives in those groups | Unicode/hostname confusables may evade ASCII lexical features in real traffic. |
| RQ3 | Do explicit URL structure and encoding features add signal beyond length/count features? | Moderate for structure; weak for encoding/authority coverage | Parsed structure may separate ordinary-looking root URLs without encoding slash presence. |
| RQ4 | Can character-level models capture token/brand patterns missed by ten counts? | Hypothesis from Stage 2.6/2.7 error examples only | Character n-grams or sequence models may improve recall, but may also memorize templates. |
| RQ5 | Do domain age, DNS, TLS, redirects, and hosting relationships add complementary evidence? | Hypothesis; no local external data | Infrastructure age/change signals may complement URL text, but collection timing creates leakage risk. |
| RQ6 | How should future URL-only signals interact with existing HTML, brand, TLS/DNS, and graph evidence? | Planning only; no fusion changes authorized | Correlated signals can double-count the same evidence and inflate confidence. |

All hypotheses above are untested. Published findings in section J are background only and are not used as evidence that MimicTrace AI would improve.

## D. Candidate experiment descriptions

### D.1 Experiment A — Hostname structure

**Investigate:** subdomain depth; hostname label count; longest hostname label; label-length distribution; numeric density per label; hyphen density per label; suspicious label placement such as brand tokens in non-registrable labels; TLD characteristics using an offline, pinned suffix list where appropriate.

**Why it could distinguish infrastructure from impersonation:** legitimate hosts often have stable, shallow registrable structures, while some Stage 2.6 false negatives embed brand strings before unrelated terminal labels, for example `www.amazon.co.jp.rozbek.ltd`. `dot_count` treats `a.b.example.com` and `example.com.a.b` identically; label order and placement do not have that limitation. Stage 2.7 also found false negatives had slightly fewer hostname labels (3.04 versus 3.18) and shorter longest labels (11.52 versus 13.87), but aggregate count evidence alone is insufficient.

**False-positive risk:** medium. Legitimate organizations use deep subdomains, long service names, digits, hyphens, regional TLDs, and partner domains. TLD and suffix rules can bias against regions or new gTLDs. Any static brand/subdomain rule can overfit to the brands and templates present in PhiUSIIL.

**Data and boundary:** URL string only; optional local public-suffix list with pinned version and licence. No live lookup. Suitable in principle for lightweight mode if deterministic and local.

### D.2 Experiment B — Internationalized domains and impersonation

**Investigate:** punycode (`xn--`) labels; Unicode/non-ASCII hostname characters; homoglyph patterns; visually confusable characters; brand-like hostname tokens; brand-to-domain mismatch.

**Deterministic parsing versus visual similarity:** detecting punycode, non-ASCII code points, label normalization forms, and declared script properties is deterministic URL parsing. Mapping a character to a visually similar character, comparing against a brand list, or scoring visual resemblance is visual-similarity analysis and requires explicitly pinned Unicode confusable data and a frozen brand list. These are different evidence bases and must be reported separately.

**Important limitation:** character similarity alone does not establish impersonation. A visually similar string may be a legitimate local-language domain, a transliteration, or an unrelated brand. Brand-to-domain mismatch is only a signal when the approved brand evidence and registrable-domain relationship are documented. Building the brand list after seeing held-out false negatives would leak test information.

**Local evidence:** weak. Stage 2.7 found 154 punycode phishing rows, 2 non-ASCII URLs, and zero false negatives in either group. Any apparent benefit in PhiUSIIL alone would be poorly supported.

**Data and boundary:** URL string with Unicode/punycode preserved; pinned Unicode tables and offline brand evidence if used. No website visits or live brand lookups.

### D.3 Experiment C — URL structure and obfuscation

**Investigate:** percent-encoded characters and repeated encoding; unusual authority structure; user information in authority; unusual ports; query parameter count and key/value shape; path token count and complexity; suspicious redirect-like URL patterns.

**Why it could help:** current features see queries only through `url_length` and `digit_count`, and path only through a character count. Explicit parsing could express authority anomalies, encoded separators, query shape, and token boundaries that coarse counts miss.

**Canonicalization risks:** percent-decoding can change parsing; repeated encoding can produce ambiguous forms; default ports and case differences can be normalized differently by different parsers; removing or preserving a trailing slash changes meaning under the corrected contract. Any feature must be defined on the Stage 2.5 canonical URL, and decoded variants must be tested for semantic equivalence rather than assumed equivalent.

**False-positive risk:** medium. Encoding is common in legitimate URLs, ports can be legitimate, query values can be opaque or personal, and redirect-like patterns can be normal application behavior. Stage 2.7 found only 20 query-bearing false negatives, 26 phishing URLs with ports, 10 with userinfo, and zero false negatives in those groups; evidence for those subfeatures is weak.

**Data and boundary:** raw URL string plus deterministic local parsing. No target-site requests, no redirect following, and no storage of raw query values in reports.

### D.4 Experiment D — Character-level models

**Investigate:** character n-gram frequencies; TF-IDF character representations; lightweight character-level neural models; sequence-based URL classification.

| Dimension | Potential benefit | Cost or risk |
|---|---|---|
| Detection value | Can capture local orthography, brand substrings, and token order without hand-written brand lists. | May memorize dataset templates, TLDs, and domain families; Stage 2.6 brand examples are motivating, not proof. |
| Model size | Linear TF-IDF/n-gram models can remain modest. | Neural/sequence models can be substantially larger; size must be measured, not assumed. |
| Inference latency | Linear vectorizers can be fast for short URLs. | Dense sequence models add latency and dependency cost; lightweight endpoint budget must be measured. |
| Training complexity | Vocabulary can be frozen from training folds. | Hyperparameters and vocabulary require nested validation; poor grouping inflates results. |
| Explainability | N-gram weights are more inspectable than dense sequence models. | Character features are less semantically clear than explicit URL structure; neural models are weak explanations. |
| Adversarial evasion | Can generalize to unseen brand spellings if vocabulary is diverse. | Small character changes, padding, and obfuscation can evade memorized n-grams. |
| Generalization | May outperform counts on unseen lexical patterns. | High risk of learning source-specific templates; independent cohort required before claims. |

**Boundary:** research only. Any future comparison must freeze vocabulary on training folds, use nested CV for hyperparameters, preserve identical outer folds, pass slash/no-slash counterfactual tests, and report model size and latency.

### D.5 Experiment E — Domain and infrastructure evidence

**Investigate:** domain registration age; DNS records; TLS certificate properties; redirect-chain characteristics; hosting and infrastructure relationships.

| Evidence tier | Examples | Properties |
|---|---|---|
| 1. URL-only | Hostname tokens, punycode, path/query shape | Local, deterministic, low latency, no external disclosure; already the preferred lightweight tier. |
| 2. Local or cached metadata | Frozen registration snapshots, cached DNS/TLS observations, archived redirect chains | Can be joined offline; requires snapshot timestamp, provenance, licence, and coverage reporting; no live request. |
| 3. Live network-derived evidence | Live WHOIS/RDAP, DNS, TLS handshake, HTTP redirect following | Requires explicit approval, purpose limitation, rate limits, and safe sandboxing; reveals user intent to third parties. |

**Privacy, availability, latency, SSRF, reliability, and collection requirements:** live infrastructure evidence can leak the URL or domain being checked to external resolvers or services; availability varies by TLD and provider; network latency is unsuitable for click-time lightweight mode; following redirects or fetching pages creates SSRF and harmful-content risks; cached observations can be stale or collected after labels, creating leakage. A snapshot collected after label assignment must not be treated as evidence available at decision time. No DNS, WHOIS, TLS, HTTP, or website request is authorized in this stage or by this plan.

**Boundary:** infrastructure evidence belongs to a separate, consented, deeper-analysis track, never to `/api/analyze/lite` without a distinct privacy and latency review.

### D.6 Experiment F — Evidence fusion

**Investigate:** how future URL-only features could complement existing ML predictions, HTML analysis, brand analysis, TLS/DNS evidence, and relationship-graph evidence.

**Boundary:** this is a study of complementarity and correlation, not a change to fusion weights, thresholds, verdicts, or API behavior. No production evidence-fusion file may be modified as part of this stage.

**Double-counting risk:** a new hostname brand-mismatch feature can covary strongly with an existing brand analyzer; a URL-only HTTPS-derived feature can covary with TLS evidence; a URL path-token feature can covary with HTML form or page-content signals; and domain-age evidence can covary with relationship-graph novelty. If correlated signals are summed or weighted independently, the system may treat one underlying fact as several independent confirmations and become overconfident. Future fusion work must measure pairwise association and incremental value conditional on existing signals, not just standalone feature performance.

## E. Prioritized experiment comparison

Ratings are planning judgments based on Stage 2.6/2.7 evidence and local data availability, not measured candidate results.

| Criterion | A: Hostname structure | B: IDN/impersonation | C: URL structure/obfuscation | D: Character-level models | E: Infrastructure | F: Evidence fusion |
|---|---|---|---|---|---|---|
| Research evidence | Strong motivation, moderate aggregate support | Weak / hypothesis locally | Moderate for structure, weak for rare flags | Weak / hypothesis | Weak locally / hypothesis | Moderate design need |
| Expected detection value | Moderate gain on root host impersonation; uncertainty from legitimate deep hosts | Potential future gain; uncertain locally | Modest gain plus better error interpretability | Possible recall gain; uncertain and template-prone | Complementary but uncertain; timing-sensitive | Prevents overconfident combination; indirect value |
| False-positive risk | Medium | Medium to high | Medium | Medium to high | Medium to high | Medium if correlated signals inflate confidence |
| Implementation complexity | Low to medium | Medium | Low to medium | Medium to high | High | Medium (analysis only; no API change) |
| Runtime cost | Low | Low to medium depending on tables | Low | Low for linear, medium/high for sequence | Medium to high live | Low to medium offline |
| Privacy implications | Low; URL stays local | Low if local; brand/licence review needed | Low; redact query values | Low if local | High; third-party disclosure and retention | Low offline; must avoid raw URL exposure |
| Data availability | Available from current URLs | Available but sparse; needs enriched cohort | Available; rare subsets | Available from current URLs | Requires acquisition or cached snapshots | Available signals locally; external evidence not cleared |
| Leakage risk | Medium; host templates/family overlap | Medium; test-derived brand/confusable lists | Medium; avoid non-root/raw-slash shortcuts | High; vocabulary/template memorization | High; post-label snapshots and coverage bias | Medium; correlated double-counting |
| Lightweight endpoint suitability | Suitable | Conditional | Conditional | Conditional | Unsuitable for live evidence | Suitable as offline analysis; no behavior change |

### Ranking

1. **A — Hostname structure.** Best evidence-to-risk ratio; URL-only, deterministic, local, and directly motivated by observed brand-like hosts.
2. **C — URL structure and obfuscation.** URL-only and low runtime cost; can improve representation without slash sensitivity, but rare subsets require cautious interpretation.
3. **F — Evidence fusion complementarity analysis.** Analysis only; establishes how any future URL-only signal should be combined without changing production behavior.
4. **D — Character-level models.** Deferred because of template memorization, explainability, latency, and strong grouping requirements.
5. **B — Internationalized domains and impersonation.** Deferred because local coverage is almost absent; deterministic parsing can be designed, but acceptance requires an enriched labelled cohort.
6. **E — Domain and infrastructure evidence.** Long-term, approval-gated, and unsuitable for lightweight click-time analysis.

### Recommended first experiments (maximum three)

**A, C, and F.** No recommendation is based on an accuracy figure reported in another paper. They are selected because they are locally grounded, preserve root canonicalization, avoid live network evidence, and can be evaluated under the existing grouped protocol. B and D remain hypotheses that need richer cohorts; E requires rights, privacy, and timing work before any experiment.

## F. Independent dataset acquisition plan

No dataset will be downloaded in Stage 2.8. The following is a checklist for a later, separately approved acquisition.

### F.1 Required checklist for every candidate dataset

- Official source and stable source identifier.
- Dataset title and version or snapshot ID.
- Publication date and collection date range.
- Exact label definitions and evidence basis for each class.
- Collection methodology, including sampling frame and filtering rules.
- Class composition and domain diversity.
- Per-record timestamp availability and timestamp semantics.
- Duplicate handling and overlapping URL/domain rules against PhiUSIIL.
- Licence and permitted-use status, including research, commercial, redistribution, and retention permissions.
- Attribution requirements and citation format.
- Privacy and ethical considerations, including personal data in URLs and retained page evidence.
- File hashes and retrieval time for any acquired snapshot.
- Exclusion counts by reason so all input rows reconcile.

### F.2 Independent phishing sources

| Candidate | Status from local notes | Use condition |
|---|---|---|
| PhishTank `online-valid` feed | Documented hourly feed with `verified`, `verification_time`, `submission_time`, `online`, `target`, and `phish_detail_url`; current rights/retention not cleared | Timestamped phishing positives only after written rights clarification; community verification is evidence, not infallible truth. |
| OpenPhish Academic Use Program | Academic, non-commercial, time-limited, attribution required, third-party sharing prohibited; schema not fully documented publicly | Secondary candidate only after eligibility, schema, retention, and shareable-output confirmation. |
| URLhaus | Documented as a malware URL service | Not a phishing-positive source; malware must be excluded from this binary task. |

### F.3 Independent legitimate sources

- A verified first-party URL control cohort is required. A domain rank, allow-list membership, TLS certificate, successful HTTP response, vendor non-detection, or absence from a phishing feed is not sufficient proof of legitimacy.
- CISA `.gov` domain eligibility may seed candidate organizations, but it does not certify every exact URL or path as legitimate.
- Tranco may be used as a dated sampling frame only; it does not provide URL-level benign labels and combines upstream sources with different terms.
- The local research notes propose a two-reviewer URL-level verification protocol with recorded UTC observation time, ownership evidence, redirect chain, evidence ID, and exclusion of uncertain cases. That protocol is a design, not an executed collection.

### F.4 Mixed labelled datasets

- DeepURLBench: documented paper and repository in local notes; authors Schvartzman et al. (2025), arXiv:2501.00356, DOI `10.48550/arXiv.2501.00356`. It has `benign`, `phishing`, and `malware` classes and `first_seen` timestamps. Its `benign` label means vendor non-detection, not independently proven safety; licence metadata and upstream terms need review; its documented collection period is historical relative to this model. It is not currently approved.
- ISCX-URL-2016: historical, phishing from OpenPhish and benign from ranked sites filtered through VirusTotal; no clear local licence or per-record timestamp documentation. Secondary historical candidate only.

### F.5 Source-combination rule

A phishing-only feed cannot establish binary classification performance because it contains no separately justified legitimate class. A high precision measured on phishing-only records would be meaningless: every prediction would be evaluated against positives. A legitimate class must be independently selected, time-bounded, and documented. Sources must not be combined under one implicit label map; each source keeps its own identifier, snapshot, evidence basis, timestamp semantics, rights status, and exclusion counts. Combining sources without documenting source-label confounding could make the model learn source-specific artifacts rather than phishing risk.

## G. Evaluation and leakage-control protocol

### G.1 Data splitting

1. Use `StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=42)` grouped by `Domain` for comparability with Stage 2.6.
2. Use identical fold assignments for baseline and every candidate model.
3. Verify no `Domain` overlap between training and held-out folds in every fold.
4. Report exact-host overlap separately. Stage 2.7 found 36 `Domain`/hostname mismatches and 3–6 exact-hostname overlaps per fold; exact `Domain` grouping is not sufficient.
5. When registered-domain data is available from a pinned offline list, report registered-domain overlap separately. If unavailable, state that the check was not performed rather than substituting a heuristic as authoritative.
6. Deduplicate exact URLs before splitting. If near-duplicate detection is used, define and freeze the rule without using test outcomes, and report how many rows were removed or grouped.
7. Fit every preprocessing step only on training folds: scaler, imputer, vocabulary, suffix list, brand list, Unicode tables, and calibration parameters.

### G.2 Independent generalization

- Require an independently sourced labelled dataset, never only another split of PhiUSIIL.
- Document source and collection dates, label provenance and verification criteria, and licence/permitted-use review.
- Remove or explicitly measure exact URL, hostname, and registered-domain overlap with PhiUSIIL.
- Lock the external test set before feature development; it must not be used for feature selection, threshold selection, calibration, or error-driven list building.
- Report a strict unseen-domain cohort separately from URL-non-overlap cohorts.
- Perform temporal evaluation only if reliable per-record timestamps and a trusted model cutoff are available. If only a serialization-time proxy exists, label results post-serialization, not post-training.

### G.3 Metrics

For every fold and pooled out-of-fold result, report:

- Accuracy.
- Phishing precision.
- Phishing recall.
- Phishing F1.
- False-positive count and false-positive rate.
- False-negative count and false-negative rate.
- Confusion matrix with rows actual `[0=legitimate, 1=phishing]` and columns predicted `[0, 1]`.
- PR-AUC where appropriate, especially under class imbalance.
- ROC-AUC as a supplementary ranking metric, not as the sole decision metric.
- Mean ± standard deviation across folds and class support.

Calibration metrics such as Brier score or expected calibration error are allowed only after a separate calibration protocol is approved and calibration parameters are fitted without touching the evaluation set.

### G.4 Error analysis strata

Report separately for:

- Exact-root-slash URLs.
- Root URLs after canonicalization.
- Non-root paths.
- Query-bearing URLs.
- IP-address hosts.
- Punycode and Unicode cases.
- Legitimate brand domains.
- Unseen domains.

Where a stratum has too few rows for meaningful rates, report counts and state that rates are not interpreted.

### G.5 Counterfactual robustness

Required tests:

- Root slash versus no root slash: predictions must be identical after Stage 2.5 canonicalization.
- Case variations where URL semantics permit: scheme and hostname case should not change the decision; path case must not be assumed semantically neutral.
- Equivalent URL encodings: only use percent-decoding pairs whose equivalence is defined by URL standards and the pinned canonicalization rules.
- Benign structural transformations: for example adding or removing a default port where the standard defines equivalence.
- Carefully controlled hostname and path mutations: record the exact mutation and justify why the label should remain unchanged.

Do not assume a mutation preserves meaning without validating the transformation. A failed slash/no-slash invariance test rejects the candidate regardless of aggregate F1.

### G.6 Threshold and calibration discipline

- Never select thresholds using the final test set or the reported out-of-fold sweep from Stage 2.6.
- Use a separate validation or calibration partition, or nested CV.
- Keep the final external test locked until all decisions are frozen.
- Report precision-recall trade-offs at the chosen operating point and explain the deployment rationale.
- Never describe raw `predict_proba()` output as a calibrated real-world phishing probability. Any future probability display requires separate calibration validation under the intended prevalence.

## H. Acceptance criteria

These are proposed criteria for a future approval decision. Symbolic margins are not established requirements; they must be chosen before the experiment from deployment constraints and a separate validation partition.

1. **Root-path invariance:** zero prediction changes on validated slash/no-slash pairs. Any failure is an automatic rejection.
2. **No leakage:** zero exact URL and zero `Domain` overlap in training versus held-out folds; exact-host and registered-domain overlap reported; preprocessing fitted only on training folds; external test locked.
3. **Consistent grouped improvement:** candidate must improve the pre-registered primary metric in a specified minimum number of folds, with the count chosen before evaluation. Report fold-level values, mean, standard deviation, and confidence intervals where appropriate. A pooled-only gain is insufficient.
4. **No unacceptable regression:** define provisional non-inferiority margins for precision, recall, F1, false positives, and false negatives from the intended operating point and deployment FP budget. Do not set these margins after seeing candidate results.
5. **False-positive control:** false-positive rate must remain within the deployment-specific budget. Because the intended mode is advisory manual checking, the acceptable budget must be explicitly approved rather than inferred from PhiUSIIL alone.
6. **False-negative analysis:** report changes in FN count and rate by all required strata. A recall gain concentrated only in the exact-slash artifact stratum must not be treated as a generalization gain.
7. **Independent evaluation:** candidate must pass on a locked, independently labelled cohort. An experiment that improves in-dataset F1 but fails independent evaluation must not be accepted as a generalization improvement.
8. **Runtime and memory:** measure inference latency, model size, and peak memory against a pre-declared lightweight budget. Infrastructure features must be evaluated separately because live lookups violate that budget.
9. **Explainability and reproducibility:** record feature definitions, source-file hashes, fold IDs, library versions, commands, and generated hashes. Any feature unavailable at inference must have a documented default and failure behavior fitted without test data.
10. **Feature availability:** report per-feature availability and invalid/missing rates on both in-dataset and external cohorts. Do not accept a feature that appears useful only on a tiny subset.
11. **Fusion safety:** if a signal is correlated with existing ML, HTML, brand, TLS/DNS, or graph evidence, measure incremental value conditional on those signals. No production weight, threshold, verdict, or API change is authorized by these criteria alone.

Proposed numerical gates must be selected from: the deployment false-positive budget, the advisory-only user experience, measured lightweight latency budget, and validation-fold variability. They must be frozen before candidate evaluation and described as provisional.

## I. Proposed implementation roadmap

1. **Independent data-source and licence assessment.** Resolve source rights, retention, label definitions, legitimate controls, timestamps, and overlap policy. No acquisition until approved.
2. **Select up to three initial feature experiments.** Recommended: A, C, and F. Freeze hypotheses, primary metrics, and failure modes before any implementation.
3. **Establish deterministic feature definitions and unit tests.** Define parsing, canonicalization, missing-value behavior, and slash invariance. Tests must protect the Stage 2.5 correction.
4. **Build leakage-resistant training and evaluation pipelines.** Reuse identical folds, training-only preprocessing, overlap checks, and locked test handling.
5. **Run grouped validation.** Report all required metrics and strata; no threshold or calibration fitting on final test data.
6. **Perform independent locked evaluation.** Apply the approved manifest, rights, overlap exclusions, and per-source reporting. Keep the external test unavailable during development.
7. **Evaluate calibration and operating thresholds separately.** Use nested CV or a dedicated calibration split; never reuse the final external test to choose the threshold.
8. **Review runtime and privacy.** Measure latency, memory, model size, and external-disclosure risk. Decide whether each signal belongs in lite, deeper analysis, or neither.
9. **Only then consider model promotion.** Promotion requires explicit approval, passed acceptance criteria, preserved artifacts, and no regression in root-path invariance.
10. **Reassess the lightweight API and extension integration separately.** Keep `/api/analyze/lite` advisory, preserve the manual extension boundary, and do not enable automatic link interception.

None of these steps is executed in Stage 2.8.

## J. Research references

Published references below are background for experimental design. They are not evidence that a MimicTrace AI candidate would improve, and their findings are not transferred to this project without local evaluation.

| Ref | Title | Authors | Year | Source / DOI | Relevant finding for MimicTrace AI | Limitations / applicability |
|---|---|---|---|---|---|---|
| R1 | PhiUSIIL Phishing URL Dataset, UCI dataset 967 | Individual authors not available in local metadata | Dataset retrieved 2026-11-15 | `models/model_utils.py`, provenance, UCI URL recorded locally | Provides the only approved local labelled URLs; documents the root/path collection artifact studied in Stages 2.5–2.7. | One source and one label policy; no per-record timestamps; licence recorded locally as CC BY 4.0; not external validation. |
| R2 | A New Dataset and Methodology for Malicious URL Classification (DeepURLBench) | Schvartzman, I., Sarussi, R., Ashkenazi, M., Kringel, I., Tocker, Y., Furman Shohet, T. | 2025 | arXiv:2501.00356; DOI `10.48550/arXiv.2501.00356` | Documents a timestamped historical malicious-URL benchmark with `benign`, `phishing`, and `malware` classes and `first_seen`. | `benign` is vendor non-detection, not independently proven safe; collection predates this model; repository/upstream terms need review; not acquired locally. |
| R3 | PhishTank developer feed documentation and current terms notice | No individual author; official documentation | Reviewed 2026-11-16 | `https://www.phishtank.com/developer_info.php`; `https://www.phishtank.org/terms.php` | Describes `online-valid` fields including `verified`, `verification_time`, `submission_time`, `online`, `target`, and evidence reference. | Current rights/retention are not cleared; community verification is not infallible; no data acquired. |
| R4 | OpenPhish Academic Use Program and terms | No individual author; official documentation | Reviewed 2026-11-16 | `https://openphish.com/academic_use.html`; `https://openphish.com/terms.html` | Plausible timestamped phishing-positive source under academic, non-commercial, time-limited, attribution, and no-sharing constraints. | Eligibility, schema, retention, and shareable-output terms unresolved; no data acquired. |
| R5 | Tranco historical top-domain lists and attribution | No individual author recorded locally | Reviewed 2026-11-16 | `https://tranco-list.eu/` | Provides reproducible dated domain lists and a sampling frame for candidate controls. | Popularity is not a benign label; upstream sources have differing terms; no URL-level ground truth. |
| R6 | Common Crawl URL index and terms of use | No individual author; official documentation | Reviewed 2026-11-16 | `https://index.commoncrawl.org/`; `https://commoncrawl.org/terms-of-use` | Provides timestamped URL records useful for time-bounded sampling. | Crawl presence is not a benign or phishing label; underlying content may have separate rights; not acquired. |
| R7 | Uniform Resource Identifier (URI): Generic Syntax (RFC 3986) | T. Berners-Lee, R. Fielding, L. Masinter | 2005 | DOI `10.17487/RFC3986` | Authoritative basis for parsing scheme, authority, path, query, fragment, and equivalence questions. | Defines syntax, not malicious intent; transformations must still be validated for semantic equivalence. |
| R8 | Punycode: A Bootstring encoding of Unicode for IDNA (RFC 3492) | A. Costello | 2003 | DOI `10.17487/RFC3492` | Basis for interpreting `xn--` hostname labels in Experiment B. | Encoding detection is not homoglyph judgement; Unicode tables and brand evidence require separate provenance. |
| R9 | Internationalized Domain Names in Applications: Definitions and Document Framework (RFC 5890) | J. Klensin | 2010 | DOI `10.17487/RFC5890` | Provides terminology for IDNA label handling and normalization questions. | Does not label impersonation; local coverage is sparse. |
| R10 | URL Standard | Anne van Kesteren (editor), WHATWG | Living standard | `https://url.spec.whatwg.org/` | Relevant to browser-compatible URL parsing, default ports, and root slash behavior. | Living document with no single fixed publication year; pin a revision before experimental use. |
| R11 | Unicode Security Mechanisms (UTR #39) | Unicode Consortium / Unicode Security Working Group | Ongoing standard | Official Unicode technical report | Relevant to confusable-character detection in Experiment B. | Exact revision is not pinned locally; confusables are not proof of impersonation. |
| R12 | Public Suffix List | Mozilla Foundation and PSL maintainers | Community-maintained | Official PSL site | Relevant to registrable-domain grouping and brand-to-domain mismatch in Experiments A and B. | Version and licence must be reviewed and pinned before use; not acquired locally. |

Internal authoritative sources used for the baseline are `docs/stage_2_5_ml_feature_correction.md`, `docs/stage_2_6_model_robustness_evaluation.md`, `docs/stage_2_7_feature_research.md`, `docs/research_notes.md`, `models/training_runs/f460ed90-86d6-4c87-a60a-107f3bcf7ecb/provenance.json`, and the inspected source files listed in section B. These are project records, not external published evidence.

## K. Limitations and unresolved decisions

- All local evidence comes from one dataset and one label policy. No URL was visited or externally labelled.
- No independent labelled dataset is available locally; acquisition rights and legitimate-label provenance remain approval-gated.
- No per-record timestamps or trusted training cutoff exist, so temporal generalization cannot be evaluated.
- Exact `Domain` grouping does not eliminate hostname or family/template overlap.
- Rare subsets (punycode, non-ASCII, ports, userinfo, encoding, queries among errors) cannot support strong conclusions from PhiUSIIL alone.
- The archive's unused 53 columns may be label-proximate or collected after labelling; they are not assumed safe features.
- Published research in section J is background only. No external accuracy figure was adopted as a requirement.
- Proposed acceptance margins are symbolic until selected from deployment constraints and frozen before experiments.
- Calibration and threshold work cannot use the final external test set.
- Infrastructure evidence raises unresolved privacy, SSRF, retention, terms-of-use, latency, and timing-leakage questions.
- No implementation, training, evaluation, threshold change, fusion change, dataset acquisition, or extension change occurred.

## L. Files changed and Git integrity verification

### L.1 Files changed

- Created exactly one new file: `docs/stage_2_8_experiment_design.md`.
- No source, test, model, dataset, API, evidence-fusion, threshold, extension, or existing documentation file was modified.
- No stage, commit, reset, stash, clean, download, lookup, website visit, or network dataset acquisition occurred.
- No experiment was executed and no candidate artifact was created.

### L.2 Initial and final Git state

At start and after generation:

- Branch: `master`; HEAD: `91eaaafcbe0886ecfe9355c5154ce74e2054c51e`.
- Staged changes: 0.
- Fourteen pre-existing modified tracked files were preserved: `app/routes.py`, `app/static/js/script.js`, `detection/brand_analyzer.py`, `detection/evidence_fusion.py`, `detection/html_fetcher.py`, `detection/url_analyzer.py`, `models/evaluate_external.py`, `models/train_model.py`, `tests/test_brand_analyzer.py`, `tests/test_dashboard_contract.py`, `tests/test_evidence_fusion.py`, `tests/test_routes.py`, `tests/test_train_model.py`, and `tests/test_url_analyzer.py`.
- Pre-existing untracked paths were preserved: `docs/stage_2_5_ml_feature_correction.md`, `docs/stage_2_6_model_robustness_evaluation.md`, `docs/stage_2_7_feature_research.md`, `extension/`, `models/training_runs/`, and `tests/test_root_path_features.py`.
- The only status difference after this stage is the new untracked `docs/stage_2_8_experiment_design.md`.

### L.3 Hash verification

| Artifact | Expected SHA-256 | Result |
|---|---|---|
| `models/phishing_url_model.joblib` | `F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371` | MATCH |
| `models/phishing_url_model.original.joblib` | `80B646B4AE1B90EE2A80D0214D2A175A05B0E75562FF1FD85D26AE32CD4FEE3E` | MATCH |
| `datasets/raw/phiusiil_phishing_url_dataset.zip` | `0A639FD03AEA6308C5B1C10C92AA23C2CE1505447A9137271865CD0BADC9A59A` | MATCH |

A SHA-256 snapshot of 97 repository files outside `.git`, virtual environments, caches, and `__pycache__` directories was saved to the approved temp directory before planning and rechecked after report generation. Zero differences were observed, including every extension file. The report was read back completely after writing. The final response records the new document's SHA-256 computed after creation.

Stop condition: Stage 2.8 ends after research planning, report creation, and integrity verification. Implementation, feature engineering, training, candidate evaluation, acquisition, promotion, extension change, and Stage 3 remain unstarted pending explicit approval.
