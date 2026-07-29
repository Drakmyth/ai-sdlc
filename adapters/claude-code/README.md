# Claude Code adapter

Harness adapter (layer 3) that realizes the portable workflow in Claude Code. This
is the **walking skeleton**: the load-bearing gate plus the `/task` entry point that
turns it into a working loop. Independent review, final-review rendering, and
delivery are later increments.

## Components

| File | Role |
|---|---|
| `lib/state.js` | Single source of truth for the local contract-state layout (repo-key, contracts dir, frontmatter, active-for-branch). Shared by the gate and the CLI so they can never disagree. |
| `bin/check-install.js` | Preflight that all four component kinds are installed; fails loudly instead of falling back to unguarded defaults. Runs at session start and as a command precondition. |
| `bin/install.js` | Self-installs the adapter into a repo that contains it (self-hosting), wiring `.claude/` with only portable paths so it can be committed and any clone self-hosts. |
| `bin/config.js` | Resolves config values (`pushPolicy`, `profile`) with defaults, so commands read policy deterministically. |
| `hooks/contract-gate.js` | `PreToolUse` gate — the deterministic enforcement (reader of state). |
| `bin/contract.js` | `contract` CLI — deterministic create/activate/list of contracts (writer of state). |
| `commands/task.md` | `/task` slash command — the agent-facing procedure that runs the loop. |
| `skills/investigate/SKILL.md` | Investigation procedure — produces an inspectable, cited coverage report (comprehension as a verifiable output). |
| `bin/verify-citations.js` | Deterministic check that every `path:line` citation in a contract resolves to real code. |
| `agents/contract-reviewer.md` | Fresh-context, read-only independent reviewer — falsifies the change against its contract; reports cited findings, never edits. |
| `commands/review.md` | `/review` — runs the reviewer and drives the bounded repair loop. |
| `bin/check-reviewer-readonly.js` | Deterministic guard that the reviewer's tool allowlist grants no edit tools. |
| `bin/final-review.js` | Deterministically assembles the concept-level final-review summary (commits, diffstat, contract fields). |
| `commands/final-review.md` | `/final-review` — renders the summary and fills the behavioral narrative for the user. |
| `bin/deliver.js` | Validates delivery preconditions and resolves the delivery plan per environment profile (never pushes/PRs/merges itself). |
| `commands/deliver.md` | `/deliver` — pushes the verified branch and prepares the PR per profile (professional gates PR creation); never merges. |

## The loop

1. **`/task <outcome>`** — the user states a desired outcome.
2. **Investigate** (read-only) — the `investigate` skill produces a structured, cited
   coverage report (included/checked/excluded/unknown + `path:line` claims with
   evidence types); `verify-citations.js` confirms the citations resolve. The agent
   drafts a compact contract (outcome, scope, evidence, approach, verification, risk).
3. **Approve** — the user approves/challenges/edits. Human authority gate.
4. **Branch + activate** — on approval the agent creates a work branch (branch-first)
   and runs `contract new` + `contract activate`, writing an `active` contract into
   local state.
5. **Implement** — the gate now permits edits on that branch. Commit **concept-by-concept**
   as you go (not one big commit at the end); push per `pushPolicy` (default per-commit).
   Committing is part of implementation; opening a PR is not.
6. **Review** (`/review`) — an independent, fresh-context reviewer (`contract-reviewer`,
   read-only) falsifies the change against its contract; findings enter a bounded
   repair loop.
7. **Final review** (`/final-review`) — a concept-level summary (behavior, commits,
   verification, review outcome, residual risk) handed to the user for review before
   delivery.
8. **Deliver** (`/deliver`) — push the verified branch and prepare a PR per the active
   environment profile (professional gates PR creation on approval). Never merges.

## Enforcement (the gate)

`hooks/contract-gate.js` denies `Edit|Write|MultiEdit` unless a contract is `active`
for the current branch, and denies edits on a default branch (`main`/`master`). It
emits the standard `hookSpecificOutput.permissionDecision = "deny"` with a reason.

## Local-only, zero repository impact

Nothing is written into the target repository — activation, config, and contract
state live under `~/.ai-sdlc/` (override `AI_SDLC_HOME`). Teammates and CI are
unaffected.

**Activation is opt-out (default-on):** applies to every git repo except those in
`~/.ai-sdlc/config.json`:

```json
{
  "disabledRepos": ["/Users/you/Code/experiments"],
  "defaultBranches": ["main", "master"],
  "profile": "professional",
  "pushPolicy": "per-commit"
}
```

`profile` selects delivery behavior: `professional` (default) gates PR creation on
explicit approval; `personal` permits opening the PR for final review. Neither merges.

`pushPolicy` selects when work is pushed: `per-commit` (default — push after each
conceptual commit; safe because history is never rewritten), `at-review`, or
`at-delivery` (defer pushing for CI- or pre-review-sensitive repos). Delivery always
guarantees the verified branch is pushed regardless.

**Escape hatch:** `AI_SDLC_BYPASS=1` allows an edit but announces it on stderr.

## State layout (engine semantics)

```
~/.ai-sdlc/
  config.json                              # activation + defaults
  state/<repo-key>/contracts/<id>.md       # work contracts (see ../../ai-workflow/templates/work-contract.md)
```

`<repo-key>` is the sanitized repo root path. A contract is **active for the current
branch** when its frontmatter has `status: active` and `branch:` == the current git
branch, so task identity is session-independent.

## Install

The adapter has **four component kinds — all must be installed**, or the loop falls
back to unguarded defaults at runtime (e.g. the reviewer agent not found → a
non-read-only substitute). Install into a project's `.claude/` (scoped) or `~/.claude/`
(global); a component in either location counts.

### Self-hosting case (recommended) — a repo that contains the adapter

If the adapter lives inside the target repo (like ai-sdlc itself), run the installer
from anywhere in the repo:

```
node adapters/claude-code/bin/install.js
```

It copies commands, skills, and agents into `<repo>/.claude/` and wires the gate +
preflight hooks into `<repo>/.claude/settings.json` — using **only portable paths**, so
the produced `.claude/` can be committed and any clone self-hosts with zero manual path
substitution or re-syncing. Two mechanisms, one per execution context:

- **Hooks** (executed by Claude Code) reference `${CLAUDE_PROJECT_DIR}/adapters/claude-code/...`.
  `${CLAUDE_PROJECT_DIR}` is a documented hook path placeholder that resolves to the git
  project root, so it is machine-independent.
- **Commands and the investigate skill** (bash the agent runs from the repo root)
  reference the relative path `adapters/claude-code/...` (the `$CC` placeholder resolved).
  That placeholder is not set in the agent's Bash environment, so a relative path is what
  is portable there.

The installer is idempotent (re-running replaces, never duplicates, its own hook entries
and preserves unrelated settings) and refuses a repo that does not contain the adapter.
Out of scope: installing into repos without the adapter, and plugin/global packaging.

### Manual / global install

Install into `~/.claude/` (global) or a repo that does not contain the adapter by hand:

1. **Hooks** — merge `settings.snippet.json` into the target `settings.json`, replacing
   `<AI_SDLC_ADAPTER>` with the absolute path to this directory. This wires the
   `PreToolUse` gate and the `SessionStart` preflight (`check-install.js`).
2. **Commands** — copy `commands/*.md` into `commands/` (`~/.claude/commands/` or
   `<repo>/.claude/commands/`), replacing `$CC` with the adapter path.
3. **Skills** — copy `skills/investigate/` into `skills/`.
4. **Agents** — copy `agents/contract-reviewer.md` into `agents/`.

Verify with `node bin/check-install.js` (also run automatically at session start). It
fails if any kind is missing — install is complete only when it reports OK. Requires
Node (already used by other Claude Code hooks).

## Test

```
bash hooks/test-contract-gate.sh     # gate behavior (8 cases)
bash bin/test-contract.sh            # CLI + gate/CLI integration (10 cases)
bash bin/test-verify-citations.sh    # citation resolution (7 cases)
bash bin/test-check-reviewer-readonly.sh  # reviewer read-only guard (4 cases)
bash bin/test-final-review.sh        # final-review assembly (9 cases)
bash bin/test-deliver.sh             # delivery preconditions + policy (10 cases)
bash bin/test-check-install.sh       # install preflight (5 cases)
bash bin/test-config.sh              # config/policy resolution (5 cases)
bash bin/test-install.sh             # portable self-install (10 cases)
```

The integration suite proves the property the loop depends on: a contract the CLI
activates is the one the gate reads — deny before activation, allow after.

## Status

The full loop is present end-to-end at the mechanism level:

intent → contract → gate → investigate (cited + verified) → edit → review →
final review → deliver.

Next is not more mechanism but **evidence**: trial the loop on real low-risk work,
supervised, and revise from what breaks.
