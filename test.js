import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

test('distinguishes locks, unpublished changes and divergent commits without touching them', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'wtb-test-'));
  const git = (...args) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.org', ...args], { cwd, encoding: 'utf8' });
  git('init', '-q', '-b', 'main');
  git('commit', '--allow-empty', '-qm', 'initial');
  const child = join(cwd, '.worktrees', 'with spaces');
  git('worktree', 'add', '-q', '-b', 'topic', child);
  git('-C', child, 'commit', '--allow-empty', '-qm', 'change');
  writeFileSync(join(child, 'new file'), 'uncommitted');
  git('worktree', 'lock', child);
  const original = git('worktree', 'list');
  const result = JSON.parse(execFileSync(process.execPath, [
    fileURLToPath(new URL('cli.js', import.meta.url)), 'scan', '--base', 'main', '--json'
  ], { cwd: child }));
  const row = result.worktrees.find(r => r.branch === 'topic');
  assert.equal(row.dirty, true);
  assert.equal(row.commitsOutsideBase, 1);
  assert.ok(row.flags.includes('current') && row.flags.includes('locked'));
  assert.equal(git('worktree', 'list'), original);
  assert.match(git('-C', child, 'status', '--short'), /new file/);
});
