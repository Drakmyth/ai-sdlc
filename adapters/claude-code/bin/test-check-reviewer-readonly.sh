#!/usr/bin/env bash
#
# Tests for check-reviewer-readonly.js — proves the "reviewer never edits" invariant
# is mechanically enforced by the agent's tools allowlist.
#
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
CHECK="$HERE/check-reviewer-readonly.js"
WORK="$(mktemp -d "${TMPDIR:-/tmp}/ai-sdlc-reviewer-test.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT

pass=0
fail=0
assert() { # assert <expected-exit> <file> <label>
  local expected="$1" file="$2" label="$3" rc=0
  node "$CHECK" --file "$file" >/dev/null 2>&1 || rc=$?
  if [ "$rc" -eq "$expected" ]; then printf '  ok   exit=%s  %s\n' "$rc" "$label"; pass=$((pass+1));
  else printf '  FAIL expected %s got %s — %s\n' "$expected" "$rc" "$label"; fail=$((fail+1)); fi
}

# Fixtures written with printf/$'...' (no heredocs) to keep arg parsing unambiguous.
printf '%s' $'---\nname: bad\ndescription: grants write\ntools: Read, Grep, Write\n---\nbody\n'  > "$WORK/writer.md"
printf '%s' $'---\nname: bad2\ndescription: no tools line\n---\nbody\n'                            > "$WORK/notools.md"
printf '%s' $'---\nname: good\ndescription: read only\ntools: Read, Grep, Glob, Bash\n---\nbody\n' > "$WORK/ro.md"

assert 0 "$HERE/../agents/contract-reviewer.md" "shipped contract-reviewer is read-only"
assert 1 "$WORK/writer.md"                       "agent granting Write fails"
assert 1 "$WORK/notools.md"                      "agent without a tools allowlist fails"
assert 0 "$WORK/ro.md"                           "read-only agent passes"

echo
echo "passed: $pass  failed: $fail"
[ "$fail" -eq 0 ]
