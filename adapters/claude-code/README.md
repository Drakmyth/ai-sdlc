# Claude Code adapter

Harness adapter (layer 3) that realizes the portable workflow's enforcement in
Claude Code. This is the **walking skeleton** — currently just the load-bearing
gate. The rest of the loop (`/task`, investigation skill, review subagent, final
review) is deferred until the gate proves out on real work.

## What the gate enforces

`hooks/contract-gate.js` is a `PreToolUse` hook on `Edit|Write|MultiEdit` that makes
two workflow invariants deterministic instead of advisory:

1. **No mutation without an accepted contract** — an edit is denied unless a work
   contract is `active` for the current branch.
2. **Branch-first** — edits directly on a default branch (`main`/`master`) are denied.

It emits the standard deny decision
(`hookSpecificOutput.permissionDecision = "deny"`) with a reason telling the user
what to do. Everything else is allowed.

## Local-only, zero repository impact

Nothing is written into the target repository — no marker file, no state, no
`.gitignore` entry. Activation, config, and contract state all live under the
user's local home (`~/.ai-sdlc/`, or `AI_SDLC_HOME`). Teammates and CI are
unaffected; this only ever changes *your* local editing sessions.

### Activation is opt-out (default-on)

The gate applies to **every git repository** except those listed in
`~/.ai-sdlc/config.json`:

```json
{
  "disabledRepos": ["/Users/you/Code/experiments", "/Users/you/Code/ai-sdlc"],
  "defaultBranches": ["main", "master"]
}
```

`disabledRepos` is matched by repository root path. `defaultBranches` is optional.

> Consequence: once installed, the first edit in any non-blacklisted repo is denied
> until a contract is active. To flip to opt-in instead (default-off with an
> allowlist), invert the `disabled` check in the hook — a one-line change.

### Escape hatch

`AI_SDLC_BYPASS=1` allows the edit but announces the bypass on stderr — exceptional
overrides stay visible rather than silent.

## State layout (engine semantics)

Contract state is local user state, not repo contents. This layout is
**engine-level** (harness-agnostic); the adapter only reads it.

```
~/.ai-sdlc/
  config.json                              # activation + defaults
  state/<repo-key>/contracts/<id>.md       # work contracts (see ../../ai-workflow/templates/work-contract.md)
```

`<repo-key>` is the sanitized repository root path. A contract is **active for the
current branch** when its YAML frontmatter has `status: active` and `branch:` equal
to the current git branch — so task identity is session-independent: any session on
that branch sees the same contract.

> In the full workflow, `/task` creates the branch and writes the `active` contract.
> In the skeleton you create the contract file by hand under the state dir above.

## Install

Merge `settings.snippet.json` into `~/.claude/settings.json` (global) or a
project's `.claude/settings.json`, replacing `<AI_SDLC_ADAPTER>` with the absolute
path to this directory. Requires Node (already used by other Claude Code hooks).

## Test

```
bash hooks/test-contract-gate.sh
```

Deterministic behavior tests over all allow/deny scenarios (state/config pointed at
a temp `AI_SDLC_HOME`). The gate ships with proof of behavior because it is the
load-bearing control — you verify the cage, not the model.

## Not yet built (next increments)

- `/task` command — capture intent, run investigation, draft + accept a contract,
  create the branch, write the `active` contract file into local state.
- Investigation skill — read-only coverage report with citations.
- Independent-review subagent — fresh-context falsification pass.
- Final-review renderer — concept-level summary.
