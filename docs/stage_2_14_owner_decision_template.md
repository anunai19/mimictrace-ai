# Stage 2.14 — Proposed Owner Decision Template for Experiment A Readiness Gates

**PROPOSED — NOT APPROVED**

Date: 2026-11-29  
Status: **PROPOSED — NOT APPROVED**  
Project: MimicTrace AI  
Scope: owner-decision template only. This document does not approve a hypothesis, threshold, methodology, preregistration, Experiment A, Stage 3 work, implementation, training, evaluation, promotion, production change, extension change, network access, dataset acquisition, or dependency download. It does not change the current readiness status.

Current readiness status preserved: **NOT READY — BOTH OWNER DECISION AND ADDITIONAL EVIDENCE REQUIRED.**

Source: `docs/stage_2_13_readiness_resolution.md`, §A “Executive summary” and §L “Final readiness decision”.

---

## A. Purpose and use

This template is for explicit, dated owner decisions on the unresolved Experiment A readiness gates recorded in Stages 2.10–2.13. It is not a preregistration, not an approved pre-evaluation addendum, and not evidence that any gate is resolved.

The owner may complete the response fields below. A gate is resolved only when the owner’s written decision, required supporting evidence, and required artifacts are present and verified. Until then, Experiment A remains stopped.

**Decision labels used in this template**

- **APPROVE** — the owner explicitly accepts the decision statement as written and supplies any required value or evidence.
- **REJECT** — the owner explicitly rejects the decision statement. No substitute value is inferred by this template.
- **DEFER** — the owner explicitly leaves the decision unresolved. The gate remains blocked.

**Rules**

1. Do not select answers for the owner.
2. Do not fill blank values with values from proposals, planning documents, or candidate results.
3. Do not treat a recommendation as an approval.
4. Do not execute Experiment A or Stage 3 work from this template.
5. Do not create a preregistration unless the separate authorization gate in §6 is explicitly approved after all other gates and required evidence are resolved.

---

## B. Source documents and exact gate basis

This template uses only the following source documents for the unresolved gates:

| Source document | Sections used |
|---|---|
| `docs/stage_2_10_experiment_a_protocol.md` | §§E, G, I, K, L, M |
| `docs/stage_2_11_readiness_stoppage_report.md` | §§D, E, F, G, H, I, L |
| `docs/stage_2_12_readiness_resolution.md` | §§D, E, F, G, H, I, J, K, L, M |
| `docs/stage_2_13_experiment_a_readiness_addendum_proposal.md` | §§B, C, D, E, F, G, H, I, J, L |
| `docs/stage_2_13_readiness_resolution.md` | §§A, D, E, F, G, H, I, J, K, L, M, N |

Supporting context only: `docs/stage_2_8_experiment_design.md` and `docs/stage_2_9_research_review_and_prioritization.md`. Stage 2.10 remains the authoritative protocol. Stage 2.13 remains the authoritative readiness status.

---

## 1. Gate 1 — Minimum meaningful F1 improvement (`δ_F1`)

**Classification:** `PROPOSED — OWNER APPROVAL REQUIRED`  
Sources: `docs/stage_2_13_readiness_resolution.md` §§A, D, J; `docs/stage_2_10_experiment_a_protocol.md` §§I.5, L, M.1; `docs/stage_2_11_readiness_stoppage_report.md` §§D, E; `docs/stage_2_12_readiness_resolution.md` §§D, J.1.

### 1.1 Exact decision requiring owner approval

State the numeric absolute phishing-F1 improvement `δ_F1` at the fixed threshold `0.5` that is worth implementation and manual-review burden, and provide the workload/cost evidence that justifies it.

The signed pre-evaluation addendum must record:

- numeric absolute `δ_F1` in F1 units;
- fixed operating point: threshold `0.5`;
- workload/manual-review rationale;
- missed-phishing cost rationale;
- relation to observed fold variability and paired grouped-bootstrap uncertainty;
- dataset hash;
- model hash;
- owner identity;
- timestamp;
- explicit statement that the value was fixed before candidate results were observed.

### 1.2 Why this decision matters

Stage 2.10 freezes the primary confirmatory endpoint as paired phishing-F1 change `ΔF1` under identical folds. Stage 2.10 marks `δ_F1` blocked and states that no numeric value may be invented. Stage 2.11 stopped at this gate. Stage 2.13 keeps it as an owner-approval blocker.

Fold variability is observable locally, but practical significance is a deployment judgment. The corrected model’s F1 variability cannot by itself establish the smallest gain worth implementation.

### 1.3 Available choices defined by the source documents

| Choice | Documented consequence |
|---|---|
| Workload/cost-derived absolute margin | Directly encodes practical value and matches Stage 2.10 language; requires deployment facts absent locally. |
| Variability-anchored margin using an owner-justified multiplier of observed fold SD | Uses measured variation and avoids post-hoc number picking; multiplier is a risk-tolerance choice not derivable from local evidence alone. |
| Bootstrap-only decision with no practical margin | Avoids arbitrary constants and aligns with paired uncertainty; does not encode practical significance and conflicts with Stage 2.10 unless formally amended. |
| Stage 2.7 `4/5 folds` plus `10% FP` proposal | Already written locally; not owner-approved, no absolute F1 margin, and superseded/rejected by later authoritative documents. |

Sources: `docs/stage_2_12_readiness_resolution.md` §§D.3, J.1; `docs/stage_2_13_experiment_a_readiness_addendum_proposal.md` §B.3.

### 1.4 Evidence required before this gate is resolved

- Manual-review workload evidence.
- Missed-phishing cost evidence.
- Relationship of the chosen value to observed validation variability.
- Dataset archive SHA-256 and promoted model SHA-256.
- Owner identity, timestamp, and written rationale in a pre-evaluation addendum.
- Confirmation that no candidate result was observed before the value was fixed.

### 1.5 Owner response field

Owner response for Gate 1:

- [ ] **APPROVE**
- [ ] **REJECT**
- [ ] **DEFER**

Owner-supplied `δ_F1` value, if applicable: ______________________________________

Owner-selected choice from §1.3, if applicable: _________________________________

Date: __________________

Written rationale: _____________________________________________________________

_______________________________________________________________________________

Owner name/signature: __________________________________________________________

---

## 2. Gate 2 — False-positive budget

**Classification:** `PROPOSED — OWNER APPROVAL REQUIRED`  
Sources: `docs/stage_2_13_readiness_resolution.md` §§A, E, J; `docs/stage_2_10_experiment_a_protocol.md` §§I.5, L; `docs/stage_2_11_readiness_stoppage_report.md` §F; `docs/stage_2_12_readiness_resolution.md` §§E, J.2.

### 2.1 Exact decision requiring owner approval

Approve the false-positive constraint for advisory manual checking:

- primary FP metric;
- denominator;
- baseline reference;
- allowed increase or non-inferiority margin;
- operational justification.

Do not adopt Stage 2.7’s `10%` proposal without explicit owner approval.

### 2.2 Why this decision matters

The corrected baseline has `2,419` false positives among `134,850` legitimate URLs, an observed `1.793845%` rate. Per-fold FP counts were `522`, `503`, `497`, `453`, and `444`. These are observed baseline facts, not an approved tolerance.

Stage 2.8 requires explicit approval because the intended mode is advisory manual checking. Stage 2.10 marks the FP budget blocked. Stage 2.11 and Stage 2.12 found no approved denominator, baseline reference, allowed increase, or review capacity.

### 2.3 Available choices defined by the source documents

| Choice | Documented consequence |
|---|---|
| Absolute FP count | Simple to audit against `2,419`; dataset-size-bound and not transferable. |
| FP rate among legitimate URLs | Comparable and denominator-explicit; needs an approved margin and prevalence context. |
| FP rate among all evaluated rows | Simple to compute; mixes classes and can obscure legitimate-user burden. |
| Maximum relative increase over baseline | Directly compares with the corrected baseline; needs an approved margin and baseline reference. |
| Non-inferiority margin | Statistically clear if predeclared; needs an owner-chosen margin and grouping-aware uncertainty. |
| Manual-review capacity | Operationally strongest basis; requires capacity data absent locally. |

Sources: `docs/stage_2_13_readiness_resolution.md` §E.2; `docs/stage_2_12_readiness_resolution.md` §§E.3, J.2; `docs/stage_2_13_experiment_a_readiness_addendum_proposal.md` §C.2.

### 2.4 Evidence required before this gate is resolved

- Deployment FP tolerance.
- Legitimate-domain false-alert cost.
- Manual-review capacity or equivalent operational justification.
- One explicitly approved primary denominator applied identically to baseline and candidate.
- Baseline reference on identical folds and fixed threshold.
- Signed, dated rationale for the allowed increase or non-inferiority margin.

### 2.5 Owner response field

Owner response for Gate 2:

- [ ] **APPROVE**
- [ ] **REJECT**
- [ ] **DEFER**

Owner-selected primary FP metric: _______________________________________________

Owner-approved denominator: ____________________________________________________

Owner-approved baseline reference: ______________________________________________

Owner-approved allowed increase or non-inferiority margin: ______________________

Operational justification: _____________________________________________________

_______________________________________________________________________________

Date: __________________

Written rationale: _____________________________________________________________

_______________________________________________________________________________

Owner name/signature: __________________________________________________________

---

## 3. Gate 3 — Fold-consistency requirement

**Classification:** `PROPOSED — OWNER APPROVAL REQUIRED`  
Sources: `docs/stage_2_13_readiness_resolution.md` §§A, F, J; `docs/stage_2_10_experiment_a_protocol.md` §§I.5, L; `docs/stage_2_11_readiness_stoppage_report.md` §F; `docs/stage_2_12_readiness_resolution.md` §§F, J.3.

### 3.1 Exact decision requiring owner approval

Choose:

1. whether fold consistency is a hard acceptance gate, descriptive stability reporting, or both;
2. if hard, the minimum number of folds;
3. whether improvement means `ΔF1 > 0` or `ΔF1 >= δ_F1`;
4. the risk-tolerance justification for the count and direction.

Do not adopt Stage 2.7’s `4/5 folds` proposal automatically.

### 3.2 Why this decision matters

Stage 2.10 freezes paired fold-level `ΔF1`, pooled out-of-fold `ΔF1`, domain-preserving paired bootstrap intervals, and descriptive fold mean ± SD. With five folds, formal fold-level significance tests are low power and exploratory. A fold-count rule encodes risk tolerance rather than statistics alone, so it cannot be chosen from local evidence or after results.

### 3.3 Available choices defined by the source documents

| Choice | Documented consequence |
|---|---|
| Hard fold-count gate | Easy to state, but low-powered with five folds and sensitive to fold composition. |
| Descriptive stability only | Avoids arbitrary thresholds, but may hide instability. |
| Both hard gate and descriptive report | Requires predeclared rules; count and direction must be justified before results. |
| Improvement direction: `ΔF1 > 0` | Tests positive directional change only. |
| Improvement direction: `ΔF1 >= δ_F1` | Ties per-fold improvement to the approved practical margin. |

Sources: `docs/stage_2_12_readiness_resolution.md` §§F.2, J.3; `docs/stage_2_13_readiness_resolution.md` §§F.2–F.3; `docs/stage_2_10_experiment_a_protocol.md` §I.5.

### 3.4 Evidence required before this gate is resolved

- Owner decision on hard/descriptive/both.
- If hard: numeric fold count and improvement direction.
- Risk-tolerance justification.
- Confirmation that all five paired `ΔF1` values, sign pattern, paired mean, pooled out-of-fold delta, and grouped bootstrap interval will be reported as frozen safeguards.
- Confirmation that the rule is fixed before candidate results are observed.

### 3.5 Owner response field

Owner response for Gate 3:

- [ ] **APPROVE**
- [ ] **REJECT**
- [ ] **DEFER**

Owner-selected role: ____________________________________________________________

Minimum fold count, if hard: ____________________________________________________

Improvement direction: __________________________________________________________

Risk-tolerance justification: ___________________________________________________

_______________________________________________________________________________

Date: __________________

Written rationale: _____________________________________________________________

_______________________________________________________________________________

Owner name/signature: __________________________________________________________

---

## 4. Gate 4 — Hostname parser and canonicalization contract

**Classification:** `PROPOSED — OWNER APPROVAL REQUIRED`  
Sources: `docs/stage_2_13_readiness_resolution.md` §§A, G, J; `docs/stage_2_10_experiment_a_protocol.md` §§E, L, M.1; `docs/stage_2_11_readiness_stoppage_report.md` §§G, L; `docs/stage_2_12_readiness_resolution.md` §§G, J.4; `docs/stage_2_13_experiment_a_readiness_addendum_proposal.md` §E/I.

### 4.1 Exact decision requiring owner approval

Approve the unresolved parser and canonicalization rules for the eight confirmatory hostname features only:

- trailing-dot handling;
- malformed-host accept/exclude/reason policy;
- IPv4 and IPv6 feature constants or exclusion;
- Unicode versus ASCII representation;
- Punycode/IDNA direction and pinned tables;
- scheme-relative URL rejection;
- empty internal labels and consecutive dots;
- missing-value representation;
- exact canonical hostname key;
- pinned parser/library/version and normalization order.

Freeze one hostname key for both feature derivation and strict grouping. Do not create separate equivalence rules for features and leakage grouping.

### 4.2 Why this decision matters

Stage 2.10 marks the parser contract partially ready and blocks execution on unresolved parser policy. Stage 2.13 resolves deterministic items from local evidence but leaves the listed policy choices pending. Without these rules, feature derivation and the stricter hostname grouping key cannot be frozen.

Locally supported deterministic items remain unchanged:

- strip input URL strings;
- reject dangerous schemes;
- explicit `http`/`https` handling when `://` is present;
- ASCII lowercase via `parsed.hostname.lower()`;
- permanent root-path equivalence: `https://example.com` ≡ `https://example.com/`;
- reject/count empty hostnames;
- candidate features use `parsed.hostname`, never userinfo or port;
- IP detection via pinned `ipaddress.ip_address`;
- eight features read only frozen hostname string `H` and labels `L`;
- Stage 2.10 label formulas, including mean-over-ties for longest-label position.

### 4.3 Available choices defined by the source documents

| Choice | Documented consequence |
|---|---|
| Adopt the proposed 16-item contract in `docs/stage_2_13_experiment_a_readiness_addendum_proposal.md` §E | Deterministic and locally grounded; report IP and IDN strata separately. |
| Reject/exclude all non-ordinary hostnames | Simpler, but loses `606` IPv4 rows and may reduce evaluated population. |
| Defer IDN/IP cases to separate arms | Preserves primary arm interpretability; keeps IDN/IP policies unresolved for those arms. |
| Use current analyzer behavior unchanged for new features | Leaves Stage 2.10 blockers open; documented as not recommended for new features. |

Sources: `docs/stage_2_12_readiness_resolution.md` §§G.2, J.4; `docs/stage_2_13_readiness_resolution.md` §G.

### 4.4 Evidence required before this gate is resolved

- Signed list of approved rules for every pending item in §4.1.
- Pinned parser library and version.
- Pinned normalization order.
- Pinned Python/IDNA/Unicode environment.
- Local impact counts are already recorded: `220,077` parsed hostnames, `36` `Domain`/hostname mismatches, `606` IPv4 hosts, `151` punycode-hostname rows, `2` non-ASCII URLs, `10` userinfo rows, `0` IPv6 hosts, `0` trailing-dot hosts, `0` scheme-relative URLs.
- Confirmation that no implementation or parser change is authorized by this template.

### 4.5 Owner response field

Owner response for Gate 4:

- [ ] **APPROVE**
- [ ] **REJECT**
- [ ] **DEFER**

Owner-selected choice from §4.3: _________________________________________________

Approved trailing-dot rule: _____________________________________________________

Approved malformed-host policy: _________________________________________________

Approved IPv4/IPv6 policy: ______________________________________________________

Approved Unicode/IDNA/Punycode policy: __________________________________________

Approved scheme-relative policy: ________________________________________________

Approved empty-label/consecutive-dot policy: ____________________________________

Approved missing-value policy: __________________________________________________

Approved canonical hostname key: ________________________________________________

Pinned parser/library/version and normalization order: __________________________

Date: __________________

Written rationale: _____________________________________________________________

_______________________________________________________________________________

Owner name/signature: __________________________________________________________

---

## 5. Gate 5 — Stricter leakage controls and reproducibility configuration

**Classification:** `UNRESOLVED — ADDITIONAL EVIDENCE REQUIRED`  
Sources: `docs/stage_2_13_readiness_resolution.md` §§A, H, J, M, N; `docs/stage_2_10_experiment_a_protocol.md` §§G, K, L, M.1; `docs/stage_2_11_readiness_stoppage_report.md` §§H, L; `docs/stage_2_12_readiness_resolution.md` §§H, J.5, L; `docs/stage_2_13_experiment_a_readiness_addendum_proposal.md` §§F, G, I, J.

### 5.1 Exact decision requiring owner approval

Approve:

1. the proposed two-arm design:
   - primary `Domain`-grouped reference arm with strict overlap auditing;
   - separately labelled stricter normalized-hostname sensitivity arm;
2. the final strict grouping key after Gate 4 is resolved;
3. the bootstrap seed and resampling configuration;
4. multiplicity handling for exploratory ablations if exploratory claims are intended;
5. whether an approved offline PSL/registrable-domain or family source will be supplied for any family arm.

Owner approval alone does not resolve this gate. Persisted fold artifacts and any approved family provenance must also exist.

### 5.2 Why this decision matters

`Domain.strip().lower()` grouping is reproducible and necessary for comparison with Stage 2.6, but it is insufficient for hostname-structure features. Stage 2.13 revalidated `36` `Domain`/hostname mismatches and exact-host overlap test rows of `3`, `4`, `5`, `4`, and `6` across the five folds. Coarse last-two-label family overlap is large but diagnostic only.

No approved PSL version/licence, brand list, family source, persisted fold IDs, frozen stricter split, or overlap artifact exists locally. Family-level independence remains unproven.

### 5.3 Available choices defined by the source documents

| Choice | Documented consequence |
|---|---|
| Normalized-hostname-only sensitivity split | Removes exact-hostname leakage but does not solve family overlap. |
| Composite hostname/coarse-family sensitivity split | Conservative, but may be over-strict and coarse-family keys are not authoritative registrable-domain evidence. |
| Approved offline PSL registrable-domain split | Semantically strongest, but unavailable under current local evidence and requires pinned version/licence/provenance. |
| No stricter split | Violates Stage 2.10 and is rejected by the source documents. |

Sources: `docs/stage_2_12_readiness_resolution.md` §§H.3–H.4, J.5; `docs/stage_2_13_readiness_resolution.md` §§H.3, J; `docs/stage_2_13_experiment_a_readiness_addendum_proposal.md` §F.2.

### 5.4 Evidence required before this gate is resolved

- Persisted fold IDs for all five folds.
- Persisted grouping keys for reference and strict arms.
- Fold sizes, class support, seeds, and overlap reports for every fold.
- Exact URL, `Domain`, normalized hostname, canonical-equivalent URL, and diagnostic coarse-family overlap counts.
- Corrected ten-feature baseline re-evaluated under exactly the same stricter split as the candidate.
- Separate reporting of reference and sensitivity results.
- Approved offline source with pinned version, licence, and provenance if a family or registrable-domain arm is desired.
- Bootstrap seed/configuration and exploratory multiplicity method fixed before candidate results are visible.
- Confirmation that no candidate result was used to choose folds, keys, seeds, or margins.

### 5.5 Owner response field

Owner response for Gate 5:

- [ ] **APPROVE**
- [ ] **REJECT**
- [ ] **DEFER**

Owner-approved two-arm design: __________________________________________________

Owner-approved strict grouping key: _____________________________________________

Owner-approved bootstrap seed/configuration: ____________________________________

Owner-approved multiplicity handling: ___________________________________________

Will an approved offline PSL/registrable-domain or family source be supplied?

- [ ] Yes
- [ ] No
- [ ] Deferred

Source identity/version/licence/provenance, if applicable: _______________________

Date: __________________

Written rationale: _____________________________________________________________

_______________________________________________________________________________

Owner name/signature: __________________________________________________________

---

## 6. Gate 6 — Preregistration authorization

**Classification:** `PENDING AFTER ALL OTHER GATES AND EVIDENCE ARE RESOLVED`  
Sources: `docs/stage_2_13_experiment_a_readiness_addendum_proposal.md` §§I.7, L; `docs/stage_2_13_readiness_resolution.md` §M.4; `docs/stage_2_12_readiness_resolution.md` §L.4; `docs/stage_2_11_readiness_stoppage_report.md` §§A, I, L.

### 6.1 Exact decision requiring owner approval

Explicitly authorize, or do not authorize, creation of a separate preregistration document after Gates 1–5 and all required evidence are resolved.

This template does not authorize that document now.

### 6.2 Why this decision matters

No preregistration exists. Stage 2.11 created a stoppage report instead of preregistration. Stage 2.13 states that its proposal is not an approved preregistration and does not authorize one. A preregistration may be created only after owner gates and evidence prerequisites are resolved.

### 6.3 Available choices defined by the source documents

No alternative preregistration choices are defined in the cited documents. The source requires explicit authorization after the other gates are resolved. No approval is inferred from this template.

### 6.4 Evidence required before this gate is resolved

- Gates 1–5 resolved with written owner decisions.
- Required evidence listed in §7 supplied and verified.
- Confirmation that no candidate result exists before preregistration.
- Confirmation that the preregistration would preserve Stage 2.10 as the authoritative baseline protocol.

### 6.5 Owner response field

Owner response for Gate 6, completable only after Gates 1–5 and required evidence are resolved:

- [ ] **APPROVE**
- [ ] **REJECT**
- [ ] **DEFER**

Date: __________________

Written rationale: _____________________________________________________________

_______________________________________________________________________________

Owner name/signature: __________________________________________________________

---

## 7. Evidence-collection authorization

**Important distinction:** Permission to collect or supply evidence is not approval of any hypothesis, threshold, methodology, preregistration, Experiment A, Stage 3 work, promotion, deployment, network access, or dataset/dependency download. Any network access or external acquisition requires separate explicit approval.

Sources: `docs/stage_2_13_experiment_a_readiness_addendum_proposal.md` §§I, J, L; `docs/stage_2_13_readiness_resolution.md` §§H, M, N; `docs/stage_2_12_readiness_resolution.md` §§D, E, M; `docs/stage_2_10_experiment_a_protocol.md` §§I.5, K, L, M.2.

### 7.1 Deployment workload and missed-phishing cost evidence

Evidence needed: manual-review workload, missed-phishing cost, and practical-value basis for `δ_F1`.

Owner response:

- [ ] **APPROVE** collection/supply of this evidence
- [ ] **REJECT**
- [ ] **DEFER**

Evidence source and method: _____________________________________________________

Date: __________________

Written rationale: _____________________________________________________________

Owner name/signature: __________________________________________________________

### 7.2 Deployment FP tolerance and false-alert cost evidence

Evidence needed: acceptable FP load, legitimate-domain false-alert cost, and manual-review capacity.

Owner response:

- [ ] **APPROVE** collection/supply of this evidence
- [ ] **REJECT**
- [ ] **DEFER**

Evidence source and method: _____________________________________________________

Date: __________________

Written rationale: _____________________________________________________________

Owner name/signature: __________________________________________________________

### 7.3 Advisory-client latency/model-size budget evidence

Evidence needed: lightweight latency and model-size budget for the advisory client.

Owner response:

- [ ] **APPROVE** collection/supply of this evidence
- [ ] **REJECT**
- [ ] **DEFER**

Evidence source and method: _____________________________________________________

Date: __________________

Written rationale: _____________________________________________________________

Owner name/signature: __________________________________________________________

### 7.4 Offline PSL/brand/family provenance

Evidence needed: approved offline PSL, brand list, or family source with pinned version, licence, and provenance. Coarse last-two-label keys remain diagnostic only.

Owner response:

- [ ] **APPROVE** supply/approval of this evidence
- [ ] **REJECT**
- [ ] **DEFER**

Source identity/version/licence/provenance: _____________________________________

Date: __________________

Written rationale: _____________________________________________________________

Owner name/signature: __________________________________________________________

### 7.5 Fold IDs, grouping keys, and overlap artifacts

Evidence needed: persisted fold IDs, grouping keys, fold sizes, class support, seeds, overlap reports, parser/environment versions, and dataset/model hashes for reference and strict arms, frozen before candidate results are visible.

Owner response:

- [ ] **APPROVE** preparation/collection of this evidence only
- [ ] **REJECT**
- [ ] **DEFER**

Collection boundary: no candidate feature extraction, no model fit, no candidate metric, no threshold choice.

Date: __________________

Written rationale: _____________________________________________________________

Owner name/signature: __________________________________________________________

### 7.6 Independent labelled cohort

Evidence needed: independently labelled cohort with timestamps, trusted forward-time cutoff, documented label provenance, and overlap exclusions. This remains a separate prerequisite for promotion or generalization claims.

Owner response:

- [ ] **APPROVE** separate acquisition/qualification of this evidence
- [ ] **REJECT**
- [ ] **DEFER**

Acquisition boundary: no network access, dataset download, or external validation is authorized by this template alone.

Evidence source and approval record: ____________________________________________

Date: __________________

Written rationale: _____________________________________________________________

Owner name/signature: __________________________________________________________

### 7.7 Environment reconciliation

Evidence needed: reconcile observed numpy `2.5.4` with provenance numpy `2.5.5`, and freeze parser/environment versions for any future execution.

Owner response:

- [ ] **APPROVE** reconciliation/evidence recording only
- [ ] **REJECT**
- [ ] **DEFER**

Reconciliation record: __________________________________________________________

Date: __________________

Written rationale: _____________________________________________________________

Owner name/signature: __________________________________________________________

---

## 8. Overall owner decision

The owner must complete this section only after reviewing Gates 1–6 and the evidence-collection authorizations in §7.

Overall decision on this template:

- [ ] **APPROVE** — the owner accepts this template for completion and evidence decisions.
- [ ] **REJECT** — the owner rejects this template.
- [ ] **DEFER** — the owner leaves this template unresolved.

Recorded readiness status, not changed by this section:

**NOT READY — BOTH OWNER DECISION AND ADDITIONAL EVIDENCE REQUIRED.**

Owner statement on this template: ________________________________________________

_______________________________________________________________________________

_______________________________________________________________________________

Date: __________________

Owner name: ____________________________________________________________________

Owner signature: _______________________________________________________________

---

## 9. Completion checklist

A gate is not resolved merely because a response field is marked **APPROVE**. The following must all be true before readiness can be reassessed:

- [ ] Gate 1 decision, value, rationale, hashes, owner, and date recorded.
- [ ] Gate 2 metric, denominator, baseline reference, margin, rationale, owner, and date recorded.
- [ ] Gate 3 role, count if hard, direction, rationale, owner, and date recorded.
- [ ] Gate 4 parser/canonicalization rules, pinned environment, owner, and date recorded.
- [ ] Gate 5 leakage design, strict key, reproducibility configuration, provenance decision, artifacts, owner, and date recorded.
- [ ] Required evidence in §7 supplied and verified.
- [ ] Gate 6 explicit preregistration authorization recorded after Gates 1–5 and evidence are resolved.
- [ ] No candidate result used to select any gate, threshold, fold, parser rule, or acceptance value.
- [ ] Separate approval obtained for any network access, dataset acquisition, dependency download, implementation, training, evaluation, promotion, Stage 3 work, preregistration creation, or Experiment A execution.

---

## 10. Authorization boundary

This document is **PROPOSED — NOT APPROVED**.

It does not authorize Experiment A, Stage 3, preregistration, implementation, feature extraction, training, evaluation, cross-validation, threshold selection, model promotion, production changes, extension changes, network access, dataset acquisition, or dependency download.

It does not approve any hypothesis, numeric threshold, false-positive budget, `δ_F1` value, fold-consistency rule, parser/canonicalization contract, leakage-adequacy decision, or methodology beyond the frozen Stage 2.10 protocol already on record.

The current readiness status remains **NOT READY — BOTH OWNER DECISION AND ADDITIONAL EVIDENCE REQUIRED** until every required gate is resolved with sufficient evidence.

**Stop condition:** await explicit, dated, written owner decisions and verified evidence before any preregistration, implementation, or Experiment A execution.

---

## 11. Source references

- `docs/stage_2_10_experiment_a_protocol.md` — authoritative Experiment A protocol; §§E, G, I, K, L, M.
- `docs/stage_2_11_readiness_stoppage_report.md` — Gate 1 stoppage and no preregistration; §§D–I, L.
- `docs/stage_2_12_readiness_resolution.md` — blocker register, proposed options, evidence gaps; §§D–M.
- `docs/stage_2_13_experiment_a_readiness_addendum_proposal.md` — proposed addendum only; §§B–L.
- `docs/stage_2_13_readiness_resolution.md` — consolidated readiness status; §§A, D–N.
- Supporting context only: `docs/stage_2_8_experiment_design.md`, `docs/stage_2_9_research_review_and_prioritization.md`.
