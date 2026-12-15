import assert from 'node:assert/strict';
import { execFileSync, execSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { initRepo } from './git-fixture.js';

if (!process.env.npm_execpath) throw new Error('Run this check with npm run test:package');

const dir = mkdtempSync(join(tmpdir(), 'wtb-pack-'));
const npm = (...args) => execFileSync(process.execPath, [
  process.env.npm_execpath, ...args, '--offline', '--ignore-scripts'
], { encoding: 'utf8' });

try {
  const [pkg] = JSON.parse(npm('pack', '--json', '--pack-destination', dir));
  assert.deepEqual(pkg.files.map(file => file.path).sort(), ['LICENSE', 'README.md', 'cli.js', 'package.json']);
  npm('install', '--prefix', dir, '--bin-links', '--no-save', '--no-audit', '--no-fund', join(dir, pkg.filename));

  const cwd = join(dir, 'repo');
  const git = initRepo(cwd);
  const bin = join('..', 'node_modules', '.bin', 'wtb');
  const result = JSON.parse(execSync(`${bin} scan --json`, { cwd }));
  assert.equal(result.base, git('rev-parse', 'HEAD').trim());
  assert.equal(result.worktrees[0].branch, 'main');
  assert.equal(result.worktrees[0].commit, result.base);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
