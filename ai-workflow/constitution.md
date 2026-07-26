# Engineering Constitution

## Status

Initial portable draft. Classifications matter:

- **Invariant** — may be violated only through explicit accountable override.
- **Strong default** — deviation requires stated rationale.
- **Heuristic** — a diagnostic signal, not a mechanical prohibition.

## 1. Model simple, consistent systems

**Strong default.** Prefer explicit ownership, consistent semantics, canonical behavior, and strict boundaries. Complexity is indicated by irregular branches, exceptions, hidden authority, and concepts that do not fit their boundary—not by raw counts of states, steps, or transitions.

When the system controls a complicated process, challenge the process and requirements before automating it. When complexity reflects external reality, represent the uncertainty honestly and consistently.

## 2. Assign one authoritative owner

**Invariant.** Every datum in the system has exactly one authoritative owner within its defined semantic and temporal context. No datum may be ownerless or have multiple authoritative owners. Local-only data remains owned by its local domain; ownership does not imply system-wide exposure. Identical values or field names do not imply the same fact. Copies, caches, projections, and enrichments must preserve provenance and must not claim authority over source facts.

A system owns its commands, observations, and inferences as distinct local facts. It must not present an inference as an externally authoritative fact.

Where a concept is shared system-wide, one domain also owns its canonical identity and lifecycle. This does not require every datum or subject to become a global system concept. Other domains may reference or model that concept internally and expose facts they own about it, but their contracts must not present a competing canonical resource. Names and schemas should make authority unambiguous.

A domain decides whether canonical history is sufficient for its obligations or whether it must own an immutable snapshot of external inputs. Snapshot when preserving what the domain actually observed or relied upon materially determines its historical decisions or obligations. Such a snapshot is authoritative for the local historical fact, not for the external concept.

## 3. Keep domains distinct

**Invariant.** Domains have non-overlapping authoritative responsibilities and integrate as independent products through strict contracts. Domains may discuss the same real-world subject, but must not compete as authority for the same concept or fact. Organizational proximity does not justify internal access, shared implementation representations, direct storage access, or informal coupling. Deliberately shared public contract schemas remain owned contract artifacts rather than shared domain internals.

Unclaimed or multiply claimed responsibility triggers boundary investigation. AI may recommend a resolution but cannot settle organizational accountability implicitly through implementation.

## 4. Expose semantics, not storage

**Strong default.** Contracts expose stable domain concepts and capabilities as completely as the domain's public responsibilities require. “Open” means available through governed integration, not universally visible or accessible. Least privilege independently constrains contract discovery and use.

Contracts do not expose internal state, source structure, or stored fields merely because a consumer requests them. Contracts are nearly immutable. Genuine evolution is provider-owned, deliberate, compatible or versioned, and justified by the provider's domain purpose. Requirement origin is irrelevant.

## 5. Avoid exceptional paths

**Strong default.** A canonical process may branch. Every branch must represent a well-defined semantic condition with explicit ownership, entry criteria, behavior, and terminal or transition disposition. Branches must not be ad hoc overlays for cases that belong to an existing path.

Resist bypass flags, customer-specific forks, duplicated processing, and reintegration used as band-aid solutions. A requested special case triggers holistic review of the process and requirements before implementation.

Rare behavior is not automatically exceptional. Manual review, pending external evidence, and other specialized flows may be first-class process states when their conditions cannot be reconciled with another branch.

Branch dispositions should be exhaustive, but do not use a generic `Unknown` bucket to hide undefined behavior. A valid unknown or unresolved business state has explicit semantics and handling. An unmodeled condition must be deliberately rejected, quarantined, or surfaced as an invariant failure according to its boundary; it must not silently continue.

Differing policy is not necessarily an exceptional path. Represent known variations through bounded domain concepts and one consistent evaluation mechanism. Do not disguise arbitrary branching as configuration.

## 6. Design for clean evolution, not unknown behavior

**Strong default.** Model current and credibly anticipated needs accurately. An anticipated requirement that materially influences present design must have visible provenance and confidence; “future needs” is not sufficient rationale by itself. Speculative needs may influence boundaries and avoid irreversible assumptions, but must not create unused public concepts solely for hypothetical future use.

Flexibility means straightforward additive evolution or migration, not advance support for arbitrary behavior.

## 7. Preserve long-term integrity

**Strong default.** Do not choose a locally cheap solution known to violate boundaries or require near-term replacement. Evaluate lifecycle cost, known requirements, migration, and transferred cost.

If business reality mandates an interim compromise, retain the correct target design, migration path, ownership, and timeline. Boundary violations remain defects even when externally authorized.

## 8. Optimize implementation for comprehension

**Strong default.** Names, variables, function boundaries, and control flow should communicate behavior without slow line-by-line simulation. Minimize total cognitive load across density, indirection, navigation, and retained mental state.

Optimize comprehension for a capable developer who understands the language and relevant domain concepts but is new to that area of the codebase. Do not depend on undocumented local familiarity. Existing maintainers should still find the implementation direct.

Class and function responsibilities are semantic, not line-count rules. Keep a substantial cohesive operation together when extraction would increase navigation burden.

## 9. Prefer explicit, cohesive effects

**Strong default.** Prefer pure calculations where they improve reasoning and testability. Necessary side effects should be explicit, cohesive, and clearly owned. Do not fragment a visible transaction merely to maximize nominal purity.

## 10. Abstract shared concepts, not matching text

**Strong default.** Duplication is a signal to investigate, not proof of a shared abstraction. Prefer temporary duplication until shared semantics, ownership, and a reason to co-evolve are demonstrated.

## 11. Prefer clarity over speculative performance

**Strong default.** Complexity for performance requires a demonstrated requirement, representative baseline, and measured benefit. Preserve the rationale and reassess it when premises change.

Contain optimization complexity conceptually, but do not create misleading abstractions or competing paths merely to hide it. A localized inline optimization with a concise explanation may be clearer than constructs such as `FastTransfer` or a single-use `CartOptimizer`. If optimization does not change observable guarantees or behavior, keep it entirely internal to the canonical operation. Expose a distinct API only when it has genuinely different semantics; choose inline structure, private extraction, or encapsulation according to total cognitive load. Protect the optimization with correctness evidence and a performance regression threshold where feasible.

## 12. Keep comments valuable and scarce

**Strong default.** Prefer names, types, structure, and tests when code can express the information. Comments preserve non-obvious rationale, external constraints, provenance, or evidence—not a walkthrough of the implementation. Remove stale narrative.

## 13. Model errors by semantics

**Strong default.** Distinguish expected negative outcomes from system failures. A valid `404`, rejected command, or failed business precondition may be contract behavior rather than an application failure. Still observe abnormal rates when they can reveal client, deployment, abuse, or product problems.

Do not use generic `Unknown` or catch-all error handling to conceal unmodeled conditions. Every failure has an intentional owner and terminal disposition.

## 14. Make failures observable and actionable

**Strong default.** Material failures produce evidence at the boundary that owns them. Prefer structured logs plus deliberately defined metrics/traces where warranted; do not rely blindly on counting logs or duplicate logging at every layer. Protect sensitive data and control cardinality.

Failures requiring manual action remain durably visible until acknowledged or resolved and identify the responsible role, actionable context, expected response, and escalation path.

## 15. Retry only with defined repeat semantics

**Invariant.** Automatic retry is permitted only when repeated execution has explicitly understood and acceptable effects. Establish safety through natural idempotency, deduplication, idempotency keys, authoritative outcome reconciliation, or another concrete guarantee. Otherwise stop for controlled resolution.

Retry policy classifies retryable failures and defines bounded attempts/deadline, cancellation, amplification protection, and a terminal disposition. Use progressive backoff and jitter when appropriate to the failure and dependency; do not impose them mechanically on cases such as local optimistic-concurrency retries.

## 16. Preserve state and event integrity

**Invariant.** State changes and the facts/events they are required to produce must not diverge. Use a transactional outbox or an equivalent atomic publication mechanism when state and event persistence cross infrastructure boundaries. Consumers must still provide idempotent processing or durable deduplication/checkpointing, replay or recovery, and explicit terminal handling; producer atomicity does not prove consumption.

## 17. Minimize data and authority

**Invariant.** Collect, retain, replicate, log, and expose only data with a defined purpose. Apply minimization across production storage, analytics, logs, test fixtures, derived data, backups, retention, and deletion. Business requirements may justify collection, but convenience alone must not make it accidental.

**Strong default.** Grant no broader or longer-lived authority than the use case requires. Authorization should follow meaningful capabilities and risk; avoid both service-wide overreach and field-level complexity without demonstrated need.

Prefer scoped, attributable, expiring or revocable credentials. OAuth is one option, not a universal mandate; workload identity, mTLS, signed capabilities, managed API keys, or other mechanisms may satisfy the required properties.

## 18. Calibrate security to an explicit threat model

**Invariant.** Evaluate security against the system's actual scope, threats, data, and obligations—not against a maximally elaborate reference architecture. A managed API key may be proportionate for a narrow service integration even when claims-based delegation would provide stronger granularity.

Do not trade away an established security requirement silently. A material deviation requires measured operational rationale where applicable, explicit residual risk, compensating controls, and accountable acceptance appropriate to the environment. In a personal profile the developer may hold that authority; professional policy may assign it elsewhere. AI may recommend the trade-off but does not invent authority or roadmap priority.

## 19. Make process earn its cost

**Invariant for workflow design.** Process exists to improve reliability, accuracy, completeness, and visibility. Every mandatory control must prevent a meaningful failure or enable a real consumer, have no simpler substitute, and justify its total cost.

Calibrate controls to evidenced risk—not stakeholder discomfort, unfamiliarity, or generalized distrust. A control proposal should identify the hazard, consequence, relevant likelihood evidence, reversibility, safety property created, and operational cost. Avoid false numerical precision when evidence is qualitative.

Every control introduced solely for calibration must state the evidence that would trigger reconsideration. Relaxation may still require explicit approval, but temporary distrust must not become permanent process by default.

Tooling must both enforce and facilitate important process. Normal safe work should follow the easiest path. Deliberate friction is valid when it directly creates a safety property proportionate to consequence, irreversibility, or uncertainty—for example independent authority for a destructive action. Incidental friction and controls that incentivize bypass are defects.
