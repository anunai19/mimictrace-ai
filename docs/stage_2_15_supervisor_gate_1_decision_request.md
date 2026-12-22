# Stage 2.15 — Supervisor Gate 1 Decision Request

**PROPOSED — NOT APPROVED**

Date: 2026-11-29  
Project: MimicTrace AI  
Status: **PROPOSED — NOT APPROVED**  
Scope: supervisor decision request only. This document does not approve a hypothesis, threshold, `δ_F1`, false-positive budget, fold-consistency rule, parser/canonicalization contract, methodology, preregistration, Experiment A, Stage 3 work, implementation, training, evaluation, promotion, production change, extension change, network access, or dataset/dependency download. It does not change the current readiness status.

Current status preserved: **NOT READY — BOTH OWNER DECISION AND ADDITIONAL EVIDENCE REQUIRED.**

---

## A. Project and research context

MimicTrace AI is an academic research and demonstration project. The public documentation describes it as a research and educational tool, not a production-ready or independently validated real-world security service (`README.md`, §“Limitations”; `docs/architecture.md`, §A).

The research priority is to improve phishing detection while tightly controlling false positives. Experiment A tests whether hostname-structure features add incremental phishing-F1 signal under the corrected Stage 2.10 protocol (`docs/stage_2_10_experiment_a_protocol.md`, §§B, H, I).

Experiment A remains **NOT READY**. Stage 2.11 stopped at Gate 1; Stage 2.13 confirms that owner decisions and additional evidence remain required (`docs/stage_2_11_readiness_stoppage_report.md`, §A; `docs/stage_2_13_readiness_resolution.md`, §L).

## B. Why current Gate 1 requirements cannot be satisfied from existing evidence

Stage 2.10 requires `δ_F1` to be derived from manual-review workload, cost of missed phishing, and observed validation variability, with a numeric value and rationale recorded in a signed pre-evaluation addendum. It marks the gate **Blocked / unresolved** and says no numeric value may be invented (`docs/stage_2_10_experiment_a_protocol.md`, §I.5).

Stage 2.11 found no owner-approved deployment-derived `δ_F1`, no manual-review workload or missed-phishing cost derivation, and no signed pre-evaluation addendum (`docs/stage_2_11_readiness_stoppage_report.md`, §§A, E).

Stage 2.12 classifies review time, missed-phishing cost, and prevalence as data not present locally, and states that the smallest F1 gain worth implementation and review burden is unknown (`docs/stage_2_12_readiness_resolution.md`, §§D.2–D.3).

Stage 2.13 states directly: “No local file contains a deployment-derived `δ_F1`, manual-review workload, missed-phishing cost, signed addendum, or owner-approved operational rationale” (`docs/stage_2_13_readiness_resolution.md`, §D.1).

Stage 2.14 is only a proposed decision template. It restates the need for workload/cost evidence but explicitly states that it is **PROPOSED — NOT APPROVED** and authorizes no gate or methodology (`docs/stage_2_14_owner_decision_template.md`, §§1, 10).

Local evidence contains observed model metrics, including corrected phishing F1 `0.942431 ± 0.000583`, but Stage 2.13 identifies that fold standard deviation as descriptive variability, not a confidence interval or practical-significance rationale (`docs/stage_2_13_readiness_resolution.md`, §D.1).

Therefore, under the current Stage 2.10 wording, Gate 1 cannot be satisfied without either production/deployment evidence or a supervisor-approved research-only basis that would require a protocol amendment.

## C. Exact supervisor decision requested

Given that MimicTrace AI is an academic research and demonstration project rather than a production deployment, may Gate 1 use a research-only justification for the minimum practically meaningful absolute phishing-F1 improvement (`δ_F1`) at the fixed threshold of `0.5`, supported by validation variability and uncertainty, instead of requiring production manual-review capacity and deployment-cost evidence?

Supervisor decision:

- [ ] **YES** — permit preparation of a separate proposed protocol amendment using a research-only Gate 1 basis.
- [ ] **NO** — retain the current Stage 2.10 deployment/workload derivation requirement.
- [ ] **DEFER** — request additional information before deciding.

## D. Authorization boundary

A **YES** would permit only the preparation of a separate proposed protocol amendment for later supervisor review.

A **YES** would **not**:

- approve that amendment;
- supply or approve a numeric `δ_F1`;
- change Stage 2.10;
- approve any gate or methodology;
- select a false-positive budget;
- select a fold-consistency rule;
- authorize preregistration or Experiment A;
- authorize implementation, training, evaluation, promotion, Stage 3 work, production changes, or extension changes.

Until a separate amendment is explicitly approved and signed, Stage 2.10 remains authoritative and Experiment A remains **NOT READY**.

## E. Evidence and rationale still required if a research-only approach is permitted

If the supervisor permits a research-only approach, a future **proposed** amendment would still need to state:

1. A numeric absolute `δ_F1` in F1 units at the fixed threshold `0.5`, supplied and approved by the supervisor. No numeric `δ_F1` is supplied or recommended in this request.
2. A written research-only rationale explaining why production manual-review capacity and deployment-cost evidence are not applicable to this academic project.
3. How the chosen value relates to observed validation variability and paired grouped-bootstrap uncertainty, while clearly distinguishing descriptive variability from practical significance.
4. A statement that the value was fixed before any candidate result was observed and was not derived from candidate results, the Stage 2.6 threshold sweep, or the superseded Stage 2.7 proposals.
5. Dataset archive SHA-256, promoted model SHA-256, timestamp, and supervisor identity.
6. Explicit acknowledgment that Stage 2.10 is changed only if a separate signed amendment approves the change.
7. Separate treatment of all remaining gates, including the false-positive budget, fold-consistency rule, parser/canonicalization decisions, leakage controls, and preregistration authorization. This request resolves none of them.

## F. Source documents inspected

- `docs/stage_2_10_experiment_a_protocol.md` — authoritative protocol; Gate 1 definition and execution boundary.
- `docs/stage_2_11_readiness_stoppage_report.md` — Gate 1 stoppage and absence of required evidence.
- `docs/stage_2_12_readiness_resolution.md` — evidence gaps and unresolved owner decisions.
- `docs/stage_2_13_readiness_resolution.md` — consolidated `NOT READY` status and evidence gaps.
- `docs/stage_2_14_owner_decision_template.md` — proposed, unapproved decision template.
- `README.md` and `docs/architecture.md` — academic research/demonstration scope and limitations.

## G. Supervisor decision record

Supervisor name: __________________________________________________________

Decision: _________________________________________________________________

Rationale: ________________________________________________________________

__________________________________________________________________________

__________________________________________________________________________

Date: __________________________________

Signature: ________________________________________________________________

---

**Stop condition:** await explicit, dated, written supervisor decision. This document is a request only and is **PROPOSED — NOT APPROVED**.
