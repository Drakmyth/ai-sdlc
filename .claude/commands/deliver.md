---
description: Deliver the completed task per the active environment profile — push the verified branch and prepare (professional: gated) a pull request. Never merges.
argument-hint: (no arguments — delivers the active contract on the current branch)
---

# /deliver — deliver per environment profile

Deliver the change on the current branch. `CC` is the path to this adapter. Delivery
never assumes merge authority and never merges.

Preconditions: run `node "adapters/claude-code/bin/check-install.js"`; if INCOMPLETE, stop and finish
installing. Never substitute out-of-framework defaults for a missing component.

## 1. Resolve the delivery plan

```bash
node "adapters/claude-code/bin/deliver.js" --branch "$(git rev-parse --abbrev-ref HEAD)"
```

If it exits non-zero, a precondition failed (on a default branch, no active contract,
or nothing to deliver) — stop and resolve that first. Otherwise it prints the plan:
`profile`, `push`, `pr` (gated | permitted), `merge: never`, and the PR `title`.

## 2. Push the verified branch

Ensure the branch is on the remote — regardless of the earlier `pushPolicy`, delivery
guarantees the verified branch is pushed. Delivery **never makes the first commit**;
`deliver.js` refuses if there are no commits above the base, so implementation must
have already committed its increments (see `/task`).

```bash
git push -u "$(node "adapters/claude-code/bin/deliver.js" | sed -n 's/^remote: //p')" "$(git rev-parse --abbrev-ref HEAD)"
```

## 3. Prepare the pull request body

```bash
node "adapters/claude-code/bin/final-review.js" --branch "$(git rev-parse --abbrev-ref HEAD)"
```

Use the completed final-review summary as the PR body (fill the behavioral narrative
as in `/final-review`). Search for a repository PR template first and honor it.

## 4. Create the PR — respecting the profile gate

- **professional (`pr: gated`):** present the PR title + body and **stop for explicit
  user approval**. Only after approval, create the PR (`gh pr create`, or if the
  authenticated `gh`/API account lacks access to the remote, give the user the
  `.../pull/new/<branch>` URL and the body to paste).
- **personal (`pr: permitted`):** you may open the PR for final review; still surface
  the title/body first.

Never merge. Respect CODEOWNERS, required checks, and branch protection — those remain
authoritative. If PR CI later disagrees with local evidence, classify the failure and
reopen the contract at the smallest invalidated layer rather than editing blindly.
