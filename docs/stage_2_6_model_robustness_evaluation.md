# Stage 2.6 — Model Robustness and Generalization Evaluation

Date: 2026-11-28  
Scope: strictly READ-ONLY evaluation. No source, test, model, extension or threshold changes. No Stage 3 work. No website visits or network requests.

## A. Executive summary

- The single-fold result was not a fluctuation. Across five domain-grouped folds the corrected pipeline achieved mean accuracy **95.2386%**, phishing precision **97.4312%**, recall **91.2575%**, and F1 **94.2431%**, with very low between-fold dispersion (F1 std 0.000583).
- Under identical folds and the same model family, the original-feature pipeline achieved mean accuracy **99.2369%**, precision **99.8032%**, recall **98.4073%**, and F1 **99.1003%**. The performance decline after root-path canonicalization is systematic and substantial.
- The original model's strong result depended materially on a root-slash shortcut: all 32,722 dataset URLs whose raw path was exactly `/` carry the phishing label, while the corrected feature definition maps both `''` and `/` to `path_length = 0`. Removing that shortcut increases mean false positives per fold from 39.0 to 483.8 and increases mean false negatives from 320.2 to 1757.6. This trade-off is not concealed.
- 7582 of 8788 out-of-fold corrected false negatives (86.3%) still had a raw `/` path. Those are precisely the rows the old `path_length = len(parsed.path)` feature flagged as phishing.
- No domain or URL leakage occurred in any fold. The pinned artifacts reproduced fold 0 exactly when evaluated with their own feature semantics.
- No independent labelled dataset exists locally. All results remain in-dataset, domain-grouped evidence; independent cross-dataset and temporal generalization are still outstanding.
- Recommendation: keep the corrected model as a research baseline and advisory signal only; do not use it for autonomous link interception or trusted verdicts until richer features, independent evaluation, and an explicit operational threshold protocol are completed.

## B. Dataset integrity and provenance

- Approved archive: `datasets/raw/phiusiil_phishing_url_dataset.zip` (UCI PhiUSIIL Phishing URL Dataset, ID 967; CC BY 4.0 per `models/model_utils.py`; retrieved date recorded as 2026-11-15; no per-record timestamp column).
- SHA-256 before and after evaluation: `0A639FD03AEA6308C5B1C10C92AA23C2CE1505447A9137271865CD0BADC9A59A`. The archive was never written to; all feature work was in memory.
- Rows after URL deduplication: **235,370**; distinct `Domain` groups: **220,086**.
- Class distribution: 134,850 legitimate (0) and 100,520 phishing (1). Source labels `0 = phishing`, `1 = legitimate` were mapped to model labels `0 = legitimate`, `1 = phishing`; the mapping was not changed.
- Raw root paths (`''` or `/`): 208,086 rows (134,850 legitimate, 73,236 phishing). Raw path exactly `/`: **32,722 rows, all 32,722 phishing** — the shortcut investigated below.
- After canonicalization, `path_length = 0` covers 208,086 rows (134,850 legitimate, 73,236 phishing). Non-root paths keep their real character count.
- Other raw URL characteristics: HTTPS 183,735 rows; query strings 6,071; IP-address hosts 606; suspicious keyword present 6,169.
- Feature order (unchanged): `url_length`, `hostname_length`, `path_length`, `dot_count`, `hyphen_count`, `at_symbol_count`, `digit_count`, `uses_https`, `uses_ip_address`, `suspicious_keyword_count`.

## C. Git and artifact hash verification

- Branch: `master`; HEAD: `91eaaafcbe0886ecfe9355c5154ce74e2054c51e`; staged changes: none.
- Required hashes (verified before starting, again before report generation, and again after generation):

| Artifact | Expected SHA-256 | Observed SHA-256 | Result |
|---|---|---|---|
| Promoted model `models/phishing_url_model.joblib` | `F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371` | `F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371` | MATCH |
| Original backup `models/phishing_url_model.original.joblib` | `80B646B4AE1B90EE2A80D0214D2A175A05B0E75562FF1FD85D26AE32CD4FEE3E` | `80B646B4AE1B90EE2A80D0214D2A175A05B0E75562FF1FD85D26AE32CD4FEE3E` | MATCH |
| Dataset archive | `0A639FD03AEA6308C5B1C10C92AA23C2CE1505447A9137271865CD0BADC9A59A` | `0A639FD03AEA6308C5B1C10C92AA23C2CE1505447A9137271865CD0BADC9A59A` | MATCH |

- Both artifacts expose the same ten-feature schema in the same order and the same label mapping `{'0': 'legitimate', '1': 'phishing'}`; both mappings were verified in memory.
- A SHA-256 snapshot of all 81 tracked/extension/relevant files was stored outside the repository before the experiment. Rechecking after all experiments and tests produced **zero differences**; every existing source file, test, document, extension file and artifact remained byte-identical.
- Git-ignored relevant files present: model `.joblib` artifacts, `datasets/raw/`, `reports/` documentation, and `__pycache__/` directories. Untracked relevant paths: `extension/`, `models/training_runs/`, `tests/test_root_path_features.py`, `docs/stage_2_5_ml_feature_correction.md`. These were all pre-existing.
- Integrity correction: the Stage 2.5 report and the Stage 2.6 brief quote original accuracy as `99.4061%`. The pinned original confusion matrix `[[26939, 31], [287, 19817]]` recomputes to **99.3245%**. Precision, recall, F1 and the matrix itself reproduce exactly; this stage uses the recomputed accuracy and did not edit the earlier documents.

## D. Five-fold grouped cross-validation results

Configuration: `StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=42)`, grouped by the dataset `Domain` field; `StandardScaler` → `LogisticRegression(class_weight='balanced', max_iter=1000, random_state=42)`; default decision threshold 0.5; labels `0 = legitimate`, `1 = phishing`. The corrected path uses the current `detection/url_analyzer.analyze_url()`. The original path uses an in-memory replica of the pre-correction analyzer (`path_length = len(parsed.path)`, no root canonicalization). All models were fitted in memory; nothing was persisted.

### D.1 Fold sizes and leakage checks

| Fold | Train rows | Test rows | Train domains | Test domains | URL overlap | Domain overlap | Train classes (legit / phish) | Test classes (legit / phish) |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 188,296 | 47,074 | 176,072 | 44,014 | 0 | 0 | 107,880 / 80,416 | 26,970 / 20,104 |
| 2 | 188,296 | 47,074 | 176,067 | 44,019 | 0 | 0 | 107,880 / 80,416 | 26,970 / 20,104 |
| 3 | 188,296 | 47,074 | 176,070 | 44,016 | 0 | 0 | 107,880 / 80,416 | 26,970 / 20,104 |
| 4 | 188,297 | 47,073 | 176,069 | 44,017 | 0 | 0 | 107,881 / 80,416 | 26,969 / 20,104 |
| 5 | 188,295 | 47,075 | 176,066 | 44,020 | 0 | 0 | 107,879 / 80,416 | 26,971 / 20,104 |

Every fold passed the existing `check_split_overlap()` check and an explicit domain-set intersection check. No domain or URL appears in both train and test for any fold.

### D.2 Corrected feature pipeline (per fold)

| Fold | Accuracy | Precision | Recall | F1 | FP | FN | Confusion matrix `[[TN,FP],[FN,TP]]` |
|---:|---:|---:|---:|---:|---:|---:|---|
| 1 | 95.1672% | 97.2341% | 91.2803% | 94.1632% | 522 | 1,753 | `[[26448, 522], [1753, 18351]]` |
| 2 | 95.2649% | 97.3359% | 91.4146% | 94.2824% | 503 | 1,726 | `[[26467, 503], [1726, 18378]]` |
| 3 | 95.2776% | 97.3669% | 91.4146% | 94.2969% | 497 | 1,726 | `[[26473, 497], [1726, 18378]]` |
| 4 | 95.2691% | 97.5882% | 91.1759% | 94.2732% | 453 | 1,774 | `[[26516, 453], [1774, 18330]]` |
| 5 | 95.2140% | 97.6306% | 91.0018% | 94.1997% | 444 | 1,809 | `[[26527, 444], [1809, 18295]]` |

### D.3 Original feature pipeline (per fold, identical folds)

| Fold | Accuracy | Precision | Recall | F1 | FP | FN | Confusion matrix `[[TN,FP],[FN,TP]]` |
|---:|---:|---:|---:|---:|---:|---:|---|
| 1 | 99.3245% | 99.8438% | 98.5724% | 99.2040% | 31 | 287 | `[[26939, 31], [287, 19817]]` |
| 2 | 99.2607% | 99.8084% | 98.4580% | 99.1286% | 38 | 310 | `[[26932, 38], [310, 19794]]` |
| 3 | 99.2161% | 99.8032% | 98.3585% | 99.0756% | 39 | 330 | `[[26931, 39], [330, 19774]]` |
| 4 | 99.1630% | 99.7727% | 98.2640% | 99.0126% | 45 | 349 | `[[26924, 45], [349, 19755]]` |
| 5 | 99.2204% | 99.7881% | 98.3834% | 99.0808% | 42 | 325 | `[[26929, 42], [325, 19779]]` |

### D.4 Pinned artifact reproduction (fold 1)

| Evaluation | Accuracy | Precision | Recall | F1 | Confusion matrix |
|---|---:|---:|---:|---:|---|
| Promoted artifact on corrected features | 95.1672% | 97.2341% | 91.2803% | 94.1632% | `[[26448, 522], [1753, 18351]]` |
| Original artifact on original features | 99.3245% | 99.8438% | 98.5724% | 99.2040% | `[[26939, 31], [287, 19817]]` |

These reproduce the stored fold-0 metrics exactly, with the exception of the quoted original accuracy discussed in section C. The in-memory fold-1 models produced the same confusion matrices, confirming that the experiment matches the production training methodology.

## E. Mean and standard deviation across folds

| Metric | Corrected pipeline (mean ± std) | Original pipeline (mean ± std) |
|---|---:|---:|
| Accuracy | 0.952386 ± 0.000470 | 0.992369 ± 0.000600 |
| Precision (phishing) | 0.974312 ± 0.001706 | 0.998032 ± 0.000266 |
| Recall (phishing) | 0.912575 ± 0.001746 | 0.984073 ± 0.001154 |
| F1 (phishing) | 0.942431 ± 0.000583 | 0.991003 ± 0.000711 |
| False positives (count) | 483.800000 ± 33.670462 | 39.000000 ± 5.244044 |
| False negatives (count) | 1757.600000 ± 35.104131 | 320.200000 ± 23.209912 |
| Brier score | 0.038839 ± 0.000291 | 0.008990 ± 0.000931 |
| Expected calibration error | 0.014984 ± 0.000659 | 0.020369 ± 0.003106 |
| Average precision (PR-AUC) | 0.981528 ± 0.000259 | 0.996972 ± 0.000195 |

Pooled out-of-fold results (all 235,370 rows predicted exactly once): corrected `[[132431, 2419], [8788, 91732]]` — accuracy 95.2386%, precision 97.4307%, recall 91.2575%, F1 94.2431%; original `[[134655, 195], [1601, 98919]]` — accuracy 99.2369%, precision 99.8033%, recall 98.4073%, F1 99.1004%. The pooled figures agree with the fold means.

## F. Original versus corrected pipeline comparison

Fairness of comparison: the pinned original artifact was fitted only on fold 0 and is only valid with original feature semantics. It was therefore **not** fed corrected vectors. For identical-fold comparison A, an original-semantics pipeline was re-fitted in memory on each fold's training rows and evaluated on that fold's original-semantics test rows; comparison B used the corrected analyzer on the same folds. The pinned artifacts were additionally checked on fold 1 with their own semantics (section D.4). Feeding corrected features to the original artifact, as done in an earlier diagnostic, is not a valid head-to-head comparison and is not used here.

| Quantity (per fold, mean) | Original semantics | Corrected semantics | Change |
|---|---:|---:|---:|
| Accuracy | 99.2369% | 95.2386% | -3.9984 pp |
| Precision | 99.8032% | 97.4312% | -2.3721 pp |
| Recall | 98.4073% | 91.2575% | -7.1498 pp |
| F1 | 99.1003% | 94.2431% | -4.8572 pp |
| False positives | 39.0 | 483.8 | +444.8 |
| False negatives | 320.2 | 1757.6 | +1437.4 |

Did the original model depend on the root-slash shortcut? **Yes, materially, though not exclusively.** Evidence:

1. All 32,722 rows with raw path `/` are phishing-labelled. Under original semantics these have `path_length = 1`; under corrected semantics they have `path_length = 0` and become indistinguishable from ordinary root URLs.
2. The original artifact's standardized `path_length` coefficient is 70.050071; the corrected artifact's is 16.447240.
3. Corrected false negatives are overwhelmingly root URLs (8,719/8,788), and 7,582 of them still carried an exact `/` slash that the old feature would have treated as a strong phishing signal.
4. Corrected false positives are all legitimate root URLs with no exact slash. In the original feature space the exact-slash rows had `path_length = 1` and were all phishing, which helped keep false positives low (39.0 per fold); after canonicalization those legitimate root URLs are scored only by length/digit/hyphen features, so false positives rise to 483.8 per fold alongside a large increase in missed phishing URLs.

The original pipeline still detects phishing URLs with non-root paths and other lexical signals, so its performance is not entirely shortcut-driven. However, the near-perfect recall and precision quoted previously are not reproducible once that spurious correlation is removed.

## G. False-positive and false-negative analysis

All counts below use dataset labels as ground truth for this experiment. No external check was made, and URL appearance alone is not used to assert that a link is truly malicious or benign. Query values were redacted in displayed URLs (none of the sampled examples contained query strings).

### G.1 Aggregate patterns

| Pattern | Corrected false positives (n=2419) | Corrected false negatives (n=8788) |
|---|---:|---:|
| HTTPS | 2,419 | 8,788 |
| HTTP | 0 | 0 |
| Raw root path | 2,419 | 8,719 |
| Raw exact `/` slash | 0 | 7,582 |
| Raw non-root path | 0 | 69 |
| Query string | 0 | 20 |
| IP-address host | 0 | 1 |
| Suspicious keyword present | 87 | 10 |
| Mean URL length | 32.8036 | 30.3180 |
| Median URL length | 32.0000 | 30.0000 |
| Mean hostname length | 24.8036 | 22.2654 |
| Median hostname length | 24.0000 | 22.0000 |
| Mean digit count | 1.4919 | 0.2264 |
| Mean hyphen count | 0.8160 | 0.2209 |

Per-fold error profiles (counts; the same pattern repeats in every fold):

| Fold | FP | FP root / exact slash / query / IP / keyword | FN | FN root / exact slash / query / IP / keyword | FN mean URL length | FP mean hostname length |
|---:|---:|---:|---:|---:|---:|---:|
| 1 | 522 | 522 / 0 / 0 / 0 / 20 | 1,753 | 1749 / 1533 / 7 / 1 / 2 | 30.07 | 25.45 |
| 2 | 503 | 503 / 0 / 0 / 0 / 19 | 1,726 | 1712 / 1481 / 0 / 0 / 5 | 30.37 | 24.50 |
| 3 | 497 | 497 / 0 / 0 / 0 / 17 | 1,726 | 1706 / 1487 / 3 / 0 / 1 | 30.47 | 24.44 |
| 4 | 453 | 453 / 0 / 0 / 0 / 14 | 1,774 | 1765 / 1519 / 5 / 0 / 1 | 30.20 | 24.55 |
| 5 | 444 | 444 / 0 / 0 / 0 / 17 | 1,809 | 1787 / 1562 / 5 / 0 / 1 | 30.49 | 25.05 |

Interpretation: nearly all errors are HTTPS root URLs. Legitimate false positives tend to have longer, digit- and hyphen-rich hostnames (mean URL length 32.80, hostname 24.80, hyphens 0.82), while missed phishing URLs have shorter, dot-heavy brand-like hostnames with very few digits or hyphens (mean URL length 30.32, hostname 22.27, digits 0.23, hyphens 0.22). Queries, IP hosts and suspicious keywords are rare in both error groups, so the current dataset does not support strong claims about those dimensions.

### G.2 Representative misclassified examples (three highest-confidence FP and three highest-confidence FN per fold)

Feature-vector order: `url_length`, `hostname_length`, `path_length`, `dot_count`, `hyphen_count`, `at_symbol_count`, `digit_count`, `uses_https`, `uses_ip_address`, `suspicious_keyword_count`.

| Fold | Error | URL (redacted) | Domain group | Truth | Predicted | P(phishing) | Feature vector | Observed flags |
|---:|---|---|---|---|---|---:|---|---|
| 1 | FP | `https://www.6717000.com` | `www.6717000.com` | legitimate | phishing | 0.9990 | `[23,15,0,2,0,0,7,1,0,0]` | root, no slash; HTTPS |
| 1 | FP | `https://www.bmvc2020-conference.com` | `www.bmvc2020-conference.com` | legitimate | phishing | 0.9964 | `[35,27,0,2,1,0,4,1,0,0]` | root, no slash; HTTPS |
| 1 | FP | `https://www.officialroyalwedding2011.org` | `www.officialroyalwedding2011.org` | legitimate | phishing | 0.9952 | `[40,32,0,2,0,0,4,1,0,0]` | root, no slash; HTTPS |
| 1 | FN | `https://www.direct.smbc.co.jp.ylkz.net/` | `www.direct.smbc.co.jp.ylkz.net` | phishing | legitimate | 0.0013 | `[38,30,0,6,0,0,0,1,0,0]` | root slash; HTTPS |
| 1 | FN | `https://www.demo.taxi.extreme.org.in` | `www.demo.taxi.extreme.org.in` | phishing | legitimate | 0.0038 | `[36,28,0,5,0,0,0,1,0,0]` | root, no slash; HTTPS |
| 1 | FN | `https://www.flslms.uo.edu.pk` | `www.flslms.uo.edu.pk` | phishing | legitimate | 0.0039 | `[28,20,0,4,0,0,0,1,0,0]` | root, no slash; HTTPS |
| 2 | FP | `https://www.non-man-entry-tank-cleaning-oil-recovery.com` | `www.non-man-entry-tank-cleaning-oil-recovery.com` | legitimate | phishing | 0.9999 | `[56,48,0,2,6,0,0,1,0,0]` | root, no slash; HTTPS |
| 2 | FP | `https://www.home-storage-solutions-101.com` | `www.home-storage-solutions-101.com` | legitimate | phishing | 0.9995 | `[42,34,0,2,3,0,3,1,0,0]` | root, no slash; HTTPS |
| 2 | FP | `https://www.thetimes03jan2009.com` | `www.thetimes03jan2009.com` | legitimate | phishing | 0.9993 | `[33,25,0,2,0,0,6,1,0,0]` | root, no slash; HTTPS |
| 2 | FN | `https://www.direct.smbc.co.jp.tsbxg.top/` | `www.direct.smbc.co.jp.tsbxg.top` | phishing | legitimate | 0.0013 | `[39,31,0,6,0,0,0,1,0,0]` | root slash; HTTPS |
| 2 | FN | `https://www.direct.smbc.co.jp.tsbxg.top` | `www.direct.smbc.co.jp.tsbxg.top` | phishing | legitimate | 0.0013 | `[39,31,0,6,0,0,0,1,0,0]` | root, no slash; HTTPS |
| 2 | FN | `https://ca.cedyno.co.jp.xcdmoyt.cn/` | `ca.cedyno.co.jp.xcdmoyt.cn` | phishing | legitimate | 0.0023 | `[34,26,0,5,0,0,0,1,0,0]` | root slash; HTTPS |
| 3 | FP | `https://www.stiftung-20-juli-1944.de` | `www.stiftung-20-juli-1944.de` | legitimate | phishing | 1.0000 | `[36,28,0,2,3,0,6,1,0,0]` | root, no slash; HTTPS |
| 3 | FP | `https://www.79798282.net` | `www.79798282.net` | legitimate | phishing | 0.9998 | `[24,16,0,2,0,0,8,1,0,0]` | root, no slash; HTTPS |
| 3 | FP | `https://www.bmvc2021-virtualconference.com` | `www.bmvc2021-virtualconference.com` | legitimate | phishing | 0.9990 | `[42,34,0,2,1,0,4,1,0,0]` | root, no slash; HTTPS |
| 3 | FN | `https://www.amzano.co.jp.mljbg.com/` | `www.amzano.co.jp.mljbg.com` | phishing | legitimate | 0.0023 | `[34,26,0,5,0,0,0,1,0,0]` | root slash; HTTPS |
| 3 | FN | `https://www.jreast.co.jp.qidui.net/` | `www.jreast.co.jp.qidui.net` | phishing | legitimate | 0.0023 | `[34,26,0,5,0,0,0,1,0,0]` | root slash; HTTPS |
| 3 | FN | `https://transact.nzta.govt.nz.intoblue.com.au` | `transact.nzta.govt.nz.intoblue.com.au` | phishing | legitimate | 0.0034 | `[45,37,0,6,0,0,0,1,0,0]` | root, no slash; HTTPS |
| 4 | FP | `https://www.apocalypse2008-2015.com` | `www.apocalypse2008-2015.com` | legitimate | phishing | 1.0000 | `[35,27,0,2,1,0,8,1,0,0]` | root, no slash; HTTPS |
| 4 | FP | `https://www.5858-7979.xyz` | `www.5858-7979.xyz` | legitimate | phishing | 0.9999 | `[25,17,0,2,1,0,8,1,0,0]` | root, no slash; HTTPS |
| 4 | FP | `https://www.household-management-101.com` | `www.household-management-101.com` | legitimate | phishing | 0.9976 | `[40,32,0,2,2,0,3,1,0,0]` | root, no slash; HTTPS |
| 4 | FN | `https://www.amzanao.co.ip.prewerd.one/` | `www.amzanao.co.ip.prewerd.one` | phishing | legitimate | 0.0042 | `[37,29,0,5,0,0,0,1,0,0]` | root slash; HTTPS |
| 4 | FN | `https://www.xvsc.my.id` | `www.xvsc.my.id` | phishing | legitimate | 0.0058 | `[22,14,0,3,0,0,0,1,0,0]` | root, no slash; HTTPS |
| 4 | FN | `https://www.amzanao.co.ip.plumweose.one/` | `www.amzanao.co.ip.plumweose.one` | phishing | legitimate | 0.0058 | `[39,31,0,5,0,0,0,1,0,0]` | root slash; HTTPS |
| 5 | FP | `https://www.6581-8580.com` | `www.6581-8580.com` | legitimate | phishing | 1.0000 | `[25,17,0,2,1,0,8,1,0,0]` | root, no slash; HTTPS |
| 5 | FP | `https://www.our-lady-of-sorrows-santa-barbara.com` | `www.our-lady-of-sorrows-santa-barbara.com` | legitimate | phishing | 0.9985 | `[49,41,0,2,5,0,0,1,0,0]` | root, no slash; HTTPS |
| 5 | FP | `https://www.climateambitionsummit2020.org` | `www.climateambitionsummit2020.org` | legitimate | phishing | 0.9961 | `[41,33,0,2,0,0,4,1,0,0]` | root, no slash; HTTPS |
| 5 | FN | `https://www.jreast.co.jp.card.nftwe.net/` | `www.jreast.co.jp.card.nftwe.net` | phishing | legitimate | 0.0012 | `[39,31,0,6,0,0,0,1,0,0]` | root slash; HTTPS |
| 5 | FN | `https://www.jreast.co.jp.dcdid.net/` | `www.jreast.co.jp.dcdid.net` | phishing | legitimate | 0.0023 | `[34,26,0,5,0,0,0,1,0,0]` | root slash; HTTPS |
| 5 | FN | `https://www.amazon.co.jp.rozbek.ltd/` | `www.amazon.co.jp.rozbek.ltd` | phishing | legitimate | 0.0027 | `[35,27,0,5,0,0,0,1,0,0]` | root slash; HTTPS |

Several missed phishing examples contain well-known brand names embedded in longer, multi-dot hostnames (for example `www.direct.smbc.co.jp.ylkz.net` and `www.amazon.co.jp.rozbek.ltd`), while false positives include long hyphenated or digit-heavy legitimate hostnames. These are patterns in the local labels, not independent verdicts about the sites.

## H. Feature coefficient and shortcut analysis

Coefficients are from the standardized feature space (the scaler precedes logistic regression). Positive means association with the phishing class; negative means association with the legitimate class within this dataset. Correlated features make individual coefficients non-causal.

| Feature | Promoted corrected coefficient | Absolute magnitude | Direction | Original artifact coefficient | Corrected fold mean ± std | Original fold mean ± std |
|---|---:|---:|---|---:|---:|---:|
| `url_length` | 8.459563 | 8.459563 | phishing-associated | 29.868074 | 9.650 ± 0.698 | 41.514 ± 6.535 |
| `hostname_length` | -0.549839 | 0.549839 | legitimate-associated | -6.459591 | -0.583 ± 0.057 | -8.139 ± 1.022 |
| `path_length` | 16.447240 | 16.447240 | phishing-associated | 70.050071 | 15.832 ± 0.737 | 75.177 ± 3.040 |
| `dot_count` | -0.844407 | 0.844407 | legitimate-associated | -0.398741 | -0.874 ± 0.018 | -0.460 ± 0.035 |
| `hyphen_count` | 0.855623 | 0.855623 | phishing-associated | 0.611462 | 0.840 ± 0.012 | 0.592 ± 0.014 |
| `at_symbol_count` | 0.664008 | 0.664008 | phishing-associated | -0.150789 | 0.970 ± 0.198 | 0.981 ± 0.847 |
| `digit_count` | 13.188330 | 13.188330 | phishing-associated | 7.419506 | 17.760 ± 2.602 | 10.024 ± 1.496 |
| `uses_https` | -7.263918 | 7.263918 | legitimate-associated | -17.055394 | -10.059 ± 1.650 | -15.925 ± 7.521 |
| `uses_ip_address` | -0.779171 | 0.779171 | legitimate-associated | -1.664332 | -0.282 ± 0.283 | 3.686 ± 5.982 |
| `suspicious_keyword_count` | 0.666881 | 0.666881 | phishing-associated | 0.514903 | 0.637 ± 0.022 | 0.480 ± 0.027 |

Total absolute coefficient mass in the corrected model: 49.718979. Four requested focus features:

| Feature | Coefficient | Absolute magnitude | Share of total absolute mass |
|---|---:|---:|---:|
| `path_length` | 16.447240 | 16.447240 | 33.08% |
| `suspicious_keyword_count` | 0.666881 | 0.666881 | 1.34% |
| `url_length` | 8.459563 | 8.459563 | 17.01% |
| `uses_https` | -7.263918 | 7.263918 | 14.61% |

Highest absolute feature correlations in the corrected feature matrix:

| Feature A | Feature B | Absolute correlation |
|---|---|---:|
| `url_length` | `digit_count` | 0.8362 |
| `path_length` | `digit_count` | 0.7531 |
| `url_length` | `path_length` | 0.6300 |
| `hostname_length` | `hyphen_count` | 0.4863 |
| `uses_ip_address` | `suspicious_keyword_count` | 0.4566 |
| `hostname_length` | `dot_count` | 0.3988 |
| `url_length` | `suspicious_keyword_count` | 0.3436 |
| `url_length` | `uses_ip_address` | 0.2807 |

Assessment of excessive reliance:

- `path_length` remains the largest single corrected coefficient (16.447240, 33.1% of absolute mass), down from 70.050071 in the original artifact. It is positive in all five corrected folds (mean 15.832, std 0.737). This is still a strong reliance on length, but it no longer encodes the root-slash artifact; non-root path length remains informative in the source dataset.
- `url_length` (8.459563, 17.0% of mass) and `digit_count` (13.188330) are large, positive and correlated (|r| = 0.8362). The model still leans heavily on lexical length/digit proxies.
- `uses_https` is negative (-7.263918, 14.6% of mass), consistent with this archive's class distribution rather than a real-world rule that HTTPS implies safety. It was even larger in the original artifact (-17.055394).
- `suspicious_keyword_count` is small (0.666881, 1.3% of mass). The eight hard-coded keywords contribute little in this dataset.
- Less stable coefficients: `at_symbol_count` has a small magnitude but changes sign between the pinned original artifact and the corrected fold means; `uses_ip_address` is near-zero and unstable across original folds (mean 3.686, std 5.982) despite only 606 IP-host rows. These should not be interpreted as robust effects.
- Other learned shortcuts: hostname length, dot count and hyphen count are the only hostname-structure signals available; the error examples show brand-like multi-dot hostnames that these coarse counts cannot represent. Coefficients are stable in sign across folds but the feature set itself is the limiting factor.

## I. Threshold and calibration findings

Diagnostic only; no production threshold was changed. Production inference calls `LogisticRegression.predict`, whose implied decision rule is `P(phishing) >= 0.5` (decision function ≥ 0).

### I.1 Precision-recall trade-off on pooled held-out predictions

Thresholds below were applied to out-of-fold predictions; each row was predicted by a model that did not train on it. **Selecting** an operational threshold from this sweep would fit the threshold on held-out data, so the table is descriptive only.

| Threshold | Precision | Recall | F1 | FP | FN |
|---:|---:|---:|---:|---:|---:|
| 0.05 | 59.8638% | 98.7425% | 74.5381% | 66,547 | 1,264 |
| 0.10 | 74.3023% | 96.9936% | 84.1450% | 33,720 | 3,022 |
| 0.15 | 84.0832% | 95.8575% | 89.5852% | 18,240 | 4,164 |
| 0.20 | 89.4158% | 94.7165% | 91.9898% | 11,270 | 5,311 |
| 0.25 | 92.4083% | 94.0410% | 93.2175% | 7,766 | 5,990 |
| 0.30 | 94.3452% | 93.4123% | 93.8764% | 5,628 | 6,622 |
| 0.35 | 95.7065% | 92.8044% | 94.2331% | 4,185 | 7,233 |
| 0.40 | 96.4231% | 92.3607% | 94.3482% | 3,444 | 7,679 |
| 0.45 | 97.0376% | 91.8315% | 94.3628% | 2,818 | 8,211 |
| 0.50 | 97.4307% | 91.2575% | 94.2431% | 2,419 | 8,788 |
| 0.55 | 97.7464% | 90.7421% | 94.1141% | 2,103 | 9,306 |
| 0.60 | 97.9988% | 90.3213% | 94.0036% | 1,854 | 9,729 |
| 0.65 | 98.2890% | 89.8945% | 93.9045% | 1,573 | 10,158 |
| 0.70 | 98.5466% | 89.3752% | 93.7371% | 1,325 | 10,680 |
| 0.75 | 98.7831% | 88.8301% | 93.5426% | 1,100 | 11,228 |
| 0.80 | 99.0052% | 88.2183% | 93.3010% | 891 | 11,843 |
| 0.85 | 99.1976% | 87.4403% | 92.9486% | 711 | 12,625 |
| 0.90 | 99.4277% | 86.5877% | 92.5646% | 501 | 13,482 |
| 0.95 | 99.6903% | 85.1830% | 91.8675% | 266 | 14,894 |

The default 0.5 yields F1 94.2431%; the highest swept F1 is 94.3628% near 0.45, a negligible +0.1197 pp change. Lower thresholds raise recall (up to 98.7425% at 0.05) but collapse precision to 59.8638%. No threshold choice can remove the underlying shortcut problem.

### I.2 Calibration (in-distribution only)

| Metric | Corrected | Original semantics |
|---|---:|---:|
| Pooled Brier score (lower is better) | 0.038839 | 0.008990 |
| Pooled ECE, 10 equal-width bins | 0.014719 (1.47%) | 0.020195 (2.02%) |
| Pooled average precision | 0.981821 | 0.997002 |

Corrected calibration is stable across folds: ECE range 0.014123–0.015912 (std 0.000659); Brier range 0.038469–0.039165 (std 0.000291). Original-semantics ECE varies more (std 0.003106) and has a much lower Brier score because it is both more accurate and more extreme in its probabilities; ECE and Brier are not directly comparable across pipelines with different error rates.

Corrected pooled reliability bins (10 equal-width probability bins):

| Bin | Range | Count | Mean predicted P(phishing) | Observed phishing rate | Absolute gap | Observed − predicted |
|---:|---|---:|---:|---:|---:|---:|
| 0 | [0.0, 0.1) | 104,152 | 0.041049 | 0.029015 | 0.012034 | -0.012034 |
| 1 | [0.1, 0.2) | 24,739 | 0.136248 | 0.092526 | 0.043722 | -0.043722 |
| 2 | [0.2, 0.3) | 6,953 | 0.244437 | 0.188552 | 0.055885 | -0.055885 |
| 3 | [0.3, 0.4) | 3,241 | 0.343833 | 0.326134 | 0.017699 | -0.017699 |
| 4 | [0.4, 0.5) | 2,134 | 0.448552 | 0.519681 | 0.071129 | +0.071129 |
| 5 | [0.5, 0.6) | 1,506 | 0.545511 | 0.624834 | 0.079323 | +0.079323 |
| 6 | [0.6, 0.7) | 1,480 | 0.651207 | 0.642568 | 0.008639 | -0.008639 |
| 7 | [0.7, 0.8) | 1,597 | 0.752039 | 0.728240 | 0.023799 | -0.023799 |
| 8 | [0.8, 0.9) | 2,029 | 0.852267 | 0.807787 | 0.044480 | -0.044480 |
| 9 | [0.9, 1.0) | 87,539 | 0.997375 | 0.994277 | 0.003099 | -0.003099 |

The corrected model over-predicts phishing risk in the 0.1–0.3 range (gaps 4.4–5.6 pp) and under-predicts it in the 0.4–0.6 range (gaps 7.1–7.9 pp), while being extremely confident and well-aligned at both tails. Raw logistic probabilities are **not** guaranteed real-world phishing probabilities; these are in-dataset calibration diagnostics only, and no calibration model was fitted or deployed.

## J. Independent evaluation availability

- Local dataset inventory: `datasets/README.md` plus exactly one archive, `datasets/raw/phiusiil_phishing_url_dataset.zip`. No other labelled CSV/ZIP/Parquet/JSONL dataset exists in the repository.
- PhiUSIIL is the training source, CC BY 4.0, UCI ID 967, with no per-record timestamps. Its grouped holdout — including all five folds above — is **not** independent external evaluation and not temporal evaluation.
- `docs/research_notes.md` records prior source reviews of PhishTank, OpenPhish, Tranco, UNB ISCX-URL-2016 and DeepURLBench. It explicitly states that no dataset was acquired, that DeepURLBench was rejected under the current manifest rules (vendor-nondetection `benign` is not an accepted legitimate label; licence/upstream terms unresolved), and that no external predictions or metrics exist.
- Conclusion: **independent evaluation remains outstanding.** No download or network request was made in this stage.

## K. Research recommendations (priority order)

1. **[Supported] Richer lexical and hostname features.** Error patterns show misses concentrated in dot-heavy brand-like hostnames and false positives in long hyphen/digit-heavy hostnames. Add label-count, longest-label, subdomain-depth, TLD, IDN/punycode, port, hostname-token and path-token features; keep root canonicalization.
2. **[Supported] Shortcut-aware evaluation design.** Report metrics stratified by raw root slash, HTTPS, query presence and hostname structure; add counterfactual slash-pair checks so a future model cannot recover accuracy by re-learning the defect.
3. **[Supported] Multi-source and temporal evaluation.** Acquire an independently labelled, rights-cleared cohort with per-record timestamps after explicit approval; report exact URL/domain overlap and a strict unseen-domain result. This is the only way to test generalization beyond PhiUSIIL.
4. **[Supported] Probability calibration study.** Fit calibration only on training data (nested cross-validation or a held-out calibration split), then measure Brier/ECE on untouched test data before any probability is shown to users.
5. **[Hypothesis] Character-level or sequence URL models.** Brand-embedding patterns in missed phishing URLs motivate this, but no model comparison was run in this stage.
6. **[Hypothesis] Explicit query-string features.** Query strings are nearly absent from current errors (20 FN, 0 FP), so the present dataset does not demonstrate their value; they should be tested only with a suitable cohort.
7. **[Hypothesis] Domain-age/DNS and registration features.** Plausibly useful for brand-lookalike detection, but no reliable external data is available locally and no provenance has been cleared.
8. **[Supported] Operational threshold protocol.** If a threshold is ever needed, choose it with nested cross-validation or a separate validation cohort; never select it from the reported out-of-fold sweep.
9. **[Supported] Dataset balancing and label-noise review.** All exact-slash rows being phishing, and the class imbalance, warrant provenance checks on how labels were assigned before claiming real-world recall.

None of these were implemented. They are research directions only.

## L. Limitations and unresolved questions

- Five folds reduce variance concerns but do not change the source: one dataset, one label policy, no timestamps, no independent external cohort.
- Dataset labels are ground truth for this experiment only; no URL was visited and no appearance-based claim about a site's true status is made.
- Removing the root-slash shortcut may also remove real signal for genuinely phishing URLs whose only suspicious evidence is a one-character path; this cannot be resolved without better features or labels.
- Ten correlated lexical features limit interpretability; coefficients are associational, not causal or stable across different source distributions.
- Threshold sweep and reliability diagnostics are descriptive; no threshold or calibration model was fitted for production use.
- `predict_proba()` values are uncalibrated relative to real-world prevalence; the heuristic `risk_score` in the Flask API remains a signal-weight sum, not a probability. No `confidence` field was introduced.
- The exact training cutoff for the original artifact remains unattested in earlier documentation; no forward-in-time claim is made.
- The accuracy discrepancy in section C remains in earlier documents because this stage was read-only.

## M. Recommendation on readiness

The corrected model is **ready to continue as a research baseline and as a clearly labelled advisory signal**, but **not ready for autonomous browser-extension integration that blocks or automatically intercepts links**, and not ready to be presented as a trusted phishing verdict. It fixes the confirmed root-URL defect, has stable five-fold behaviour, and is honest about its errors; however, it loses a substantial amount of in-dataset phishing detection when the shortcut is removed, has no independent validation, and uses only coarse lexical features. Any future extension use should remain advisory, preserve the existing `/api/analyze/lite` boundary, show the model output as one signal alongside the existing evidence fusion, and carry the existing disclaimer. No extension or production change was made in this stage.

## Appendix — verification commands and results

All Python commands used `$env:PYTHONDONTWRITEBYTECODE='1'` and the repository `.venv`.

| Command (summary) | Result |
|---|---|
| `git status --porcelain=v1 --branch`; `git rev-parse HEAD`; `git diff --cached --name-status` | Branch `master`, HEAD `91eaaafcbe0886ecfe9355c5154ce74e2054c51e`, no staged changes; 14 pre-existing modified tracked files and 4 pre-existing untracked paths. |
| `Get-FileHash -Algorithm SHA256` on the three pinned artifacts | All three MATCH before and after evaluation. |
| Baseline SHA-256 snapshot of 81 tracked/extension/relevant files, then recheck | Zero changed files. |
| In-memory Python five-fold script (results written only to `%TEMP%\opencode\stage2_6_results.json`) | 5 folds, 235,370 out-of-fold predictions, 30 sampled error examples, no models persisted. |
| `.venv\Scripts\python.exe -m unittest discover -v` | Ran 407 tests, OK (skipped=2). |
| `node --test extension/tests/api-client.test.mjs extension/tests/url-policy.test.mjs` | 15 pass, 0 fail, 0 skipped (read-only check). |
| Post-generation `git status` and hash recheck | Only the new report was added; all existing files and both artifacts unchanged. |

Stop condition: Stage 2.6 is evaluation-only. No feature change, retraining, promotion, threshold change, extension change, or automatic link interception was performed. Await explicit approval before any further implementation.

