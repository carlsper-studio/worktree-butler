#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';

const usage = 'Usage: wtb scan [--base <revision>] [--json]';
const git = (...args) => execFileSync('git', ['--no-optional-locks', ...args], {
  encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024
});

function inspect(record, current, base, index) {
  // Git's NUL format preserves spaces and newlines in checkout paths.
  const fields = Object.fromEntries(record.split('\0').map(line => {
    const split = line.indexOf(' ');
    return split < 0 ? [line, true] : [line.slice(0, split), line.slice(split + 1)];
  }));
  const path = fields.worktree;
  const flags = [];
  if (index === 0) flags.push('primary');
  if (fields.locked) flags.push('locked');
  if (fields.prunable) flags.push('prunable');
  if (fields.bare) flags.push('bare');
  const row = { path, branch: fields.branch?.replace(/^refs\/heads\//, '') ?? null,
    commit: fields.HEAD ?? null, flags, dirty: null, commitsOutsideBase: null };
  if (fields.bare || fields.prunable) return row;
  try {
    if (realpathSync(path) === current) flags.push('current');
    row.dirty = git('-C', path, 'status', '--porcelain=v1', '-z', '--untracked-files=normal').length > 0;
    if (row.dirty) flags.push('local changes');
    row.commitsOutsideBase = Number(git('rev-list', '--count', base + '..' + fields.HEAD));
    if (row.commitsOutsideBase) flags.push('commits outside base');
  } catch {
    flags.push('inspection failed');
  }
  return row;
}

function scan(args) {
  if (args.shift() !== 'scan') throw new Error(usage);
  let ref = 'HEAD', json = false;
  while (args.length) {
    const flag = args.shift();
    if (flag === '--json') json = true;
    else if (flag === '--base' && args.length) ref = args.shift();
    else throw new Error(usage);
  }
  const base = git('rev-parse', '--verify', '--end-of-options', ref + '^{commit}').trim();
  const current = realpathSync(git('rev-parse', '--show-toplevel').replace(/\n$/, ''));
  const rows = git('worktree', 'list', '--porcelain', '-z').split('\0\0').filter(Boolean)
    .map((record, i) => inspect(record, current, base, i));
  if (json) console.log(JSON.stringify({ base, worktrees: rows }));
  else {
    console.log('Base', base.slice(0, 10));
    for (const row of rows) {
      console.log(JSON.stringify(row.path), row.branch ?? '(no branch)', row.flags.join(', ') || 'clean, contained in base');
    }
  }
  if (rows.some(row => row.flags.includes('inspection failed'))) process.exitCode = 2;
}

try {
  if (['--help', '-h'].includes(process.argv[2])) console.log(usage);
  else scan(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
