#!/usr/bin/env node
/**
 * verify-citations — deterministic check that every `path:line` citation in a work
 * contract resolves to a real location in the repository.
 *
 * This is what makes the investigation report *verifiable* rather than trusted: a
 * citation the user could open must actually exist. It does NOT judge whether the
 * investigation is correct or complete — only that its claims are anchored to real
 * code. (Correctness is the independent reviewer's job, a later increment.)
 *
 * Usage (run from within the target repository):
 *   verify-citations.js --branch <b>     # verify the active/target contract for a branch
 *   verify-citations.js --id <id>
 *   verify-citations.js --file <path>     # verify an explicit contract file (used by tests)
 *
 * Exit 0 if all citations resolve (or none present); exit 1 if any is unresolved.
 */
const fs = require('fs');
const path = require('path');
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
  process.stderr.write(`verify-citations: ${message}\n`);
  process.exit(2); // usage/environment error, distinct from a citation failure (1)
}

// Citations are backtick-wrapped `path:line` or `path:start-end`. Require the path
// to look like a file (contains "/" or a dotted extension) to avoid matching things
// like `key:1` that are not references.
function extractCitations(text) {
  const out = [];
  const re = /`([^`\s]+):(\d+)(?:-(\d+))?`/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    const p = m[1];
    if (!p.includes('/') && !/\.[A-Za-z0-9]+$/.test(p)) continue;
    out.push({ raw: m[0], file: p, start: Number(m[2]), end: m[3] ? Number(m[3]) : Number(m[2]) });
  }
  return out;
}

function lineCount(absPath) {
  const text = fs.readFileSync(absPath, 'utf8');
  if (text === '') return 0;
  const n = text.split('\n').length;
  // A trailing newline yields one empty final element; don't count it as a line.
  return text.endsWith('\n') ? n - 1 : n;
}

const flags = parseFlags(process.argv.slice(2));

const repoRoot = state.repoRoot(process.cwd());
if (!repoRoot) fail('not in a git repository');

let contractPath;
if (typeof flags.file === 'string') {
  contractPath = flags.file;
} else {
  const branch = typeof flags.branch === 'string' ? flags.branch : state.currentBranch(repoRoot);
  const contracts = state.listContracts(repoRoot);
  const target = flags.id
    ? contracts.find((c) => c.id === flags.id)
    : contracts.find((c) => c.status === 'active' && c.branch === branch) ||
      contracts.find((c) => c.branch === branch);
  if (!target) fail('no matching contract; pass --file, --id, or --branch');
  contractPath = target.path;
}

if (!fs.existsSync(contractPath)) fail(`contract file not found: ${contractPath}`);

const citations = extractCitations(fs.readFileSync(contractPath, 'utf8'));
if (citations.length === 0) {
  process.stdout.write('0 citations found.\n');
  process.exit(0);
}

let bad = 0;
for (const c of citations) {
  const abs = path.resolve(repoRoot, c.file);
  let status;
  if (!abs.startsWith(repoRoot + path.sep)) status = 'OUTSIDE-REPO';
  else if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) status = 'MISSING';
  else {
    const lines = lineCount(abs);
    status = c.start >= 1 && c.end <= lines && c.start <= c.end ? 'OK' : `OUT-OF-RANGE(${lines} lines)`;
  }
  if (status !== 'OK') bad++;
  process.stdout.write(`${status === 'OK' ? 'ok  ' : 'BAD '} ${c.raw} -> ${status}\n`);
}

process.stdout.write(`\n${citations.length - bad}/${citations.length} citations resolve.\n`);
process.exit(bad === 0 ? 0 : 1);
