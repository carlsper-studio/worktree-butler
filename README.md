<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/readme/banner-dark.svg" />
    <img src="./.github/readme/banner-light.svg" width="100%" alt="Worktree Butler. Inspect your checkouts before cleaning up." />
  </picture>
</p>

<h1 align="center">Worktree Butler</h1>
<p align="center">See which Git worktrees need attention before cleanup.</p>
<p align="center">
  <a href="https://www.npmjs.com/package/worktree-butler">npm</a> ·
  <a href="https://github.com/carlsper-studio/worktree-butler/discussions">Discussions</a> ·
  <a href="./SECURITY.md">Security</a>
</p>

Worktree Butler lists the checkouts in a Git repository and flags local changes, locks and commits outside a base revision. It works in the primary checkout and linked worktrees.

Use it before deciding which directories to keep. Scans use local Git refs and leave the worktrees and branches untouched. You need Node.js 20+ and Git with support for `git worktree list --porcelain -z`.

## What you get

- **Checkout context.** See which worktree is primary and where you ran the scan.
- **Local changes.** Detect edits and untracked files using each checkout's own Git index. Changes staged only in an alternate `GIT_INDEX_FILE` are outside the scan.
- **Commit counts.** Count commits that your selected base cannot reach.
- **JSON output.** Inspect paths, branches, flags and commit IDs from other tools.

## Try it

Run from a Git checkout. Choose a base that exists in your local repository.

```sh
npx worktree-butler scan
npx worktree-butler scan --base origin/main --json
```

The first command compares against the current checkout's HEAD. The second uses your local copy of `origin/main`. Worktree Butler never fetches. In a partial clone, the base commit and the history needed for counts must be available locally. The installed command is `wtb`.

## Read a scan

| Flag | Meaning |
| --- | --- |
| `primary` | Git's original checkout |
| `current` | The checkout where you invoked the scan |
| `locked` or `prunable` | Git reports a locked checkout or stale worktree metadata |
| `local changes` | Git sees tracked edits or untracked files |
| `commits outside base` | At least one commit is unreachable from the selected base |
| `inspection failed` | Git or the filesystem prevented a complete scan |

A squash merge can leave commits outside the base even when their changes have shipped. A clean checkout can still contain ignored files or belong to a running agent. Check both before removing it.

In JSON, a null dirty flag or commit count means the check was unavailable. Exit code 2 indicates a failed inspection. Invalid commands and base refs return 1.

## Contributing

Run `npm test` from a source checkout. The [contributing guide](./CONTRIBUTING.md) explains how to reproduce a problem and submit a change.

## License

[MIT](./LICENSE)
