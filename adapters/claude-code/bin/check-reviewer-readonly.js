#!/usr/bin/env node
/**
 * check-reviewer-readonly — deterministic guard that the review subagent cannot edit.
 *
 * "The reviewer reports, never edits" is an invariant. In Claude Code it is enforced
 * by the subagent's `tools` allowlist, so this check fails if the reviewer definition
 * grants any edit tool, or omits the allowlist entirely (which would inherit all
 * tools, including edit ones). It protects the invariant against a future careless
 * edit to the agent file.
 *
 * Usage: check-reviewer-readonly.js [--file <agent.md>]
 * Exit 0 if read-only; exit 1 if an edit tool is present or the allowlist is missing.
 */
const fs = require('fs');
const path = require('path');

const EDIT_TOOLS = ['Edit', 'Write', 'MultiEdit', 'NotebookEdit'];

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

const flags = parseFlags(process.argv.slice(2));
const file = typeof flags.file === 'string'
  ? flags.file
  : path.join(__dirname, '..', 'agents', 'contract-reviewer.md');

if (!fs.existsSync(file)) {
  process.stderr.write(`check-reviewer-readonly: agent file not found: ${file}\n`);
  process.exit(2);
}

const text = fs.readFileSync(file, 'utf8');
const fm = text.match(/^---\n([\s\S]*?)\n---/);
const toolsLine = fm && fm[1].match(/^tools:\s*(.+)$/m);

if (!toolsLine) {
  process.stdout.write('FAIL: no explicit `tools` allowlist — reviewer would inherit all tools (including edit).\n');
  process.exit(1);
}

const tools = toolsLine[1].split(',').map((t) => t.trim()).filter(Boolean);
const granted = tools.filter((t) => EDIT_TOOLS.includes(t));

if (granted.length > 0) {
  process.stdout.write(`FAIL: reviewer grants edit tool(s): ${granted.join(', ')}\n`);
  process.exit(1);
}

process.stdout.write(`ok: reviewer is read-only (tools: ${tools.join(', ')})\n`);
process.exit(0);
