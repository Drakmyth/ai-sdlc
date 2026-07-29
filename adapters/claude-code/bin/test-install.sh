#!/usr/bin/env bash
#
# Tests for install.js — proves the self-hosting install is PORTABLE: it references
# the adapter only via `${CLAUDE_PROJECT_DIR}/<rel>` (hooks) and the relative adapter
# path (commands/skill), never an absolute machine-specific path, so the resulting
# `.claude/` can be committed and self-hosts from any clone. Also proves idempotency,
# preservation of unrelated settings, and the out-of-scope refusal.
#
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
ADAPTER="$(cd "$HERE/.." && pwd)"
CHECK="$HERE/check-install.js"
WORK="$(mktemp -d "${TMPDIR:-/tmp}/ai-sdlc-install-test.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT

pass=0
fail=0
ok()   { printf '  ok   %s\n' "$1"; pass=$((pass+1)); }
bad()  { printf '  FAIL %s\n' "$1"; fail=$((fail+1)); }
check(){ if [ "$1" = "$2" ]; then ok "$3"; else printf '  FAIL %s — expected "%s" got "%s"\n' "$3" "$2" "$1"; fail=$((fail+1)); fi; }

# Build a self-hosting repo: a git repo containing a copy of the adapter at the same
# relative path (adapters/claude-code), then run the copied installer.
REPO="$WORK/repo"
mkdir -p "$REPO/adapters"
cp -R "$ADAPTER" "$REPO/adapters/claude-code"
git -C "$REPO" init -q
INSTALL="$REPO/adapters/claude-code/bin/install.js"

node "$INSTALL" >/dev/null
C="$REPO/.claude"

# 1. Every component kind installed and the preflight passes.
rc=0; node "$CHECK" --claude-dir "$C" >/dev/null 2>&1 || rc=$?
check "$rc" 0 "check-install passes on the produced .claude"

# 2. No absolute path anywhere in the produced install.
if grep -rq "$HOME" "$C" 2>/dev/null || grep -rq '/Users/' "$C" 2>/dev/null; then
  bad "produced .claude contains an absolute path"
else ok "no absolute path in produced .claude"; fi

# 3. No unresolved placeholder left behind.
if grep -rq '<AI_SDLC_ADAPTER>' "$C" 2>/dev/null || grep -rq '\$CC' "$C" 2>/dev/null; then
  bad "produced .claude contains an unresolved placeholder"
else ok "no unresolved placeholder (\$CC / <AI_SDLC_ADAPTER>)"; fi

# 4. Hooks reference the adapter via the portable ${CLAUDE_PROJECT_DIR} placeholder.
if grep -q '${CLAUDE_PROJECT_DIR}/adapters/claude-code/hooks/contract-gate.js' "$C/settings.json"; then
  ok "gate hook uses \${CLAUDE_PROJECT_DIR}"
else bad "gate hook does not use \${CLAUDE_PROJECT_DIR}"; fi

# 5. Commands reference the adapter via the relative path (agent runs from repo root).
if grep -q '"adapters/claude-code/bin/check-install.js"' "$C/commands/task.md"; then
  ok "command uses the relative adapter path"
else bad "command does not use the relative adapter path"; fi

# 6. The investigate skill had its $CC substituted too.
if grep -q 'adapters/claude-code/bin/verify-citations.js' "$C/skills/investigate/SKILL.md"; then
  ok "investigate skill \$CC substituted"
else bad "investigate skill \$CC not substituted"; fi

# 7. Portable across clones: copy .claude under a different root; preflight still OK.
CLONE="$WORK/clone"; mkdir -p "$CLONE"; cp -R "$C" "$CLONE/.claude"
rc=0; node "$CHECK" --claude-dir "$CLONE/.claude" >/dev/null 2>&1 || rc=$?
check "$rc" 0 "produced .claude self-hosts from a different root (no re-substitution)"

# 8. Idempotent + preserves unrelated settings: seed an unrelated key and hook group,
# re-run, and confirm our hook is not duplicated and the unrelated content survives.
node -e '
const fs=require("fs"),p=process.argv[1];
const s=JSON.parse(fs.readFileSync(p,"utf8"));
s.model="opus";
s.hooks.SessionStart.push({hooks:[{type:"command",command:"echo unrelated"}]});
fs.writeFileSync(p,JSON.stringify(s,null,2));
' "$C/settings.json"
node "$INSTALL" >/dev/null
refs="$(grep -c 'check-install.js' "$C/settings.json" || true)"
check "$refs" 1 "re-run does not duplicate our hook entry"
model="$(node -e 'console.log(require(process.argv[1]).model)' "$C/settings.json")"
check "$model" opus "re-run preserves unrelated settings"

# 9. Out-of-scope refusals — two distinct guards in install.js.
NOGIT="$WORK/nogit"; mkdir -p "$NOGIT/adapters"
cp -R "$ADAPTER" "$NOGIT/adapters/claude-code"
# (a) adapter not inside any git repository and no --repo-root override -> refuse.
rc=0; node "$NOGIT/adapters/claude-code/bin/install.js" >/dev/null 2>&1 || rc=$?
if [ "$rc" -ne 0 ]; then ok "refuses when the adapter is not inside a git repository"; else bad "did not refuse a non-git target"; fi
# (b) --repo-root supplied but it does not contain the adapter -> refuse.
rc=0; node "$NOGIT/adapters/claude-code/bin/install.js" --repo-root "$WORK/elsewhere" >/dev/null 2>&1 || rc=$?
if [ "$rc" -ne 0 ]; then ok "refuses when the adapter is not inside the target repo"; else bad "did not refuse an out-of-scope target"; fi

echo
echo "passed: $pass  failed: $fail"
[ "$fail" -eq 0 ]
