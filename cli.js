#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { realpathSync, statSync } from 'node:fs';
import { join } from 'node:path';

const usage = 'Usage: wtb scan [--base <revision>] [--json]';

// Partial clones can otherwise download missing objects during a read.
const gitEnv = { ...process.env, GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: '' };
// Git hooks can pin status to the caller's checkout and index.
const statusEnv = { ...gitEnv };
for (const key of ['GIT_DIR', 'GIT_COMMON_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE']) delete statusEnv[key];

const git = (args, cwd) => execFileSync('git', ['--no-optional-locks', ...args], {
  cwd,
  env: cwd ? statusEnv : gitEnv,
  encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024
});

// Worktrees at the same commit share history, but can have different local changes.
function countCommitsOutsideBase(base, head, counts) {
  if (!counts.has(head)) counts.set(head, Number(git(['rev-list', '--count', base + '..' + head])));
  return counts.get(head);
}

function inspect(record, current, base, index, counts) {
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
    // Linked checkouts need a .git file. An empty directory lets Git find the parent instead.
    const metadata = statSync(join(path, '.git'));
    if (index > 0 && !metadata.isFile()) throw new Error('Invalid worktree link');
    row.dirty = git(['status', '--porcelain=v1', '-z', '--untracked-files=normal'], path).length > 0;
    if (row.dirty) flags.push('local changes');
    row.commitsOutsideBase = countCommitsOutsideBase(base, fields.HEAD, counts);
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
  // Split from the end because the checkout path can contain newlines.
  const parsed = git(['rev-parse', '--show-toplevel', '--verify', '--end-of-options', ref + '^{commit}']).replace(/\n$/, '');
  const split = parsed.lastIndexOf('\n');
  const current = realpathSync(parsed.slice(0, split));
  const base = parsed.slice(split + 1).trim();
  const counts = new Map([[base, 0]]);
  const rows = git(['worktree', 'list', '--porcelain', '-z']).split('\0\0').filter(Boolean)
    .map((record, i) => inspect(record, current, base, i, counts));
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
