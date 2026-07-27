#!/usr/bin/env node
/**
 * contract — deterministic management of local work-contract state.
 *
 * The /task command drives this so contract creation/activation is deterministic
 * and the frontmatter the gate reads is always well-formed. Shares lib/state.js
 * with the gate, so both agree on the state layout.
 *
 * Usage:
 *   contract new  --branch <b> --title "<outcome>" [--id <id>] [--force]
 *   contract activate (--id <id> | --branch <b>)
 *   contract active   [--branch <b>]      # prints "<id>\t<path>" if one is active
 *   contract list                          # prints "<status>\t<branch>\t<id>" per contract
 *   contract path     --id <id>            # prints the contract file path
 *
 * Runs from within the target repository (uses cwd to resolve the repo root).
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
    if (next === undefined || next.startsWith('--')) {
      flags[key] = true;
    } else {
      flags[key] = next;
      i++;
    }
  }
  return flags;
}

function fail(message) {
  process.stderr.write(`contract: ${message}\n`);
  process.exit(1);
}

function slug(text) {
  return (text || 'task')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'task';
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function skeleton({ id, branch, title }) {
  const date = today();
  return `---
id: ${id}
status: proposed
impact: substantive
risk: normal
branch: ${branch}
created: ${date}
updated: ${date}
revision: 1
---

# ${title}

## Intent

<Observable outcome. Distinguish requested outcome from a proposed solution.>

## Scope

-

## Evidence and investigation

- Examined:
- Established:
- Uncertain:
- Sufficient because:

## Proposed approach

1.

## Verification plan

-

## Decisions required

- none

## Exceptions and changed trade-offs

- none; baseline policy checked
`;
}

function setStatus(filePath, status) {
  let text = fs.readFileSync(filePath, 'utf8');
  text = text.replace(/^status:.*$/m, `status: ${status}`);
  text = text.replace(/^updated:.*$/m, `updated: ${today()}`);
  fs.writeFileSync(filePath, text);
}

function resolveTarget(root, flags) {
  const all = state.listContracts(root);
  if (flags.id) return all.find((c) => c.id === flags.id) || null;
  const branch = flags.branch || state.currentBranch(root);
  const forBranch = all.filter((c) => c.branch === branch);
  if (forBranch.length === 0) return null;
  if (forBranch.length > 1) fail(`multiple contracts for branch "${branch}"; pass --id`);
  return forBranch[0];
}

const [cmd, ...rest] = process.argv.slice(2);
const flags = parseFlags(rest);

const root = state.repoRoot(process.cwd());
if (!root) fail('not in a git repository');

switch (cmd) {
  case 'new': {
    const branch = flags.branch || state.currentBranch(root);
    if (!branch) fail('could not determine branch; pass --branch');
    const title = typeof flags.title === 'string' ? flags.title : 'Untitled outcome';
    const id = typeof flags.id === 'string' ? flags.id : `${today()}-${slug(title)}`;
    const dir = state.contractsDir(root);
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `${id}.md`);
    if (fs.existsSync(file) && !flags.force) fail(`contract "${id}" already exists (use --force)`);
    fs.writeFileSync(file, skeleton({ id, branch, title }));
    process.stdout.write(`${file}\n`);
    break;
  }
  case 'activate': {
    const target = resolveTarget(root, flags);
    if (!target) fail('no matching contract; pass --id or --branch');
    setStatus(target.path, 'active');
    process.stdout.write(`activated ${target.id}\n`);
    break;
  }
  case 'active': {
    const branch = flags.branch || state.currentBranch(root);
    const c = state.activeForBranch(root, branch);
    if (c) process.stdout.write(`${c.id}\t${c.path}\n`);
    break;
  }
  case 'list': {
    for (const c of state.listContracts(root)) {
      process.stdout.write(`${c.status}\t${c.branch}\t${c.id}\n`);
    }
    break;
  }
  case 'path': {
    const target = resolveTarget(root, flags);
    if (!target) fail('no matching contract; pass --id or --branch');
    process.stdout.write(`${target.path}\n`);
    break;
  }
  default:
    fail('usage: contract <new|activate|active|list|path> [--branch B] [--title T] [--id ID] [--force]');
}
