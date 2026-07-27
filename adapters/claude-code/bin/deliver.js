#!/usr/bin/env node
/**
 * deliver — validate delivery preconditions and resolve the delivery plan per the
 * active environment profile. Does NOT itself push or open PRs; it decides what is
 * authorized and prints a plan the /deliver command executes under the required human
 * gates. Never authorizes merge.
 *
 * Profiles (config.json `profile`, default "professional"):
 *   professional — push the verified branch; PR creation gated on explicit approval.
 *   personal     — push the verified branch; PR creation permitted for final review.
 * Both: never merge.
 *
 * Usage (from within the repo): deliver.js [--branch <b>] [--id <id>]
 * Exit 0 with a plan if deliverable; exit 2 if a precondition fails.
 */
const fs = require('fs');
const { execSync } = require('child_process');
const state = require('../lib/state');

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
  process.stderr.write(`deliver: ${message}\n`);
  process.exit(2);
}

function git(root, args) {
  try {
    return execSync(`git ${args}`, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

const flags = parseFlags(process.argv.slice(2));
const root = state.repoRoot(process.cwd());
if (!root) fail('not in a git repository');

const config = state.readConfig();
const branch = typeof flags.branch === 'string' ? flags.branch : state.currentBranch(root);

// Precondition: not on a default branch.
const defaults = config.defaultBranches || ['main', 'master'];
if (defaults.includes(branch)) fail(`refusing to deliver from default branch "${branch}"`);

// Precondition: an active contract exists for this branch.
const contracts = state.listContracts(root);
const contract = flags.id
  ? contracts.find((c) => c.id === flags.id)
  : contracts.find((c) => c.status === 'active' && c.branch === branch);
if (!contract) fail(`no active contract for branch "${branch}"`);

// Precondition: there is something to deliver (commits above the fork point).
const base = state.defaultBase(root);
const commitCount = base
  ? git(root, `rev-list --count ${base}..HEAD`)
  : git(root, 'rev-list --count HEAD');
if (!commitCount || Number(commitCount) === 0) fail('no commits to deliver above the base');

const profile = config.profile === 'personal' ? 'personal' : 'professional';
const prPolicy = profile === 'personal' ? 'permitted' : 'gated';
const remote = git(root, 'remote') .split('\n')[0] || 'origin';

const text = fs.readFileSync(contract.path, 'utf8');
const titleMatch = text.match(/^#\s+(.+)$/m);
const title = titleMatch ? titleMatch[1].trim() : contract.id;

process.stdout.write(
  [
    `profile: ${profile}`,
    `branch: ${branch}`,
    `base: ${base ? base.slice(0, 12) : '(unknown)'}`,
    `commits: ${commitCount}`,
    `remote: ${remote}`,
    `push: auto`,
    `pr: ${prPolicy}`,
    `merge: never`,
    `title: ${title}`,
    '',
  ].join('\n'),
);
