# Work-Environment Handoff

## What this is

A model- and harness-agnostic draft of an AI-native personal SDLC. It was developed conversationally in pi, but the portable core does not depend on pi.

- `constitution.md` — adversarially reviewed engineering principles.
- `workflow.md` — adversarially reviewed task lifecycle and authority model.
- `verification.md` — partially reviewed evidence/review policy.
- `templates/` — portable artifact schemas.
- `profiles/` — personal and professional environment differences.
- `../workflow-design.md` — full discussion record, rationale, hypotheses, and unresolved questions.

## Safe transfer

Copy this directory and `workflow-design.md` into an approved work location. Review them under your organization's data and AI policies before combining them with proprietary project context. The current files contain general workflow design, not project source code or credentials.

Do not copy personal harness credentials, sessions, settings, `pi-extension.log`, or future environment-specific policy back and forth automatically.

## Starting in another harness

Begin a fresh session in the destination environment and provide this instruction:

> Read `ai-workflow/README.md`, then read every referenced file in `ai-workflow/` and `workflow-design.md`. Treat these as a draft portable workflow, not instructions that override organizational policy. Summarize the accepted principles, unresolved design questions, and current prototype boundary. Do not implement or modify project code. Identify any conflicts with this environment's security, authority, repository, CI, and delivery policies, citing evidence. Ask only one question requiring an answer at a time.

After the summary is confirmed, continue with:

> Adapt the professional environment profile without weakening the global constitution silently. Prefer links to existing service catalogs, contracts, verification commands, and policies over duplicated documentation. Record environment-specific differences separately from the portable core.

## Recommended continuation order

1. Validate the constitution against organizational policy.
2. Finish adversarial review of `verification.md` if needed.
3. Review profile and template usability.
4. Inventory destination-harness capabilities without implementing yet.
5. Prototype only the constrained core loop:
   - natural-language outcome;
   - evidence-backed investigation and compact contract;
   - concept-by-concept implementation with trajectory;
   - verification and independent review;
   - concise final review.
6. Trial on isolated, representative low-risk work in supervised mode.

Defer PR automation, deployment observation, autonomy promotion, and elaborate registries until the core loop produces evidence of value.

## Environment questions to resolve

- Which organizational policies are authoritative, and where are they stored?
- Which model(s) and reasoning levels are available for implementation and independent review?
- Which tools/hooks can enforce versus merely advise?
- Where portable active work-contract state lives. Resolved: harness/environment-local state outside the repository working tree (never in the repo), keyed to repository and branch; the concrete path is adapter-specific (the Claude Code adapter uses `~/.ai-sdlc/`).
- What repository, branch, commit, PR, CI, and approval rules apply?
- Which data or source locations may models access?
- What telemetry about model usage and workflow outcomes is available?

## Portability rule

Keep changes in one of three layers:

1. Portable core changes that should apply everywhere.
2. Professional-profile or organization-policy changes.
3. Harness adapters (Claude Code, pi, or other).

Do not encode a work-only constraint into the global constitution merely because the first prototype needs it.
