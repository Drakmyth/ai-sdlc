#!/usr/bin/env node
/**
 * PreToolUse gate — the load-bearing enforcement of the AI-native workflow.
 *
 * Refuses Edit/Write/MultiEdit unless an accepted work contract is active for the
 * current git branch, and refuses edits made directly on a default branch. This is
 * the deterministic realization of two workflow invariants that prose cannot
 * guarantee: "no mutation without an accepted contract" and "branch-first".
 *
 * Local-only, zero repository impact. Activation, config, and contract state all
 * live under the user's local home (see lib/state.js). Nothing is written into the
 * target repository, so no `.gitignore` entry is required.
 *
 * Activation is opt-OUT: the gate applies to every git repository except those
 * listed in `<home>/config.json` `disabledRepos` (matched by repo root path).
 *
 * Escape hatch: AI_SDLC_BYPASS=1 allows the edit but announces it on stderr.
 */
const fs = require('fs');
const path = require('path');
const state = require('../lib/state');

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

const repoRoot = state.repoRoot(existingAncestor);
if (!repoRoot) allow(); // Not in a git repository.

// Opt-out: repositories listed in config are exempt entirely.
const config = state.readConfig();
const disabled = (config.disabledRepos || []).map((p) => {
  try {
    return fs.realpathSync(p);
  } catch {
    return path.resolve(p);
  }
});
if (disabled.includes(repoRoot)) allow();

if (process.env.AI_SDLC_BYPASS === '1') {
  process.stderr.write('[ai-sdlc] contract gate bypassed via AI_SDLC_BYPASS=1\n');
  allow();
}

const defaultBranches = config.defaultBranches || ['main', 'master'];
const branch = state.currentBranch(repoRoot);
if (!branch) allow(); // Detached HEAD or unreadable ref — do not hard-block on git edge cases.

if (defaultBranches.includes(branch)) {
  deny(
    `Branch-first: you are on the default branch "${branch}". Create a dedicated work ` +
      `branch before editing. The workflow forbids mutating the default branch directly.`,
  );
}

if (!state.activeForBranch(repoRoot, branch)) {
  deny(
    `No accepted work contract is active for branch "${branch}". State the outcome via ` +
      `/task and get a contract accepted before editing.`,
  );
}

allow();
