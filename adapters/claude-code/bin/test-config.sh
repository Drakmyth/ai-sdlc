#!/usr/bin/env bash
#
# Tests for config.js — proves policy resolution with defaults and fail-safe fallback.
#
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
CFG="$HERE/config.js"
WORK="$(mktemp -d "${TMPDIR:-/tmp}/ai-sdlc-config-test.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT

export AI_SDLC_HOME="$WORK/home"
mkdir -p "$AI_SDLC_HOME"

pass=0
fail=0
check() { # check <key> <expected> <label>
  local got; got="$(node "$CFG" "$1")"
  if [ "$got" = "$2" ]; then printf '  ok   %s\n' "$3"; pass=$((pass+1));
  else printf '  FAIL %s — expected "%s" got "%s"\n' "$3" "$2" "$got"; fail=$((fail+1)); fi
}

# No config -> defaults
check pushPolicy per-commit    "pushPolicy defaults to per-commit"
check profile    professional  "profile defaults to professional"

# Configured values
printf '%s' '{"pushPolicy":"at-delivery","profile":"personal"}' > "$AI_SDLC_HOME/config.json"
check pushPolicy at-delivery "reads configured pushPolicy"
check profile    personal    "reads configured profile"

# Invalid value -> fail safe to default
printf '%s' '{"pushPolicy":"whenever"}' > "$AI_SDLC_HOME/config.json"
check pushPolicy per-commit "invalid pushPolicy falls back to default"

echo
echo "passed: $pass  failed: $fail"
[ "$fail" -eq 0 ]
