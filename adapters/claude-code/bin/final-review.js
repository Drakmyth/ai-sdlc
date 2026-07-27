#!/usr/bin/env node
/**
 * final-review — assemble the concept-level final-review summary for a task.
 *
 * The mechanical facts (conceptual commits, diffstat, contract fields) are gathered
 * deterministically here so the summary cannot misrepresent them. The behavioral
 * narrative ("what changed for a user") is left for the agent to fill via /final-review
 * — those spots are marked. Reads the active contract for the branch; never edits.
 *
 * Usage (from within the repo): final-review.js [--branch <b>] [--id <id>] [--base <ref>]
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
  process.stderr.write(`final-review: ${message}\n`);
  process.exit(2);
}

function git(root, args) {
  try {
    return execSync(`git ${args}`, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

function refExists(root, ref) {
  try {
    execSync(`git rev-parse --verify ${ref}`, { cwd: root, stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

// Split the contract body into a map of "## Section" -> content.
function sections(text) {
  const body = text.replace(/^---\n[\s\S]*?\n---\n?/, '');
  const map = {};
  let current = null;
  let buf = [];
  for (const line of body.split('\n')) {
    const h = line.match(/^##\s+(.+?)\s*$/);
    if (h) {
      if (current) map[current] = buf.join('\n').trim();
      current = h[1];
      buf = [];
    } else if (current !== null) {
      buf.push(line);
    }
  }
  if (current) map[current] = buf.join('\n').trim();
  return map;
}

const flags = parseFlags(process.argv.slice(2));
const root = state.repoRoot(process.cwd());
if (!root) fail('not in a git repository');

const branch = typeof flags.branch === 'string' ? flags.branch : state.currentBranch(root);
const contracts = state.listContracts(root);
const target = flags.id
  ? contracts.find((c) => c.id === flags.id)
  : contracts.find((c) => c.status === 'active' && c.branch === branch) ||
    contracts.find((c) => c.branch === branch);
if (!target) fail('no matching contract; pass --id or --branch');

const text = fs.readFileSync(target.path, 'utf8');
const sec = sections(text);
const titleMatch = text.match(/^#\s+(.+)$/m);
const title = titleMatch ? titleMatch[1].trim() : target.id;

// Base = explicit --base, else merge-base with the first existing default branch.
const defaults = (state.readConfig().defaultBranches || ['main', 'master']).filter((b) => refExists(root, b));
let base = typeof flags.base === 'string' ? flags.base : '';
if (!base && defaults.length) base = git(root, `merge-base HEAD ${defaults[0]}`);

const commits = base ? git(root, `log --oneline ${base}..HEAD`) : git(root, 'log --oneline -20');
const diffstat = base ? git(root, `diff --stat ${base}..HEAD`) : '';

function show(name, fallback) {
  return sec[name] && sec[name].length ? sec[name] : (fallback || '_(not recorded)_');
}

const out = `# Final review — ${title}

- **Contract:** ${target.id}  **Branch:** ${branch}  **Base:** ${base ? base.slice(0, 12) : '(unknown)'}

## Requested outcome
${show('Intent')}

## Changed behavior
> _Fill in: the observable behavior change for a user of this code._

## Conceptual commits
${commits || '_(none on this branch above base)_'}

## Verification & baseline
${diffstat || '_(no diff against base)_'}

Verification plan:
${show('Verification plan')}

## Independent review & trajectory
${show('Completion evidence', '_(run /review and record findings, repair count, and outcome here)_')}

## Exceptions & changed trade-offs
${show('Exceptions and changed trade-offs')}

## Residual gaps / follow-up
${show('Uncertain', '_(state residual risk and any follow-up, or "none")_')}
`;

process.stdout.write(out);
