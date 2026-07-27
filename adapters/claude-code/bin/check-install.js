#!/usr/bin/env node
/**
 * check-install — deterministic preflight that all four adapter component kinds are
 * installed where the harness loads them: the gate hook, commands, skills, and
 * agents. A missing piece is what makes the loop fall back to out-of-framework
 * defaults mid-flow (e.g. the reviewer agent not found → a general-purpose
 * substitute that is not read-only). This turns that into a loud, early failure.
 *
 * With --claude-dir, only that directory is inspected (hermetic, for tests). Without
 * it, both the project `.claude` (cwd) and the user `~/.claude` are inspected, and a
 * component counts as present if found in either (project OR global install).
 *
 * Usage: check-install.js [--claude-dir <dir>]
 * Exit 0 if complete; exit 1 if any required component is missing.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const REQUIRED = {
  commands: ['task.md', 'review.md', 'final-review.md', 'deliver.md'],
  skills: ['investigate/SKILL.md'],
  agents: ['contract-reviewer.md'],
};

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
const dirs = typeof flags['claude-dir'] === 'string'
  ? [flags['claude-dir']]
  : [path.join(process.cwd(), '.claude'), path.join(os.homedir(), '.claude')];

const present = (rel) => dirs.some((d) => fs.existsSync(path.join(d, rel)));

const missing = [];
for (const [kind, items] of Object.entries(REQUIRED)) {
  for (const item of items) {
    if (!present(path.join(kind, item))) missing.push(`${kind}/${item}`);
  }
}

// The gate hook is wired via settings.json referencing contract-gate.js.
const hookWired = dirs.some((d) => {
  const s = path.join(d, 'settings.json');
  return fs.existsSync(s) && /contract-gate\.js/.test(fs.readFileSync(s, 'utf8'));
});
if (!hookWired) missing.push('hook: PreToolUse -> contract-gate.js (settings.json)');

if (missing.length) {
  process.stdout.write(
    'ai-sdlc install INCOMPLETE — missing:\n' +
      missing.map((m) => `  - ${m}`).join('\n') +
      '\n\nInstall all four component kinds (hook, commands, skills, agents) before ' +
      'using the workflow. A missing piece makes the loop fall back to unguarded defaults.\n',
  );
  process.exit(1);
}

process.stdout.write('ai-sdlc install OK (hook, commands, skills, agents present)\n');
process.exit(0);
