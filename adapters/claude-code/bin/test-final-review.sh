#!/usr/bin/env bash
#
# Tests for final-review.js — proves the renderer deterministically assembles the
# mechanical facts (conceptual commits, diffstat, contract fields) from git + the
# active contract.
#
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
CLI="$HERE/contract.js"
FINAL="$HERE/final-review.js"
WORK="$(mktemp -d "${TMPDIR:-/tmp}/ai-sdlc-final-test.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT

export AI_SDLC_HOME="$WORK/home"
mkdir -p "$AI_SDLC_HOME"

pass=0
fail=0
check() { # check <label> <expected-substr>
  if printf '%s' "$OUT" | grep -qF "$2"; then printf '  ok   %s\n' "$1"; pass=$((pass+1));
  else printf '  FAIL %s — output missing "%s"\n' "$1" "$2"; fail=$((fail+1)); fi
}

REPO="$WORK/repo"
mkdir -p "$REPO"
git -C "$REPO" init -q -b main
git -C "$REPO" config user.email t@e.com
git -C "$REPO" config user.name t
git -C "$REPO" commit -q --allow-empty -m base
git -C "$REPO" checkout -q -b feature/z
echo a > "$REPO/a.txt"; git -C "$REPO" add a.txt; git -C "$REPO" commit -q -m "add a"
echo b > "$REPO/b.txt"; git -C "$REPO" add b.txt; git -C "$REPO" commit -q -m "add b"

# Create the contract via the CLI (so the state key matches), then set known content.
CP="$(cd "$REPO" && node "$CLI" new --branch feature/z --title "Add widget" --id t1)"
printf '%s' $'---\nid: t1\nstatus: proposed\nbranch: feature/z\n---\n\n# Add widget\n\n## Intent\nProvide a widget endpoint.\n\n## Verification plan\n- unit tests for widget\n\n## Exceptions and changed trade-offs\n- none; baseline policy checked\n\n## Uncertain\n- none material\n' > "$CP"
( cd "$REPO" && node "$CLI" activate --id t1 >/dev/null )

OUT="$( cd "$REPO" && node "$FINAL" )"

check "renders the title"            "Final review — Add widget"
check "surfaces the contract intent" "Provide a widget endpoint."
check "lists conceptual commit a"    "add a"
check "lists conceptual commit b"    "add b"
check "diffstat includes a.txt"      "a.txt"
check "diffstat includes b.txt"      "b.txt"
check "surfaces the verification plan" "unit tests for widget"
check "surfaces exceptions"          "none; baseline policy checked"
check "marks behavior narrative for the agent" "Fill in:"

echo
echo "passed: $pass  failed: $fail"
[ "$fail" -eq 0 ]
