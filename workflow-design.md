# AI-Native Personal Development Workflow

## Purpose

Redesign the personal software development lifecycle around AI, using pi as the initial harness, without assuming that conventional agent workflows are correct.

## Working agreement

- Treat the workflow, agent/skill boundaries, problem decomposition, interface, prompts, practices, and tooling as open design questions.
- Begin from principles and failure modes rather than from fashionable tools or agent patterns.
- Surface only a small number of threads at once.
- Ask at most one question requiring an answer at a time.
- Challenge assumptions collaboratively; distinguish preferences, hypotheses, decisions, and evidence.
- Do not merely record answers. Respond with an explicit assessment of what is sound, what is uncertain or risky, and what the answer implies for the workflow.
- Record conclusions and unresolved questions as the discussion progresses.
- Do not encode a principle merely as prose if it can be enforced or verified mechanically.

## Stated objectives

- Produce recommendations for system prompts, skills, practices, tooling, and harness UI.
- Make AI output trustworthy and outcomes satisfying according to the user's non-negotiable principles.
- Reconsider the entire personal SDLC rather than optimizing only code generation.

## Method

We will build the design in this order unless evidence suggests otherwise:

1. Elicit non-negotiable principles and their observable failure modes.
2. Turn principles into operational rules, checks, and authority boundaries.
3. Map the actual development lifecycle and identify where AI should assist, act, verify, or abstain.
4. Define context and artifact strategy.
5. Define agent, skill, prompt, tool, and interface architecture.
6. Define evaluation criteria and expected improvements for the candidate workflow.
7. Only then select representative work, trial the workflow, and revise it from evidence.

For each principle, record:

- **Statement** — the principle itself.
- **Classification** — hard invariant, default heuristic, preference, or hypothesis.
- **Rationale** — why it matters.
- **Failure signature** — observable evidence that it was violated.
- **Enforcement** — prevention, permission boundary, automated check, independent review, or human judgment.
- **Trade-off** — costs and cases where the principle conflicts with another goal.
- **Adversarial case** — a realistic scenario in which literal application may worsen the design.
- **Conflict precedence** — what wins when this principle conflicts with another.

Principles must undergo an adversarial pass before being encoded in prompts or tooling. Agreement during elicitation is not acceptance as a universal rule.

## Principles

### P1 — Simple, consistent, and strict systems

- **Statement:** Implementations and designs must be simple, consistent, and strict. A complex workflow indicates that a domain or process boundary has been violated or incorrectly defined, rather than that complexity is inherently necessary.
- **Classification:** Foundational principle under adversarial review; not yet ready for literal prompt/tool enforcement.
- **Rationale:** Correct boundaries should contain domain concepts and make valid processes direct; accidental complexity is evidence of a modeling failure rather than something to manage with additional procedure.
- **Adversarial review — distributed transfer:** A proposed cross-domain transfer saga appeared to require partial-failure orchestration. The counter-design places transfer and account invariants in one account domain/transactional boundary, emits committed transfer events through a transactional outbox, and lets ledger consumers recover independently through replay or authoritative account state. This supports P1: complexity was reduced by colocating the invariant and making downstream processing asynchronous.
- **Unresolved assumptions in that counter-design:** It assumes the affected accounts can share one authoritative transactional boundary; that the ledger is a downstream projection rather than the authoritative financial history; and that replay/current-state recovery satisfies audit requirements. Cross-institution transfers or independently owned account partitions may invalidate those assumptions and provide a stronger adversarial case.
- **Adversarial review — external accounts:** When both account sources are third parties, the integration cannot truthfully guarantee more than those sources report. An internal account domain can own the normalized/reconciled view, preserve external provenance, infer semantic transfer events from corresponding activity, and represent incomplete evidence as pending. A ledger may remain a projection; if strict real-time transactional identity with account state is actually required, ledger behavior belongs inside the account boundary.
- **Finding:** Some apparent workflow complexity comes from pretending an integration owns certainty or consistency that only external sources can provide. Correct modeling makes uncertainty an explicit state instead of adding orchestration that cannot resolve it.
- **Remaining adversarial case:** Observation and reconciliation are simpler than responsibility for initiating a cross-institution transfer. A system that must issue commands to independent institutions may still require durable intermediate state, retries, idempotency, timeout policy, and investigation paths.
- **Ownership refinement:** The integration may own its request, protocol, and observation state—for example, that it sent a debit request, received a particular response, or has not yet observed a credit. It does not own the external transfer fact and must not present locally named states such as `credit-pending` as external reality unless that state is reported by the authoritative external source. State names should distinguish commands, observations, inferences, and authoritative facts.
- **Complexity definition refinement:** State/transition count does not itself make a workflow complex. A workflow may represent many legitimate conditions and remain simple when ownership, provenance, semantics, and transition rules are explicit and consistent. Complexity is indicated more strongly by irregular branching, exceptions, inconsistent behavior, hidden authority, and concepts that do not fit the boundary.
- **Control distinction:** When the system fully controls the workflow, a large state space should trigger a challenge to the business process and requirements. When states reflect external realities outside the system's control, representing them honestly is not an implementation failure.
- **Adversarial-review result:** The transfer examples do not disprove P1 after this refinement. They do disprove a naive interpretation equating simplicity with few steps or states. P1 should govern conceptual regularity and boundary integrity, not raw structural size.
- **Likely implications:**
  - Do not automate a convoluted workflow before challenging its domain boundaries.
  - Prefer one explicit, canonical path over flexible collections of exceptions.
  - Treat special cases, branching procedures, duplicated concepts, and coordination overhead as design signals.
  - AI should expose and challenge complexity, not conceal it behind orchestration.
  - Agent specialization and multi-agent handoffs are suspect unless they simplify the user's conceptual model.
- **Failure signatures:**
  - Two domains claim authority over the same datum.
  - A datum has no explicitly accountable owner.
  - One domain writes another domain's authoritative state or depends on its internal representation.
  - Cross-domain behavior relies on informal organizational affordances rather than a published contract.
  - Domain scopes or responsibilities overlap.
  - A domain cannot preserve its own consistency and integrity without coordinated internal knowledge of another domain.
  - An integration treats a local copy, cache, or enrichment as authoritative for the source datum.
- **Enforcement candidates:** Maintain an ownership map for authoritative data; require contract-only integration; prohibit direct cross-domain storage access; test contracts independently; identify source versus copied versus locally enriched fields in schemas; review every cross-domain transaction as a likely boundary problem.
- **Trade-off or challenge:** The principle risks becoming circular unless “simple” and a boundary violation can be recognized independently of the conclusion that a workflow feels complex. Explicit ownership, non-overlap, and contract independence provide initial observable tests. Derived data and contract evolution will still require precise ownership rules.

### P2 — Exclusive domain authority

- **Statement:** Every datum entering the system is owned authoritatively by exactly one domain. That domain is its sole source of truth. Other domains may retain copies or caches and enrich them with data they own, but may not become authoritative for the source data.
- **Rationale:** Singular authority prevents conflicting truth, hidden coupling, and ambiguous responsibility under scale and failure.
- **Failure signatures:** Multiple writers or authorities; unclear provenance; downstream systems publishing copied source fields as their own truth; reconciliation used as a routine substitute for ownership.
- **Enforcement candidates:** Machine-readable ownership/provenance metadata, write authorization boundaries, schema checks, architecture tests, and explicit cache-copy semantics.

### P3 — Domains integrate as independent products

- **Statement:** Domains have distinct, non-overlapping scopes and responsibilities and interact only through strict contracts. Internally developed domains should be treated as third-party systems when integrating.
- **Rationale:** Organizational proximity must not justify coupling that would be unacceptable across an external integration boundary. Each domain owes users reliable features while protecting its own consistency and product integrity.
- **Failure signatures:** Direct database access, shared implementation models, undocumented behavior dependencies, exception paths based on team proximity, lockstep deployments, or changes requiring coordinated knowledge of internals.
- **Enforcement candidates:** Consumer/provider contract tests, public API boundaries, independent release compatibility, least-privilege access, and explicit service-level behavior.

### P4 — Contract sovereignty and near-immutability

- **Statement:** A domain defines its outgoing contract from its own responsibilities and requirements. Consumers may depend on that contract but should not design their solutions around compelling the provider to alter it. Contracts are nearly immutable; genuine evolution is deliberate and generally versioned.
- **Rationale:** A quick provider-side change can transfer consumer concerns across a boundary, weaken ownership, and make the provider's design an accumulation of downstream conveniences.
- **Failure signatures:** “Small” fields or behaviors added solely for one consumer; provider schemas mirroring consumer workflows; breaking changes treated casually; consumer delivery coupled to provider modification; contracts becoming unions of special requests.
- **Enforcement candidates:** Provider-owned contract governance, explicit semantic/versioning policy, compatibility tests, deprecation windows, and architectural justification tied to the provider's domain requirements.
- **Contract completeness:** Contracts expose stable domain semantics, not authoritative storage. A domain should express its public concepts and capabilities as completely and openly as its purpose permits, without guessing which subsets consumers currently need. This does not mean exposing every stored or authoritative field.
- **Non-public information:** Data remains private when it is an implementation detail used only for internal state, or when the domain's contract intentionally abstracts over that representation. Consumer demand does not convert internal representation into a public domain concept.
- **Missing-information investigation:** When a consumer requests private data, investigate the underlying requirement. The correct response may be a missing provider capability or public concept that gives semantically equivalent value without exposing the requested representation.
- **Dependency rule:** Any contract change that creates a dependency between the provider's consumers and the provider's own sources or internal representation is highly suspect; it can make implementation details transitively public and weaken the abstraction boundary.
- **Origin neutrality:** Whether a requirement originated in the provider, a consumer, or another upstream capability is irrelevant. Evaluate it solely against the provider's purpose, concepts, and responsibilities.
- **Capability-request governance:**
  1. A consumer may submit a feature request but may neither demand functionality nor prescribe a contract change.
  2. The provider investigates the request against its own domain definition, including whether prior modeling omitted a capability or new upstream capabilities reasonably enable its domain to expand.
  3. The provider architect decides whether the responsibility belongs within the provider's purview, considering all conceptual customers rather than optimizing for the requesting consumer—even when it is currently the only consumer.
  4. Architects of adjacent domains affirm the proposed responsibility boundary so ownership remains mutually understood and non-overlapping.
  5. If the provider declines the responsibility, the consumer decides whether to own and provide that functionality itself, without compromising the provider boundary.
- **Adversarial-review result:** P4 survives consumer-originated requirements after refinement. Near-immutability protects stable semantics and abstractions, not omission of legitimate domain capabilities or freezing a contract around its first consumers.
- **Boundary-dispute governance:**
  1. Begin with a presumption of reasonable, cooperative architects optimizing for the business service as a whole rather than local domain advantage.
  2. If several domains claim ownership or none accepts it, jointly reconsider the design rather than forcing an arbitrary assignment.
  3. Valid resolutions include revising boundaries, selecting one authoritative domain, or defining a new domain when the responsibility is genuinely distinct.
  4. A Technology Manager, CTO, or equivalent accountable technical leader has final overruling authority when architects cannot cooperate or reach a decision.
- **AI authority boundary:** AI may strongly recommend a boundary decision and provide analysis, but it does not resolve organizational disagreement. Humans are unlikely to treat it as legitimate overruling authority—particularly when its recommendation opposes an architect's position. The important control is therefore not to suppress recommendations, but to prevent implementation from silently converting a recommendation into an accepted boundary.

### P5 — No exceptional paths

- **Statement:** A process should have a canonical mechanism that applies uniformly. Requirements that isolate a subset of traffic, fork it through specialized behavior, and later reintegrate it should be strongly resisted.
- **Classification:** Strong default under adversarial review, not a prohibition on differing declarative policy.
- **Rationale:** Exceptions make the process definition dishonest: the stated process no longer describes the actual system. They multiply paths, interactions, test states, and operational failure modes.
- **Required response to an exception:** Reassess the process and requirements holistically. Either the current process is insufficient or the requirements now describe a different/generalized process; do not bolt a special path onto the existing flow.
- **Failure signatures:** Type/customer/region-specific branches in a general pipeline; bypass flags; temporary paths that become permanent; duplicated processing followed by reconciliation; tests organized primarily around exceptions; reintegration logic.
- **Enforcement candidates:** Architecture checks on conditional routing, explicit exception inventory with a default presumption of redesign, uniform pipeline contracts, and review that requires a generalized process model rather than a local patch.
- **Adversarial review — jurisdictional rules:** Externally imposed policy differences do not require exceptional execution paths when represented as rules evaluated by one canonical mechanism. Simplicity depends on correctly identifying the resources and conditions over which policy operates, with enough expressiveness to represent all known scenarios.
- **Domain-model implication:** A rules domain owns a model shaped for policy evaluation. Its resources need not mirror models elsewhere; distinctions such as worker, employer, and employee may legitimately collapse into a `person` concept if domain investigation supports that representation. Translation at the boundary is preferable to contaminating the rules model with unrelated domain structures.
- **Temporal implication:** Rules are time-dependent and must be versioned/effective-dated. Persistence constraints must not apply today's rule schema retroactively to historical data that was valid under earlier rules.
- **Rules-engine constraint:** Expressiveness should match known domain rules, not hypothetical possibility. If the domain currently permits only quarterly or yearly periods, model those concepts rather than arbitrary date ranges. Future change may legitimately require code or schema evolution.
- **Extensibility requirement:** Optimize the model for accurate representation of current needs and straightforward additive extension or migration, not for zero-change accommodation of unknown requirements. Flexibility means clean additive evolution, not advance support for unknown behaviors.
- **DSL threshold:** A domain-specific language is acceptable when investigation demonstrates genuinely broad rule composition needs. Apparent demand for near-infinite flexibility should first trigger review of the underlying business processes; redundant or inconsistent processes often create the false requirement.
- **Adversarial-review result:** P5 survives the jurisdiction case when policy variation is represented by a bounded domain model and one consistent evaluation mechanism. Moving conditionals into data without semantic constraints would not satisfy the principle.

### P6 — Process must earn its cost

- **Statement:** Process exists to make decisions and work reliable, accurate, complete, and visible. Every process imposes a velocity cost, so documentation or organizational ceremony must not be mandated reflexively.
- **Rationale:** Controls can improve system outcomes while still reducing local execution speed. The workflow must justify each control against the failure it prevents or the coordination it enables.
- **Failure signatures:** Artifacts with no active consumer; duplicate recording; approvals that do not alter decisions; mandatory steps applied without regard to risk; process growth without removal or simplification.
- **Enforcement candidates:** Give every artifact an explicit purpose and consumer; automate evidence capture; periodically remove controls that do not detect or prevent meaningful failures; distinguish high-cost irreversible decisions from routine work.

### P7 — Tooling must enforce and facilitate the process

- **Statement:** Important process cannot depend on memory or goodwill under pressure; tooling must enforce it. The same tooling must make the correct path easy, because obstructive controls incentivize bypass and can be worse than having no process.
- **Rationale:** Pressure exposes optional controls, while friction creates shadow workflows. Reliable governance requires a canonical path that is both difficult to violate and efficient to follow.
- **Failure signatures:** Checklist-only invariants; repeated manual transcription; controls routinely bypassed during incidents; users working outside the system; approval bottlenecks; “temporary” override paths; tooling that records compliance without helping complete the work.
- **Enforcement candidates:** Capture evidence as a by-product of work; derive artifacts from authoritative sources; provide immediate actionable feedback; minimize separate approval steps; make exceptional bypasses visible and costly without making normal work costly.

### P8 — Do not optimize into a known local minimum

- **Statement:** Immediate implementation simplicity or speed must not be evaluated in isolation. A locally cheap solution is unacceptable when it violates domain boundaries or predictably creates rework and complexity for known forthcoming requirements.
- **Rationale:** Short-term delivery metrics can externalize cost into future redesign, migration, operational complexity, and boundary erosion. Long-term stability and conceptual integrity are part of present implementation cost.
- **Required planning horizon:** Known near-future requirements must inform the design, without generalizing speculatively for merely hypothetical possibilities.
- **Maturity-sensitive evidence:** Greenfield products with one known case and no concrete future context may rationally implement only the current model. Mature products should also consider their history, established industry patterns, logical extensions of existing capabilities, and leadership's actual intent.
- **Conservative optionality:** Speculative needs may influence present boundaries but must not create unused public concepts solely for hypothetical future use. Do not build speculative features merely because common variants exist. Prefer boundaries and representations that do not unnecessarily foreclose plausible evolution. If two designs serve current requirements comparably and one trivially facilitates credible future needs, that flexibility is evidence in its favor.
- **Discovery obligation:** Ask product leadership what anticipated change means before guessing. Even uncommitted plans provide design evidence, though they do not become accepted requirements automatically.
- **Failure signatures:** Choosing an approach already known to require replacement; describing boundary violations as temporary without a target design; optimizing a team milestone by transferring cost to another domain or future work; repeated migrations caused by intentionally ignored requirements; encoding speculative concepts that current or credible requirements do not support.
- **Business exception:** Business constraints may force an interim implementation. In that case the correct target design, migration path, ownership, and expected timeline must be explicit rather than treating the interim state as complete.
- **Enforcement candidates:** Compare options on lifecycle cost; include known requirement horizon in design review; represent interim architecture as unresolved work; track migration completion rather than only initial delivery.

### P9 — Boundary integrity is a hard invariant with external override

- **Statement:** Exclusive data ownership and contract integrity should be treated as absolute constraints during normal design and implementation. “Temporary” boundary violations are presumed permanent because temporary code reliably outlives its stated purpose.
- **Rationale:** Allowing routine planned exceptions turns an invariant into a preference and creates exactly the exceptional paths and accumulated complexity prohibited by earlier principles.
- **Exceptional reality:** An accountable authority may determine that no feasible compliant option exists and require a violation despite the architectural objection. This is an externally authorized exception, not an architectural endorsement or a normal design option.
- **Implication for AI:** AI should not trade boundary integrity for speed on its own authority. It should exhaust compliant alternatives, clearly identify the violation and consequences, and distinguish a mandated exception from a recommended design.
- **Provisional enforcement candidate:** Block violating implementation by default; permit only an explicit, attributable override outside the implementing agent's authority, with target design, remediation ownership, and timeline captured as part of the override. This mechanism is plausible but not yet accepted; it must satisfy P6 and P7 by preventing meaningful failures without creating an obstructive approval system.

### P10 — Local implementation simplicity

- **Statement:** Simplicity, consistency, and strict boundaries apply recursively at class and function level, not only between enterprise domains. Implementation complexity indicates that responsibilities or boundaries are likely wrong.
- **Rationale:** An implementation should expose a clear conceptual model. Splitting or composing responsibilities correctly should make the normal execution flow understandable without reconstructing many interacting concepts.
- **Failure signatures:** Functions or classes with multiple reasons to change; flows requiring many concepts to understand; large explanatory comments needed to decode behavior; excessive indirection; local exceptions; an implementation whose control flow cannot be understood from its names and structure.
- **Comments:** Detailed prose should not compensate for unclear code. Comments may still preserve rationale, constraints, provenance, or non-obvious external facts that code cannot express.
- **AI implication:** An implementing agent must not treat successful compilation or tests as sufficient. It should challenge its own responsibility boundaries and reduce the number of concepts required to understand a flow.
- **Enforcement candidates:** Narrow responsibility review, complexity and dependency checks used as signals rather than arbitrary score targets, naming review, and explanation-based review of the conceptual flow.

### P11 — Clarity over unproven performance

- **Statement:** Code clarity nearly always takes precedence over execution-performance optimization. Complexity introduced for performance requires evidence that the gain is necessary and justified.
- **Rationale:** Clarity has continuous maintenance and correctness value, while speculative optimization imposes certain complexity for uncertain benefit.
- **Permitted exception:** Performance-sensitive implementations may be more complex after the relevant requirement and bottleneck have been demonstrated and the trade-off measured.
- **Failure signatures:** Optimization without a benchmark or requirement; complicated data structures or concurrency justified hypothetically; performance claims without representative measurement; retaining complexity after its performance premise changes.
- **Enforcement candidates:** Require a stated performance requirement, representative benchmark, measured baseline, measured improvement, and preserved rationale for any clarity trade-off.

### P12 — Conceptual cohesion over mechanical metrics

- **Statement:** A class is cohesive when its behavior is obviously associated with the concept it names, much as a domain is cohesive when its responsibilities belong to its stated scope. Size alone does not establish incorrectness; a function such as `update()` may legitimately perform substantial work when that work forms one coherent flow.
- **Rationale:** Responsibility is semantic, not a line-count threshold. Mechanical limits can encourage fragmented methods and indirection without improving the model.
- **Failure signatures:** Behavior that is surprising for the named concept; difficulty retaining one's position in the overall flow; repeated back-and-forth between components; control flow fragmented across boundaries; names too broad to predict responsibility.
- **Functional preference:** Prefer purity for domain calculations and transformations where it improves reasoning and testability. Side effects are necessary at system boundaries and should be explicit, cohesive, and owned—not fragmented merely to maximize a purity metric.
- **Effectful orchestration:** One clearly named application operation may legitimately load state, validate a command, modify an aggregate, persist transactionally, append an outbox event, and return the committed result. Keeping that transaction boundary visible can be simpler than wrapping every effect separately.
- **Failure signatures:** Hidden or surprising effects; effects mixed into otherwise reusable calculations; unclear transaction ownership; effect fragmentation that forces readers to reconstruct one operation across many wrappers.
- **Enforcement candidates:** Concept/responsibility explanation, effect inventory, dependency-direction review, explicit transaction-boundary review, and a readability walkthrough focused on cognitive continuity rather than arbitrary method size or purity percentage.

### P13 — Abstract shared concepts, not coincidental code

- **Statement:** Repeated logic is a signal to consider extraction, not proof that a common abstraction exists. Matching implementations in unrelated execution contexts may represent different concepts and should not be coupled merely to remove duplication.
- **Rationale:** Mechanical deduplication can merge responsibilities that evolve for different reasons, creating a false shared boundary and future conditional behavior.
- **Failure signatures:** Shared helpers named after implementation mechanics rather than a domain concept; unrelated callers forcing options into a common function; a shared function changing for distinct business reasons; abstraction justified only by textual similarity.
- **Default decision:** Prefer temporary duplication over a premature shared abstraction. Extract only after a genuinely shared concept and reason to co-evolve are demonstrated.
- **AI implication:** AI must not apply DRY mechanically. It should establish shared semantics, ownership, and expected co-evolution before extracting common code.

### P14 — Optimize code for direct human comprehension

- **Statement:** Working code is unacceptable when understanding it requires slow line-by-line simulation. Names, intermediate variables, function boundaries, and control flow should communicate the operation directly.
- **Rationale:** Reviewability and maintainability depend on recovering intent quickly and accurately. Code can be technically uncomplicated yet cognitively awkward because its presentation obscures the conceptual flow.
- **Intermediate variables:** A value need not be independently important to deserve a name. Naming a sub-calculation may reduce algorithm density and make the surrounding flow legible. The test is whether the variable lowers cognitive load, not whether it models a durable domain concept.
- **Extraction and locality:** Extracting a block into a function can clarify that it is a separate operation, but extraction also adds navigation and context-switching cost. Keep detail local when moving elsewhere would impose more mental burden than the abstraction removes.
- **Section comments:** A short header comment may be preferable when a local block needs orientation but does not warrant a separate function. This does not justify detailed narrative comments.
- **Failure signatures:** Vague or mechanical variable names; dense expressions that conceal sub-calculations; intermediate variables that fragment rather than clarify an operation; functions split at arbitrary implementation steps; excessive navigation; reviewers needing to manually simulate each statement to recover intent.
- **AI implication:** Generation should be followed by a comprehension-oriented pass, not merely formatting or linting. The agent should assess the combined cost of density, indirection, navigation, and retained mental state rather than blindly extracting or inlining code.

### P15 — Comments contain only valuable extra-code context

- **Statement:** Keep comments minimal. Use them when important context cannot reasonably be derived from the code; prefer refactoring when code can express the information itself.
- **Rationale:** Detailed comments can compensate for poor structure, duplicate logic, and become stale or actively misleading after implementation changes.
- **Appropriate content:** Non-obvious rationale, externally imposed constraints, measured performance justification, provenance, or warnings that cannot be encoded structurally.
- **Failure signatures:** Comments paraphrasing statements; long walkthroughs of control flow; comments containing behavior no longer present; explanations that disappear after better naming or extraction; commented narrative used instead of coherent code.
- **Enforcement candidates:** Review comments against current behavior; require a reason why the information cannot live in names, types, structure, or tests; remove stale narrative during related changes.

## Design hypotheses

### H1 — Apply domain discipline recursively to the SDLC

This is promising but not yet accepted as a principle. A trial interpretation would assign every durable SDLC artifact exactly one authoritative owner/capability and require other capabilities to consume it through explicit contracts.

Possible examples:

- Product intent owns requirements; implementation may trace to them but may not silently redefine them.
- Architecture owns domain boundaries and decisions; code manifests those decisions but is not the only authoritative record of intent.
- Source control owns implementation state.
- Verification owns evidence about observed behavior; an implementing agent cannot declare its own work verified without producing evidence accepted through the verification contract.
- AI agents are usually actors operating within authority boundaries, not sources of truth themselves.

Potential benefits are provenance, reduced role confusion, replaceable tools/agents, and prevention of silent requirement or architecture drift. Potential limitations are excess ceremony, fragmented context, slow contract evolution, and artificial separation of activities that need tight feedback. The hypothesis should be tested on real work before adoption.

## Portability requirement

The core workflow must remain harness- and model-agnostic so it can transfer between personal pi usage and a professional environment likely using Claude Code. Separate:

- **Portable core:** engineering constitution, workflow semantics, work-contract schema, review criteria, verification policy, skills written to the Agent Skills standard where practical, and plain-text/project-owned artifacts.
- **Harness adapters:** pi extensions/TUI/commands and Claude Code hooks/commands/settings that implement the same semantics.
- **Environment policy:** organization-specific security, models, tools, paths, and authority rules that should not leak between environments.

Do not make workflow correctness depend on a pi-only UI feature. Pi may provide the richer reference implementation, while other harnesses degrade to prompts, skills, scripts, and CI checks.

## Requirements and work intake

Requirement sources vary by context:

- **Personal projects:** Intent is often ad hoc and emerges from the user's thoughts while progressing. Priority includes expected value and personal interest. Issue trackers are optional.
- **Professional projects:** Tickets are the common entry point, distilled from documentation and prior discovery.

The workflow should normalize these sources into a task-level statement of intent without forcing every source into an issue tracker. The original source retains authority; AI-generated summaries must preserve provenance and mark ambiguity rather than silently strengthening informal ideas into requirements.

A ticket is authoritative evidence of a request, not automatically of the correct solution. Investigation must separate desired business outcome, proposed implementation, mandatory constraints, and unverified assumptions. AI is expected to challenge prescribed solutions that conflict with domain boundaries or project principles while preserving the legitimate outcome. This scrutiny is especially important for tickets originating outside the implementing team, whose authors may lack implementation and domain context; origin alone does not invalidate the proposal.

Treat a prescribed approach as settled only when decision provenance is corroborated. Evidence may include a ticket attribution such as “decided by X and Y” when at least one named person has relevant team authority, preferably cross-referenced to an architectural record, documentation, or meeting notes. Validate that the evidence applies to the current scope and has not been superseded. If evidence is absent or ambiguous, ask the user, who may authorize the constraint or facilitate confirmation. A bare assertion in a ticket is weaker than a traceable decision and should not silently suppress investigation.

Do not require rationale ceremonially for every authorized constraint. Require it when the constraint materially diverges from an established project pattern or when investigation identifies a clearly more reasonable alternative. Example: a new Kafka integration in a solution standardized on BullMQ needs explanation even if Kafka was authorized. The AI must support its challenge with repository evidence and trade-off analysis rather than personal preference.

A consequential deviation always needs at least a minimal rationale category (capability/guarantee, organizational standard, legal/security, external compatibility, migration, or explicit business mandate); confidential details may remain private. If the original rationale is forgotten or unavailable, do not preserve the decision through inertia. Re-evaluate it because the system context and assumptions under which it was made may no longer apply.

Ad hoc evolution creates a scope risk: new ideas discovered during implementation should be distinguished from clarification of the accepted slice. The work contract can evolve, but material intent changes require visible reassessment rather than being absorbed into implementation.

### Lightweight personal backlog

A project-local backlog may capture deferred ideas and let AI suggest previously discussed concepts during later planning. To avoid turning model speculation into requirements:

- Preserve provenance: user idea, discovered need, reviewer finding, or AI suggestion.
- Keep AI suggestions clearly distinct from accepted work.
- Record brief rationale, related concepts, dependencies, and why the idea was deferred.
- Deduplicate and allow stale ideas to expire/archive rather than accumulating an endless list.
- Promotion into an active work contract requires explicit user choice.
- Suggestions should be based on current context and prior discussion, not generic feature ideation.
- Surface suggestions automatically during task selection and planning. Do not interrupt active implementation unless a backlog item is directly relevant to a newly discovered conflict.

## Durable decision record

Use a compact standard for consequential technical decisions:

- **Context** — the problem and relevant environment.
- **Decision** — what was selected.
- **Rationale** — the property or requirement driving the choice.
- **Assumptions** — premises on which the decision depends.
- **Consequences** — meaningful costs, constraints, and benefits.
- **Re-evaluation triggers** — conditions that make the decision stale or reopen it.

Keep records proportional; this is not a requirement to create an artifact for routine implementation choices. Missing rationale for an inherited consequential decision triggers re-evaluation rather than automatic preservation.

## Candidate interaction model

This is a concrete hypothesis for evaluation, not yet an accepted workflow.

1. **Intent:** The user states the desired outcome in ordinary project terms rather than selecting an agent pipeline.
2. **Investigation:** AI reads the repository, identifies affected concepts, authoritative data, contracts, existing patterns, tests, and relevant recorded decisions. This is largely automatic.
3. **Change assessment:** AI presents a compact work contract containing its understanding, proposed scope, important design implications, uncertainties, and verification plan. It classifies the change provisionally; the classification is visible and challengeable. The work contract is durable outside model/session context and portable across harnesses; session state may cache it but is not authoritative.
   - **Routine:** Create a visible micro-contract containing a one-sentence outcome, expected conceptual scope, verification, and confirmation that no policy exceptions were found. Accept automatically and proceed.
   - **Substantive:** Produce the full investigation-backed contract and require initial approval during supervised mode.
   - **Escalation:** If routine investigation discovers substantive scope, uncertainty, or changed trade-offs, upgrade the contract and pause before implementation.
4. **Decision point:** Routine work may proceed under a pre-agreed policy. Consequential work pauses only for the unresolved human decision—such as requirements, domain ownership, public contract change, speculative abstraction, or an invariant override.
5. **Implementation:** AI makes the smallest coherent change consistent with the accepted intent. It performs a comprehension pass in addition to formatting and compilation.
6. **Verification:** Deterministic tools run automatically. AI reports evidence separately from its interpretation and cannot declare success when required checks are absent or failing.
7. **Review:** The interface summarizes behavior changed, design decisions, authoritative artifacts affected, verification evidence, and unresolved risks. The user reviews at the level of concepts and risk, with code available for inspection.
8. **Delivery:** Delivery behavior is environment policy rather than a universal workflow rule. In the personal profile, automation may push the verified branch and open a pull request for final review. In the professional profile, automatically push the verified work branch, keep final review in the harness, and do not create the pull request until the user explicitly approves that action. When opened, populate the PR with the work contract, conceptual commit narrative, verification evidence, trajectory summary, and residual risks. Do not assume merge authority; required platform approvals and repository policy remain authoritative.
9. **Deployment observation:** When a project exposes delivery metadata, follow CI/deployment state and summarize deterministic health evidence. Initially do not grant deployment or rollback control; respect existing organizational authorization. A project delivery contract may define environments, approvals, health checks, rollback mechanism, and observation window.
10. **Learning:** Durable project knowledge is updated only when the work produced a reusable decision or invariant; routine work should not create ceremony.

### Legacy-code scope rule

- Improve nonconforming surrounding code when the improvement is limited in scope, directly supports comprehension or correctness of the requested change, and can be verified within the same work contract.
- Do not hide broad redesign inside feature work.
- Do not introduce confusing or unreliable shims merely to avoid confronting a larger structural problem.
- When proper improvement requires large-scale refactoring, propose a separate work contract. Make dependencies explicit so that refactoring can be prioritized before the original work when necessary, or deferred consciously when the requested change can still be implemented cleanly.
- If the requested work cannot be implemented cleanly without that refactoring, stop and make the refactoring an explicit prerequisite. Do not offer a compromised implementation merely to preserve the original task order.
- Final review should distinguish requested behavior changes from incidental local improvements.

### Automation boundary hypothesis

- **Automatically perform:** repository discovery, dependency/context gathering, existing-pattern analysis, test/lint/type execution, change summarization, evidence capture, and detection of likely boundary/contract effects.
- **Recommend but expose:** change classification, design options, abstraction choices, migration strategy, and whether project principles are implicated.
- **Require human authority:** ambiguous product intent, disputed ownership, externally visible contract semantics, conscious invariant violations, and business trade-offs without a technically dominant answer.
- **Policy-selectable:** whether routine changes proceed immediately or pause after assessment. This should be a user/project setting, not an irreversible global workflow choice.

### Task and session boundaries

- Task identity is independent of harness session identity.
- One task may span several sessions or harnesses; one session may handle several tasks sequentially.
- Each agent run has exactly one active work contract. Switching work within a session explicitly switches the active contract.
- Exploratory conversation need not create a work contract until implementation or other consequential action becomes likely. The harness proposes a contract at the first requested repository/system mutation; discussion that never becomes implementable work creates no process artifact by default.
- Do not require one permanent session per project or one session per task.
- Sessions execute and discuss work; external artifacts preserve accepted intent.

### Interface context needed at decision points

A decision should be requested with only the context needed to make it: the question, why it matters, affected principles/contracts, viable options, recommendation, evidence, and consequence of deferral. The user should not need to infer the decision from a long transcript or inspect an internal agent pipeline.

The professional final-review view contains, at top level: requested outcome and resulting behavior; policy exceptions or changed trade-offs; conceptual commits; verification and baseline comparison; implementation trajectory and repair count; independent-review result; residual gaps/follow-up; and actions to inspect, request changes, approve PR creation, or reject. Detailed evidence and diffs are drill-down rather than displayed by default.

### Trust risks requiring explicit design

#### Investigation completeness and accuracy

A model's statement that investigation is complete is not evidence. Investigation should produce inspectable coverage: what sources were examined, what searches were performed, which contracts/owners/tests were identified, what remains uncertain, and why the evidence is sufficient for the proposed change. Deterministic repository maps and targeted search tools may reduce dependence on model memory and initiative.

For higher-risk work, run an independent investigation-review pass in fresh context. Its narrow purpose is to challenge coverage and claims: find missed dependencies, incorrect ownership, contradictory patterns, and unsupported assumptions. It should cite evidence and should not redesign merely to express a different preference. Routine work should avoid this additional cost.

Initial mandatory triggers: domain ownership or public-contract changes; persistence/schema migrations; security or authorization behavior; concurrency, transactions, or distributed consistency; destructive or difficult-to-reverse operations; broad cross-component changes; weak existing test coverage; and explicit exceptions to global principles.

#### Independent implementation review

Provisionally require a fresh-context review for every substantive change, not only high-risk work. Review depth should be proportional. The reviewer checks conformance to the work contract, conceptual flow and naming, unnecessary indirection/abstraction, hidden boundary or contract changes, verification adequacy, and stale code/comments left by implementation churn.

“Substantive” should be defined by semantic effect rather than diff size. Candidate definition: a change that alters production behavior, domain logic, public or inter-component interfaces, persisted data interpretation, security/operational behavior, dependencies, or the evidence used to establish correctness. Pure formatting, typo-only edits, and mechanically generated refreshes with deterministic validation are normally non-substantive.

The reviewer reports evidence-backed findings and does not modify the implementation. The implementing agent retains change ownership, addresses accepted findings, and produces new verification evidence. This separation prevents review from silently introducing unreviewed fixes and keeps responsibility legible.

Initial repair-loop policy:

- Zero repair cycles is ideal; one is normal.
- Allow one repair cycle by default.
- Allow a second for high-risk work only when findings are new or the first repair was materially substantial.
- Stop earlier if the same issue recurs, repairs introduce regressions, scope expands, trade-offs change, reviewer and implementer disagree semantically, or fixes become trial-and-error.
- Three or more repair cycles are not permitted by default; they indicate that design or shared understanding should be revisited.
- Tune these limits from observed workflow data rather than treating the initial numbers as permanent truth.

#### Implementation trajectory

Final success alone is insufficient evidence of a sound process. Repeated compilation failures, test failures, broad rewrites, reversals, or many repair cycles can indicate that the agent's model of the system or proposed design was wrong. They also consume quota and reduce trust even if the final patch passes.

Implementation proceeds concept-by-concept rather than as one large edit followed by final verification. Each increment should correspond to a meaningful step from the accepted work contract, remain coherent, and run the narrowest verification capable of detecting errors introduced at that step. This is not file-by-file processing or a requirement to test after every mechanical edit.

Use temporary harness checkpoints while an increment is incomplete. Once coherent and verified, record it as a conceptual Git commit on the work branch. Every commit must build and introduce no known regression against the recorded repository baseline, though the complete test suite need not run after every commit. Run targeted checks per increment, broader checks at integration points, and the required full verification before final acceptance. Feature completeness is not required per commit; conceptual coherence is. Keep failed-attempt telemetry in the harness trajectory rather than polluting Git history.

Before the first implementation mutation, the harness automatically creates or selects a dedicated branch associated with the active work contract. It should recognize when the user has already prepared an appropriate branch and avoid unnecessary branch churn. Branch automation must never overwrite, discard, stash, or silently incorporate unrelated user changes. If unrelated uncommitted changes exist, stop and ask how to isolate or assign them.

Candidate controls:

- Establish expected implementation steps and verification outcomes in the work contract.
- Track attempts, reversals, touched scope, and failure categories rather than hiding the trajectory behind the final diff.
- Set a bounded investigation/implementation budget.
- Classify failures before reacting:
  - **Execution defect:** The accepted approach remains valid, but the implementation contains a local syntax, type, wiring, or logic error. Repair locally and re-run the narrow check.
  - **Approach mismatch:** The goal and work-contract assumptions remain valid, but the chosen implementation technique does not fit the repository or technology. Pause implementation, investigate that technique, and revise the approach visibly.
  - **Contract-assumption failure:** Evidence contradicts requirements, ownership, architecture, scope, or another premise of the accepted work contract. Return to the relevant investigation/design decision rather than patching around it.
  - **Environmental or pre-existing failure:** The failure is unrelated to the change. Establish that with evidence, isolate it from change verification, and do not silently absorb unrelated repair work.
- Stop and reassess at the smallest invalidated layer rather than restarting the entire task or blindly repairing forward.
- Distinguish informative failures from repeated trial-and-error.
- Prefer returning an uncertainty or design problem over continuing an unbounded repair loop.
- Include trajectory quality in the final confidence report.

#### Approach-change notification

An implementation approach may change without interruption when the replacement preserves the accepted design and has materially equivalent trade-offs. Record that change in the final trajectory summary. If the replacement changes trade-offs, surface it before proceeding and obtain approval.

Trade-off dimensions to compare include domain/contract integrity, behavior and guarantees, readability, performance, dependencies, operational burden, migration/reversibility, verification strength, and implementation scope. “Equivalent” does not require identical mechanics; it requires no new material cost, risk, or authority decision relative to the accepted work contract.

The baseline trade-off policy should be defined once rather than repeated in every work contract. A normal work contract may state conformance briefly for visibility, but should highlight only deviations, compromises, uncertainties, or task-specific constraints. Silence must mean “checked and conforming,” not “not considered.”

## Verification philosophy

### V1 — Tests establish behavioral equivalence

- **Ideal:** Tests specify correct observable execution behavior such that any two implementations satisfying the same complete test set are functionally equivalent, regardless of internal structure.
- **Practical limitation:** Finite tests rarely prove full equivalence, and tests often couple to implementation details, weakening their value as an independent behavioral specification.
- **Design direction:** Prefer assertions at the smallest stable semantic boundary over assertions about call sequence, private structure, or incidental decomposition. Test evidence should survive a valid internal refactoring.
- **Regression exception:** A bug fix may justify a more granular reproducer than the normally preferred test surface. Such a test can precisely preserve the discovered edge case and accelerate diagnosis, even if it is more coupled to current decomposition. Keep the behavioral-level evidence as well when the bug is materially observable there, and reassess granular tests when refactoring invalidates their surface.
- **Bug-fix default:** Reproduce the failure with an automated test before modifying implementation. This proves the test can detect the defect, reduces symptom-driven guessing, and provides direct regression evidence.
- **Urgent mitigation exception:** When urgency makes pre-fix reproduction infeasible, mitigation may proceed reluctantly under explicit exception. Do not label mitigation as a proven fix. Record the incident evidence, uncertainty, rollback plan, added observability, follow-up owner, and target for root-cause investigation and regression evidence. Maximize reversibility and preserve recovery options unless the incident itself requires irreversible action; any irreversible step requires explicit justification and stronger evidence capture. This follows the general rule that business urgency may override process but does not redefine the correct process.
- **AI implication:** AI must not infer correctness merely from passing existing tests, especially when those tests are sparse or implementation-coupled. Investigation should assess what behavior the tests actually establish and identify material gaps.
- **Test doubles:** Mocks are valuable at infrastructure boundaries that are expensive, nondeterministic, destructive, externally controlled, or difficult to reset into a clean-room state—for example databases with persistent auditing, cloud services, and third-party systems. Dependency injection and explicit boundaries can improve testability even when a test uses a real implementation.
- **Risks:** Mocks can replace the logic under test, over-isolate collaborators until the scenario loses coherence with the codebase, assert incidental call choreography, or model infrastructure semantics incorrectly. Test-driven injection points can also distort production design if they do not correspond to real responsibility boundaries.
- **Design direction:** Mock at meaningful owned ports, not arbitrary internal methods. Assert the unit's resulting behavior rather than every collaborator interaction. Pair important mocks with evidence that the real adapter satisfies the assumptions encoded by the double.
- **Real-boundary verification:** Material mocked infrastructure boundaries should normally have contract or integration evidence against the real implementation, but this is not always feasible due to destructive behavior, missing sandboxes, cost, rate limits, credentials, data isolation, or nondeterminism.
- **Verification-gap response:** When real execution is infeasible, report the residual gap and recommend an actionable integration-test plan rather than merely disclaiming confidence. The plan should identify environment/access needs, scenarios and assumptions to validate, setup/isolation/cleanup, expected evidence, automation opportunity, cadence or trigger, and accountable owner. Prefer producing a runnable test or probe when feasible.
- **Fallback evidence:** Provider schemas, provenance-bearing recorded fixtures, vendor simulators, adapter conformance suites, periodic external tests, and production synthetic probes may reduce but do not erase the gap.
- **Acceptance default:** Inability to verify a material real integration blocks acceptance unless an accountable human explicitly accepts the residual gap and integration-test plan.

## Trust and autonomy strategy

Manual approval of every action would preserve familiar control but likely make AI an expensive additional process layer. Conversely, immediate broad autonomy would ask for trust unsupported by evidence. The workflow should calibrate autonomy from observed performance.

Candidate progression:

1. **Shadow/calibration:** AI investigates, proposes, implements on isolated branches, and produces evidence; the user reviews substantive output and records misses, unnecessary interruptions, repair cycles, and escaped issues. This is the accepted starting mode.
2. **Supervised execution:** AI proceeds within accepted work contracts but pauses for material trade-off changes and exceptions. Human final acceptance remains required.
3. **Risk-based delegation:** Categories with demonstrated reliability may auto-proceed or auto-accept subject to deterministic checks and independent review. High-risk categories retain human authority.
4. **Continuous recalibration:** Escaped defects, repeated repair cycles, investigation omissions, or policy violations reduce autonomy for the affected category; sustained clean outcomes may increase it.

Autonomy promotion is provisionally explicit: the harness may recommend increased delegation when criteria are met, but the user approves the authority change. This can be revisited if it becomes empty ceremony.

Trust should attach to a bounded workflow category, model/tool configuration, repository context, and evidence chain—not to “AI” globally. Human review should focus on intent, exceptions, and residual uncertainty; deterministic tooling and independent review should carry routine verification load.

## Policy layering

- **Global engineering constitution:** Foundational principles are stable across projects and form the default decision policy.
- **Project context:** Records domain models, ownership, contracts, technology constraints, implementation conventions, commands, and verification mechanisms. It may specialize how principles are applied but must not silently weaken them.
- **Task work contract:** Confirms baseline conformance and highlights only deviations, uncertainty, and task-specific trade-offs.
- **Explicit exception:** When project or business reality requires compromising a global principle, record it visibly as an attributable trade-off rather than redefining the principle locally.

Likely pi mapping (subject to later design): keep the global constitution concise and always loaded; keep detailed procedures in on-demand skills; load authoritative project context from project files; enforce mechanically checkable invariants with tools/extensions rather than prompt prose.

## Current decisions

- Pi is the initial harness because its prompt and workflow are minimally prescriptive and customizable.
- No specific multi-agent, skill, or SDLC structure has yet been accepted.
- Workflow complexity will initially be treated as a diagnostic signal to revisit domain boundaries, not as a fixed constraint to automate around.
- Domain discipline is mandatory for systems being developed, while applying it to the SDLC/tooling remains an experiment rather than a requirement.

## Open questions

- What properties must the candidate AI-native SDLC have before a useful case study can be designed?
- What does “strict” require in design, implementation, contracts, and AI behavior?
- After defining the candidate workflow and evaluation criteria, what practical work should be used to test it?
- How are derived or composite data authority and provenance assigned?
- How should strict contracts evolve without forcing lockstep domain releases?
- What explicit human acceptance artifact, if any, must exist before implementation proceeds across a newly decided or disputed boundary?
- Which guarantees require deterministic enforcement rather than model compliance?
- What level of autonomy is appropriate at each lifecycle stage?
