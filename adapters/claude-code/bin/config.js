#!/usr/bin/env node
/**
 * config — resolve an ai-sdlc config value with defaults, so the (advisory) commands
 * read policy deterministically instead of guessing. Reads AI_SDLC_HOME/config.json.
 *
 * Known keys:
 *   pushPolicy  per-commit (default) | at-review | at-delivery
 *   profile     professional (default) | personal
 *
 * An unknown or invalid configured value for a known key falls back to the default
 * (fail safe). Usage: config.js <key>
 */
const state = require('../lib/state');

const DEFAULTS = { pushPolicy: 'per-commit', profile: 'professional' };
const ALLOWED = {
  pushPolicy: ['per-commit', 'at-review', 'at-delivery'],
  profile: ['professional', 'personal'],
};

const key = process.argv[2];
if (!key) {
  process.stderr.write('config: usage: config.js <key>\n');
  process.exit(2);
}

const cfg = state.readConfig();
let value = Object.prototype.hasOwnProperty.call(cfg, key) ? String(cfg[key]) : (DEFAULTS[key] || '');
if (ALLOWED[key] && !ALLOWED[key].includes(value)) value = DEFAULTS[key];

process.stdout.write(`${value}\n`);
