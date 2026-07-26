# Verification and Review Policy

## Evidence model

Correctness claims require evidence appropriate to the change. Evidence may include compilation, type checking, unit tests, integration/contract tests, journey tests, static or architecture checks, schema/migration checks, security analysis, benchmarks, smoke tests, and production health signals.

AI interpretation and AI review complement but do not replace tool/runtime evidence. “Independent” review requires fresh context, falsification-oriented instructions, and independent evidence gathering rather than trusting the implementer's summary. Model diversity further reduces correlated failure but does not guarantee correctness. Same-model review is permitted unless environment policy forbids it, but the final report discloses independence level and it cannot compensate by itself for weak verification on consequential work.

Allocate reasoning effort by task: normal for low-risk implementation; elevated when normal-risk design warrants it; at least implementation-level reasoning for independent review; high reasoning for high-risk investigation/review; and lower reasoning for mechanical repairs unless evidence invalidates an assumption. Higher reasoning improves analysis depth but does not create independence.

## Testing philosophy

- Test observable behavior at the smallest stable semantic boundary.
- Prefer tests that survive valid internal refactoring.
- Do not equate passing existing tests with correctness; report what behavior they establish and material gaps.
- Bug fixes normally reproduce the failure before implementation changes.
- Do not mandate test-driven development for all new features. Write executable tests first when stable observable behavior or a public contract is already known. Internal contracts and unit boundaries may emerge during implementation; forcing tests first can prematurely freeze the wrong decomposition and create churn.
- Even when tests are written with or after implementation, establish behavior examples/acceptance criteria before coding where possible and demonstrate that new tests are capable of detecting meaningful incorrect behavior rather than merely mirroring the implementation.
- For substantive behavior changes, include concise acceptance examples when they materially clarify intent. Use invariants, thresholds, or migration properties when those specify the outcome better. Examples are representative unless explicitly declared exhaustive.
- Granular regression tests are permitted when they precisely preserve a discovered edge case.
- Mock meaningful infrastructure ports, not arbitrary internal methods.
- Pair material mocks with real adapter contract/integration evidence where feasible.
- If real verification is infeasible, acceptance is blocked by default unless an accountable human accepts the gap and actionable integration-test plan.

## Baseline and increments

Before substantive implementation, establish the relevant build and verification baseline for the affected area. Record unrelated pre-existing failures.

Implement concept-by-concept. Each coherent increment:

1. Performs the narrowest meaningful verification.
2. Builds and introduces no known regression from baseline.
3. Becomes a conceptual Git commit once coherent.

Projects define verification tiers and change triggers—for example increment, component, repository/CI, external integration, and post-deployment checks. Final acceptance requires the tiers designated for the change rather than an abstract universal full suite.

Legitimate staging or cost constraints may place broad checks later in delivery. Inability to run a required tier because of flakiness, unavailable infrastructure, excessive accidental cost, or broken tooling is itself a verification-system defect. Record it as a high-priority investigation/improvement item with provenance rather than normalizing the limitation.

A known flaky failure may be excluded from the active task's acceptance only when cited evidence establishes that its scope is unrelated to the change; the final review shows that exclusion rationale. If relatedness is unknown or the check covers affected behavior, it remains blocking unless the gap is explicitly accepted. A rerun that happens to pass does not by itself erase known flakiness or establish confidence.

## Failure classification

- **Execution defect:** Repair locally; approach remains valid.
- **Approach mismatch:** Investigate and visibly revise technique.
- **Contract-assumption failure:** Return to the invalidated intent/design decision.
- **Environmental/pre-existing:** Establish independently and do not absorb unrelated scope silently.

Stop at the smallest invalidated layer. Do not repair forward blindly.

## Independent investigation review

Mandatory for high-risk work: ownership/contract changes, schema migrations, security/authorization, concurrency/transactions/distributed consistency, destructive/irreversible actions, broad cross-component changes, weak test coverage, and constitutional exceptions.

A fresh-context reviewer independently gathers and cites evidence of missed dependencies, ownership errors, contradictory evidence, and unsupported assumptions. It does not redesign from preference. For high-risk work, prefer a suitably capable different model/provider when available and proportionate to environment cost policy.

## Independent implementation review

Required for every substantive change, with proportional depth. Review:

- Work-contract conformance.
- Conceptual flow and naming.
- Unnecessary indirection or abstraction.
- Hidden boundary or contract changes.
- Verification adequacy.
- Stale code and comments.

The reviewer reports findings and never edits. For each finding, the implementer may accept and repair it, rebut it with evidence, or identify a changed trade-off requiring approval. The reviewer re-evaluates evidence-backed rebuttals. Any material unresolved disagreement escalates to the user rather than entering an argument loop. Preference-only findings are non-blocking unless tied to an accepted project rule.

## Repair budget

- One repair cycle by default.
- A second only for high-risk work with genuinely new findings or a materially substantial first repair.
- Stop earlier for recurring findings, regressions, scope growth, changed trade-offs, semantic disagreement, or trial-and-error.
- Three repair cycles require explicit reassessment and are not permitted by default.

## Post-deployment evidence

Prefer positive evidence that changed behavior executed successfully: synthetic probe, canary transaction, expected event/trace, targeted metric, or confirmed real usage. Absence of alarms alone is weak evidence.

When timing, traffic, safety, or feature activation makes positive evidence infeasible, report the state as `deployed-unobserved` rather than `verified`. Define an observation window or activation trigger and identify what evidence will close it. Whether this blocks task closure is project/risk policy; any closure without observation records the residual gap explicitly.

## Urgent mitigation

If urgency prevents reproduction, do not call mitigation a verified fix. Record uncertainty, incident evidence, rollback/recovery options, observability, follow-up owner, and root-cause/regression work. Maximize reversibility unless the incident requires irreversible action.
