# Worktree Butler

Find Git checkouts that need attention before you clean up. The read-only
`wtb scan` command works inside any standard checkout or linked worktree.
Requires Node.js 20+ and Git with support for `git worktree list --porcelain -z`.

```sh
npx worktree-butler scan --base main
npx worktree-butler scan --base origin/main --json
```

For a local installation, run `npm install --save-dev worktree-butler`,
then `npx wtb scan`.

## Reading a scan

The default base is the current checkout's HEAD. Choose an explicit base
to check whether topic commits are reachable from your release branch.
The scan uses local refs and never fetches.

- **primary** identifies the original checkout. **current** is where you ran the command.
- **locked** and **prunable** come from Git's worktree metadata.
- **local changes** includes tracked edits and untracked files visible to Git.
- **commits outside base** counts commits unreachable from the selected base.
  Squash merges can leave these commits behind even after the code ships.

JSON includes the resolved base commit and one entry per worktree. A null
dirty flag or commit count means that check was unavailable. Exit code 2
indicates a failed inspection. Invalid commands and base refs return 1.

A clean checkout can still hold ignored files or belong to an active agent.
Check both before removing it. Worktree Butler leaves all checkouts and branches intact.

## Development

Run `npm test` to scan a temporary Git repository with a locked, modified worktree.

MIT licensed.
