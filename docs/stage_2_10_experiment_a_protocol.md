# Stage 2.10 — Experiment A Readiness and Protocol Freeze

Date: 2026-11-28  
Scope: protocol design and readiness review only. No feature was implemented, no model was trained or evaluated, no cross-validation was executed, no new metric was calculated, no threshold or model configuration was changed, no dataset or external material was acquired, no network request was made, and no Stage 3 work was started. The Stage 2.5–2.9 reports were read and preserved unchanged.

## A. Executive summary

- Stage 2.9 selected **Experiment A — hostname structure** as the first experiment because it tests a measured representational gap: Stage 2.7 found modest aggregate differences in hostname label count and longest-label length among corrected false negatives, while the current `dot_count` cannot encode label order, placement, or within-hostname density.
- This stage freezes the scientific design as far as local evidence permits. The frozen confirmatory question is whether a small, prespecified set of non-redundant hostname-structure features adds incremental out-of-fold phishing F1 to the corrected ten-feature baseline under identical domain-grouped folds, without leakage, shortcut reintroduction, or false-positive regression.
- The recommended **primary feature family** is limited to deterministic hostname statistics that require no external reference data: maximum label length, label-length dispersion and range, normalized longest-label position from the right, hostname-level digit and hyphen ratios, and maximum per-label digit and hyphen ratios. Raw hostname label count is retained as a diagnostic and redundancy control, not as a primary incremental feature, because it is nearly a re-encoding of `dot_count`.
- Public-suffix-list placement features, brand-token features, terminal-label/TLD class features, and IDN/Punycode or confusable features are **not** part of the first confirmatory arm. They are optional, separately blocked, or unsuitable until provenance, normalization, sparse-support, and bias requirements are resolved.
- The reference evaluation remains `StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=42)` grouped by `Domain.strip().lower()`. A stricter hostname-overlap sensitivity split is required before a gain is accepted, because Stage 2.7 found 36 `Domain`/hostname mismatches and 3–6 exact-hostname overlaps per test fold.
- The statistical reporting method is frozen as paired fold-level deltas plus a domain-preserving paired bootstrap for uncertainty. Fold standard deviation is descriptive, not a confidence interval. However, three acceptance constants remain unresolved and block execution: the minimum practical F1 margin `δ_F1`, the false-positive budget, and the minimum fold-consistency count. They must be chosen from deployment constraints and validation variability in a pre-registered addendum before any candidate is evaluated.
- The hostname parsing contract is only partially ready. Scheme, authority separation, lowercasing, and root-path equivalence can be specified from local records; trailing-dot handling, malformed hostname policy, IPv6 label-feature semantics, IDNA normalization, and canonical-equivalent URL grouping require explicit resolution.
- Final readiness decision: **Not ready for execution**. The protocol design is frozen as a research artefact, but execution is blocked until the stated statistical gates, parser ambiguities, and leakage-control addenda are resolved. Writing this protocol is not permission to run Experiment A.

## B. Research question and hypotheses

### B.1 Primary research question

Do carefully defined, non-redundant hostname-structure features provide useful **incremental predictive information** beyond the existing corrected ten-feature URL model under domain-grouped evaluation, while preserving Stage 2.5 root-path semantics and controlling false positives?

### B.2 Required distinctions

| Concept | Meaning in this protocol | What does not qualify as evidence |
|---|---|---|
| Predictive association | A hostname feature is statistically or descriptively related to the dataset label within PhiUSIIL. | A correlation, coefficient, or error-group mean alone does not justify adding a feature. |
| Incremental predictive contribution | The frozen candidate feature family improves paired out-of-fold performance relative to the corrected ten-feature baseline on identical folds, after redundancy and leakage controls. | A pooled-only F1 gain, a gain in one fold, or a gain that disappears after ablation. |
| Generalization to unseen domains | Performance on held-out `Domain` groups, strengthened by exact-hostname and family/template overlap reporting. | Treating `Domain`-grouped PhiUSIIL holdout as external, temporal, or real-world validation. |
| Real-world phishing detection performance | Performance on a locked, independently labelled, rights-cleared cohort with documented label provenance and overlap exclusions. | Any claim derived solely from PhiUSIIL, URL appearance, or raw logistic scores. |

### B.3 Primary hypothesis

**H1:** Adding the frozen core hostname-structure family `F_A` to the corrected ten-feature pipeline produces a paired out-of-fold phishing-F1 change `ΔF1` that meets or exceeds the pre-registered practical margin `δ_F1`, with no false-positive budget violation, no leakage failure, and zero root-path invariance failures.

### B.4 Null hypothesis

**H0:** `ΔF1 < δ_F1`, or an apparent improvement is explained by redundancy with existing features, artifact strata, domain/family overlap, invalid parsing, or missingness policy.

### B.5 Secondary hypotheses

- **H2 — non-redundancy:** the gain persists after controlling for `dot_count`, `hostname_length`, raw hostname label count, and existing total digit/hyphen counts.
- **H3 — artifact robustness:** any gain persists in root-no-slash and non-root strata and is not confined to exact-root-slash rows.
- **H4 — family/TLD robustness:** any gain is not driven by a single hostname template, high-frequency TLD-like terminal label, brand token, or large domain family.
- **H5 — IDN/Punycode:** separate IDN/Punycode representations may carry additional information, but local coverage is weak; this is an optional hypothesis and not part of the first confirmatory arm.

### B.6 Evidence supporting or weakening H1

Evidence supporting H1 would require all confirmatory gates in section I: invariance, leakage checks, paired F1 improvement above the frozen margin with uncertainty excluding no improvement, fold consistency, stable false positives, non-artifact stratification, ablation stability, and no single-source domination.

Evidence weakening or falsifying H1 includes: no incremental ΔF1; uncertainty spanning no improvement; improvement only from redundant count re-encoding; improvement only in exact-slash rows; failure of the root-invariant gate; leakage or overlap failure; false-positive budget breach; gain concentrated in one family, terminal label, or template; or contradiction on an independent locked cohort.

## C. Research baseline and inherited limitations

### C.1 Authoritative corrected baseline

The promoted research artifact is a `StandardScaler` → `LogisticRegression` pipeline with ten features in fixed order:

1. `url_length`
2. `hostname_length`
3. `path_length`
4. `dot_count`
5. `hyphen_count`
6. `at_symbol_count`
7. `digit_count`
8. `uses_https`
9. `uses_ip_address`
10. `suspicious_keyword_count`

Model configuration: `class_weight='balanced'`, `max_iter=1000`, `random_state=42`, `C=1.0`, `solver='lbfgs'`. Stage 2.10 does not change this architecture.

Authoritative five-fold grouped baseline values are preserved unchanged:

- Accuracy: **0.952386 ± 0.000470**
- Phishing precision: **0.974312 ± 0.001706**
- Phishing recall: **0.912575 ± 0.001746**
- Phishing F1: **0.942431 ± 0.000583**
- Pooled confusion matrix, rows actual `[0=legitimate, 1=phishing]`, columns predicted `[0, 1]`: **`[[132431, 2419], [8788, 91732]]`**

### C.2 Fixed Stage 2.5 correction

Stage 2.5 canonicalization is permanent:

- A parsed root path `/` is rewritten to an empty path before feature computation.
- `_meaningful_path_length()` maps both `""` and `/` to `0`.
- `https://example.com` and `https://example.com/` must remain equivalent for root-path semantics.
- The original model's higher in-dataset metrics are shortcut-inflated and are not evidence of superior real-world detection.
- No candidate may restore raw slash sensitivity, directly or through a path-derived hostname proxy.

### C.3 Inherited limitations

- 7,582 of 8,788 corrected false negatives (86.3%) had an exact raw `/` path. This is a PhiUSIIL association, not causality or universal behaviour.
- The corrected model is a research baseline and advisory signal, not a validated autonomous phishing detector.
- Raw logistic-regression outputs are not calibrated real-world probabilities.
- The source dataset has no per-record timestamps; no temporal validation has been completed.
- No independent labelled external dataset is established as available.
- Domain grouping prevents exact `Domain` overlap but not all hostname, family, or template overlap.
- The archive's 53 unused columns may be label-proximate or collected after labelling and are not admitted as features.
- Brand-like hostnames in examples are motivating observations, not a validated general rule.
- Aggregate evidence for hostname structure is suggestive, not confirmatory.

## D. Candidate hostname feature definitions

### D.1 Definition conventions

All definitions below are conceptual and mathematical only; no feature was implemented or evaluated.

Let `C` be the Stage 2.5 canonical URL. Let `H` be the parsed hostname string from `C` after the parser contract in section E is frozen. Let `L = [l_1, ..., l_k]` be the hostname labels after the frozen trailing-dot and malformed-label rules are applied, where `k` is the label count. Candidate features are computed only from `H` and `L`; they must not read raw path, query, fragment, or userinfo.

For position definitions, an index `i` is zero from the left. Normalized position from the right is `r_i = (k - 1 - i) / max(k - 1, 1)`, where `0` means rightmost and `1` means leftmost.

### D.2 Feature review

| Candidate | Mathematical definition | Overlap with existing features | Why it may add information | Leakage / shortcut risk | Status |
|---|---|---|---|---|---|
| Hostname label count `k` | Number of labels in `L` | Nearly `dot_count + 1` for normal hostnames | Captures depth, but not order or meaning | Low direct risk; high redundancy risk; can become a template proxy | Diagnostic / redundancy control; **not primary** |
| Maximum label length | `max(len(l_i))` | Related to `hostname_length` but not identical | Captures one abnormally long label even when total length is ordinary | Can memorize long-brand or long-service templates | **Essential primary** |
| Mean label length | `sum(len(l_i)) / k` | Strongly related to `hostname_length / k` | Normalizes length by depth | Mostly redundant; sensitive to trailing-dot rule | Optional; secondary |
| Label-length population standard deviation | `sqrt(mean((len(l_i) - mean_len)^2))` | Not represented by existing features | Encodes uneven label lengths and distribution shape | Could overfit regional naming conventions | **Essential primary** |
| Label-length range | `max(len(l_i)) - min(len(l_i))` | Partially related to maximum length | Captures dispersion without relying solely on one label | Correlated with standard deviation; ablation required | **Essential primary** |
| Longest-label position from right | Mean `r_i` over labels where `len(l_i) = max_len` | `dot_count` cannot encode position | Distinguishes left/subdomain-side long labels from right/registrable-side long labels | Can memorize host templates; tie rule must be frozen | **Essential primary** |
| Hostname digit ratio | `count_digits(H) / len(H)` | Related to URL-wide `digit_count` but restricted to hostname and normalized | Separates digit-heavy hostnames from digit-heavy paths or queries | Correlated with length/count features; ablation required | **Essential primary** |
| Maximum per-label digit ratio | `max_i(count_digits(l_i) / len(l_i))` | Not represented by existing features | Captures concentration of digits in one label | Sparse in some strata; template overfit possible | **Essential primary** |
| Hostname hyphen ratio | `count_hyphens(H) / len(H)` | Related to URL-wide `hyphen_count` but host-only and normalized | Distinguishes dense hyphenation from a single hyphen | Long legitimate hyphenated domains may drive false positives | **Essential primary** |
| Maximum per-label hyphen ratio | `max_i(count_hyphens(l_i) / len(l_i))` | Not represented by existing features | Captures concentration of hyphens in one label | Same false-positive risk as hyphen count | **Essential primary** |
| Alphabetic character ratio | `count_letters(H) / len(H)` | Complements digit/hyphen ratios; partly redundant | Describes hostname composition | Weak standalone interpretation; IDN-sensitive | Optional; secondary |
| Longest repeated-character run | Longest run of an identical character within any label | Not represented by existing features | May encode simple obfuscation or artificial padding | Legitimate repeated letters are common; IDN-sensitive | Optional; secondary |
| Repeated-label token count | Count of exact repeated label strings in `L` | Not represented by existing features | Captures nested or repeated subdomain patterns | Template memorization; needs frozen token rules | Optional; secondary |
| Label entropy | Shannon entropy over label lengths or hostname characters; base and domain must be frozen | Not represented by existing features | Summarizes complexity and irregularity | Hard to interpret; unstable for short hostnames | Optional; exploratory only |
| Subdomain depth relative to registrable domain | `k - registrable_label_count` using a pinned PSL | Related to `k` but semantically sharper | Distinguishes true subdomains from terminal labels | Requires PSL version/licence; regional and new-gTLD bias | Optional; **blocked** pending PSL approval |
| Registrable-versus-subdomain placement | Whether long/numeric/hyphenated labels occur before the registrable domain | Not representable without frozen PSL | Directly tests brand-like non-registrable placement | High double-counting risk with brand/fusion evidence | Optional; **blocked** pending PSL approval |
| Terminal-label / TLD class features | Class of final label using a frozen suffix or TLD source | Not represented by existing features | May encode regional or campaign patterns | High memorization and regional-bias risk | Unsuitable for first experiment |
| Brand-token placement | Brand token in non-registrable label, using a frozen brand list | Overlaps existing brand analyzer and Experiment F concerns | Motivated by individual examples but not aggregate evidence | List provenance, licence, test-derived-list leakage, regional bias | Deferred; separate arm |
| Punycode label count | Count of ASCII labels beginning with `xn--` | Not represented by existing features | Detects encoded IDN representation deterministically | Very low local support; encoding is not maliciousness | Optional IDN arm; **blocked** |
| Non-ASCII hostname flag | Whether raw hostname contains non-ASCII code points | Not represented by existing features | Distinguishes Unicode form from ASCII/Punycode form | Only two local rows; IDNA/Unicode version-sensitive | Optional IDN arm; **blocked** |
| Decoded label length / script mix | Length and script properties after pinned IDNA normalization | Not represented by existing features | Could describe internationalized host structure | Requires pinned Unicode/IDNA tables; confusables are not proof | Unsuitable until normalization frozen |
| Structural irregularity composite | Any weighted combination of the above | Overlaps multiple candidates | May summarize complexity | Arbitrary weights and opaque attribution | Unsuitable for first experiment |

### D.3 Frozen primary feature recommendation

The first confirmatory arm should use only the eight **essential primary** features above:

1. maximum label length;
2. label-length population standard deviation;
3. label-length range;
4. longest-label normalized position from the right;
5. hostname digit ratio;
6. maximum per-label digit ratio;
7. hostname hyphen ratio;
8. maximum per-label hyphen ratio.

Raw label count remains mandatory as a diagnostic and redundancy control. It must not be counted as evidence of incremental value when it merely reproduces `dot_count`.

Optional and blocked families must be reported separately and must not be merged into the confirmatory primary arm after results are seen.

## E. Hostname parsing and canonicalization contract

### E.1 Current local evidence

Read-only inspection of `detection/url_analyzer.py`, `models/model_utils.py`, and the promoted training provenance shows the current reference behaviour:

- URL strings are stripped of surrounding whitespace.
- Dangerous schemes such as `javascript`, `data`, `mailto`, `file`, `vbscript`, and `about` are rejected.
- URLs containing `://` must begin with `http://` or `https://`; URLs without `://` are prefixed with `https://`.
- `urllib.parse.urlsplit` is the current parser.
- A parsed path exactly equal to `/` is removed with `urlunsplit()` before feature computation.
- The hostname is lowercased via `parsed.hostname`.
- IP literals are detected with `ipaddress.ip_address`.
- Existing hostname counts use the parsed hostname; URL-wide substring and digit features use the canonical URL.

This is evidence of the current implementation, not a frozen future parser contract for new hostname features.

### E.2 Intended contract and unresolved items

| Item | Intended rule for a future experiment | Current status |
|---|---|---|
| Scheme and authority parsing | Accept only explicit `http` and `https`; normalize scheme case; reject dangerous or unsupported schemes. Default missing scheme to `https` only under a frozen rule. | Ready for explicit http/https; scheme-relative URLs such as `//host/path` are **unresolved blockers**. |
| Hostname extraction | Derive candidate features only from the parsed hostname component, never from raw URL substring. Userinfo and port must be excluded. | Ready in principle; exact parser revision must be pinned. |
| Lowercase normalization | Lowercase ASCII hostname characters before feature derivation; preserve raw ASCII/Unicode representation only for separate IDN diagnostics. | Partially ready; Unicode case-folding behaviour is unresolved. |
| Trailing-dot handling | Proposed: remove exactly one terminal hostname dot for label splitting and record a separate trailing-dot diagnostic flag. | **Unresolved blocker**; current analyzer does not define this rule. |
| IPv4 handling | Report IPv4 hosts as a separate stratum; label-structure features must not treat dotted numeric IP octets as ordinary hostname labels without a frozen rule. | **Unresolved blocker** for feature semantics. |
| IPv6 handling | Bracketed IPv6 literals must be parsed as addresses, not colon-separated labels. Candidate hostname-label features should use a frozen constant policy and be reported separately. | **Unresolved blocker**. |
| Userinfo separation | `parsed.hostname` excludes userinfo; candidate hostname features must not use userinfo. Existing `at_symbol_count` remains unchanged. | Ready in principle. |
| Port separation | `parsed.hostname` excludes an explicit port; candidate hostname features must not use port or default-port status. | Ready in principle. |
| Internationalized domain names | Preserve both raw Unicode form and ASCII/Punycode form in provenance; do not infer maliciousness from IDN representation. | **Blocked** until IDNA/Unicode version and normalization direction are pinned. |
| Punycode representation | Optional arm only; define feature values on the frozen ASCII hostname representation and report correspondence to Unicode form. | **Blocked** by sparse local support and normalization decisions. |
| Invalid or malformed hostnames | Freeze an accept/exclude/sentinel policy before folds; report counts and reasons. No test-derived handling rules. | **Unresolved blocker**. |
| Empty hostname | Reject under the frozen validation contract and report count. | Ready. |
| Duplicate and canonical-equivalent URLs | Deduplicate exact raw URLs as in Stage 2.6/2.7; ensure validated slash/no-slash equivalents cannot cross folds. Broader canonical-key equivalence requires a frozen rule. | Partially ready; broader canonical-key rule is **unresolved**. |
| Root-path semantics | `https://example.com` and `https://example.com/` remain equivalent; no candidate feature may read raw slash presence. | Ready and mandatory. |
| Query and fragment variations | Must not alter hostname-derived feature values; they may still alter existing URL-wide features under the unchanged baseline contract. | Ready as a specification; regression harness still required. |

### E.3 Parser freeze requirement

Before execution, the protocol addendum must pin the parser library and version, exact normalization order, trailing-dot rule, invalid-hostname policy, IP-host policy, IDNA/Unicode handling, and canonical-key rule. Any ambiguity not explicitly resolved remains a blocker. No implementation is authorized by this document.

## F. Dataset and label requirements

### F.1 Approved local dataset

The only approved labelled source is `datasets/raw/phiusiil_phishing_url_dataset.zip`, identified locally as UCI PhiUSIIL Phishing URL Dataset 967, SHA-256 `0A639FD03AEA6308C5B1C10C92AA23C2CE1505447A9137271865CD0BADC9A59A`, licence recorded locally as CC BY 4.0, retrieved 2026-11-15.

Established local facts:

- 235,795 source rows; 425 exact duplicate URL rows removed; 235,370 deduplicated rows.
- 134,850 legitimate and 100,520 phishing rows after deduplication.
- 220,086 distinct `Domain` values.
- Source labels `0 = phishing`, `1 = legitimate`; model labels `0 = legitimate`, `1 = phishing`.
- No per-record timestamp column.
- One CSV with 56 columns; the existing pipeline uses only `URL`, `Domain`, and `label`.
- The 53 unused columns are not admitted.

### F.2 Required input columns and handling

| Requirement | Decision |
|---|---|
| Required columns | `URL`, `Domain`, `label` only for the primary experiment. |
| Missing values | Reject under the frozen loader contract and report counts; do not impute labels, URLs, or domain groups. |
| URL validation | Count parse failures and excluded rows under the frozen parser contract. |
| Label interpretation | Retain the established source-to-model label mapping; never infer labels from URL appearance. |
| Duplicate handling | Use the existing exact-URL deduplication rule; report removed counts. Slash/no-slash and canonical-equivalent groups require frozen grouping before execution. |
| Invalid hostname handling | Freeze accept/exclude/sentinel policy and report counts and reasons. |
| Domain grouping | Use `Domain.strip().lower()` as the reference grouping field only; do not treat it as an independently registered domain. |
| External reference data | Not required for the eight primary features. PSL, brand, Unicode, confusable, or TLD-list features require separate version, licence, and provenance approval. |
| Independent labelled data | Not established; required before promotion or real-world claims. |
| Timestamps | Not available locally; no temporal claim is permitted. |

### F.3 Feature-data sufficiency

- The raw `URL` field contains sufficient information for deterministic label-length, digit-ratio, and hyphen-ratio features once the parser contract is frozen.
- The `Domain` field is sufficient as a grouping key but not as authoritative registrable-domain evidence.
- IDN/Punycode flags are technically derivable from URL strings but have weak local support and require representation rules.
- Brand-token, PSL placement, TLD class, Unicode confusable, and external infrastructure features are not ready from local evidence alone.
- No archive column beyond `URL`, `Domain`, and `label` is admitted without a separate provenance and leakage review.

## G. Leakage prevention and validation design

### G.1 Reference split

The primary reference split remains:

`StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=42)` grouped by `Domain.strip().lower()`.

This preserves comparability with Stage 2.6–2.8. Every baseline and candidate arm must use identical fold assignments. Fold sizes, class support, and group counts must be recorded. Zero exact `Domain` overlap and zero exact URL overlap are mandatory checks.

### G.2 Stricter controls

Stage 2.7 found 36 rows where `Domain` differed from the parsed hostname and 3–6 exact-hostname overlaps per test fold. Therefore:

1. Report exact normalized-hostname overlap for every fold.
2. Add a secondary stricter sensitivity split using a composite hostname/family grouping key, with the same five-split mechanism unless an addendum documents a different design.
3. Report a coarse last-two-label family overlap only as a diagnostic when no approved PSL is available; do not describe it as authoritative registrable-domain grouping.
4. Ensure canonical-equivalent URL variants, at minimum validated root slash/no-slash pairs, are assigned to the same fold.
5. Report all overlap counts and exclusions, including where no overlap was detected.

`Domain` grouping is necessary but not sufficient and must not be represented as real-world independence.

### G.3 Training-only processing

- Fit the scaler on training folds only.
- Freeze all feature definitions, parser versions, lists, transformations, and missing-value policies before folds are opened.
- Perform any feature selection inside training folds; no test-derived feature selection.
- Do not tune hyperparameters or thresholds on test folds. If any modelling choice remains, use nested validation with the same grouped constraints.
- Do not use the 53 unused archive columns, external lookups, or label-derived transformations.
- Do not construct brand, TLD, family, or token lists from held-out errors.

### G.4 Protocol separation

This Stage 2.10 report is the pre-registration baseline. Its hash must be recorded before future execution. Any post hoc change to hypotheses, features, metrics, gates, or parser behaviour requires a dated addendum created before candidate evaluation and must preserve the original document. An independently labelled cohort, if later approved, must be locked before feature development and must not be used for protocol decisions.

## H. Baselines and ablation design

No model below is to be trained or evaluated during Stage 2.10.

| Arm | Definition | Question answered |
|---|---|---|
| B0 — corrected ten-feature baseline | Fixed architecture and feature order from section C, identical folds, fixed threshold 0.5 | Reference performance and paired comparison anchor |
| B1 — baseline + frozen core `F_A` | B0 plus the eight essential primary hostname features | Confirmatory incremental-value question |
| B2 — individual family ablations | B0 plus one feature family or one feature at a time | Which component, if any, contributes |
| B3 — redundancy controls | B0 plus label count alone; B0 plus hostname-length/dot-count re-encodings | Whether apparent gains merely reproduce existing counts |
| B4 — no brand/PSL/TLD control | B1 under the frozen parser only | Confirms the primary arm does not depend on blocked external evidence |
| B5 — hostname-only diagnostic | Same classifier family trained on hostname features only, identical folds | Descriptive separation available from hostname structure alone; not a promotion candidate |
| B6 — optional IDN/Punycode arm | B1 plus frozen IDN representation features | Separate hypothesis; blocked until normalization and support requirements are met |

The original shortcut-affected model may be discussed historically as a diagnostic, but it is not the preferred baseline and must not be treated as the target to recover.

All ablations are exploratory unless separately pre-registered. A pooled aggregate improvement in any arm is insufficient for acceptance.

## I. Statistical analysis and acceptance criteria

### I.1 Primary endpoint

The confirmatory endpoints are the paired fold-level phishing-F1 differences `ΔF1 = F1(candidate) - F1(baseline)` across the five identical folds and pooled out-of-fold F1. The unweighted mean of the five paired differences is the primary absolute effect-size estimate; pooled out-of-fold `ΔF1` is a corroborating endpoint. Acceptance cannot be based on pooled F1 alone.

### I.2 Reported metrics

For every fold and pooled out-of-fold result:

- accuracy;
- phishing precision;
- phishing recall;
- phishing F1;
- false-positive count and rate;
- false-negative count and rate;
- confusion matrix with rows actual `[0=legitimate, 1=phishing]` and columns predicted `[0, 1]`;
- PR-AUC as a supplementary ranking metric;
- ROC-AUC as a supplementary ranking metric only;
- class support and stratum support.

Calibration metrics are outside this experiment. Raw `predict_proba()` output must not be presented as calibrated real-world probability.

### I.3 Uncertainty method

The reporting method is frozen:

- paired fold-level deltas for all primary and secondary metrics;
- domain-preserving paired bootstrap confidence intervals for pooled out-of-fold `ΔF1` and key secondary deltas, with resampling by grouping unit so paired baseline and candidate records for the same domain move together;
- 95% two-sided intervals as a reporting convention, not a performance gate;
- fold mean ± standard deviation reported descriptively and explicitly not interpreted as a confidence interval;
- sparse strata reported as counts where rates would be unstable.

With only five folds, formal fold-level significance tests have low power. Any paired test or permutation test would be exploratory and must not replace the prespecified effect and uncertainty criteria.

### I.4 Multiple comparisons

The confirmatory comparison is B1 versus B0 only. Individual ablations and optional arms are exploratory. If exploratory claims are made, multiplicity across the prespecified ablation family must be handled with a frozen method such as Holm adjustment, and results must not justify promotion on their own.

### I.5 Resolution of Stage 2.9 planning decisions

| Decision | Meaning | How a defensible value should be selected | Stakeholder / research justification | Pre-registration method | Current status |
|---|---|---|---|---|---|
| `δ_F1` | Minimum practically meaningful absolute F1 improvement at the fixed operating point | Derive from manual-review workload, cost of missed phishing, and observed validation variability; not from a candidate result | Product/operations owner must state the smallest gain worth implementation and review burden | Record numeric value, units, rationale, owner, dataset/model hashes, and timestamp in a signed addendum before evaluation | **Blocked / unresolved** |
| False-positive budget | Maximum acceptable FP count or rate, including any allowed increase over baseline | Derive from manual-check capacity, user-experience tolerance, and legitimate-domain false-alert cost | Operations owner must approve how many extra alerts are tolerable | Record absolute/rate definition, denominator, baseline reference, owner, rationale, and timestamp before evaluation | **Blocked / unresolved** |
| Fold-consistency count | Minimum number of folds in which the candidate must improve under the frozen rule | Derive from risk tolerance and five-fold variability; define whether improvement means positive ΔF1 or ΔF1 above `δ_F1` | Research lead and operations owner must agree how much fold instability is acceptable | Record count and improvement definition before evaluation | **Blocked / unresolved** |
| Statistical uncertainty reporting method | How uncertainty is estimated and presented | Frozen here from paired grouped evaluation principles | Research design decision, not a deployment threshold | Already specified in section I.3; any change requires a dated pre-evaluation addendum | **Resolved for design** |

No numeric value for `δ_F1`, FP budget, or fold-consistency count is invented here. If no justified value is available, Experiment A must not be executed.

### I.6 Confirmatory acceptance criteria

Acceptance requires all of the following:

1. root-path invariance passes with zero prediction changes;
2. leakage and overlap checks pass under section G;
3. parser, feature, and gate addenda were frozen before evaluation;
4. paired `ΔF1` point estimate meets or exceeds `δ_F1` and the uncertainty interval excludes no improvement;
5. the improvement meets the pre-registered fold-consistency count;
6. the FP count/rate stays within the pre-registered budget;
7. the gain survives redundancy ablations, including label-count and count re-encoding controls;
8. the gain is not confined to exact-slash rows and persists in at least one non-artifact stratum;
9. no single terminal label, family, brand, or template accounts for the gain;
10. all optional external-evidence features remain excluded unless their own provenance gates were frozen in advance;
11. independent locked evaluation is completed before any promotion, deployment, or real-world claim.

### I.7 Exploratory criteria

Exploratory results may identify future hypotheses, but they cannot satisfy acceptance. Examples include single-fold gains, PR-AUC improvement without F1 improvement, IDN-arm signals, brand-like case studies, and aggregate improvements that vanish under stricter grouping.

### I.8 Revision, rejection, and stop conditions

Revise if the gain is concentrated in one stratum, family, terminal label, or redundant feature; if FP rises materially on legitimate deep-host controls; or if parser/provenance decisions are incomplete.

Reject if invariance fails, leakage is found, no incremental value survives ablation, or an independent locked cohort contradicts the in-dataset result.

Stop immediately if test-fold information is used to design features or lists, if a gate was not frozen before evaluation, if a list licence or parser rule is unresolved, if canonical-equivalent URLs cross folds, or if any network access or external validation is attempted without explicit approval.

## J. Root-path invariance requirements

### J.1 Permanent rule

The Stage 2.5 correction is permanent. Empty root path and `/` must remain semantically equivalent. Any candidate that predicts differently solely because of that distinction must be rejected regardless of aggregate metrics.

### J.2 Future regression requirements

The future execution must specify and run, but Stage 2.10 does not implement, the following checks:

| Requirement | Expected result |
|---|---|
| Slash/no-slash feature parity | Validated `https://example.com` and `https://example.com/` pairs produce identical hostname-derived feature vectors. |
| Slash/no-slash prediction parity | Candidate label and decision score are identical for validated root pairs after canonicalization. |
| Corrected path semantics | Canonical `path_length` remains `0` for both root forms; non-root paths retain frozen semantics. |
| Query-variation control | Adding or changing a query does not alter hostname-derived features; any full-model change must be attributable only to unchanged existing URL-wide features. |
| Fragment-variation control | Fragment changes do not alter hostname-derived features. |
| No path-derived hostname proxy | Static review and tests confirm no candidate feature reads raw slash presence, path length, path token, query, or fragment. |
| Fold-boundary control | Validated slash/no-slash and canonical-equivalent variants cannot appear in different train/test folds. |
| Failure action | Any failed check is an automatic rejection, not a metric to trade off. |

## K. Reproducibility and audit requirements

A future execution must record:

- Stage 2.10 protocol hash and any pre-evaluation addendum hashes;
- dataset archive SHA-256 and provenance/licence record;
- promoted and original model artifact SHA-256 values, unchanged;
- Git branch, HEAD, and complete working-tree status, including intentional dirty files;
- exact source-file hashes, not just the Git commit, because the working tree is intentionally dirty;
- Python version and all relevant package versions;
- parser library revision and canonicalizer version;
- exact feature definitions, names, and ordering;
- fold IDs, grouping keys, seeds, fold sizes, and overlap counts;
- preprocessing configuration and evidence that it was fitted on training folds only;
- model configuration and fixed threshold;
- per-fold metrics, pooled confusion matrices, and stratum counts;
- all ablation results, including negative controls;
- bootstrap configuration, random seeds, and uncertainty outputs;
- exclusion counts and reasons;
- commands, environment, timestamp, and generated report paths/hashes;
- candidate artifact provenance only if promotion is separately authorized.

No candidate artifact is created or promoted by Stage 2.10.

## L. Readiness matrix and unresolved blockers

| Requirement | Status | Supporting evidence | Required resolution | Blocks execution? |
|---|---|---|---|---|
| Research question | Ready | Section B states a falsifiable incremental question and separates association, contribution, generalization, and real-world performance | None | No |
| Feature definitions | Partially Ready | Section D freezes eight primary features and classifies optional/blocked families | Resolve parser-dependent details before implementation | Conditional |
| Hostname parser contract | Partially Ready | Section E specifies scheme, authority, lowercase, and root rules from local code and provenance | Pin parser version; resolve trailing dot, malformed hostnames, and IP semantics | **Yes** |
| IDN / Punycode handling | Blocked | Stage 2.7 found only 154 punycode phishing rows, 2 non-ASCII URLs, and no false negatives in those groups | Pin IDNA/Unicode normalization; decide separate arm; require enriched cohort for claims | Only for IDN arm; blocks that arm |
| Dataset fields and labels | Ready | `URL`, `Domain`, `label` are established and provenance is recorded | None for initial in-dataset diagnostic | No |
| Domain grouping | Partially Ready | Five-fold `Domain` grouping is established and reproducible | Record exact fold IDs and overlap counts before execution | Conditional |
| Stricter leakage controls | Partially Ready | Stage 2.7 found residual hostname/family overlap | Freeze normalized-hostname grouping and canonical-equivalent fold rule; report overlap | **Yes** |
| Baseline specification | Ready | Corrected ten-feature pipeline, architecture, folds, and metrics are fixed | None | No |
| Statistical analysis method | Partially Ready | Paired deltas and domain-preserving bootstrap uncertainty are frozen | Record bootstrap seed/configuration in addendum | Conditional |
| F1 improvement margin `δ_F1` | Blocked | Stage 2.9 explicitly left this unresolved | Derive from operational constraints and validation variability; sign addendum | **Yes** |
| False-positive budget | Blocked | Deployment FP budget is not established locally | Obtain owner-approved count/rate definition and denominator | **Yes** |
| Fold-consistency requirement | Blocked | No justified numeric rule exists in local evidence | Sign addendum defining count and improvement direction | **Yes** |
| Root-path invariance | Partially Ready | Requirements are frozen in section J | Build and verify the regression harness only after implementation approval | **Yes** |
| Reproducibility | Partially Ready | Section K defines required records | Freeze current source hashes and environment before execution | Conditional |
| Independent external validation limitations | Blocked for claims | No independent labelled dataset; no timestamps; no trusted deployment cohort | Acquire/approve separately before promotion or real-world claims | Not for initial diagnostic; yes for promotion |

## M. Final decision and execution boundary

### M.1 Final readiness decision

**Not ready for execution.**

Stage 2.10 has frozen the protocol structure, primary hypothesis, core feature family, baseline comparisons, parsing requirements, leakage controls, statistical method, invariance gates, reproducibility requirements, and acceptance logic. It has not invented deployment thresholds or resolved parser ambiguities that the local evidence does not settle.

Execution remains blocked until all of the following are completed in a dated, pre-evaluation addendum:

1. numerical and justified `δ_F1`;
2. justified false-positive budget;
3. justified fold-consistency requirement;
4. pinned parser version and normalization order;
5. resolved trailing-dot, malformed-hostname, IP-host, IDNA, and canonical-equivalent grouping rules;
6. frozen fold IDs and stricter hostname-overlap sensitivity plan;
7. explicit confirmation that no implementation or candidate evaluation has already occurred.

### M.2 Explicit execution boundary

Stage 2.10 is protocol design only. No experiment was run. No model was trained, retrained, evaluated, promoted, or modified. No feature was implemented. No dataset was acquired or modified. No threshold, model configuration, API, evidence fusion, test, or extension file was changed. No network request was made. No Stage 3 work was started. Writing this protocol is not permission to execute Experiment A.

### M.3 Local reference basis

No new external source was accessed in Stage 2.10. This protocol relies only on verified local project records and locally recorded references:

- `docs/stage_2_5_ml_feature_correction.md` — permanent root-path correction and regression evidence.
- `docs/stage_2_6_model_robustness_evaluation.md` — authoritative five-fold metrics, feature/coefficient analysis, and limitations.
- `docs/stage_2_7_feature_research.md` — false-negative analysis, hostname statistics, and candidate-feature review.
- `docs/stage_2_8_experiment_design.md` — experiment prioritization and shared evaluation safeguards.
- `docs/stage_2_9_research_review_and_prioritization.md` — selection of Experiment A and unresolved gates.
- `docs/research_notes.md` — external-source, licence, timestamp, and legitimate-control caveats.
- `models/training_runs/f460ed90-86d6-4c87-a60a-107f3bcf7ecb/provenance.json` — promoted model, dataset, feature, environment, and split provenance.
- `detection/url_analyzer.py`, `models/model_utils.py`, and `models/train_model.py` — read-only inspection of current parsing, dataset loading, grouping, and modelling contracts.
- URI syntax (RFC 3986), Punycode (RFC 3492), IDNA definitions (RFC 5890), the WHATWG URL Standard, Unicode Security Mechanisms, and the Public Suffix List are inherited as locally recorded background references from Stages 2.8–2.9. Exact revisions and licences remain unresolved where stated above; no external verification was performed in Stage 2.10.

Stop condition: Stage 2.10 ends with this protocol and integrity verification. Await explicit approval before any implementation, pre-execution addendum, or Experiment A execution.
