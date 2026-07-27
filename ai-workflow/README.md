# Portable AI-Native Development Workflow

This directory is the harness- and model-agnostic core of a proposed personal SDLC. It is an initial draft derived from `../workflow-design.md` and remains subject to adversarial review and practical trials.

## Artifacts

- `HANDOFF.md` — safe transfer and continuation instructions for another environment/harness.
- `constitution.md` — stable engineering principles applied across projects.
- `workflow.md` — task lifecycle, authority boundaries, and trust model.
- `verification.md` — evidence, review, and repair-loop policy.
- `templates/work-contract.md` — portable active-task contract.
- `templates/decision.md` — compact consequential-decision record.
- `templates/enforcement-map.md` — project mapping from hard controls to actual evidence.
- `templates/project-sources.md` — provenance-bearing registry of investigation surfaces.
- `profiles/personal.md` — personal-environment defaults.
- `profiles/professional.md` — professional-environment defaults.
- `environments/` — environment policy overlays that adapt a profile to one organization (org-specific files are git-ignored, not part of the portable core).

## Authority layering

1. The constitution defines global defaults.
2. Project context specializes implementation without silently weakening the constitution.
3. A work contract governs one active task.
4. Explicit, attributable exceptions identify unavoidable compromises.

Harness sessions are disposable execution contexts. They are never the sole authority for accepted intent.
