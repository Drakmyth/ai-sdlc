#!/usr/bin/env bash
#
# Deterministic behavior tests for contract-gate.js.
#
# The gate is the load-bearing enforcement of the workflow, so its behavior must be
# provable, not assumed. Each case pipes a synthetic PreToolUse payload to the hook
# and asserts ALLOW (no deny output) or DENY (deny decision emitted).
#
# State/config live under AI_SDLC_HOME, pointed at a temp dir so tests never touch
# the real ~/.ai-sdlc.
#
set -euo pipefail

HOOK="$(cd "$(dirname "$0")" && pwd)/contract-gate.js"
WORK="$(mktemp -d "${TMPDIR:-/tmp}/ai-sdlc-gate-test.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT

export AI_SDLC_HOME="$WORK/home"
mkdir -p "$AI_SDLC_HOME"

pass=0
fail=0

# Runs the hook with a payload editing $2 (cwd $3), asserts outcome == $1 (ALLOW|DENY).
assert() {
  local expected="$1" file="$2" cwd="$3" label="$4"
  local payload out outcome
  payload="$(printf '{"tool_name":"Edit","cwd":"%s","tool_input":{"file_path":"%s"}}' "$cwd" "$file")"
  out="$(printf '%s' "$payload" | node "$HOOK" 2>/dev/null || true)"
  if printf '%s' "$out" | grep -q '"permissionDecision":"deny"'; then
    outcome="DENY"
  else
    outcome="ALLOW"
  fi
  if [ "$outcome" = "$expected" ]; then
    printf '  ok   %-6s %s\n' "$outcome" "$label"
    pass=$((pass + 1))
  else
    printf '  FAIL expected %s got %s — %s\n' "$expected" "$outcome" "$label"
    fail=$((fail + 1))
  fi
}

mkrepo() {
  local dir="$1"
  mkdir -p "$dir"
  git -C "$dir" init -q -b main
  git -C "$dir" config user.email test@example.com
  git -C "$dir" config user.name test
  git -C "$dir" commit -q --allow-empty -m init
}

# Real repo root (resolves the macOS /tmp symlink) for state/config keys.
realdir() { cd "$1" && pwd -P; }

# Writes a contract into local state for the given repo + branch + status.
put_contract() {
  local repo="$1" branch="$2" status="$3"
  local key dir
  key="$(realdir "$repo" | sed 's/[^A-Za-z0-9._-]/_/g')"
  dir="$AI_SDLC_HOME/state/$key/contracts"
  mkdir -p "$dir"
  cat > "$dir/c1.md" <<EOF
---
id: c1
status: $status
branch: $branch
---
# Outcome
EOF
}

# 1. Not a git repo → allow.
mkdir -p "$WORK/plain"
assert ALLOW "$WORK/plain/x.ts" "$WORK/plain" "not a git repo"

# Managed repo (default-on: no config needed).
REPO="$WORK/repo"
mkrepo "$REPO"

# 2. Default-on, on main → deny (branch-first).
assert DENY "$REPO/src/x.ts" "$REPO" "default-on repo, default branch"

# 3. Bypass env on main → allow.
AI_SDLC_BYPASS=1 assert ALLOW "$REPO/src/x.ts" "$REPO" "bypass env on main"

# 4. Blacklisted repo → allow (even on main). Uses real path as the key.
printf '{"disabledRepos":["%s"]}' "$(realdir "$REPO")" > "$AI_SDLC_HOME/config.json"
assert ALLOW "$REPO/src/x.ts" "$REPO" "blacklisted repo on main"
rm -f "$AI_SDLC_HOME/config.json" # re-enable for remaining cases

# Move to a feature branch for contract cases.
git -C "$REPO" checkout -q -b feature/widget

# 5. Feature branch, no contract → deny.
assert DENY "$REPO/src/x.ts" "$REPO" "feature branch, no contract"

# 6. Feature branch, contract exists but not accepted (status: proposed) → deny.
put_contract "$REPO" feature/widget proposed
assert DENY "$REPO/src/x.ts" "$REPO" "feature branch, proposed contract"

# 7. Feature branch, active contract for this branch → allow.
put_contract "$REPO" feature/widget active
assert ALLOW "$REPO/src/x.ts" "$REPO" "feature branch, active contract"

# 8. Feature branch, active contract but for a DIFFERENT branch → deny.
put_contract "$REPO" feature/other active
assert DENY "$REPO/src/x.ts" "$REPO" "active contract for different branch"

echo
echo "passed: $pass  failed: $fail"
[ "$fail" -eq 0 ]
