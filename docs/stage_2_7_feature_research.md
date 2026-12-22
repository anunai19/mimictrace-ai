# Stage 2.7 — Research-Only Feature Investigation

Date: 2026-11-28  
Scope: research and documentation only. No implementation, retraining, promotion, threshold change, feature-schema change, dataset change, extension change, network request, website visit, DNS query, WHOIS lookup, or external dataset acquisition was performed. No Stage 3 work was started.

## A. Executive summary

- The corrected baseline was reproduced in memory on all 235,370 deduplicated PhiUSIIL URLs using the same five `Domain`-grouped folds as Stage 2.6. Fold 1 reproduced the pinned confusion matrix `[[26448, 522], [1753, 18351]]` exactly, and every fold had zero URL and zero `Domain` overlap between train and test.
- Pooled out-of-fold results were 91,732 true positives, 8,788 false negatives, 2,419 false positives, and 132,431 true negatives. Corrected pooled accuracy was 95.2386%, phishing precision 97.4307%, recall 91.2575%, and F1 94.2431%.
- The high false-negative count is dominated by a dataset/path artifact, not by exotic-looking URLs. Exact-root-slash phishing URLs are 32.55% of all phishing rows but 86.28% of false negatives. Their false-negative rate is 23.17%, versus 2.81% for root-no-slash phishing URLs and 0.25% for non-root phishing URLs. The same ordering holds in all five folds.
- The likely mechanism is removal of the Stage 2.5 shortcut. In this archive, all 32,722 raw exact-slash rows are phishing, all 27,284 non-root rows are phishing, and all 134,850 legitimate rows are root-no-slash URLs. Canonicalizing `/` to an empty path removes a near-perfect in-dataset separation, leaving many phishing URLs with feature vectors that resemble ordinary legitimate root URLs.
- Corrected false negatives are not "hard" in the sense of having unusual lexical structure. All 8,788 are HTTPS; 99.21% are root paths; 86.28% still have the raw exact slash; only 0.23% have queries, 0.01% have IP hosts, and 0.11% contain a suspicious keyword. Compared with true positives, false negatives have much shorter URLs (mean 30.32 vs 47.39), fewer digits (0.23 vs 4.73), fewer hyphens (0.22 vs 0.58), and no non-root path signal.
- This is evidence of association within one dataset, not proof that the missed URLs are benign or that the artifact alone causes the errors. No URL was visited and no external label was consulted. A minority of false negatives (1,137 root-no-slash and 69 non-root cases) still misses despite other signals, so genuine lexical ambiguity remains plausible.
- The current ten features capture coarse length/count signals only. `path_length`, `url_length`, and `digit_count` carry most corrected coefficient mass and are highly correlated; `uses_https` is negative because every legitimate row in this archive is HTTPS, not because HTTPS indicates safety. Coarse `dot_count` cannot represent label order, brand embedding, subdomain depth, IDN/homoglyphs, encoding, authority structure, query structure, or path-token semantics.
- Highest-priority research is URL-only and low-risk: hostname label structure/subdomain depth, artifact-stratified evaluation with slash/no-slash counterfactuals, and explicit authority/encoding/query/path-token features. Character-level models and brand-to-domain evidence are plausible but only hypotheses. Domain age, DNS, TLS, redirects, and page-content features are long-term/deeper-analysis ideas with material privacy, legal, latency, and leakage risks.
- No independent labelled dataset exists locally. All findings are in-dataset. No real-world reliability, universal detection, or calibrated-probability claim is made.

## B. Existing model and dataset baseline

### B.1 Preservation and artifact state

| Item | Value |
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

All three hashes matched before analysis and were rechecked after report generation. Reports `docs/stage_2_5_ml_feature_correction.md` and `docs/stage_2_6_model_robustness_evaluation.md` were read and preserved unchanged. `docs/research_notes.md`, `datasets/README.md`, `models/model_utils.py`, `models/train_model.py`, `detection/url_analyzer.py`, `app/routes.py`, the training provenance, and the extension manifest were inspected read-only.

### B.2 Model contract

- The promoted artifact is a `Pipeline`: `StandardScaler` → `LogisticRegression(class_weight="balanced", max_iter=1000, random_state=42)`.
- Feature schema, in order: `url_length`, `hostname_length`, `path_length`, `dot_count`, `hyphen_count`, `at_symbol_count`, `digit_count`, `uses_https`, `uses_ip_address`, `suspicious_keyword_count`.
- Label mapping: `0 = legitimate`, `1 = phishing`; source UCI labels were `0 = phishing`, `1 = legitimate`. Mapping was not changed.
- Production inference uses the fitted `predict`/`predict_proba` contract with an implied 0.5 decision threshold. No threshold was changed or selected from test data.
- The local `/api/analyze/lite` path uses only URL features, the optional local model, and existing evidence fusion; it makes no target-site network requests. The extension manifest remains manual/checker-oriented with no automatic link interception.

### B.3 Dataset baseline

- Source: UCI PhiUSIIL Phishing URL Dataset 967; CC BY 4.0 per `models/model_utils.py`; retrieved date recorded as 2026-11-15.
- Archive contains one CSV, `PhiUSIIL_Phishing_URL_Dataset.csv`, with 56 columns and no timestamp column. Current training uses only `URL`, `Domain`, and `label`, then derives ten URL-only features.
- Rows before exact-URL deduplication: 235,795. Duplicate URL rows removed: 425. Rows after deduplication: 235,370.
- Class distribution after deduplication: 134,850 legitimate (57.29%) and 100,520 phishing (42.71%).
- Distinct `Domain` groups: 220,086.
- Stage 2.6 five-fold corrected mean ± std: accuracy 0.952386 ± 0.000470, precision 0.974312 ± 0.001706, recall 0.912575 ± 0.001746, F1 0.942431 ± 0.000583, FP 483.8 ± 33.67, FN 1,757.6 ± 35.10.
- Stage 2.7 reproduced fold checks and pooled counts agree with Stage 2.6. These are grouped in-dataset holdout results, not independent or temporal validation.

## C. False-negative investigation

### C.1 Method and reproduction integrity

The approved dataset was read through the existing `prepare_dataset()` implementation, which uses the corrected `analyze_url()` feature extractor. Five folds were created with `StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=42)` grouped by `Domain`. A fresh `StandardScaler` + `LogisticRegression` pipeline was fitted only on each training fold and applied once to its test fold. No model, feature matrix, prediction file, or candidate artifact was persisted.

Fold 1 reproduced the pinned promoted confusion matrix exactly. All five folds matched Stage 2.6 metrics and had zero URL and zero `Domain` overlap.

### C.2 Where the false negatives are

| Raw URL path category | Rows | Share of all rows | Legitimate | Phishing | TP | FN | FN rate among phishing |
|---|---:|---:|---:|---:|---:|---:|---:|
| Root, no slash | 175,364 | 74.51% | 134,850 | 40,514 | 39,377 | 1,137 | 2.81% |
| Root, exact `/` | 32,722 | 13.90% | 0 | 32,722 | 25,140 | 7,582 | 23.17% |
| Non-root | 27,284 | 11.59% | 0 | 27,284 | 27,215 | 69 | 0.25% |
| Total | 235,370 | 100% | 134,850 | 100,520 | 91,732 | 8,788 | 8.74% |

Interpretation:

- The 86.28% false-negative concentration in exact-slash URLs is not simply because most phishing rows have an exact slash. Exact-slash rows are only 32.55% of phishing rows, but their miss rate is roughly 8.3 times the root-no-slash miss rate and 91.6 times the non-root miss rate.
- Canonicalization removes the strongest distinguishing signal for these rows: under the old semantics, raw `/` produced `path_length = 1`; under corrected semantics it produces `path_length = 0`, identical to ordinary root URLs.
- The artifact is not the whole story. 25,140 exact-slash phishing URLs were still detected, so other lexical signals remain useful. Likewise, 1,137 root-no-slash and 69 non-root phishing URLs were missed despite nonzero path/length evidence.

### C.3 Consistency across all five folds

| Fold | Phishing rows | FN | FN rate | Exact-slash phishing | Exact-slash FN | Exact-slash FN rate | No-slash root FN / rate | Non-root FN / rate | Exact-slash share of FN |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 20,104 | 1,753 | 8.72% | 6,582 | 1,533 | 23.29% | 216 / 2.70% | 4 / 0.07% | 87.45% |
| 2 | 20,104 | 1,726 | 8.59% | 6,512 | 1,481 | 22.74% | 231 / 2.83% | 14 / 0.26% | 85.81% |
| 3 | 20,104 | 1,726 | 8.59% | 6,558 | 1,487 | 22.67% | 219 / 2.70% | 20 / 0.37% | 86.15% |
| 4 | 20,104 | 1,774 | 8.82% | 6,549 | 1,519 | 23.19% | 246 / 3.00% | 9 / 0.17% | 85.63% |
| 5 | 20,104 | 1,809 | 9.00% | 6,521 | 1,562 | 23.95% | 225 / 2.79% | 22 / 0.40% | 86.35% |

The pattern is stable: exact-slash phishing URLs have a 22.67%–23.95% miss rate in every fold, root-no-slash URLs 2.70%–3.00%, and non-root URLs 0.07%–0.40%. This is a consistent source-dataset property, not a single-fold anomaly.

### C.4 False negatives versus correctly detected phishing

Values are mean (median; p25–p75) for continuous features.

| Feature | True positives (n=91,732) | False negatives (n=8,788) |
|---|---:|---:|
| `url_length` | 47.39 (34; 26–50) | 30.32 (30; 25–35) |
| `hostname_length` | 24.65 (22; 16–30) | 22.27 (22; 17–27) |
| `path_length` | 9.19 (0; 0–8) | 0.02 (0; 0–0) |
| `dot_count` | 2.18 (2; 2–2) | 2.04 (2; 2–2) |
| `hyphen_count` | 0.58 (0; 0–1) | 0.22 (0; 0–0) |
| `at_symbol_count` | 0.019 (0; 0–0) | 0.000 (0; 0–0) |
| `digit_count` | 4.73 (1; 0–6) | 0.23 (0; 0–0) |
| `uses_https` | 0.437 (0; 0–1) | 1.000 (1; 1–1) |
| `uses_ip_address` | 0.0066 (0; 0–0) | 0.0001 (0; 0–0) |
| `suspicious_keyword_count` | 0.079 (0; 0–0) | 0.0011 (0; 0–0) |
| Derived hostname label count | 3.18 (3; 3–3) | 3.04 (3; 3–3) |
| Derived longest hostname label | 13.87 (11; 8–17) | 11.52 (11; 8–14) |
| Derived query parameter count | 0.156 (0; 0–0) | 0.0023 (0; 0–0) |
| Derived path token count | 0.643 (0; 0–1) | 0.0076 (0; 0–0) |

Categorical/flag rates:

| Flag | True positives | False negatives | All phishing |
|---|---:|---:|---:|
| HTTPS | 43.71% | 100.00% | 48.63% |
| Raw root path | 70.33% | 99.21% | 72.86% |
| Raw exact `/` slash | 27.41% | 86.28% | 32.55% |
| Query string | 6.60% | 0.23% | 6.04% |
| Suspicious keyword present | 6.59% | 0.11% | 6.02% |
| IP-address host | 0.66% | 0.01% | 0.60% |
| Percent-encoded characters | 0.96% | 0% | 0.88% |
| Punycode hostname | 0.17% | 0% | 0.15% |
| Hostname with at least 3 dots | 23.90% | 15.96% | — |
| Hostname with at least 4 labels | 23.90% | 15.96% | — |

Important qualifications:

- The earlier qualitative description of false negatives as "dot-heavy brand-like hostnames" is supported by individual examples in Stage 2.6, but it is not supported as a broad aggregate distinction here: mean `dot_count` is 2.04 for false negatives versus 2.18 for true positives, and `dot_count >= 3` is less common in false negatives. Hostname structure may still matter through label order and tokens, which `dot_count` cannot see.
- False negatives are overwhelmingly ordinary-looking HTTPS root URLs with very few digits or hyphens. Because all legitimate rows are also HTTPS root URLs, the corrected model has little left to separate these phishing rows from legitimate ones.
- Among exact-slash rows specifically, detected phishing URLs have mean URL length 41.98, hostname length 32.25, digit count 4.54, and hyphen count 1.11; missed exact-slash URLs have 30.40, 22.37, 0.25, and 0.22 respectively. This suggests the model was detecting exact-slash phishing mainly when other lexical signals were also strong.
- Out-of-fold false-negative probabilities were not all marginal: mean 0.1936, median 0.1595, p25 0.0711, p75 0.2949, maximum 0.4988; 1,264 false negatives had probability below 0.05. The model was often confidently wrong under in-dataset scoring.

### C.5 Difficult cases versus dataset construction

Evidence supporting a dataset-construction explanation:

- All exact-slash rows and all non-root rows are phishing; no legitimate row has either property.
- Removing the exact-slash distinction causes the largest miss rate exactly in the slash group.
- Only 461 exact-slash rows have a no-slash counterpart in the archive, so this is not merely the same URL appearing twice with different labels; it is a systematic collection pattern.
- All legitimate URLs are HTTPS root-no-slash URLs, which makes HTTPS/root structure a legitimate-class proxy in this archive.

Evidence that some cases may be genuinely difficult:

- 1,137 root-no-slash and 69 non-root phishing URLs were still missed after canonicalization, including some with non-root paths and queries.
- False negatives are short, digit-poor, hyphen-poor root URLs; without external evidence, a lexical model cannot know whether such a hostname is impersonating a brand.
- Stage 2.6 examples contain brand-like multi-label hosts (for example `www.direct.smbc.co.jp.ylkz.net` and `www.amazon.co.jp.rozbek.ltd`), which are plausible hard cases for a ten-count feature set.

Conclusion: the dominant local explanation is a collection/label artifact interacting with a deliberately removed shortcut. It would be unsupported to conclude that the missed URLs are genuinely benign, or that a new feature that restores slash sensitivity is valid. Both questions require independently labelled data and non-artifact features.

## D. Existing feature limitations

Coefficient signs and correlations are taken from Stage 2.6 and remain associational, not causal.

| Feature | What it captures | What it misses / weakness | Artifact and generalization concern |
|---|---|---|---|
| `url_length` | Total canonical URL character count. | No structure: host, path, query, label order, tokens, or encoding. | Highly correlated with `digit_count` (|r|=0.8362) and `path_length` (|r|=0.6300). Positive coefficient largely reflects longer phishing paths/names in this archive; false negatives are shorter than true positives (30.32 vs 47.39). |
| `hostname_length` | Length of parsed hostname. | Cannot distinguish brand embedding, label order, subdomain depth, or IDN form. | Slightly lower in false negatives than true positives (22.27 vs 24.65), but the overlap is large; likely a proxy for hostname templates rather than a stable malicious signal. |
| `path_length` | Canonical path character count; root slash is 0 after Stage 2.5. | No path tokens, depth, file extension, parameter semantics, or slash/no-slash history. | Strongest corrected coefficient (16.447, 33.08% of absolute mass). In this dataset all non-root paths are phishing and all legitimate rows are root, so the remaining signal is still partly an artifact of dataset construction. |
| `dot_count` | Number of dots in hostname. | No label order or meaning; `a.b.example.com` and `example.com.a.b` look identical. | Coefficient is negative (legitimate-associated), yet Stage 2.6 examples show brand-like multi-dot hosts among false negatives. Aggregate dot counts do not separate false negatives from true positives; this feature is too coarse. |
| `hyphen_count` | Number of hyphens in hostname. | No position, token boundaries, or repeated-label patterns. | Positive coefficient; false negatives have far fewer hyphens (0.22 vs 0.58). Hyphen-rich legitimate false positives show this is not a safe real-world rule. |
| `at_symbol_count` | Count of `@` in URL. | No userinfo semantics; cannot tell credential tricks from benign occurrences. | Only 10 phishing rows have userinfo and none are false negatives; coefficient sign was unstable across original folds. Very low evidence. |
| `digit_count` | Digit characters anywhere in URL. | No location; host digits and query digits are indistinguishable. | Large positive coefficient (13.188); correlated with `url_length` (0.8362) and `path_length` (0.7531). False negatives have almost no digits (0.23 vs 4.73), so the model leans on a proxy absent in missed cases. |
| `uses_https` | Scheme indicator. | Says nothing about certificate, ownership, or page safety. | Negative coefficient (-7.264) because 100% of legitimate rows are HTTPS and only 48.63% of phishing rows are. This is a clear dataset-specific collection artifact and a poor generalization feature. |
| `uses_ip_address` | Whether hostname parses as an IP literal. | No ASN, hosting provider, registration, or geolocation. | Only 606 phishing rows and 1 false negative; near-zero/unstable coefficient. Insufficient local support for strong conclusions. |
| `suspicious_keyword_count` | Count of eight hard-coded substrings anywhere in URL. | No word boundaries, context, localization, homoglyphs, encoding, or brand terms. | Only 1.34% of corrected coefficient mass; present in 10 false negatives versus 6,044 true positives. Low local value and easy evasion. |

Feature correlations from Stage 2.6 (`url_length`–`digit_count` 0.8362, `path_length`–`digit_count` 0.7531, `url_length`–`path_length` 0.6300) mean coefficient magnitudes should not be interpreted as independent effects. The main limitation is representational: the model sees counts, not URL structure. It cannot express "brand name appears in a non-registrable label," "punycode/hostname looks like a homoglyph," "query parameter is unusual," or "path token resembles login/verify after decoding."

## E. Candidate feature research

All items below are research proposals only. No feature was added, no model was retrained, and no candidate was evaluated. `[Research-backed]` means local Stage 2.6/2.7 evidence directly motivated it; `[Hypothesis]` means plausible but not demonstrated by the available data.

### E.1 Hostname label structure and subdomain depth — [Research-backed]

- **Measures:** label count, subdomain-depth heuristic, longest-label length, per-label digit/hyphen counts, label entropy, token order, and registrable-suffix-aware structure where available offline.
- **Why it could help:** Stage 2.6 examples show embedded brand names in multi-label hosts; Stage 2.7 shows false negatives have slightly fewer hostname labels (3.04 vs 3.18) and shorter longest labels (11.52 vs 13.87). More importantly, label order is invisible to `dot_count`.
- **Weaknesses / evasion:** Attackers can pad labels, use legitimate subdomains, or choose short brand-like tokens. A static rule can overfit to common brands or TLDs. Public suffix handling needs a maintained local list.
- **Data required:** URL string only; optional local public-suffix list with pinned provenance.
- **Safe/legal availability:** Local parsing is safe and needs no external lookup. A public-suffix list must be versioned and licence-checked before use.
- **Runtime / privacy:** Very low cost; no URL leaves the machine; suitable for lightweight click-time analysis.
- **Leakage / bias risk:** Host templates in PhiUSIIL may be label-correlated. Group by exact hostname and a registrable-family key in addition to `Domain` when evaluating.
- **Evaluation:** Add only to an experimental feature set, refit inside each training fold, keep folds identical to baseline, and stratify metrics by root/exact-slash/non-root and hostname-label count.

### E.2 Punycode and internationalized domain names — [Hypothesis]

- **Measures:** `xn--` labels, Unicode hostname presence, decoded label length, mixed-script labels, and normalization collisions.
- **Why it could help:** IDN homoglyphs can visually impersonate brands without ASCII keyword signals.
- **Weaknesses / evasion:** Normalization can create false collisions; Unicode confusables change with standards; attackers can use fully ASCII lookalikes instead.
- **Data required:** URL string with Unicode/punycode preserved; Unicode confusable tables if used.
- **Safe/legal availability:** Local parsing is safe; standards data must be pinned and licence-checked.
- **Runtime / privacy:** Low cost and local; suitable for lightweight analysis if tables are embedded.
- **Leakage / bias risk:** Local coverage is tiny: 154 punycode phishing rows, 2 non-ASCII URLs, and zero false negatives in either group. Any apparent benefit here would be weak evidence.
- **Evaluation:** Treat as a hypothesis until tested on a cohort deliberately enriched with IDN/homoglyph cases; report exact normalization rules and false-positive examples.

### E.3 Homoglyph and brand impersonation patterns — [Hypothesis]

- **Measures:** confusable-character detection, brand-token edit distance, brand tokens in non-registrable labels, and visual-similarity scores against a curated brand list.
- **Why it could help:** Stage 2.6 false-negative examples include well-known brand strings embedded in longer hosts; the current features cannot represent brand-to-domain relationship.
- **Weaknesses / evasion:** Brand lists are incomplete and can bias toward popular targets; visually similar strings may be legitimate; attackers can use unrelated but convincing names.
- **Data required:** Offline, provenance-documented brand list and Unicode confusable data; no live brand-site fetching.
- **Safe/legal availability:** Local use of a properly licensed/public brand list is plausible; rights and update policy must be documented. No network requests should be made in this stage or in a privacy-preserving click-time mode.
- **Runtime / privacy:** Candidate-list matching is lightweight if the list is compact; large similarity tables increase cost. No URL disclosure if fully local.
- **Leakage / bias risk:** Building the list from the observed false negatives would fit the test set. Cohort-specific brand frequency and region/language bias are likely.
- **Evaluation:** Freeze the brand list before folds; exclude any list items derived from held-out errors; report per-brand false positives and evaluate on an independent cohort before claiming value.

### E.4 Suspicious URL encoding / obfuscation — [Hypothesis]

- **Measures:** percent-encoded character count/ratio, decoded-token differences, mixed-case escapes, double encoding, unicode escapes, and encoded separators.
- **Why it could help:** Encoding can hide keywords and separators from eight-substring keyword counting and coarse length features.
- **Weaknesses / evasion:** Benign URLs use encoding; percent-decoding can change parsing; encoded keyword presence alone is weak.
- **Data required:** URL string only; deterministic local decoding rules.
- **Safe/legal availability:** Fully local and safe.
- **Runtime / privacy:** Low cost; suitable for lightweight click-time analysis.
- **Leakage / bias risk:** Only 883 phishing rows have percent-encoded characters and none are false negatives; the archive also contains `HasObfuscation`/`NoOfObfuscatedChar` columns that may be label-proximate and must not be blindly reused.
- **Evaluation:** Report encoded versus decoded feature parity; evaluate only on cohorts with adequate encoded-sample support; include evasion cases generated by local transformations, not live sites.

### E.5 Unusual ports and URL authority structure — [Hypothesis]

- **Measures:** explicit non-default port, userinfo, multiple `@`, empty/odd authority, IPv6 literals, trailing dots, and scheme/host mismatches.
- **Why it could help:** Credential tricks and unusual authority formatting can deceive users and evade hostname-only features.
- **Weaknesses / evasion:** Rare in current data; ports can be legitimate; many parsers normalize authority before the analyzer sees it.
- **Data required:** Raw URL string and parser-preserving authority fields.
- **Safe/legal availability:** Local parsing only.
- **Runtime / privacy:** Very low cost; lightweight-suitable.
- **Leakage / bias risk:** Only 26 phishing URLs have ports and 10 have userinfo, with zero false negatives. Any fit would be based on a tiny sample.
- **Evaluation:** Use synthetic counterfactual pairs that vary only the authority component; require independent cohort support before accepting a feature.

### E.6 Query parameter structure — [Hypothesis]

- **Measures:** parameter count, key/value lengths, repeated keys, encoded values, numeric-only values, tracking-looking keys, and suspicious key tokens.
- **Why it could help:** Queries are currently represented only through URL length and digit count; hidden redirects or tokens may live in query values.
- **Weaknesses / evasion:** Queries are common in legitimate URLs; key names are region/application-specific; values may be benign or opaque.
- **Data required:** Raw URL with query preserved; local parsing only.
- **Safe/legal availability:** Fully local; no network.
- **Runtime / privacy:** Low cost; lightweight-suitable if values are not logged or retained.
- **Leakage / bias risk:** Queries appear in 20 false negatives and 6,051 true positives, so this dataset does not show that query structure explains misses. Query values can also contain personal data; avoid storing raw values in reports.
- **Evaluation:** Stratify by query presence; use key-shape features rather than raw values; evaluate on a cohort with adequate query coverage.

### E.7 Path token patterns — [Research-backed for non-root; hypothesis for root]

- **Measures:** token count, token lengths, token order, file extensions, repeated separators, decoded tokens, and keyword matches at token boundaries.
- **Why it could help:** Non-root phishing true positives have mean path length 30.97 and path token count above false negatives; current `path_length` sees only character count.
- **Weaknesses / evasion:** The dominant false negatives are root URLs with no path tokens, so this cannot solve the main artifact by itself; token rules can be trivially evaded.
- **Data required:** Raw URL path; deterministic decoding rules.
- **Safe/legal availability:** Fully local.
- **Runtime / privacy:** Low cost; lightweight-suitable.
- **Leakage / bias risk:** Adding raw non-root path indicators could partially restore the old shortcut. All non-root rows in this archive are phishing, so a non-root-path feature would be highly dataset-specific.
- **Evaluation:** Keep root canonicalization; report root and non-root metrics separately; include slash/no-slash counterfactual tests to prove no slash-only shortcut returns.

### E.8 Character n-grams / character-level models — [Hypothesis]

- **Measures:** character n-gram frequencies or a character-level classifier over the URL string.
- **Why it could help:** Brand-embedding examples suggest token/substring patterns that fixed counts miss; character models can capture local orthography without hand-written brand lists.
- **Weaknesses / evasion:** High risk of memorizing dataset templates, brands, TLDs, and domain families; less interpretable; may be heavier than a linear count model.
- **Data required:** URL strings only; no external data.
- **Safe/legal availability:** Fully local.
- **Runtime / privacy:** Training cost is moderate; inference can be lightweight for linear n-gram models, heavier for sequence models. No URL disclosure if local.
- **Leakage / bias risk:** Brand strings selected after seeing test errors would leak test information; domain-family overlap can inflate results despite `Domain` grouping.
- **Evaluation:** Freeze vocabulary from training folds only; use nested CV for any hyperparameters; group by domain and family; require independent evaluation before deployment claims.

### E.9 Domain age and registration signals — [Long-term hypothesis]

- **Measures:** registration age, update age, registrar, name-server changes, privacy-registration indicators, and newly observed domain status.
- **Why it could help:** Recently registered or frequently changing domains are plausible phishing risks, especially for brand-lookalike campaigns.
- **Weaknesses / evasion:** Many legitimate new domains exist; attackers can age domains or use compromised old domains; data coverage differs by TLD.
- **Data required:** Domain name plus authoritative registry/RDAP data with timestamps and terms of use.
- **Safe/legal availability:** Requires external lookup, provider terms review, rate limits, retention policy, and purpose limitation. Not available locally and not obtained in this stage.
- **Runtime / privacy:** Network latency, caching, and disclosure of visited domains to third parties; unsuitable for strict click-time lightweight mode.
- **Leakage / bias risk:** Registration timestamps are source-collection artifacts if gathered after labels; TLD coverage bias is substantial.
- **Evaluation:** Only after explicit approval, using a frozen lookup snapshot, offline feature join, and independent temporal cohort. Never query live WHOIS/RDAP from this research stage.

### E.10 DNS and TLS signals — [Long-term hypothesis]

- **Measures:** DNS record age/changes, ASN/hosting concentration, certificate issuer/validity/transparency timing, SAN breadth, and hostname-certificate mismatch.
- **Why it could help:** Infrastructure patterns may distinguish newly staged phishing hosts from established services.
- **Weaknesses / evasion:** CDN/shared hosting muddies attribution; free certificates are common for legitimate sites; TLS validity does not prove safety.
- **Data required:** Domain/hostname plus DNS/TLS observations with timestamps and provenance.
- **Safe/legal availability:** Requires network observation or licensed datasets; active scanning may be restricted or inappropriate. No lookups were performed here.
- **Runtime / privacy:** Medium-to-high latency; reveals user intent to external resolvers; suitable for deeper, consented analysis only.
- **Leakage / bias risk:** Observations collected after label assignment can encode outcome; cached snapshots may be stale unevenly across classes.
- **Evaluation:** Freeze observation snapshot before model comparison; report collection timestamps and coverage; evaluate as a separate deeper-analysis signal, not in the lite endpoint.

### E.11 Redirect-chain characteristics — [Long-term hypothesis / deeper analysis]

- **Measures:** redirect count, self-redirects, final-host relationship, cross-domain hops, and redirect timing.
- **Why it could help:** Redirect chains can hide a phishing destination behind an innocuous-looking initial URL.
- **Weaknesses / evasion:** Legitimate redirects are common; chains change over time; active following can contact harmful infrastructure.
- **Data required:** Either a controlled archived crawl or a privacy-preserving redirect resolver with strict logging rules; no live visits in this stage.
- **Safe/legal availability:** Requires approval, safe sandboxing, and terms review. The archive's `NoOfURLRedirect`/`NoOfSelfRedirect` columns are descriptive only and may be label-proximate.
- **Runtime / privacy:** High latency; active resolution reveals URLs to each hop; unsuitable for lightweight click-time analysis.
- **Leakage / bias risk:** Redirect observations made after labelling may leak the label; archive-derived redirect fields may have been part of label construction.
- **Evaluation:** Use frozen archived chains with timestamps; report availability and failure modes; compare against URL-only baseline on independent cohorts.

### E.12 Brand-to-domain relationship evidence — [Hypothesis]

- **Measures:** whether a brand token appears in a non-registrable label, mismatch between brand token and registrable domain, and similarity to an approved domain list.
- **Why it could help:** Missed examples include brand names embedded before unrelated ending labels; the current model sees only counts.
- **Weaknesses / evasion:** Brand lists are incomplete, region-specific, and expensive to maintain; many legitimate partners/resellers use brand tokens; attackers choose unlisted brands.
- **Data required:** Curated, versioned brand/domain evidence with provenance; no live website visits.
- **Safe/legal availability:** Local static evidence is plausible; rights and update cadence must be documented. External brand monitoring services would require licence review.
- **Runtime / privacy:** Local matching can be lightweight; large evidence sets increase memory. No external disclosure if local.
- **Leakage / bias risk:** A list built from test errors leaks test information; brand prevalence in PhiUSIIL may not match real traffic.
- **Evaluation:** Freeze list before folds; report false positives on legitimate brand-related URLs; require independent cohort validation before any deployment use.

## F. Dataset and label-quality audit

### F.1 Available documentation and metadata

- Local documentation is limited to `datasets/README.md`, `models/model_utils.py`, the model/provenance metadata, and prior research notes. There is no local codebook defining how each source-derived column was produced or how `label` was assigned.
- `model_utils.py` records source UCI 967, CC BY 4.0, retrieved date 2026-11-15, original label mapping `0=phishing / 1=legitimate`, and model mapping `0=legitimate / 1=phishing`.
- The CSV has 56 columns. Besides `URL`, `Domain`, and `label`, it includes lexical columns (`URLLength`, `NoOfSubDomain`, `HasObfuscation`, `NoOfQMarkInURL`), page/content columns (`Title`, `HasFavicon`, `HasPasswordField`, `Bank`, `Pay`, `Crypto`), and redirect columns (`NoOfURLRedirect`, `NoOfSelfRedirect`).
- Because the current pipeline ignores those 53 columns, the archive is richer than the model. However, their provenance and timing are not documented locally, so they must be treated as potential leakage or collection artifacts until independently verified.
- There is no timestamp column. The only recorded dates are the dataset retrieval date and computer-clock provenance timestamps marked `observed_unattested`. No temporal split or post-training evaluation is possible from this archive.

### F.2 Class distribution and duplicate risk

- Source rows: 235,795. Exact duplicate URL rows removed: 425. After deduplication: 235,370.
- Loader rejects duplicate URLs with conflicting labels; no conflicting exact-URL labels were present after the existing validation path.
- Canonical-key audit (scheme/host/path/query/fragment, with root slash removed): 234,897 keys; 473 keys have more than one row, covering 946 rows; only 1 canonical-key group has mixed labels.
- Slash/no-slash pair audit: 461 groups contain both a raw exact-slash variant and a no-slash variant. All 461 exact-slash rows in those groups have a counterpart; 460 pairs are phishing/phishing and 1 pair is mixed. Only 461 of 32,722 exact-slash rows (1.41%) have such a counterpart.
- Interpretation: the slash artifact is not mainly exact duplicate relabelling. It is a broad collection pattern in which exact-slash URLs are labelled phishing and no legitimate example uses an exact slash.

### F.3 Domain-level and family-level leakage risk

- Distinct `Domain` values: 220,086; 5,251 domains have multiple rows; the largest domain has 1,192 rows; 54 domains contain both classes.
- Domain grouping in the existing splitter prevents exact `Domain` overlap in every fold, and Stage 2.7 reproduced zero `Domain` overlap.
- The `Domain` field differs from the analyzer hostname in 36 rows. Consequently, exact-hostname overlap is 3–6 test rows per fold even though `Domain` overlap is zero.
- A coarse last-two-label family key (heuristic, not a public-suffix list) overlaps across train and test in 1,856–1,970 keys per fold, covering roughly 14,821–15,477 test rows per fold. This is not proof of leakage, but it shows that exact `Domain` grouping alone does not eliminate related-template overlap.
- Future experiments should add normalized-hostname and registrable-family grouping where a validated offline list is available, and report all overlap counts.

### F.4 Collection-period limitations

- No per-record collection or event timestamp is present. The dataset retrieval date is not a per-URL observation date.
- Prior research notes document that candidate external sources have unresolved licence, timestamp, and legitimate-label issues and that no independent dataset was acquired.
- The promoted artifact was trained on this archive with domain-grouped holdout; grouped holdout is not temporal validation and not external validation.
- Any real-world reliability claim requires an independently labelled, rights-cleared cohort with documented timestamps and overlap exclusions.

### F.5 Root-path labels as possible collection artifacts

The strongest local evidence of collection artifacts is the path/label structure:

| Path property | Legitimate | Phishing | Interpretation |
|---|---:|---:|---|
| Root, exact `/` | 0 | 32,722 | Perfectly class-separated in this archive |
| Non-root path | 0 | 27,284 | Perfectly class-separated in this archive |
| Root, no slash | 134,850 | 40,514 | Mixed, and the only root form used by legitimate rows |

This pattern is unlikely to represent real-world URL prevalence. It is compatible with dataset construction or label policy that treated path presence/slash form as informative. It does not prove labels are wrong: no URL was visited. It does mean a model that relies heavily on root slash or generic non-root path presence would likely learn an in-dataset shortcut rather than a portable phishing signal.

### F.6 Archive columns not used by the model

Descriptive means by model label and error status (not model features):

| Archive column | Legitimate mean | Phishing mean | TP mean | FN mean |
|---|---:|---:|---:|---:|
| `IsHTTPS` | 1.0000 | 0.4912 | 0.4425 | 1.0000 |
| `URLSimilarityIndex` | 100.0000 | 49.6515 | 48.8667 | 57.8426 |
| `NoOfSubDomain` | 1.1617 | 1.1694 | 1.1815 | 1.0430 |
| `HasObfuscation` | 0.0000 | 0.0048 | 0.0053 | 0.0000 |
| `NoOfURLRedirect` | 0.1198 | 0.1517 | 0.1472 | 0.1978 |
| `DomainTitleMatchScore` | 75.2709 | 16.6015 | 16.8052 | 14.4752 |

These columns may be useful research clues, but they are not available to the lightweight URL-only endpoint, may require page fetching, and may be label-proximate. They must not be treated as safe new features without provenance, timing, and leakage review.

## G. Prioritized future experiments

No experiment below was executed. Acceptance criteria are proposals, not observed results. All experiments use the protocol in section H.

### G.1 High priority

**Experiment 1 — Artifact-stratified baseline and slash/no-slash counterfactual harness**

- **Hypothesis:** future models may recover the Stage 2.5 shortcut unless slash sensitivity is explicitly tested.
- **Proposed change:** evaluation protocol only; no feature change.
- **Required data:** approved PhiUSIIL archive; local canonicalization only.
- **Baseline comparison:** current corrected artifact and corrected five-fold pipeline.
- **Evaluation method:** identical folds; report root/no-slash, exact-slash, and non-root metrics plus paired slash/no-slash predictions.
- **Leakage controls:** same fold IDs; no fitting on test; grouped by `Domain`, hostname, and family key where available.
- **Expected benefit:** detects shortcut reintroduction before any promotion.
- **Failure modes:** paired variants can be artificial; a model may be invariant to slash but still use non-root path presence as a shortcut.
- **Acceptance criteria:** corrected semantics must give identical predictions for `/` and no-slash variants of the same URL; any model failing this is rejected regardless of aggregate F1.

**Experiment 2 — Hostname label structure and subdomain depth**

- **Hypothesis:** label order/depth carries information absent from `dot_count` and `hostname_length`.
- **Proposed change:** add training-fold-only label-count, longest-label, per-label digit/hyphen, and optional public-suffix-aware features.
- **Required data:** URL strings; optional pinned local suffix list.
- **Baseline comparison:** corrected ten-feature pipeline on identical folds.
- **Evaluation method:** five-fold grouped CV, fixed threshold 0.5 for fairness; precision, recall, F1, FP, FN, confusion matrices, and subgroup reports.
- **Leakage controls:** preprocessing fit on training folds; freeze any suffix list before evaluation; group by domain/hostname/family.
- **Expected benefit:** improved recall on root URLs without using slash.
- **Failure modes:** overfitting to brand/TLD templates; false positives on long legitimate hostnames.
- **Acceptance criteria:** F1 and phishing recall improve in at least 4/5 folds with no material root/exact-slash subgroup regression and FP count not worse than 10% relative to baseline; confirm on independent data before deployment claims.

**Experiment 3 — URL-only authority, encoding, query, and path-token features**

- **Hypothesis:** explicit structure features can separate ordinary-looking false negatives from legitimate root URLs without restoring the slash shortcut.
- **Proposed change:** add parse-derived encoding, port/userinfo, query-shape, and path-token features.
- **Required data:** raw URL strings only.
- **Baseline comparison:** corrected ten-feature pipeline.
- **Evaluation method:** identical folds; stratify by query presence, encoding, root/non-root, and exact slash; paired counterfactual tests.
- **Leakage controls:** deterministic local parsing; fit scaler/imputation only on training folds; never select threshold on test folds.
- **Expected benefit:** modest recall gain and better interpretability of error types.
- **Failure modes:** low coverage for encoding/port/userinfo in this dataset; query values can contain sensitive data.
- **Acceptance criteria:** improvement must be supported by adequate subgroup sample sizes; no feature admitted solely on a handful of rows; slash/no-slash invariance preserved.

**Experiment 4 — Train-only probability calibration study**

- **Hypothesis:** corrected raw probabilities are in-distribution useful but not guaranteed real-world probabilities.
- **Proposed change:** evaluate calibration methods fitted only on training data or nested calibration splits; no production change.
- **Required data:** out-of-fold probabilities from the corrected pipeline.
- **Baseline comparison:** raw corrected probabilities; Brier score and ECE from Stage 2.6.
- **Evaluation method:** nested CV or held-out calibration fold; untouched test folds for Brier/ECE/reliability.
- **Leakage controls:** calibration parameters never fitted on the evaluation fold; no threshold selected from reported OOF sweep.
- **Expected benefit:** honest uncertainty estimates if a probability is ever displayed.
- **Failure modes:** calibration can hide poor ranking; prevalence shift remains unresolved.
- **Acceptance criteria:** improved Brier/ECE on untouched folds without degrading precision/recall; independent cohort required before any user-facing probability claim.

### G.2 Medium priority

**Experiment 5 — Frozen brand-list and brand-to-domain evidence**

- **Hypothesis:** brand embedding in non-registrable labels explains some misses.
- **Proposed change:** add frozen local brand-token/domain-mismatch evidence, not live brand lookups.
- **Required data:** provenance-documented brand list; URL strings.
- **Baseline comparison:** corrected pipeline plus Experiment 2 features if accepted.
- **Evaluation method:** identical folds; per-brand false-positive analysis; independent cohort before claims.
- **Leakage controls:** brand list frozen before folds and never built from held-out errors.
- **Expected benefit:** targeted gain on impersonation cases.
- **Failure modes:** brand-list bias, regional coverage gaps, false positives on legitimate brand partners.
- **Acceptance criteria:** no single brand drives the gain; independent legitimate brand URLs remain acceptable.

**Experiment 6 — Character n-gram linear model**

- **Hypothesis:** character patterns can capture brand-embedding and token-order signals without manual lists.
- **Proposed change:** compare a frozen-vocabulary character n-gram linear model to the count baseline.
- **Required data:** URL strings only.
- **Baseline comparison:** corrected logistic pipeline on identical folds.
- **Evaluation method:** nested CV for vocabulary/hyperparameters; identical outer folds; subgroup reports.
- **Leakage controls:** vocabulary from training folds only; grouping by domain/family; no test-error inspection before freezing.
- **Expected benefit:** possible recall improvement on short brand-like hosts.
- **Failure modes:** memorizing dataset templates, higher inference cost, weak interpretability.
- **Acceptance criteria:** consistent outer-fold gain, no slash shortcut in counterfactual tests, and independent validation before promotion.

**Experiment 7 — IDN/homoglyph-normalization study**

- **Hypothesis:** IDN/homoglyph patterns evade ASCII features.
- **Proposed change:** add punycode decoding and confusable normalization features.
- **Required data:** URL strings plus pinned Unicode confusable tables; enriched local test cohort needed.
- **Baseline comparison:** corrected pipeline.
- **Evaluation method:** identical folds plus a synthetic local counterfactual set generated without network.
- **Leakage controls:** tables frozen; no test-derived transformations.
- **Expected benefit:** future-proofing for Unicode impersonation.
- **Failure modes:** almost no local coverage (2 non-ASCII URLs; 154 punycode phishing rows); false collisions.
- **Acceptance criteria:** do not accept based on PhiUSIIL alone; require an enriched cohort with documented labels.

### G.3 Long-term research ideas

**Experiment 8 — Domain age / registration signals**

- **Hypothesis:** newly registered or recently changed domains correlate with phishing.
- **Proposed change:** offline join of frozen registration snapshots; deeper mode only.
- **Required data:** approved registry/RDAP snapshots and timestamps.
- **Baseline comparison:** URL-only corrected pipeline.
- **Evaluation method:** post-freeze temporal cohort if available; otherwise explicit historical cross-dataset study.
- **Leakage controls:** snapshot captured before labels are used for modelling; no live query from test set.
- **Expected benefit:** complementary evidence for young infrastructure.
- **Failure modes:** TLD coverage bias, privacy laws, provider terms, compromised old domains.
- **Acceptance criteria:** legal review, documented coverage, independent evaluation, and no lightweight-endpoint dependency.

**Experiment 9 — DNS/TLS and redirect-chain signals**

- **Hypothesis:** infrastructure and redirect patterns add evidence beyond URL text.
- **Proposed change:** offline joins from approved snapshots; deeper/consented analysis only.
- **Required data:** DNS/TLS/redirect observations with timestamps and provenance.
- **Baseline comparison:** URL-only corrected pipeline.
- **Evaluation method:** per-source and temporal cohorts; report coverage and failure modes.
- **Leakage controls:** frozen observations, no post-label active collection, no live website visits.
- **Expected benefit:** potential improvement for fast-changing campaigns.
- **Failure modes:** CDN/shared hosting, certificate normalization, privacy disclosure, latency.
- **Acceptance criteria:** explicit approval and rights review; no claim of real-world reliability without independent evaluation.

### G.4 Features unsuitable for the lightweight endpoint

- Domain age/WHOIS/RDAP lookups.
- Live DNS or TLS observation.
- Redirect-chain following or page fetching.
- Page title, favicon, form, popup, iframe, and content-derived fields present in the archive.
- Large brand/similarity tables that require network refresh or reveal URLs to third parties.

These may be researched as deeper, consented signals but should not be added to `/api/analyze/lite` or used for automatic link interception.

## H. Evaluation and leakage-control protocol

1. **Freeze the reference.** Record artifact hashes, dataset hash, feature order, label mapping, fold definitions, and threshold before any candidate comparison.
2. **Use consistent folds.** For every model comparison, use the same `StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=42)` splits grouped by `Domain` unless a stricter grouping is being explicitly tested. Report fold sizes and class distributions.
3. **Add stricter overlap checks.** In addition to exact URL and `Domain` overlap, report normalized-hostname overlap and a registrable-family overlap where an offline list is available. Stage 2.7 found 36 `Domain`/hostname mismatches and 3–6 exact hostname overlaps per fold, so `Domain` grouping alone is insufficient.
4. **Fit preprocessing only on training folds.** Scaler, imputer, vocabulary, brand list, suffix list, and calibration parameters must be fit or frozen using training data only.
5. **No test-fold threshold selection.** Keep the fixed 0.5 threshold for primary comparisons. If a threshold must be chosen, use nested CV or a separate validation cohort, never the reported held-out sweep.
6. **Report required metrics.** For every fold and pooled OOF: phishing precision, recall, F1, false-positive count, false-negative count, and confusion matrix with labels `[0=legitimate, 1=phishing]`. Include mean ± std across folds and class support.
7. **Stratify error reporting.** Always report root-no-slash, exact-slash, and non-root results separately, plus HTTPS, query, IP-host, keyword, and hostname-label-count strata where sample sizes permit.
8. **Run slash/no-slash counterfactual tests.** For each evaluated URL, generate both root forms under corrected semantics. Predictions must be identical. Report any model that changes prediction solely because of the trailing slash.
9. **Preserve artifact boundaries.** No candidate model is promoted by this protocol alone. Promotion requires acceptance criteria, independent evaluation, and explicit approval.
10. **Require independent external evaluation before real-world claims.** Candidate cohort must be independently labelled, rights-cleared, timestamped where temporal claims are made, deduplicated, and checked for exact URL/domain overlap with PhiUSIIL. Report per-source metrics and exclusions. Do not claim universal detection or real-world probability calibration without that evidence.
11. **Protect privacy.** Keep raw URLs local; redact query values in reports; do not make network requests, DNS queries, WHOIS lookups, or website visits during research evaluation.

## I. Limitations and unresolved questions

- All findings come from one dataset and one label policy. Dataset labels were treated as ground truth for this experiment only; no independent confirmation of any URL's status was made.
- No timestamps are available, so temporal generalization and forward-time performance cannot be evaluated locally.
- Correlations and coefficient magnitudes are associational. The exact-slash/path artifact may overlap with real phishing signal; its removal may discard genuine one-character-path phishing evidence.
- Aggregate evidence does not support a simple "dot-heavy false negative" rule. Brand-like examples are real observations but not a validated general pattern.
- Coverage is poor for IDN/punycode, ports, userinfo, percent encoding, queries among false negatives, and IP hosts. Candidate features in those areas cannot be validated from this archive alone.
- The 56-column CSV includes many page/content-derived columns whose provenance is unknown. They may be label-proximate or collected after labelling; they are not assumed safe.
- Domain grouping is necessary but not sufficient: family/template overlap remains, and 36 rows have `Domain` values that differ from parsed hostnames.
- Threshold sweep and calibration diagnostics from Stage 2.6 are descriptive; no threshold or calibration model was fitted, selected, or deployed here.
- `predict_proba()` values are not claimed to be real-world calibrated probabilities. The heuristic `risk_score` remains a signal-weight sum, not a probability.
- No new candidate model was trained or evaluated. All proposed features and experiments remain hypotheses or plans.
- External-source licence, timestamp, and legitimate-label questions from `docs/research_notes.md` remain unresolved. No dataset was downloaded and no network request was made.

## J. Final recommendations

1. **Keep root canonicalization.** Do not reintroduce slash sensitivity to recover metrics. Any feature that predicts differently for `https://example.com` and `https://example.com/` should be rejected.
2. **Treat corrected model as advisory only.** It remains a research baseline and one signal in evidence fusion, not a trusted verdict and not suitable for autonomous link interception.
3. **Prioritize URL-only structural research first.** Hostname label structure, subdomain depth, authority/encoding/query/path-token features, and artifact-stratified evaluation offer the best evidence-to-risk ratio.
4. **Build the evaluation harness before new features.** Slash/no-slash counterfactuals and root/non-root stratification should be mandatory gates.
5. **Freeze external evidence before testing.** Brand lists, suffix lists, Unicode tables, and any lookup snapshots must be versioned before folds are opened.
6. **Keep long-term signals separate.** Domain age, DNS, TLS, redirects, and page-content signals belong to deeper, consented analysis after rights review; they are unsuitable for the lightweight endpoint.
7. **Require independent validation before reliability claims.** No real-world detection rate, universal coverage, or calibrated-probability claim is supported by PhiUSIIL alone.
8. **Do not implement any of this without explicit approval.** This stage ends with evidence and a plan only.

## K. Files changed and Git integrity verification

### K.1 Files changed

- Created exactly one new file: `docs/stage_2_7_feature_research.md`.
- No source, test, model, dataset, extension, API, evidence-fusion, threshold, or feature-schema file was modified.
- No stage, commit, reset, stash, clean, install, download, network request, DNS query, WHOIS lookup, or website visit occurred.
- No candidate artifact was persisted; all experimental analysis was in memory with outputs confined to the approved temp directory outside the repository.

### K.2 Git state preserved

At start and after generation:

- Branch: `master`; HEAD: `91eaaafcbe0886ecfe9355c5154ce74e2054c51e`.
- No files staged; `git diff --cached --name-status` was empty.
- Fourteen pre-existing modified tracked files were preserved exactly: `app/routes.py`, `app/static/js/script.js`, `detection/brand_analyzer.py`, `detection/evidence_fusion.py`, `detection/html_fetcher.py`, `detection/url_analyzer.py`, `models/evaluate_external.py`, `models/train_model.py`, `tests/test_brand_analyzer.py`, `tests/test_dashboard_contract.py`, `tests/test_evidence_fusion.py`, `tests/test_routes.py`, `tests/test_train_model.py`, and `tests/test_url_analyzer.py`.
- Pre-existing untracked paths were preserved: `docs/stage_2_5_ml_feature_correction.md`, `docs/stage_2_6_model_robustness_evaluation.md`, `extension/`, `models/training_runs/`, and `tests/test_root_path_features.py`.
- Ignored relevant files were preserved, including model `.joblib` artifacts, `datasets/raw/`, `reports/`, and `__pycache__/` directories.
- The only status difference after this stage is the new untracked `docs/stage_2_7_feature_research.md`.

### K.3 Hash verification

| Artifact | Expected SHA-256 | Result |
|---|---|---|
| `models/phishing_url_model.joblib` | `F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371` | MATCH |
| `models/phishing_url_model.original.joblib` | `80B646B4AE1B90EE2A80D0214D2A175A05B0E75562FF1FD85D26AE32CD4FEE3E` | MATCH |
| `datasets/raw/phiusiil_phishing_url_dataset.zip` | `0A639FD03AEA6308C5B1C10C92AA23C2CE1505447A9137271865CD0BADC9A59A` | MATCH |

A SHA-256 snapshot of 82 tracked, untracked, extension, and relevant ignored files was saved outside the repository before analysis and rechecked after generation: zero differences. This includes every extension file, confirming the extension was unchanged. The report was read back completely after writing.

Stop condition: Stage 2.7 ends after this research report and integrity verification. Implementation, feature engineering, retraining, promotion, and Stage 3 remain unstarted pending explicit approval.
