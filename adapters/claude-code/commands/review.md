---
description: Run an independent, fresh-context review of the current change against its work contract, then apply the bounded repair loop.
argument-hint: (no arguments — reviews the active contract on the current branch)
---

# /review — independent implementation review

Review the change on the current branch against its active work contract using a
fresh, independent reviewer. `CC` is the path to this adapter.

## 1. Locate the contract and diff

```bash
node "$CC/bin/contract.js" active --branch "$(git rev-parse --abbrev-ref HEAD)"
```

Determine the review scope: the working diff plus committed increments on this branch
against the contract's base.

## 2. Launch the independent reviewer

Spawn the **`contract-reviewer`** subagent (a fresh context — do not paste your own
reasoning into it). Per the review policy, prefer a **different model** from the one
that implemented the change, when available, to reduce correlated error. Give it the
contract and the review scope; it gathers its own evidence and returns cited findings.

The reviewer is read-only and cannot edit — you (the implementing agent) own any fixes.

## 3. Apply the bounded repair loop

For each finding, choose one and make it explicit:

- **Accept and repair** — fix it as a new commit (do not rewrite history). Re-run the
  relevant verification.
- **Rebut with evidence** — cite why the finding is wrong; the reviewer re-evaluates.
- **Changed trade-off** — if addressing it changes accepted scope/design/trade-offs,
  **stop and get user approval** rather than absorbing the change silently.

Budget (from the verification policy):

- One repair cycle by default; a second only for high-risk work with genuinely new
  findings or a materially substantial first repair.
- Stop earlier on recurring findings, regressions, scope growth, changed trade-offs,
  or trial-and-error.
- Three cycles are not permitted by default — escalate to the user: the design or
  shared understanding needs revisiting.

Preference-only findings are non-blocking unless tied to an accepted project rule.
Any material unresolved disagreement between reviewer and implementer escalates to the
user — do not loop arguing.

## 4. Record the outcome

Summarize in the contract's completion evidence: findings, what was repaired vs.
rebutted, repair-cycle count, and residual risk. This feeds the final review.
