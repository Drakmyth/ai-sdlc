#!/usr/bin/env node
/**
 * install — self-install the adapter into a repo that CONTAINS it (the self-hosting
 * case, like ai-sdlc itself). Produces a `.claude/` that references the adapter with
 * ONLY portable paths, so it can be committed and any clone self-hosts with zero
 * manual path substitution or re-syncing:
 *
 *   - Hooks (executed by Claude Code) use `${CLAUDE_PROJECT_DIR}/<rel>/...`. That
 *     placeholder is a documented hook path field that resolves to the git project
 *     root, so it is machine-independent.
 *   - Commands and the investigate skill (bash run by the agent from the repo root)
 *     use the relative adapter path `<rel>` in place of the `$CC` placeholder. The
 *     placeholder is NOT set in the agent's Bash environment, so a relative path under
 *     the existing "run from the repository root" contract is what is portable there.
 *
 * Out of scope (refused): a repo that does not contain the adapter, and plugin/global
 * (`~/.claude`) packaging. The installer is always run from within the adapter, so the
 * self-hosting invariant is "the adapter lives inside the current git repository".
 *
 * Idempotent: re-running overwrites the copied components and replaces (not
 * duplicates) the adapter's own hook entries, preserving any unrelated settings.
 *
 * Usage: install.js [--repo-root <dir>]
 *   --repo-root  override the target repo root (default: git toplevel of the adapter);
 *                the `.claude/` is written under it. Mainly for hermetic tests.
 */
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ADAPTER_DIR = path.resolve(__dirname, '..');

function parseFlags(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) continue;
    const key = argv[i].slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) flags[key] = true;
    else { flags[key] = next; i++; }
  }
  return flags;
}

function fail(message) {
  process.stderr.write(`install: ${message}\n`);
  process.exit(1);
}

function gitToplevel(fromDir) {
  try {
    return execSync('git rev-parse --show-toplevel', {
      cwd: fromDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
}

// Copy `.md` files with the `$CC` placeholder resolved to the relative adapter path;
// copy every other file byte-for-byte. Recurses into subdirectories.
function copyTree(srcDir, destDir, rel) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const src = path.join(srcDir, entry.name);
    const dest = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyTree(src, dest, rel);
    } else if (entry.name.endsWith('.md')) {
      fs.writeFileSync(dest, fs.readFileSync(src, 'utf8').split('$CC').join(rel));
    } else {
      fs.copyFileSync(src, dest);
    }
  }
}

// Merge the adapter's hook snippet into an existing settings.json without clobbering
// unrelated keys or hooks, and without duplicating our own entries on re-run.
const OUR_SCRIPTS = /check-install\.js|contract-gate\.js/;

function referencesOurScripts(group) {
  return (group.hooks || []).some((h) => OUR_SCRIPTS.test(h.command || ''));
}

function mergeSettings(existing, snippetHooks) {
  const merged = { ...existing };
  const hooks = { ...(existing.hooks || {}) };
  for (const [event, groups] of Object.entries(snippetHooks)) {
    const kept = (hooks[event] || []).filter((g) => !referencesOurScripts(g));
    hooks[event] = [...kept, ...groups];
  }
  merged.hooks = hooks;
  return merged;
}

const flags = parseFlags(process.argv.slice(2));

const repoRoot = typeof flags['repo-root'] === 'string'
  ? path.resolve(flags['repo-root'])
  : gitToplevel(ADAPTER_DIR);
if (!repoRoot) fail('the adapter is not inside a git repository — self-install applies only to a repo that contains the adapter');

const rel = path.relative(repoRoot, ADAPTER_DIR);
if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
  fail(`the adapter (${ADAPTER_DIR}) is not inside the target repo (${repoRoot}); self-install applies only to the self-hosting case`);
}
// Normalize to forward slashes so committed paths are portable across platforms.
const relPosix = rel.split(path.sep).join('/');

const claudeDir = path.join(repoRoot, '.claude');

// 1. Commands + 2. Skills + 3. Agents — copy with `$CC` -> relative adapter path.
for (const kind of ['commands', 'skills', 'agents']) {
  const srcDir = path.join(ADAPTER_DIR, kind);
  if (fs.existsSync(srcDir)) copyTree(srcDir, path.join(claudeDir, kind), relPosix);
}

// 4. Hooks — merge the snippet with `<AI_SDLC_ADAPTER>` -> `${CLAUDE_PROJECT_DIR}/<rel>`.
const snippetRaw = fs.readFileSync(path.join(ADAPTER_DIR, 'settings.snippet.json'), 'utf8')
  .split('<AI_SDLC_ADAPTER>').join('${CLAUDE_PROJECT_DIR}/' + relPosix);
const snippet = JSON.parse(snippetRaw);
delete snippet['//'];

const settingsPath = path.join(claudeDir, 'settings.json');
let existing = {};
if (fs.existsSync(settingsPath)) {
  try {
    existing = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
  } catch {
    fail(`existing ${settingsPath} is not valid JSON; fix or remove it before re-running`);
  }
}
const merged = mergeSettings(existing, snippet.hooks || {});
fs.mkdirSync(claudeDir, { recursive: true });
fs.writeFileSync(settingsPath, JSON.stringify(merged, null, 2) + '\n');

process.stdout.write(
  `ai-sdlc installed into ${claudeDir}\n` +
    `  adapter (portable): \${CLAUDE_PROJECT_DIR}/${relPosix} (hooks), ${relPosix} (commands/skill)\n` +
    `  commands, skills, agents copied; gate + preflight hooks wired in settings.json\n` +
    `Commit .claude/ to self-host: any clone runs the workflow with no path substitution.\n`,
);
