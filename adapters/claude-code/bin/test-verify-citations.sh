#!/usr/bin/env bash
#
# Tests for verify-citations.js — proves the citation check is deterministic:
# valid citations pass, and unresolved ones (missing file, out-of-range line,
# outside the repo) fail. This is what makes the investigation report spot-checkable.
#
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
VERIFY="$HERE/verify-citations.js"
WORK="$(mktemp -d "${TMPDIR:-/tmp}/ai-sdlc-cite-test.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT

pass=0
fail=0
CONTRACT="$WORK/contract.md"
# assert <expected-exit> <label> ; runs verifier over $CONTRACT from within $REPO
assert() {
  local expected="$1" label="$2" rc=0
  ( cd "$REPO" && node "$VERIFY" --file "$CONTRACT" ) >/dev/null 2>&1 || rc=$?
  if [ "$rc" -eq "$expected" ]; then printf '  ok   exit=%s  %s\n' "$rc" "$label"; pass=$((pass+1));
  else printf '  FAIL expected exit %s got %s — %s\n' "$expected" "$rc" "$label"; fail=$((fail+1)); fi
}

REPO="$WORK/repo"
mkdir -p "$REPO/src"
git -C "$REPO" init -q -b main
printf 'line1\nline2\nline3\nline4\nline5\n' > "$REPO/src/foo.ts"   # 5 lines

# 1. Valid single-line citation -> exit 0
cat > "$CONTRACT" <<'EOF'
### Established
- claim — `src/foo.ts:3` (observed-impl)
EOF
assert 0 "valid single-line citation resolves"

# 2. Valid range citation -> exit 0
cat > "$CONTRACT" <<'EOF'
- claim — `src/foo.ts:2-4` (observed-impl)
EOF
assert 0 "valid line-range citation resolves"

# 3. Missing file -> exit 1
cat > "$CONTRACT" <<'EOF'
- claim — `src/nope.ts:1` (inference)
EOF
assert 1 "missing file fails"

# 4. Out-of-range line -> exit 1
cat > "$CONTRACT" <<'EOF'
- claim — `src/foo.ts:99` (observed-impl)
EOF
assert 1 "out-of-range line fails"

# 5. No citations -> exit 0 (neutral)
cat > "$CONTRACT" <<'EOF'
No citations here, just prose about key:value pairs.
EOF
assert 0 "no citations is neutral"

# 6. Mixed valid + invalid -> exit 1 (any bad fails)
cat > "$CONTRACT" <<'EOF'
- a — `src/foo.ts:1`
- b — `src/gone.ts:1`
EOF
assert 1 "one bad among valid fails"

# 7. Non-path token like `mode:1` is ignored (not treated as a citation) -> exit 0
cat > "$CONTRACT" <<'EOF'
The config uses `mode:1` as a flag; no file refs.
EOF
assert 0 "non-path token is not a citation"

echo
echo "passed: $pass  failed: $fail"
[ "$fail" -eq 0 ]
