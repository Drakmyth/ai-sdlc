---
description: Render the concept-level final review for the current task — behavior, commits, verification, review outcome, and residual risk — for the user to review.
argument-hint: (no arguments — reviews the active contract on the current branch)
---

# /final-review — hand the whole picture back to the user

Produce the end-of-task summary the user reviews at the level of concepts and risk,
not line-by-line. `CC` is the path to this adapter.

Preconditions: run `node "adapters/claude-code/bin/check-install.js"`; if INCOMPLETE, stop and finish
installing. Never substitute out-of-framework defaults for a missing component.

## 1. Assemble the mechanical facts

```bash
node "adapters/claude-code/bin/final-review.js" --branch "$(git rev-parse --abbrev-ref HEAD)"
```

This deterministically fills the outcome, conceptual commits, diffstat, verification
plan, exceptions, and residual gaps from git and the active contract — so those facts
cannot be misstated.

## 2. Fill only the narrative

Complete the parts the renderer marks for you, using what actually happened:

- **Changed behavior** — the observable change for a user of this code.
- **Independent review & trajectory** — if `/review` ran, state its outcome, the
  repair-cycle count, and any residual findings. If it did not run for a substantive
  change, say so — that is itself a gap.
- **Residual gaps / follow-up** — state real residual risk honestly, or "none".

Do not soften verification results or omit exceptions. If required checks did not run
or failed, the summary must say so.

## 3. Present at concept level

Show the completed summary. Keep the diff and detailed evidence as drill-down the user
can ask for, not the default view. The user reviews intent, exceptions, and residual
uncertainty here.

## 4. Delivery

Delivery (branch push / PR) follows the active environment profile and is a later
workflow step — do not push or open a PR unless the profile authorizes it and the
user approves.
