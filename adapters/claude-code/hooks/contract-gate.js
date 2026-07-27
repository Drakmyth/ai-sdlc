#!/usr/bin/env node
/**
 * PreToolUse gate — the load-bearing enforcement of the AI-native workflow.
 *
 * Refuses Edit/Write/MultiEdit unless an accepted work contract is active for the
 * current git branch, and refuses edits made directly on a default branch. This is
 * the deterministic realization of two workflow invariants that prose cannot
 * guarantee: "no mutation without an accepted contract" and "branch-first".
 *
 * Local-only, zero repository impact. Activation, configuration, and contract state
 * all live under the user's local home (default `~/.ai-sdlc/`, overridable with
 * AI_SDLC_HOME). Nothing is ever written into the target repository, so no
 * `.gitignore` entry is required and teammates/CI are unaffected.
 *
 * Activation is opt-OUT: the gate applies to every git repository except those
 * listed in `<home>/config.json` `disabledRepos` (matched by repo root path).
 *
 * State layout (engine semantics; see adapter README):
 *   <home>/config.json                         { disabledRepos: [], defaultBranches: [] }
 *   <home>/state/<repo-key>/contracts/<id>.md  work contracts (YAML frontmatter)
 * A contract is "active for this branch" when its frontmatter has `status: active`
 * and `branch:` equal to the current branch. <repo-key> is the sanitized repo root.
 *
 * Escape hatch: AI_SDLC_BYPASS=1 allows the edit but announces it on stderr, keeping
 * exceptional overrides visible rather than silent.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execSync } = require('child_process');

const HOME = process.env.AI_SDLC_HOME || path.join(os.homedir(), '.ai-sdlc');

function readStdin() {
  try {
    return fs.readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

function allow() {
  process.exit(0);
}

function deny(reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: reason,
      },
    }),
  );
  process.exit(0);
}

function git(repoRoot, args) {
  return execSync(`git ${args}`, { cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
}

function repoRootOf(dir) {
  try {
    return execSync('git rev-parse --show-toplevel', { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

// The edited file's directory may not exist yet (a Write creating a new path), so
// walk up to the nearest existing ancestor to anchor git and symlink resolution.
function nearestExistingDir(startDir) {
  let dir = startDir;
  while (dir && !fs.existsSync(dir)) {
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
  return dir;
}

function realpathOrSelf(p) {
  try {
    return fs.realpathSync(p);
  } catch {
    return path.resolve(p);
  }
}

function readConfig() {
  try {
    return JSON.parse(fs.readFileSync(path.join(HOME, 'config.json'), 'utf8'));
  } catch {
    return {};
  }
}

function contractsDirFor(repoRoot) {
  const key = repoRoot.replace(/[^A-Za-z0-9._-]/g, '_');
  return path.join(HOME, 'state', key, 'contracts');
}

// A minimal frontmatter reader — enough to resolve branch + status without a YAML
// dependency. Reads only the leading `---` fenced block.
function frontmatter(contractPath) {
  const text = fs.readFileSync(contractPath, 'utf8');
  const match = text.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return {};
  const fields = {};
  for (const line of match[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) fields[kv[1]] = kv[2].trim();
  }
  return fields;
}

function activeContractForBranch(repoRoot, branch) {
  const dir = contractsDirFor(repoRoot);
  if (!fs.existsSync(dir)) return null;
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.md')) continue;
    const fm = frontmatter(path.join(dir, file));
    if (fm.status === 'active' && fm.branch === branch) return file;
  }
  return null;
}

let payload = {};
try {
  payload = JSON.parse(readStdin() || '{}');
} catch {
  payload = {};
}

const input = payload.tool_input || {};
const filePath = typeof input.file_path === 'string' ? input.file_path : '';
if (!filePath) allow(); // No target to scope; nothing to enforce.

const editDirLogical = path.isAbsolute(filePath)
  ? path.dirname(filePath)
  : payload.cwd || process.cwd();
const existingAncestor = nearestExistingDir(editDirLogical);
if (!existingAncestor) allow();

const repoRoot = repoRootOf(realpathOrSelf(existingAncestor));
if (!repoRoot) allow(); // Not in a git repository.

// Opt-out: repositories listed in config are exempt entirely.
const config = readConfig();
const disabled = (config.disabledRepos || []).map(realpathOrSelf);
if (disabled.includes(repoRoot)) allow();

if (process.env.AI_SDLC_BYPASS === '1') {
  process.stderr.write('[ai-sdlc] contract gate bypassed via AI_SDLC_BYPASS=1\n');
  allow();
}

const defaultBranches = config.defaultBranches || ['main', 'master'];

let branch;
try {
  branch = git(repoRoot, 'rev-parse --abbrev-ref HEAD');
} catch {
  allow(); // Detached HEAD or unreadable ref — do not hard-block on git edge cases.
}

if (defaultBranches.includes(branch)) {
  deny(
    `Branch-first: you are on the default branch "${branch}". Create a dedicated work ` +
      `branch before editing. The workflow forbids mutating the default branch directly.`,
  );
}

if (!activeContractForBranch(repoRoot, branch)) {
  deny(
    `No accepted work contract is active for branch "${branch}". State the outcome via ` +
      `/task and get a contract accepted before editing. (Skeleton: add a contract with ` +
      `"status: active" and "branch: ${branch}" under ${contractsDirFor(repoRoot)}.)`,
  );
}

allow();
