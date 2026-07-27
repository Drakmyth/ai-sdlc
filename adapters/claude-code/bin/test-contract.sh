#!/usr/bin/env bash
#
# Tests for the contract CLI, including an end-to-end check that a contract the CLI
# activates is the same contract the gate reads — i.e. writer and reader agree via
# lib/state.js. This is the property that makes /task actually unlock the gate.
#
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
CLI="$HERE/contract.js"
GATE="$HERE/../hooks/contract-gate.js"
WORK="$(mktemp -d "${TMPDIR:-/tmp}/ai-sdlc-cli-test.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT

export AI_SDLC_HOME="$WORK/home"
mkdir -p "$AI_SDLC_HOME"

pass=0
fail=0
check() { # check <label> <expected-substr> <actual>; empty expected means "expect empty output"
  local ok=1
  if [ -z "$2" ]; then
    [ -z "$3" ] || ok=0
  else
    printf '%s' "$3" | grep -qF "$2" || ok=0
  fi
  if [ "$ok" -eq 1 ]; then printf '  ok   %s\n' "$1"; pass=$((pass+1));
  else printf '  FAIL %s — expected "%s", got "%s"\n' "$1" "$2" "$3"; fail=$((fail+1)); fi
}

# gate_outcome <repo> <file> <branch-cwd> -> echoes ALLOW|DENY
gate_outcome() {
  local cwd="$1" file="$2"
  local payload out
  payload="$(printf '{"tool_name":"Edit","cwd":"%s","tool_input":{"file_path":"%s"}}' "$cwd" "$file")"
  out="$(printf '%s' "$payload" | node "$GATE" 2>/dev/null || true)"
  if printf '%s' "$out" | grep -q '"permissionDecision":"deny"'; then echo DENY; else echo ALLOW; fi
}

REPO="$WORK/repo"
mkdir -p "$REPO"
git -C "$REPO" init -q -b main
git -C "$REPO" config user.email t@e.com
git -C "$REPO" config user.name t
git -C "$REPO" commit -q --allow-empty -m init
git -C "$REPO" checkout -q -b feature/x

# new
out="$(cd "$REPO" && node "$CLI" new --branch feature/x --title "Do a thing" --id t1)"
check "new prints a path" "/contracts/t1.md" "$out"
check "new wrote a proposed contract" "status: proposed" "$(cat "$out")"
check "new recorded the branch" "branch: feature/x" "$(cat "$out")"

# active (none yet)
out="$(cd "$REPO" && node "$CLI" active --branch feature/x)"
check "no active contract before activation" "" "$out"

# gate denies before activation
check "gate DENIES before activation" "DENY" "$(gate_outcome "$REPO" "$REPO/src/x.ts")"

# activate
out="$(cd "$REPO" && node "$CLI" activate --id t1)"
check "activate confirms" "activated t1" "$out"
out="$(cd "$REPO" && node "$CLI" active --branch feature/x)"
check "active now reports t1" "t1" "$out"

# gate ALLOWS after activation — writer/reader agree
check "gate ALLOWS after activation" "ALLOW" "$(gate_outcome "$REPO" "$REPO/src/x.ts")"

# a different branch is still gated
git -C "$REPO" checkout -q -b feature/y
check "gate DENIES on a branch with no contract" "DENY" "$(gate_outcome "$REPO" "$REPO/src/x.ts")"

# list
out="$(cd "$REPO" && node "$CLI" list)"
check "list shows the contract" "active	feature/x	t1" "$out"

echo
echo "passed: $pass  failed: $fail"
[ "$fail" -eq 0 ]
