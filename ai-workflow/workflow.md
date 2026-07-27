# AI-Native Task Workflow

## User-visible interaction

The ten internal stages below are not ten user steps. In the normal path, the user experiences only:

1. State the outcome.
2. Resolve material questions or approve a normal/high-risk contract.
3. Review the result and authorize environment-specific delivery.

Investigation, classification, branch setup, baseline, incremental verification, evidence capture, state transitions, and routine maintenance are automated and remain drill-down details unless they produce a decision or anomaly.

## Core interaction

### 1. Intent

The user states an outcome naturally. Exploration creates no artifact by default.

Before the first repository or system mutation, activate exactly one work contract. Task identity is independent of session identity: tasks may span sessions/harnesses, and sessions may switch tasks explicitly.

### 2. Investigation

Investigation is complete only relative to an explicit boundary. Bootstrap a lightweight project-source registry from manifests, schemas, ownership/configuration, CI/deployment files, architecture records, and organizational catalogs. Keep provenance, confidence, and last-confirmed information; AI-generated guesses remain provisional. Maintain the registry incrementally as a by-product of work rather than requiring upfront documentation.

AI first performs bounded risk triage, checks deterministic escalation triggers, and identifies available authoritative sources. It then automatically identifies:

- Requirement provenance and ambiguity.
- Affected concepts, domains, and authoritative data.
- Public and inter-component contracts.
- Existing implementation patterns and relevant decisions.
- Verification surfaces and baseline.
- Known future requirements relevant to boundaries.

Investigation expands through semantic relationships: owners, callers/consumers, dependencies, data/events, configuration, persistence, tests, deployment, operations, and relevant decisions. Existing patterns are evidence, not automatically intended precedent; distinguish convention, legacy violation, migration state, and coincidental similarity.

Investigation may stop when affected concepts have owners; changed interfaces have known consumers or explicit gaps; provenance and effects are accounted for; decisions, requirements, and verification surfaces were checked; further searches reveal no new affected boundary; and unavailable sources/exclusions are disclosed.

Investigation reports its included, checked, excluded, and unknown surfaces; findings; uncertainty; and why coverage is sufficient. When documented intent conflicts with implemented or runtime reality, preserve both claims and their provenance rather than selecting silently. A material conflict blocks implementation and appears as a concise decision point; an unrelated conflict is recorded without interrupting active work. Every material claim affecting scope, ownership, contracts, design, or verification retains a source citation and evidence type (authoritative record, observed implementation/runtime evidence, user statement, or inference). Citations may be hidden in the compact view but remain available for review. A citation proves provenance, not interpretation; independent review still challenges consequential conclusions. “Investigation complete” is not evidence.

### 3. Contract

Classify two independent dimensions:

- **Semantic impact:** `non-substantive` or `substantive`. Substantive work changes production behavior, domain logic, public/inter-component interfaces, persisted-data interpretation, security/operations, dependencies, or correctness evidence.
- **Risk:** `low`, `normal`, or `high`. Risk reflects consequence, reversibility, verification strength, boundary effects, and material uncertainty—not diff size. `Normal` is the default.

Low risk must be established affirmatively: scope is local and understood; there is no ownership, contract, persistence, security, concurrency, destructive, or policy-exception effect; the change is easily reversible; relevant verification is strong; no material source/requirement uncertainty remains; and the approach does not diverge unexplained from project patterns. If any condition is unknown, risk is at least normal.

High-risk triggers are presumptive floors, not universally irreversible classifications. An accountable user may downgrade a trigger with explicit rationale tied to actual project capability and evidence. The downgrade changes workflow depth, not the underlying facts or constitutional requirements. Environment/organization policy may designate non-downgradable triggers.

Risk classification and constitutional compliance are independent. A risk downgrade changes scrutiny; it cannot authorize a violated invariant. Known noncompliance uses the explicit exception mechanism with the violated rule, infeasibility of compliant alternatives, accountable authority, consequences, target design, remediation owner, and timeline.

#### Low risk

Create and automatically accept a visible micro-contract:

- One-sentence outcome.
- Expected conceptual scope.
- Verification.
- Confirmation that baseline policy was checked with no exceptions.

Escalate if investigation reveals normal/high risk, material uncertainty, or changed trade-offs. A low-risk change may still be substantive and therefore require proportional independent implementation review.

#### Normal or high risk

Present the full portable work contract and require approval in supervised mode. High-risk work also receives independent investigation review before implementation.

The work contract is primarily harness state, not a form the user is expected to author. The harness derives it from conversation and investigation, renders a compact approval view, and stores the portable artifact underneath for recovery and handoff. Normal interaction is approve, challenge, or edit a specific field—not manually maintain the template.

Active work-contract state is stored in harness- or environment-local state outside the target repository working tree—never written into the repository itself—and is keyed to the repository and branch so task identity is session-independent. The concrete storage location is an adapter/environment concern.

After approval, decision fields—intent, material scope, accepted design/trade-offs, exceptions, and authority decisions—cannot change silently. Evidence fields—citations, baseline/check results, trajectory, and completion state—evolve automatically. Material scope/design change, reduced verification, new material uncertainty, or changed trade-offs pauses for a new revision and approval. Preserve revision history so later sessions can distinguish what was accepted from what was subsequently learned.

### 4. Branch and baseline

Create or reuse a dedicated branch. If unrelated uncommitted work exists, stop and ask; never discard, stash, or absorb it automatically.

Record the exact base commit and why it is appropriate. Fetching remote metadata is permitted, but updating, merging, or rebasing the selected base requires confirmation because it may invalidate investigation and baseline evidence.

Establish the relevant pre-change verification baseline.

Detailed branching, merge/rebase, signing, naming, and history conventions belong to a separate version-control policy. The portable workflow requires only isolation, preservation of unrelated work, known provenance, coherent checkpoints, no destructive history changes without authority, and no workflow state written into the target repository working tree.

### 5. Implementation

Implement conceptual increments, not one large speculative patch. Keep incomplete work in temporary harness checkpoints. Commit each coherent, focused, buildable, non-regressing increment to Git. Independent deployability is a desirable property when natural or required by delivery policy, but it must not force transitional complexity or obscure the conceptual history. The complete commit series and deployment plan own coordinated rollout safety.

An approach may change silently only when it remains within accepted design and has materially equivalent trade-offs. Otherwise pause for approval.

If clean implementation requires broad refactoring, create a separate prerequisite contract rather than shipping a compromised shim.

### 6. Verification and review

Run incremental and final verification according to `verification.md`. Every substantive change receives fresh-context independent implementation review. High-risk investigation receives independent challenge before implementation.

Once a conceptual increment has been committed, later review corrections remain separate commits because they are real subsequent events. Do not rewrite Git history merely to present a cleaner narrative. Failed or incomplete attempts remain temporary harness checkpoints and trajectory evidence rather than commits.

### 7. Final review

Show at top level:

- Requested outcome and changed behavior.
- Policy exceptions and changed trade-offs.
- Conceptual commits.
- Verification and baseline comparison.
- Implementation trajectory and repair count.
- Independent-review result.
- Residual gaps and follow-up.

Permit drill-down into evidence and diff.

### 8. Delivery

Before final approval, fetch target metadata and compare the work branch/base against the current target. Disclose divergence and assess whether relevant files, contracts, dependencies, investigation claims, or verification changed. Unrelated divergence may proceed visibly; material divergence returns to the smallest invalidated layer and reruns affected evidence against the prospective merge result. Do not rebase or merge automatically unless version-control policy grants that authority.

Apply the active environment profile. Push verified work. Create a pull request only at the profile's authorized point. Never infer merge authority.

When pull-request CI disagrees with local evidence, classify the failure before editing. A relevant failure automatically reopens the work contract at the smallest invalidated layer and supersedes stale completion evidence. An unrelated failure may be excluded only under the cited-evidence policy in `verification.md`.

An open PR places the contract in automatically managed `awaiting-review`, outside the active implementation slot. Reconcile status from the PR platform when activated and through optional notifications. Actionable feedback/CI reopens the relevant work. Merge advances to deployment observation when configured, otherwise completes the contract; closure without merge marks it cancelled unless another delivery path is recorded. After configurable inactivity, target divergence, or supersession, notify once and mark the local contract stale outside the default view without modifying the PR. Preserve the link so later activation reconstructs authoritative current state.

Classify PR feedback before action. Corrections within accepted intent enter the repair loop; changed trade-offs require approval. Unrelated or independently deliverable requests normally become separate backlog items/contracts. A small adjacent request may remain in the active change only when scope is tightly bounded, verification is clear, and adverse side-effect risk is affirmatively low; disclose it as incidental scope rather than absorbing it silently. Final-summary disclosure is sufficient and does not require a new approval interruption when those conditions remain true.

### 9. Deployment observation

When available, follow CI/deployment status and deterministic health evidence. Initially report and recommend only; do not assume deployment or rollback authority.

A completed implementation may enter `awaiting-observation` without remaining active. Automation closes it when required evidence arrives and notifies on anomalies. At observation-window expiry, low-risk policy may close with an explicit residual gap/follow-up; higher-risk work requests an accountable decision. Archive resolved/stale records so observation does not create a manual housekeeping queue.

### 10. Learning and closure

Default to creating no new durable artifact. Preserve knowledge only when losing it would impose material future cost, it has a plausible consumer, and no existing authoritative mechanism represents it.

Placement priority:

1. Encode behavior in existing code, types, tests, schemas, or configuration.
2. Update an existing authoritative artifact that owns the information.
3. Create a new decision/context artifact only for consequential extra-code knowledge with a real future consumer.
4. Otherwise retain it only in commit, PR, or session history.

Generated indexes point to authoritative sources and do not copy their contents.

Preserve only reusable knowledge:

- Consequential decisions.
- New invariants or contract facts.
- Accepted backlog items.
- Material unresolved verification gaps.

Routine implementation details remain in code, commits, and delivery records rather than creating permanent process artifacts.

## Policy layering

The global constitution defines stable engineering decision rules. Environment/organization policy may impose stronger controls and assign authority. Project context specializes the constitution into concrete domains, sources, contracts, technology/security constraints, conventions, and verification. Task contracts capture accepted intent and deviations. Lower layers must not silently weaken higher-level requirements; deviations use the explicit exception process.

## Authority boundaries

### Automatic

Repository discovery, searches, baseline checks, implementation within an accepted contract, evidence capture, branch push, and risk-trigger detection.

### Recommend and expose

Risk classification, design options, abstraction choices, migration strategy, and materially equivalent approach changes.

### Human authority

Ambiguous product intent, disputed ownership, public semantic contract decisions, new trade-offs, constitutional exceptions, acceptance of material verification gaps, autonomy promotion, and environment-specific delivery approval.

## Trust progression

Start supervised. Measure omissions, repair cycles, unnecessary interruptions, escaped defects, and policy violations by task category/repository/model/tool configuration. Every calibration-only control states evidence that will trigger reconsideration. Recommend greater delegation only for demonstrated categories; autonomy promotion initially requires explicit user approval and is reduced when evidence deteriorates.
