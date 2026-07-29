---
description: Start an AI-native work task — investigate, draft a work contract, and on approval create the branch and activate the contract that unlocks editing.
argument-hint: <desired outcome in your own words>
---

# /task — begin a work task

The user's requested outcome:

> $ARGUMENTS

Follow the workflow's core interaction. Do **not** edit any repository files until a
contract is active (the contract gate will refuse edits until then, by design).

## Preconditions (fail closed)

```bash
node "adapters/claude-code/bin/check-install.js"
```

If it reports INCOMPLETE, **stop** and finish installing the framework. Never
substitute an out-of-framework default for a missing component.

## 1. Investigate (read-only)

Use the **`investigate`** skill to understand the change and produce a structured,
cited coverage report (Included / Checked / Excluded / Unknown; Established claims
with `path:line` citations and an evidence type; the 2–3 things most worth the user's
scrutiny; why coverage is sufficient). Read-only — searching and reading is fine,
editing is not. **If the `investigate` skill is unavailable, stop and report** — do
not silently proceed with an ad-hoc investigation that skips the cited coverage report. This report is the comprehension you hand the user, so cite real
locations rather than asserting.

## 2. Draft a compact work contract

Compose, for the user, a compact contract they can approve at a glance:

- **Outcome** — the observable result (distinguish it from any proposed solution).
- **Scope** — the conceptual areas expected to change.
- **Evidence** — what you examined; what you established (with citations); what is
  uncertain; why coverage is sufficient for this change.
- **Approach** — the conceptual increments you intend.
- **Verification** — the checks that will establish correctness.
- **Decisions required** — only genuine human decisions, or "none".
- **Risk** — low / normal / high, with a one-line justification.

Present it and **ask the user to approve, challenge, or edit**. Stop here until they
respond. If investigation revealed material uncertainty or a policy exception, surface
that explicitly rather than burying it.

## 3. On approval — create the branch and activate the contract

Run these from the repository root. `CC=adapters/claude-code` below is the path to
this adapter (adjust to the installed location).

1. **Branch-first.** If on a default branch (`main`/`master`), create a dedicated
   work branch; otherwise reuse the current suitable branch. Never mutate the
   default branch.
   ```bash
   git checkout -b <branch>   # e.g. feat/<short-slug>, only if not already on a work branch
   ```
2. **Create the contract** (writes local state, not the repo):
   ```bash
   node "adapters/claude-code/bin/contract.js" new --branch "$(git rev-parse --abbrev-ref HEAD)" --title "<outcome>"
   ```
   Then fill in the contract file it prints (Intent, Scope, Evidence, Approach,
   Verification) with the content you drafted in step 2 — including the cited coverage
   report from step 1. The contract file lives in local state outside the repo, so
   editing it is not gated.
3. **Verify citations resolve** before activating:
   ```bash
   node "adapters/claude-code/bin/verify-citations.js" --branch "$(git rev-parse --abbrev-ref HEAD)"
   ```
   Fix any `MISSING` / `OUT-OF-RANGE` citations. This is what makes the coverage
   report spot-checkable rather than trusted.
4. **Activate it** (this is what unlocks editing on this branch):
   ```bash
   node "adapters/claude-code/bin/contract.js" activate --branch "$(git rev-parse --abbrev-ref HEAD)"
   ```

## 4. Implement

Implement the accepted contract as **conceptual increments, committing as you go** —
not one large edit committed at the end. For each coherent, buildable, non-regressing
increment:

1. Make the change (the gate permits edits because a contract is active).
2. Run the narrowest verification that would catch an error introduced by this
   increment.
3. Commit it with a focused message. **Never rewrite history** — later fixes and review
   repairs are new commits, not amends or rebases.
4. Push per the configured policy (default `per-commit`):
   ```bash
   if [ "$(node "adapters/claude-code/bin/config.js" pushPolicy)" = "per-commit" ]; then
     git push -u origin "$(git rev-parse --abbrev-ref HEAD)"
   fi
   ```
   (`at-review` / `at-delivery` defer the push to those steps.)

Committing is part of implementation; opening a pull request is not — that is
`/deliver`. Keep the contract's decision fields fixed; if scope, design, or trade-offs
materially change, pause and revise the contract with the user before continuing.

> Independent review, final-review rendering, and delivery are handled by later
> workflow steps (not yet built in this skeleton).
