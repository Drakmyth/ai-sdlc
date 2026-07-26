# Personal Environment Profile

## Intake

- Accept ad hoc conversational intent.
- Maintain an optional lightweight project backlog.
- Surface relevant deferred ideas during selection/planning, not during implementation unless they conflict directly.
- Keep AI suggestions distinct from accepted requirements.

## Execution budget

- Show a coarse quota/cost estimate before substantive work, including expected conceptual increments, independent model passes, and expensive verification.
- For high-risk review, offer a suitably capable different model when available. Include its cost impact in the estimate rather than selecting an expensive reviewer silently.
- Prefer ranges or low/medium/high confidence over false token precision.
- During initial calibration, treat budget as informational and do not pause solely for estimated overrun. Subscription quota may be opaque, so track available proxies such as model calls, reported tokens, review passes, tool cycles, and elapsed time.
- After observed tasks establish useful ranges and quota behavior, propose pause thresholds for explicit approval. Existing trajectory stop rules still apply during calibration.

## Delivery

- Automatically create/select a work branch after contract acceptance.
- Push verified conceptual commits.
- The harness may open a pull request for final review when the work is sufficiently complete.
- Do not merge without repository policy and delegated authority.

## Deployment

- Initially monitor and report deterministic deployment evidence.
- Do not automatically deploy, roll back, or perform destructive production actions.
