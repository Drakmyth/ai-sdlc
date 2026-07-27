#!/usr/bin/env bash
#
# Tests for check-install.js — proves the preflight detects an incomplete install
# (the condition that causes out-of-framework fallback) deterministically.
#
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
CHECK="$HERE/check-install.js"
WORK="$(mktemp -d "${TMPDIR:-/tmp}/ai-sdlc-install-test.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT

pass=0
fail=0
assert() { # assert <expected-exit> <claude-dir> <label>
  local expected="$1" dir="$2" label="$3" rc=0
  node "$CHECK" --claude-dir "$dir" >/dev/null 2>&1 || rc=$?
  if [ "$rc" -eq "$expected" ]; then printf '  ok   exit=%s  %s\n' "$rc" "$label"; pass=$((pass+1));
  else printf '  FAIL expected %s got %s — %s\n' "$expected" "$rc" "$label"; fail=$((fail+1)); fi
}

# A complete install.
C="$WORK/complete/.claude"
mkdir -p "$C/commands" "$C/skills/investigate" "$C/agents"
for f in task review final-review deliver; do : > "$C/commands/$f.md"; done
: > "$C/skills/investigate/SKILL.md"
: > "$C/agents/contract-reviewer.md"
printf '%s' '{"hooks":{"PreToolUse":[{"hooks":[{"command":"node contract-gate.js"}]}]}}' > "$C/settings.json"
assert 0 "$C" "complete install passes"

# Missing the agent.
rm "$C/agents/contract-reviewer.md"
assert 1 "$C" "missing agent fails"
: > "$C/agents/contract-reviewer.md" # restore

# Missing the skill.
rm "$C/skills/investigate/SKILL.md"
assert 1 "$C" "missing skill fails"
mkdir -p "$C/skills/investigate"; : > "$C/skills/investigate/SKILL.md"

# Missing the hook wiring.
printf '%s' '{"hooks":{}}' > "$C/settings.json"
assert 1 "$C" "missing gate hook wiring fails"

# Fully empty dir.
assert 1 "$WORK/empty" "empty install fails"

echo
echo "passed: $pass  failed: $fail"
[ "$fail" -eq 0 ]
