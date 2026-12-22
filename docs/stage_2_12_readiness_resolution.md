# Stage 2.12 — Experiment A Readiness Resolution

Date: 2026-11-28  
Prepared UTC: 2026-11-28T09:00:23Z  
Scope: research-planning and readiness-resolution only. No experiment was executed. No model was trained, retrained, evaluated, cross-validated, or promoted; no candidate feature was extracted; no threshold was selected; no implementation, test, Flask, extension, production artifact, dataset, or previous report was modified; no network request was made.

Evidence labels used below:

- **Fact** — directly observable in a cited local document, source file, hash, or read-only dataset inspection.
- **Interpretation** — reasoning from those facts; not an owner decision and not an experimental result.
- **Recommendation** — a proposed method or contract, not approval to execute.
- **Owner decision** — a choice this stage cannot make on the project owner's behalf.

## A. Executive summary

**Final decision: NOT READY — OWNER DECISION REQUIRED.**

Stage 2.10 froze the scientific question, the eight confirmatory hostname features, the corrected ten-feature baseline, the paired-delta and grouped-bootstrap reporting method, the root-path invariance requirement, and the acceptance structure, but it explicitly left five readiness requirements unresolved. Stage 2.11 stopped at the first unresolved gate (`δ_F1`) and created no preregistration. Stage 2.12 resolves no deployment threshold by invention; it inventories evidence, proposes defensible methods, and records exactly what requires owner approval or additional evidence. (Evidence: `docs/stage_2_10_experiment_a_protocol.md` §§B–I, L–M; `docs/stage_2_11_readiness_stoppage_report.md` §§A, D, E.)

Blocker outcomes:

| Blocker | Classification | Reason |
|---|---|---|
| A — `δ_F1` | PROPOSED — OWNER APPROVAL REQUIRED | Local evidence supplies baseline variability but no owner-approved practical margin, workload model, or missed-phishing cost. |
| B — False-positive budget | PROPOSED — OWNER APPROVAL REQUIRED | Baseline FP counts/rates are known; no approved limit, denominator, baseline reference, or manual-review capacity exists. |
| C — Fold-consistency requirement | PROPOSED — OWNER APPROVAL REQUIRED | Five paired folds can be reported, but no locally justified count or improvement-direction rule exists; a 4/5 proposal is unsanctioned. |
| D — Parser/canonicalization contract | PROPOSED — OWNER APPROVAL REQUIRED | Several rules follow from local code/standards, but trailing-dot, malformed-host, IP, IDNA, scheme-relative, and canonical-key policies remain frozen only as proposals. |
| E — Stricter leakage controls | UNRESOLVED — ADDITIONAL EVIDENCE REQUIRED | The need for stricter controls is established, but no persisted fold IDs, approved family key, or PSL-backed registrable-domain source exists locally. |

Decisions supported by local evidence are limited to: the permanent root-path equivalence, the current analyzer's basic `urlsplit`/`parsed.hostname` behavior, the corrected baseline metrics, the insufficiency of `Domain`-only grouping for hostname-structure features, and the fact that Stage 2.7's `4/5`/`10%` statements are proposals rather than frozen gates. (Evidence: `docs/stage_2_5_ml_feature_correction.md` §2; `detection/url_analyzer.py` lines 25–74; `docs/stage_2_6_model_robustness_evaluation.md` §§D–E; `docs/stage_2_7_feature_research.md` §§F.3, G.1; `docs/stage_2_10_experiment_a_protocol.md` §§C.2, E, I.5, G.2.)

No preregistration was created. No candidate result exists. No production model, extension, Flask route, threshold, fusion rule, test, or existing report was changed. (Evidence: the integrity audit in §C and the final post-report verification described in §M; `docs/stage_2_10_experiment_a_protocol.md` §M.2.)

## B. Stage 2.11 stoppage context

**Fact.** Stage 2.11 stopped at Gate 1 because Stage 2.10 marks `δ_F1` blocked and local evidence contains no owner-approved value or derivation. Stage 2.11 created only `docs/stage_2_11_readiness_stoppage_report.md` with SHA-256 `EEB34965753D86AFCAB4AD66AA43F796F76B9ABEBE31116826DFA33E0728F7A8`; no preregistration, implementation, or evaluation was produced. (Evidence: `docs/stage_2_11_readiness_stoppage_report.md` §§A, D, I; hash recomputation in §C below.)

**Fact.** Stage 2.11 listed eight required pre-execution actions: justified `δ_F1`, FP budget, fold-consistency rule, pinned parser version/order, resolved edge-case rules, frozen fold IDs and stricter overlap plan, bootstrap configuration, and confirmation that no implementation/evaluation already occurred. (Evidence: `docs/stage_2_11_readiness_stoppage_report.md` §L.)

**Interpretation.** Stage 2.12 narrows and documents those actions but cannot satisfy the owner-dependent ones without explicit decisions. Stage 2.10 remains authoritative; this report does not amend its hypotheses, eight-feature definition, or acceptance logic. (Evidence: `docs/stage_2_10_experiment_a_protocol.md` §§B, D, G, I; `docs/stage_2_11_readiness_stoppage_report.md` §K.)

## C. Repository and artifact integrity

### C.1 Preflight result

**Fact.** Before any Stage 2.12 file was created:

- Branch: `master`; HEAD: `91eaaafcbe0886ecfe9355c5154ce74e2054c51e`.
- Staged changes: `0` (`git diff --cached --name-only` empty).
- Git status: `38` entries — `14` pre-existing modified tracked files and `24` untracked items.
- The `14` modified tracked files were exactly: `app/routes.py`, `app/static/js/script.js`, `detection/brand_analyzer.py`, `detection/evidence_fusion.py`, `detection/html_fetcher.py`, `detection/url_analyzer.py`, `models/evaluate_external.py`, `models/train_model.py`, `tests/test_brand_analyzer.py`, `tests/test_dashboard_contract.py`, `tests/test_evidence_fusion.py`, `tests/test_routes.py`, `tests/test_train_model.py`, `tests/test_url_analyzer.py`.
- Protected report, model, dataset, provenance, and read-only reference hashes matched their expected values. No STOP condition was triggered; no unexplained change was found.
- A fresh Stage 2.12 baseline was created at `C:\Users\anuna\AppData\Local\Temp\opencode\stage2_12_baseline_hashes.txt` containing `83` project files. It excludes `.git`, `venv`, `__pycache__`, `.pytest_cache`, `.mypy_cache`, and `*.pyc`/`*.pyo`. The previous Stage 2.11 count of 100 was not assumed.
- No reset, clean, stash, checkout, rebase, stage, commit, delete, rewrite, network request, dataset download, or dependency download occurred.

### C.2 Verified hashes

| Artefact | Expected / verified SHA-256 |
|---|---|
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

**Fact.** Observed runtime packages were Python `3.13.9`, scikit-learn `1.9.1`, pandas `3.1.1`, numpy `2.5.4`. Provenance records numpy `2.5.5`; this is a minor recorded-vs-observed discrepancy and is not a protected-hash change. Any future execution must record both and freeze the parser environment. (Evidence: local `python -c` version check; `provenance.json` §environment.)

## D. Blocker A — Minimum meaningful F1 improvement (`δ_F1`)

### D.1 Existing evidence

**Fact.** The corrected baseline is a `StandardScaler` → `LogisticRegression` pipeline with fixed feature order and `class_weight='balanced'`, `max_iter=1000`, `random_state=42`, `C=1.0`, `solver='lbfgs'`. Authoritative five-fold values are accuracy `0.952386 ± 0.000470`, phishing precision `0.974312 ± 0.001706`, recall `0.912575 ± 0.001746`, F1 `0.942431 ± 0.000583`; pooled confusion `[[132431, 2419], [8788, 91732]]`. (Evidence: `docs/stage_2_10_experiment_a_protocol.md` §C.1; `docs/stage_2_6_model_robustness_evaluation.md` §§D.2, E.)

**Fact.** Per-fold corrected F1 values were `0.941632`, `0.942824`, `0.942969`, `0.942732`, `0.941997`. (Evidence: `docs/stage_2_6_model_robustness_evaluation.md` §D.2.)

**Fact.** Stage 2.6's threshold sweep showed best swept F1 `94.3628%` near threshold `0.45` versus `94.2431%` at `0.50`, a `+0.1197` percentage-point descriptive change; the document explicitly says selecting an operating point from this sweep would fit the threshold on held-out data. (Evidence: `docs/stage_2_6_model_robustness_evaluation.md` §I.1.)

**Fact.** Stage 2.10 marks `δ_F1` **Blocked / unresolved**, requires derivation from manual-review workload, cost of missed phishing, and observed validation variability, and forbids inventing a numeric value. Stage 2.9 independently says the margin is unresolved and must not be chosen after results. Stage 2.7's `4/5 folds` and `10% FP` line is explicitly a proposal, not an approved gate. (Evidence: `docs/stage_2_10_experiment_a_protocol.md` §I.5, L, M.1; `docs/stage_2_9_research_review_and_prioritization.md` §§I.2, I.14, K; `docs/stage_2_7_feature_research.md` §G.1 line 392; `docs/stage_2_8_experiment_design.md` §H.)

### D.2 What is established / unknown

**Established (Fact):** dataset-specific F1 level and variability; fixed operating point; need to predeclare any practical margin.

**Unknown (Fact):** smallest F1 gain worth implementation and review burden; manual-review workload or missed-phishing cost; relationship between a dataset F1 point and operational benefit; owner identity/timestamp for a signed addendum.

**Interpretation:** the baseline ± values describe measurement stability within PhiUSIIL, not practical significance. A gain smaller than fold-to-fold variability is hard to detect; a gain larger than variability may still be operationally useless. Statistical detectability, practical significance, measurement uncertainty, dataset-specific variation, and intended operating context are separate questions.

### D.3 Possible defensible approaches

| Approach | Advantages | Disadvantages | Local resolvable? | Owner approval? |
|---|---|---|---|---|
| Workload/cost-derived absolute margin | Directly encodes practical value; matches Stage 2.10 language | Requires data not present locally (review time, missed-phishing cost, prevalence) | No | Yes — product/operations owner |
| Variability-anchored margin expressed as `k × observed fold F1 SD` | Uses measured variation; avoids post-hoc number picking | `k` is a risk-tolerance choice; not derivable from local evidence alone | Partly | Yes — owner must justify `k` |
| Bootstrap-only decision (`lower CI > 0` and positive mean) | No arbitrary margin; aligned with paired uncertainty | Does not encode practical significance; Stage 2.10 still requires `δ_F1` | Method yes, gate no | Yes if used to replace/augment `δ_F1` |
| Stage 2.7 `4/5` + `10%` proposal | Already written locally | Not owner-approved; no absolute F1 margin; superseded | No | Rejected as insufficient |

**Recommendation (not an owner decision):** require the signed addendum to state a numeric absolute `δ_F1` in F1 units, its workload/cost rationale, its relation to the `0.000583` fold SD and the paired bootstrap interval, the dataset/model hashes, timestamp, and owner. No value is proposed here.

**Owner decision required:** “What is the smallest absolute phishing-F1 improvement, at the fixed 0.5 operating point on the corrected pipeline, that is worth the implementation and manual-review burden — and what workload/cost evidence justifies that value?”

## E. Blocker B — False-positive budget

### E.1 Existing evidence

**Fact.** Pooled baseline confusion `[[132431, 2419], [8788, 91732]]` gives `134,850` legitimate rows, `100,520` phishing rows, and `235,370` total rows. The `2,419` baseline FPs correspond to `1.793845%` of legitimate URLs, `1.027744%` of all evaluation rows, and about `17.94` FPs per `1,000` legitimate URLs. (Evidence: `docs/stage_2_6_model_robustness_evaluation.md` §E; local arithmetic from that matrix; `provenance.json` §dataset classes.)

**Fact.** Per-fold corrected FP counts were `522`, `503`, `497`, `453`, `444`; mean `483.8 ± 33.670462`. Corrected false positives were all legitimate root URLs; mean hostname length `24.80`, mean digit count `1.4919`, mean hyphen count `0.8160`. (Evidence: `docs/stage_2_6_model_robustness_evaluation.md` §§D.2, E, G.1.)

**Fact.** Stage 2.10 marks the FP budget blocked and requires an owner-approved count/rate with denominator, baseline reference, allowed increase, rationale, and timestamp. Stage 2.8 says the budget must be explicitly approved because the intended mode is advisory manual checking, not inferred from PhiUSIIL. Stage 2.9 says ranking should be revisited if the budget is so tight that any FP increase is unacceptable. (Evidence: `docs/stage_2_10_experiment_a_protocol.md` §§I.5, L; `docs/stage_2_8_experiment_design.md` §H.5; `docs/stage_2_9_research_review_and_prioritization.md` §G.5.)

**Fact.** The extension is documented as a manual-check client with no automatic interception; the lite API is advisory. No manual-review capacity number is recorded. (Evidence: `extension/README.md`; `app/routes.py` around the lite-analysis comments; subagent local search result; `docs/stage_2_8_experiment_design.md` §H.5.)

### E.2 What is established / unknown

**Established (Fact):** baseline FP counts and rates under the corrected model; several possible denominators; FP concentration in long digit/hyphen-rich legitimate hostnames.

**Unknown (Fact):** acceptable absolute alert load, acceptable FP rate, legitimate-domain false-alert cost, allowed increase over baseline, and the operational denominator (per legitimate URL, per evaluated URL, per time period, or per user review).

**Interpretation:** historical performance cannot define tolerance. A relative-only rule without a denominator is ambiguous; a rate-only rule without prevalence or workload is not operational; an absolute count tied to one dataset size will not transfer cleanly.

### E.3 Possible defensible approaches

| Approach | Advantages | Disadvantages | Local resolvable? | Owner approval? |
|---|---|---|---|---|
| Absolute pooled FP cap | Simple to audit against `2,419` | Dataset-size-specific; does not express user experience | No | Yes |
| FP rate per legitimate URL with non-inferiority margin | Comparable across cohorts; uses `134,850` legitimate rows | Requires approved margin and prevalence context | No | Yes |
| FPs per `1,000` legitimate URLs tied to review capacity | Operationally interpretable | Requires capacity data absent locally | No | Yes |
| Relative change vs baseline with approved margin | Directly answers “did FPs get worse?” | Still needs owner-chosen margin and denominator | No | Yes |
| Cost-of-false-warning model | Strongest decision basis | Requires cost/UX data absent locally | No | Yes |

**Recommendation (not an owner decision):** express the gate as one primary denominator plus a corroborating one, e.g. FP rate per legitimate URL and FP count per fixed evaluation sample, with the baseline reference and allowed increase signed before results. Stage 2.7's `10% relative` phrase must not be adopted without owner approval.

**Owner decision required:** “What FP constraint is acceptable for advisory manual checking: absolute count, rate per legitimate URL, rate per evaluation sample, relative increase over the `2,419` baseline FP count, or a cost-based limit — and what denominator, allowed increase, review capacity, and rationale apply?”

## F. Blocker C — Fold-consistency requirement

### F.1 Existing evidence

**Fact.** The reference evaluation uses `StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=42)` grouped by `Domain.strip().lower()`. Training-only scaler fitting, identical baseline/candidate folds, zero `Domain` and URL overlap, paired fold-level ΔF1, pooled out-of-fold ΔF1, and a domain-preserving paired bootstrap are specified. Fold SD is descriptive, not a confidence interval. (Evidence: `docs/stage_2_10_experiment_a_protocol.md` §§G.1, I.1, I.3; `models/model_utils.py` `domain_group_split`, `check_split_overlap`.)

**Fact.** Stage 2.10 requires a minimum fold-consistency count and defines the unresolved choice as whether improvement means positive `ΔF1` or `ΔF1 >= δ_F1`. Stage 2.9 says fold count and direction must be predeclared and not chosen after results. Stage 2.7's `4/5 folds` is a proposal only. (Evidence: `docs/stage_2_10_experiment_a_protocol.md` §§I.5, L, M.1; `docs/stage_2_9_research_review_and_prioritization.md` §§I.10, I.14; `docs/stage_2_7_feature_research.md` §G.1.)

**Fact.** The five folds are not five independent studies: they are partitions of one PhiUSIIL archive under one label policy, with `Domain`-disjoint test sets but shared collection characteristics and no timestamps. (Evidence: `docs/stage_2_6_model_robustness_evaluation.md` §L; `docs/research_notes.md` §§Existing model constraints, Dataset qualification review; `docs/stage_2_8_experiment_design.md` §K.)

### F.2 Recommended statistically defensible treatment

**Interpretation.** A consistency requirement and a significance test answer different questions:

- Sign consistency asks whether the candidate's paired ΔF1 is directionally stable across fold compositions.
- Significance/uncertainty asks whether the observed effect could plausibly arise from sampling variability; Stage 2.10 assigns this to the paired grouped bootstrap, not to a fold-count vote.
- With only five folds, a sign test or arbitrary count has low power and high sensitivity to fold composition; a pooled-only gain is insufficient.

**Recommendation (not an owner decision):** report all five paired `ΔF1` values, their mean, and the complete sign pattern as a stability diagnostic. Make the primary statistical gate the predeclared `δ_F1`, the paired mean effect, and the domain-preserving bootstrap interval excluding no improvement, with pooled OOF `ΔF1` as corroboration. If the owner wants a hard fold-count gate, the count and whether it applies to `ΔF1 > 0` or `ΔF1 >= δ_F1` must be signed before results. No count is proposed here.

**Additional evidence required for a stronger consistency claim:** repeated grouped splits with frozen seeds, a larger number of folds where class/group support permits, or an independently labelled cohort. These cannot be created after seeing candidate results.

**Owner decision required:** “Should fold consistency be a hard acceptance gate, a descriptive stability report, or both — and if hard, what minimum number of folds and what improvement rule (`ΔF1 > 0` or `ΔF1 >= δ_F1`) are acceptable given the project's risk tolerance?”

## G. Hostname parser and canonicalization contract

### G.1 Evidence from current implementation and records

**Fact.** `detection/url_analyzer.py` strips whitespace; rejects `javascript`, `data`, `mailto`, `file`, `vbscript`, `about`; requires explicit `http`/`https` when `://` is present; prefixes `https://` when `://` is absent; uses `urllib.parse.urlsplit`/`urlunsplit`; rewrites a parsed path exactly `/` to empty; lowercases `parsed.hostname`; detects IP literals with `ipaddress.ip_address`. (Evidence: `detection/url_analyzer.py` lines 25–74.)

**Fact.** Stage 2.5 permanently established that `https://example.com` and `https://example.com/` are equivalent and both produce `path_length = 0`. (Evidence: `docs/stage_2_5_ml_feature_correction.md` §2; `docs/stage_2_10_experiment_a_protocol.md` §C.2, J.)

**Fact.** Read-only dataset inspection found `235,795` source rows, `425` exact duplicate URL rows removed, `235,370` deduplicated rows, `220,086` distinct normalized `Domain` values, `0` empty domains, `0` parse failures under the current analyzer rules, `0` scheme-relative rows, `36` `Domain`/hostname mismatches, `0` trailing-dot hostnames, `151` deduplicated rows with a punycode hostname, `2` non-ASCII URLs, `606` IPv4 host rows, `0` IPv6 host rows, `10` rows with userinfo in the authority, and `5,256` multi-row exact hostnames covering `20,549` rows. (Evidence: read-only ZIP CSV inspection of `datasets/raw/phiusiil_phishing_url_dataset.zip` during Stage 2.12; Stage 2.7 §F.3 independently records 36 mismatches and sparse IDN evidence.)

**Fact.** Provenance declares accepted schemes `http`/`https`, default scheme `https`, `canonicalize_root_slash: true`, `root_path_length: 0`, and `trim_whitespace: true`. (Evidence: `provenance.json` §preprocessing.url_normalization.)

### G.2 Proposed deterministic contract for future execution only

This contract is **proposed**, not implemented and not approved for execution. It applies to the eight confirmatory hostname features only. Those features must read only the frozen hostname string and its labels; they must not read scheme, port, userinfo, path, query, or fragment. Existing baseline features remain under Stage 2.5 semantics.

| # | Item | Proposed rule | Local basis / status |
|---|---|---|---|
| 1 | Lowercase normalization | Apply the pinned parser's hostname extraction, then lowercase the ASCII hostname before any feature or key derivation. Pin Python `3.13.9`; do not silently switch to Unicode case-folding. | **Resolved from local implementation** for ASCII: `parsed.hostname.lower()` in `detection/url_analyzer.py`; Python version observed. Unicode case-folding requires owner/IDNA decision. |
| 2 | Trailing-dot handling | Remove exactly one terminal dot from the hostname for label splitting and grouping; record a separate trailing-dot diagnostic. Do not remove multiple dots silently. | **Proposed — owner approval required.** Stage 2.10 §E.2 calls this unresolved; local audit found 0 such rows, so impact is small but the rule still must be frozen. |
| 3 | Empty hostnames | Reject and count under the frozen validation contract; do not impute a hostname. | **Resolved from local implementation**: current analyzer raises `ValueError` when `parsed.hostname` is empty. |
| 4 | Malformed hostnames | Reject/exclude with reason counts under a frozen accept/exclude policy; no sentinel derived from errors. | **Proposed — owner approval required.** Stage 2.10 §E.2; local audit found 0 parse failures under current rules, but future rows need a frozen policy. |
| 5 | IPv4 addresses | Detect with pinned `ipaddress.ip_address`; report as a separate stratum; do not treat dotted octets as ordinary hostname labels. A constant per-feature policy for all eight candidate features must be frozen in the addendum before folds. | **Proposed — owner approval required.** Current analyzer detects IP hosts; Stage 2.10 §E.2 marks IP feature semantics unresolved; local audit found 606 IPv4 rows. |
| 6 | IPv6 addresses | Parse bracketed IPv6 literals as addresses, not colon-separated labels; apply the same frozen constant/exclusion policy and report separately. | **Proposed — owner approval required.** Stage 2.10 §E.2; local audit found 0 IPv6 rows. |
| 7 | Userinfo removal | Use `parsed.hostname` only; never include `@...` userinfo in candidate features. Existing `at_symbol_count` remains an unchanged baseline feature. | **Resolved from local implementation** and Stage 2.10 §E.2; local audit found 10 userinfo rows. |
| 8 | Port exclusion | Use `parsed.hostname`, which excludes explicit ports; do not use port or default-port status in candidate features. | **Resolved from local implementation**; 36 Domain/hostname mismatches include port-bearing examples. |
| 9 | Unicode hostnames | Preserve raw Unicode form only as provenance/diagnostic metadata. Core confirmatory features use the frozen ASCII representation selected in item 10. Pin Unicode/IDNA tables with the Python version. | **Proposed — owner approval required** for representation direction; Stage 2.10 §E.2; local audit found 2 non-ASCII URLs. |
| 10 | Punycode / IDNA | Use the frozen ASCII hostname representation for core features; compute IDN/Punycode flags only in a separate blocked arm; never infer maliciousness from IDN encoding. If IDNA conversion is used, pin the Python `idna` codec/version and document direction. | **Proposed — owner approval required.** Stage 2.10 §D.2, E.2; Stage 2.7 §E.2; local audit found 151 punycode-hostname rows and Stage 2.7 reports no false negatives in IDN groups. |
| 11 | Scheme-relative URLs | Reject `//host/path` and other authority-less forms under the frozen validation contract, rather than relying on the current blanket `https://` prefix. Explicit `http`/`https` remains required. | **Proposed — owner approval required.** Stage 2.10 §E.2 marks scheme-relative URLs unresolved; current analyzer prefixes any string without `://`; local audit found 0 such rows. |
| 12 | Canonical-equivalent hostnames | Use items 1–2 and the frozen ASCII form for the hostname key. Group canonical-equivalent URL variants (including validated root slash/no-slash pairs) into the same fold. No online PSL or external service. | **Proposed — owner approval required** for the exact key; Stage 2.10 §§E.2, G.2, J.2. |
| 13 | Empty labels / consecutive dots | Do not silently drop empty labels. Treat a hostname with empty internal labels as malformed and count it; only the single trailing dot allowed by item 2 may be removed. | **Proposed — owner approval required** as part of malformed-host policy; follows from deterministic label semantics but is not currently implemented. |
| 14 | Label-length calculations | Compute all length, digit-ratio, hyphen-ratio, and position features from labels of the frozen hostname string only. Use Python `len` on ASCII labels; tie rule for longest-label position is the Stage 2.10 frozen mean-over-ties rule. | **Resolved from Stage 2.10 definition** once items 1–2 and 9–10 are frozen; Stage 2.10 §§D.1–D.3. |
| 15 | Missing-value representation | No test-derived imputation. Invalid rows are rejected with counts, or valid IP hosts receive a single frozen constant policy recorded in the addendum; scaler is fitted on training folds only. | **Proposed — owner approval required.** Stage 2.10 §§E.2, F.2, G.3; no numeric constant is chosen here. |

### G.3 Mandatory invariant

**Recommendation (not implementation):** a future root/query/fragment invariance harness must verify that validated `https://example.com` and `https://example.com/` produce identical eight-feature vectors and identical candidate predictions, and that query/fragment changes do not alter hostname-derived features. Any failure is an automatic rejection. (Evidence: `docs/stage_2_10_experiment_a_protocol.md` §J; `docs/stage_2_7_feature_research.md` §H.8.)

**Interpretation:** this invariant is satisfied in principle by the proposed contract because the candidate features never read path, query, or fragment. It is not yet verified because no implementation or harness was created in Stage 2.12.

## H. Blocker E — Stricter leakage controls

### H.1 Evidence

**Fact.** Stage 2.6 used `StratifiedGroupKFold` grouped by `Domain` and reported zero `Domain` and URL overlap in all five folds. (Evidence: `docs/stage_2_6_model_robustness_evaluation.md` §D.1.)

**Fact.** Stage 2.7 found `36` rows where `Domain` differed from the parsed hostname, `3–6` exact-hostname overlaps per test fold, `234,897` canonical keys with `473` multi-row keys covering `946` rows and `1` mixed-label key group, `461` slash/no-slash counterpart groups, and coarse last-two-label family overlap of `1,856–1,970` keys per fold covering roughly `14,821–15,477` test rows per fold. (Evidence: `docs/stage_2_7_feature_research.md` §§F.2–F.3; `docs/stage_2_11_readiness_stoppage_report.md` §H.)

**Fact.** Stage 2.12 read-only dataset inspection independently found `220,086` distinct normalized `Domain` values, `220,077` distinct parsed hostnames, `36` mismatches, `5,256` multi-row hostnames covering `20,549` rows, `606` IPv4 hosts, and no IPv6 or trailing-dot hosts. (Evidence: Stage 2.12 ZIP audit in §G.1.)

**Fact.** `models/model_utils.py` groups by `frame["Domain"].astype(str).str.strip().str.lower()` and checks exact URL and group overlap only. Provenance persists only fold `0` split metadata; no fold-ID artefact, addendum, preregistration, or `experiments/` directory was found locally. (Evidence: `models/model_utils.py` lines 105–148, 159–201; `provenance.json` §split; local glob searches in Part 1.)

**Fact.** Stage 2.10 requires exact normalized-hostname overlap reporting, a secondary stricter composite hostname/family sensitivity split, coarse last-two-label overlap as diagnostic only, canonical-equivalent variants in the same fold, and frozen fold IDs. (Evidence: `docs/stage_2_10_experiment_a_protocol.md` §§G.2, K, M.1.)

### H.2 Evaluation of reference grouping

**Interpretation.** `Domain.strip().lower()` grouping is necessary for comparability with Stage 2.6 and is reproducible, but it is insufficient for eight hostname-structure features because those features are computed from the parsed hostname. The 36 mismatches and thousands of multi-row hostname groups allow exact/normalized hostname information to cross folds under `Domain` grouping. Coarse last-two-label overlap is large enough to warrant sensitivity reporting, but without an approved PSL it cannot be called registrable-domain independence.

### H.3 Proposed explicit controls

| Control | Recommendation | Status / limitation |
|---|---|---|
| Exact hostname overlap | Report every fold; require zero overlap in the stricter sensitivity arm | Justified by 36 mismatches and multi-row hostnames |
| Normalized hostname overlap | Group by lowercase, single-trailing-dot-stripped, frozen ASCII hostname in the sensitivity arm | Key cannot be finalized until parser items 2, 9–10 are frozen |
| Canonical-equivalent hostname overlap | Use the same frozen normalized hostname key as features; no PSL | Requires owner-approved canonical-key rule |
| Duplicate URL overlap | Retain exact URL deduplication (425 rows removed) and require zero train/test exact URL overlap | Already implemented in reference loader |
| Canonical-equivalent URL overlap | Assign validated slash/no-slash and frozen canonical-key variants to the same fold | Broader key rule still unresolved |
| Domain/hostname mismatch | Include mismatched rows in stricter grouping and report counts | 36 rows locally |
| Hostname-family/template overlap | Report coarse last-two-label overlap as diagnostic only; consider a composite hostname/family sensitivity key | Not authoritative registrable-domain evidence; no approved PSL |
| Train-only preprocessing | Fit scaler and any frozen transformations only on training folds; no test-derived lists, thresholds, or features | Required by Stage 2.10 §G.3 |
| Feature-selection leakage | Freeze all eight features before results; ablations exploratory; no new family after results | Stage 2.10 §§D.3, I.4, I.7 |
| Fold reproducibility | Persist fold IDs, grouping keys, overlap counts, seeds, and environment before candidate results | No fold-ID artefact exists yet |

### H.4 Is a stricter split justified?

**Interpretation/recommendation:**

1. **Normalized hostname grouping is justified** by local evidence and should be used as a second, clearly labelled sensitivity arm, not as a silent replacement for the reference split.
2. **Registrable-domain or website-family grouping is not justified locally** because no approved PSL version/licence and no verified family source exist. Coarse last-two-label keys remain diagnostic only.
3. **If a stricter split is used, the corrected ten-feature baseline must be re-evaluated under that identical stricter split**; otherwise paired baseline/candidate comparison is unfair. Reference-split results and sensitivity-split results must be reported separately.
4. **Exact-hostname disjointness must not be described as registrable-domain or website-family independence.** Stage 2.7's family overlap shows residual related-template structure.
5. **Additional evidence required:** frozen fold IDs for all five folds, overlap reports for every fold, and an owner decision on the composite family key or an approved offline registrable-domain source.

## I. Cross-blocker consistency review

| Consistency question | Assessment | Resolution / limitation |
|---|---|---|
| Do fold strategy and uncertainty method align? | Reference split uses domain groups; Stage 2.10 bootstrap resamples by grouping unit | If a stricter hostname/family split is adopted, bootstrap resampling must use that arm's grouping unit; do not mix units |
| Does FP budget use a consistent denominator? | Baseline offers count, per-legitimate rate, per-evaluation-row rate | Owner must choose one primary denominator and apply it identically to baseline and candidate |
| Does `δ_F1` use the same evaluation population? | Primary endpoint is paired OOF F1 at fixed 0.5 threshold on identical folds | `δ_F1`, FP budget, and fold rule must all refer to the same frozen rows, threshold, and split; any sensitivity arm reported separately |
| Does hostname canonicalization agree with leakage grouping? | Proposed features and proposed strict grouping both depend on lowercase/trailing-dot/IDNA choices | Freeze one hostname key for both; otherwise equivalent hosts could yield changed features or cross folds |
| Can parser handle every relevant dataset row deterministically? | Local audit: 0 parse failures, 0 scheme-relative, 0 trailing-dot, 0 IPv6; 36 mismatches, 606 IPv4, 10 userinfo, 151 punycode, 2 non-ASCII | Addendum must still define all edge policies before future data are seen |
| Are decisions frozen before results? | Stage 2.10/2.11 prohibit post-hoc thresholds and test-derived rules | No candidate result exists in Stage 2.12; all remaining decisions must be signed before any future evaluation |
| Contradiction: Stage 2.7 `4/5` and `10%` vs Stage 2.10 unresolved gates | Conflicting status, not conflicting evidence | Resolve by treating Stage 2.7 numbers as withdrawn proposals; Stage 2.10 remains authoritative |
| Contradiction: current default-`https` prefix vs proposed scheme-relative rejection | Current analyzer would not reject `//host`; Stage 2.10 calls this unresolved | No implementation now; owner must freeze policy before execution |
| Research question / eight features unchanged? | Yes | Stage 2.12 proposes no new feature family, PSL feature, brand list, or optional IDN arm |

## J. Owner decision register

### J.1 Blocker A — `δ_F1`

**Classification:** PROPOSED — OWNER APPROVAL REQUIRED.

**Exact question:** What is the smallest absolute phishing-F1 improvement worth implementation and manual-review burden, and what evidence justifies it?

**Defensible options:** (1) workload/cost-derived absolute margin; (2) variability-anchored margin with owner-justified multiplier; (3) bootstrap-only decision with no practical margin (incompatible with Stage 2.10 unless Stage 2.10 is amended by addendum); (4) accept Stage 2.7 proposal (not recommended).

**Consequences:** (1) strongest interpretation but needs operations data; (2) statistically grounded but risk-tolerance-dependent; (3) avoids arbitrary constants but cannot establish practical value; (4) already rejected by later authoritative documents.

**Recommendation:** option 1, with option 2 as supporting rationale. **Why not automatic:** requires deployment cost/workload facts absent locally.

### J.2 Blocker B — FP budget

**Classification:** PROPOSED — OWNER APPROVAL REQUIRED.

**Exact question:** What FP constraint applies to advisory manual checking, using which denominator and baseline reference?

**Defensible options:** absolute count; rate per legitimate URL; rate per evaluation sample; relative increase over baseline; cost-based limit.

**Consequences:** count is simple but dataset-bound; rates generalize but need approved denominators; relative rule is comparable but still needs a margin; cost-based is strongest but needs data not present.

**Recommendation:** one primary rate relative to legitimate URLs plus corroborating count, with an explicit allowed increase and owner rationale. **Why not automatic:** manual-review capacity and false-alert cost are deployment facts, not model metrics.

### J.3 Blocker C — Fold consistency

**Classification:** PROPOSED — OWNER APPROVAL REQUIRED.

**Exact question:** Should fold consistency be a hard gate, and if so, in how many folds and relative to what (`ΔF1 > 0` or `ΔF1 >= δ_F1`)?

**Defensible options:** hard count; descriptive stability only; both with count tied to risk tolerance.

**Consequences:** hard count is easy to state but low-powered with five folds; descriptive-only avoids arbitrary thresholds but may hide instability; both require predeclared rules.

**Recommendation:** descriptive stability plus primary paired-effect/bootstrap gate; add a hard count only if owner supplies risk-tolerance justification. **Why not automatic:** count encodes risk tolerance, not statistics alone.

### J.4 Blocker D — Parser/canonicalization

**Classification:** PROPOSED — OWNER APPROVAL REQUIRED.

**Exact question:** Do you approve the proposed hostname-only contract in §G.2, including trailing-dot stripping, malformed-host rejection, IPv4/IPv6 constant policy, ASCII/IDNA representation, scheme-relative rejection, empty-label handling, and canonical key?

**Defensible options:** adopt proposed contract; reject/exclude all non-ordinary hostnames; defer IDN/IP cases to separate arms; use current analyzer behavior unchanged (not recommended for new features).

**Consequences:** proposed contract is deterministic and local; exclusion is simpler but loses 606 IPv4 rows; separate arms preserve primary interpretability; unchanged analyzer leaves Stage 2.10 blockers open.

**Recommendation:** adopt §G.2 for the eight confirmatory features, with IP/IDN strata reported separately. **Why not automatic:** several rules are policy choices not settled by current code or Stage 2.10.

### J.5 Blocker E — Leakage controls

**Classification:** UNRESOLVED — ADDITIONAL EVIDENCE REQUIRED.

**Exact question:** Which stricter grouping key will be used for the sensitivity split, and will an approved offline registrable-domain/family source be supplied?

**Defensible options:** normalized-hostname-only sensitivity split; composite hostname/coarse-family split; approved offline PSL registrable-domain split; no stricter split (rejected by Stage 2.10).

**Consequences:** hostname-only removes exact leakage but not family overlap; composite is conservative but over-strict; PSL is semantically strongest but unavailable locally; no stricter split violates Stage 2.10.

**Recommendation:** normalized-hostname group as minimum, plus a documented composite sensitivity arm once a family key is approved; re-evaluate baseline under identical strict folds. **Why not automatic:** fold IDs and approved family/PSL provenance do not exist locally.

## K. Final readiness decision

**NOT READY — OWNER DECISION REQUIRED.**

Facts: Stage 2.10 and Stage 2.11 remain blocking; local evidence cannot supply `δ_F1`, FP budget, fold-consistency rule, or final parser/edge-case approvals; stricter leakage controls require fold IDs and an approved family/canonical key. (Evidence: `docs/stage_2_10_experiment_a_protocol.md` §§I.5, L, M; `docs/stage_2_11_readiness_stoppage_report.md` §§D–H, L.)

Interpretation: writing proposed options does not satisfy readiness. No preregistration is authorized because the owner-dependent gates remain unsigned and the evidence-dependent leakage artefacts remain absent.

No candidate result, model promotion, product integration, Stage 3 work, or real-world claim is supported.

## L. Recommended next steps

1. Owner signs a dated pre-evaluation addendum giving numeric, justified `δ_F1`; FP constraint with denominator and baseline reference; fold-consistency rule and direction; parser/canonicalization decisions from §G.2; bootstrap seed/configuration; and multiplicity handling for exploratory ablations.
2. Research lead freezes and persists fold IDs, grouping keys, fold sizes, class support, and overlap reports for both the reference split and any stricter split — before any candidate result is visible.
3. If a stricter split is selected, re-evaluate the corrected ten-feature baseline under that same split; report reference and sensitivity results separately.
4. Only after steps 1–3, a separate explicitly approved stage may create `docs/stage_2_11_experiment_a_preregistration.md` and record its hash. Stage 2.12 does not authorize that file.
5. Implementation and execution must then follow Stage 2.10 exactly: eight confirmatory features only; no brand lists, PSL lookups, reputation services, external networks, new feature families, post-hoc thresholds, or test-derived rules.
6. Independent labelled evaluation remains a separate prerequisite for any promotion or generalization claim.

## M. Limitations and evidence gaps

- All performance evidence comes from one PhiUSIIL archive under one label policy; no per-record timestamps and no independent labelled cohort exist locally. (Evidence: `docs/stage_2_6_model_robustness_evaluation.md` §J; `docs/research_notes.md` §Existing model constraints.)
- Raw logistic outputs are not calibrated real-world probabilities; the corrected ten-feature model remains a research baseline and advisory signal. (Evidence: `docs/stage_2_10_experiment_a_protocol.md` §C.3; `docs/stage_2_6_model_robustness_evaluation.md` §I.2.)
- No approved deployment FP budget, manual-review capacity, missed-phishing cost, or lightweight latency/model-size budget exists locally. (Evidence: `docs/stage_2_10_experiment_a_protocol.md` §I.5; `docs/stage_2_8_experiment_design.md` §H.8; local decision-register search.)
- No approved PSL version/licence, brand list, family source, fold-ID artefact, addendum, or preregistration exists locally. (Evidence: local glob searches; `docs/stage_2_9_research_review_and_prioritization.md` §K; `docs/stage_2_10_experiment_a_protocol.md` §L.)
- IDN/IPv6 evidence is sparse or absent: 151 punycode-hostname rows, 2 non-ASCII URLs, 0 IPv6 hosts in the local audit; Stage 2.7 found no false negatives in IDN groups. (Evidence: Stage 2.12 dataset audit; `docs/stage_2_7_feature_research.md` §E.2.)
- Observed numpy `2.5.4` differs from provenance `2.5.5`; future runs must record and freeze both. (Evidence: §C.1.)
- Stage 2.12 performed a read-only canonical/hostname audit for leakage analysis only. It did not extract the eight candidate features, compute candidate metrics, fit models, or create folds.
- This report does not amend Stage 2.10's research question, eight-feature definition, baselines, parser requirements, or acceptance logic. It records readiness gaps and proposed decisions only.

**Verification record:** after final content edits, the entire report was read back for accuracy and the completed-file SHA-256 was calculated externally. The final hash is recorded in the Stage 2.12 completion response; it is not embedded in the file because embedding a self-hash would change the hashed bytes.

**Stop condition:** Stage 2.12 ends with this report. Await explicit project-owner approval and required evidence before any preregistration, implementation, or Experiment A execution.
