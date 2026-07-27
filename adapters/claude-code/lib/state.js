/**
 * AI-SDLC contract state — single source of truth for the local state layout.
 *
 * The gate (reader) and the /task CLI (writer) both depend on this module so they
 * can never disagree about where contracts live or how "active for this branch" is
 * resolved. State is local-only (never in the target repo):
 *
 *   <home>/config.json                         { disabledRepos: [], defaultBranches: [] }
 *   <home>/state/<repo-key>/contracts/<id>.md  work contracts (YAML frontmatter)
 *
 * <home> is AI_SDLC_HOME or ~/.ai-sdlc. <repo-key> is the sanitized repo root path;
 * because git rev-parse returns the canonical (symlink-resolved) root, reader and
 * writer derive the same key from any starting directory inside the repo.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execSync } = require('child_process');

function home() {
  return process.env.AI_SDLC_HOME || path.join(os.homedir(), '.ai-sdlc');
}

function readConfig() {
  try {
    return JSON.parse(fs.readFileSync(path.join(home(), 'config.json'), 'utf8'));
  } catch {
    return {};
  }
}

function git(cwd, args) {
  return execSync(`git ${args}`, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
}

function repoRoot(fromDir) {
  try {
    return git(fromDir, 'rev-parse --show-toplevel');
  } catch {
    return null;
  }
}

function currentBranch(repoRootDir) {
  try {
    return git(repoRootDir, 'rev-parse --abbrev-ref HEAD');
  } catch {
    return null;
  }
}

function repoKey(root) {
  return root.replace(/[^A-Za-z0-9._-]/g, '_');
}

function contractsDir(root) {
  return path.join(home(), 'state', repoKey(root), 'contracts');
}

// Minimal leading-`---` frontmatter reader — avoids a YAML dependency.
function parseFrontmatter(text) {
  const match = text.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return {};
  const fields = {};
  for (const line of match[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) fields[kv[1]] = kv[2].trim();
  }
  return fields;
}

function listContracts(root) {
  const dir = contractsDir(root);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((file) => {
      const full = path.join(dir, file);
      const fm = parseFrontmatter(fs.readFileSync(full, 'utf8'));
      return { file, path: full, id: fm.id, status: fm.status, branch: fm.branch };
    });
}

function activeForBranch(root, branch) {
  return listContracts(root).find((c) => c.status === 'active' && c.branch === branch) || null;
}

function refExists(root, ref) {
  try {
    execSync(`git rev-parse --verify ${ref}`, { cwd: root, stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

// The commit this branch forked from: merge-base with the first existing default
// branch. Returns null if no default branch exists locally. Shared by final-review
// and delivery so they compute the same base.
function defaultBase(root) {
  const defaults = (readConfig().defaultBranches || ['main', 'master']).filter((b) => refExists(root, b));
  if (!defaults.length) return null;
  try {
    return git(root, `merge-base HEAD ${defaults[0]}`);
  } catch {
    return null;
  }
}

module.exports = {
  home,
  readConfig,
  repoRoot,
  currentBranch,
  repoKey,
  contractsDir,
  parseFrontmatter,
  listContracts,
  activeForBranch,
  refExists,
  defaultBase,
};
