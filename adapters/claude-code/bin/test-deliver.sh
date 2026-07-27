#!/usr/bin/env bash
#
# Tests for deliver.js — proves delivery preconditions and profile policy are
# deterministic (no network). deliver.js decides what is authorized; it never pushes,
# opens PRs, or merges.
#
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
CLI="$HERE/contract.js"
DELIVER="$HERE/deliver.js"
WORK="$(mktemp -d "${TMPDIR:-/tmp}/ai-sdlc-deliver-test.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT

export AI_SDLC_HOME="$WORK/home"
mkdir -p "$AI_SDLC_HOME"

pass=0
fail=0
run() { ( cd "$REPO" && node "$DELIVER" ) 2>/dev/null; }   # echoes plan; rc via $?
expect_rc() { # expect_rc <expected> <label>
  local expected="$1" label="$2" rc=0
  run >/dev/null || rc=$?
  if [ "$rc" -eq "$expected" ]; then printf '  ok   exit=%s  %s\n' "$rc" "$label"; pass=$((pass+1));
  else printf '  FAIL expected exit %s got %s — %s\n' "$expected" "$rc" "$label"; fail=$((fail+1)); fi
}
expect_out() { # expect_out <substr> <label>
  local out; out="$(run || true)"
  if printf '%s' "$out" | grep -qF "$1"; then printf '  ok   %s\n' "$2"; pass=$((pass+1));
  else printf '  FAIL %s — plan missing "%s"\n' "$2" "$1"; fail=$((fail+1)); fi
}

REPO="$WORK/repo"
mkdir -p "$REPO"
git -C "$REPO" init -q -b main
git -C "$REPO" config user.email t@e.com
git -C "$REPO" config user.name t
git -C "$REPO" commit -q --allow-empty -m base

# 1. On default branch -> precondition fail
expect_rc 2 "refuses delivery from default branch"

git -C "$REPO" checkout -q -b feat/x

# 2. Work branch but no active contract -> fail
expect_rc 2 "fails with no active contract"

# Create + activate a contract, but no commits yet above base
( cd "$REPO" && node "$CLI" new --branch feat/x --title "Add thing" --id d1 >/dev/null && node "$CLI" activate --id d1 >/dev/null )

# 3. Active contract but no commits above base -> fail
expect_rc 2 "fails with nothing to deliver"

# Add a commit
echo x > "$REPO/x.txt"; git -C "$REPO" add x.txt; git -C "$REPO" commit -q -m "add x"

# 4. Deliverable, default profile (professional) -> exit 0, PR gated
expect_rc 0 "deliverable on work branch with commits"
expect_out "profile: professional" "defaults to professional profile"
expect_out "pr: gated"             "professional gates PR creation"
expect_out "merge: never"          "never authorizes merge"
expect_out "title: Add thing"      "carries the contract title"

# 5. Personal profile -> PR permitted
printf '%s' '{"profile":"personal"}' > "$AI_SDLC_HOME/config.json"
expect_out "profile: personal" "reads personal profile from config"
expect_out "pr: permitted"     "personal permits PR creation"

echo
echo "passed: $pass  failed: $fail"
[ "$fail" -eq 0 ]
