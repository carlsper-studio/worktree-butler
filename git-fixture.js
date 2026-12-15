import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { devNull } from 'node:os';

// Keep Git hooks, signing preferences and the caller's index out of test repos.
for (const name of Object.keys(process.env)) {
  if (name.startsWith('GIT_')) delete process.env[name];
}
process.env.GIT_CONFIG_GLOBAL = devNull;
process.env.GIT_CONFIG_NOSYSTEM = '1';

export function initRepo(cwd) {
  mkdirSync(cwd, { recursive: true });
  const git = (...args) => execFileSync('git', [
    '--no-optional-locks', '-c', 'user.name=Test', '-c', 'user.email=test@example.org', ...args
  ], { cwd, encoding: 'utf8' });
  git('init', '-q', '-b', 'main');
  git('commit', '--allow-empty', '-qm', 'initial');
  return git;
}
