# AI-Native Development Workflow

A portable, model- and harness-agnostic design for an AI-native personal software development lifecycle.

The project explores how AI can perform substantial development work while preserving strict engineering principles, explicit authority, evidence-based verification, and a simple user experience. Pi is the initial reference harness, but the portable workflow is intended to adapt to environments such as Claude Code.

## Start here

1. Read [`ai-workflow/README.md`](ai-workflow/README.md) for the current portable specification.
2. Read [`ai-workflow/HANDOFF.md`](ai-workflow/HANDOFF.md) when moving the workflow into another environment or harness.
3. Read [`workflow-design.md`](workflow-design.md) for the complete discussion record, rationale, challenges, and unresolved questions.

## Repository structure

```text
ai-workflow/
  constitution.md            Stable engineering principles
  workflow.md                Task lifecycle and authority boundaries
  verification.md            Verification and independent-review policy
  profiles/                  Environment-specific defaults
  templates/                 Portable workflow artifact formats
  HANDOFF.md                 Cross-environment continuation guide
workflow-design.md            Living design and discussion record
```

## Status

This is an evolving design, not a production-ready agent framework. The constitution and core workflow have undergone an initial adversarial review. The proposed constrained prototype includes:

1. Natural-language task intent.
2. Evidence-backed investigation and a compact work contract.
3. Concept-by-concept implementation with trajectory tracking.
4. Verification and independent review.
5. A concise final-review experience.

PR automation, deployment control, autonomy promotion, and elaborate project registries should remain deferred until the core loop demonstrates practical value.

## Design layering

Keep changes separated into:

1. **Portable core** — principles, workflow semantics, verification, and artifact schemas.
2. **Environment policy** — organizational constraints and personal/professional profiles.
3. **Harness adapters** — pi, Claude Code, or other harness-specific implementation.

Lower layers must not silently weaken higher-level principles. Explicit exceptions remain visible and attributable.

## Security and portability

Do not commit credentials, harness sessions, local settings, generated handoff archives, or proprietary environment context. Review the repository under the destination organization's policies before combining it with work systems or source code.
