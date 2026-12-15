import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { initRepo } from './git-fixture.js';

const cli = fileURLToPath(new URL('cli.js', import.meta.url));
const gitPath = path => path.split(sep).join('/');

function fixture(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'wtb-test-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const cwd = join(root, 'primary');
  const git = initRepo(cwd);
  const run = (args, options = {}) => spawnSync(process.execPath, [cli, ...args],
    { cwd, encoding: 'utf8', ...options });
  return { root, cwd, git, run };
}

test('reports each checkout independently without changing files, locks or refs', t => {
  const { root, cwd, git, run } = fixture(t);
  const base = git('rev-parse', 'HEAD').trim();
  git('update-ref', 'refs/remotes/origin/main', base);
  const child = join(root, process.platform === 'win32' ? 'with spaces' : 'with spaces\tand\nlines');
  git('worktree', 'add', '-q', '-b', 'topic', child);
  git('-C', child, 'commit', '--allow-empty', '-qm', 'change');
  writeFileSync(join(child, 'new file'), 'uncommitted');
  git('worktree', 'lock', child);
  git('worktree', 'add', '-q', '--detach', join(root, 'detached'), 'topic');
  const snapshot = () => [
    git('worktree', 'list', '--porcelain', '-z'), git('show-ref'),
    git('status', '--porcelain', '-z'), git('-C', child, 'status', '--porcelain', '-z')
  ];
  const original = snapshot();
  const gitDir = git('-C', child, 'rev-parse', '--absolute-git-dir').trim();
  const result = run(['scan', '--base', 'origin/main', '--json'], {
    cwd: child,
    env: { ...process.env, GIT_DIR: gitDir, GIT_WORK_TREE: child, GIT_INDEX_FILE: join(gitDir, 'index') }
  });
  assert.equal(result.status, 0, result.stderr);
  const { base: resolved, worktrees } = JSON.parse(result.stdout);
  assert.equal(resolved, base);
  assert.equal(worktrees.length, 3);
  assert.deepEqual(worktrees[0], { path: gitPath(cwd), branch: 'main', commit: base,
    flags: ['primary'], dirty: false, commitsOutsideBase: 0 });
  const commit = git('rev-parse', 'topic').trim();
  assert.deepEqual(worktrees.find(r => r.branch === 'topic'), {
    path: gitPath(child), branch: 'topic', commit, dirty: true, commitsOutsideBase: 1,
    flags: ['locked', 'current', 'local changes', 'commits outside base']
  });
  assert.deepEqual(worktrees.find(r => !r.branch), {
    path: gitPath(join(root, 'detached')), branch: null, commit, dirty: false,
    commitsOutsideBase: 1, flags: ['commits outside base']
  });
  assert.deepEqual(snapshot(), original);
});

test('keeps scanning after a missing locked checkout and skips prunable ones', t => {
  const { root, git, run } = fixture(t);
  for (const name of ['locked', 'stale', 'working']) {
    const path = join(root, name);
    git('worktree', 'add', '-q', '-b', name, path);
    if (name === 'locked') git('worktree', 'lock', path);
    if (name !== 'working') renameSync(path, path + '-moved');
  }
  const result = run(['scan', '--json']);
  assert.equal(result.status, 2, result.stderr);
  const { worktrees } = JSON.parse(result.stdout);
  for (const name of ['locked', 'stale']) {
    const row = worktrees.find(r => r.branch === name);
    assert.deepEqual(row.flags, name === 'locked' ? ['locked', 'inspection failed'] : ['prunable']);
    assert.equal(row.dirty, null);
    assert.equal(row.commitsOutsideBase, null);
  }
  assert.equal(worktrees.find(r => r.branch === 'working').commitsOutsideBase, 0);
});

test('a locked checkout missing its .git file cannot inherit a clean parent status', t => {
  const { root, cwd, git, run } = fixture(t);
  const parent = process.platform === 'win32' ? 'nested;dir' : 'nested:dir';
  writeFileSync(join(cwd, '.git', 'info', 'exclude'), parent + '/\n');
  for (const name of ['missing', 'directory']) {
    const child = join(cwd, parent, name);
    git('worktree', 'add', '-q', '--detach', child);
    git('worktree', 'lock', child);
    renameSync(join(child, '.git'), join(root, name));
    if (name === 'directory') mkdirSync(join(child, '.git'));
    writeFileSync(join(child, 'new file'), 'uncommitted');
  }
  const result = run(['scan', '--json']);
  assert.equal(result.status, 2, result.stdout);
  const [primary, ...nested] = JSON.parse(result.stdout).worktrees;
  assert.equal(primary.dirty, false);
  assert.equal(nested.length, 2);
  for (const row of nested) {
    assert.deepEqual(row.flags, ['locked', 'inspection failed']);
    assert.equal(row.dirty, null);
    assert.equal(row.commitsOutsideBase, null);
  }
});

test('a base missing locally stays unavailable even with a partial clone remote', t => {
  const { root, git, run } = fixture(t);
  const remote = join(root, 'remote');
  const upstream = initRepo(remote);
  upstream('commit', '--allow-empty', '-qm', 'remote only');
  const sha = upstream('rev-parse', 'HEAD').trim();
  git('remote', 'add', 'origin', remote);
  git('config', 'remote.origin.promisor', 'true');
  const result = run(['scan', '--base', sha, '--json']);
  assert.equal(result.status, 1, result.stdout);
  assert.equal(result.stdout, '');
});
