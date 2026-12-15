# Contributing to Worktree Butler

Search [issues](https://github.com/carlsper-studio/worktree-butler/issues) and [pull requests](https://github.com/carlsper-studio/worktree-butler/pulls) before filing a new report. Ask usage questions in [Discussions](https://github.com/carlsper-studio/worktree-butler/discussions). Follow the [security policy](./SECURITY.md) for private reports.

## Reproduce the problem

Describe a minimal set of worktrees, the base revision, the command and the flags you observed. Replace private repository paths, usernames and branch names with examples.

## Run locally

Use Node.js 22 with npm and Git. A fresh checkout needs no dependency installation.

```sh
npm test
npm pack --dry-run
```

`cli.js` parses NUL-delimited Git worktree records and reports each checkout relative to a base commit. Scan a disposable Git repository with a locked worktree and an untracked file. Compare the worktree list and file status before and after the scan.

## Open a pull request

Keep the change focused. Add a case in `test.js` for changed behavior and update the [README](./README.md) if the public interface changes. Include the commands you ran and what you observed.

Keep scans read-only. Preserve NUL delimiters for paths. Report unknown state explicitly when inspection fails. A clean checkout can still be active.

## Review and CI

A new PR or push starts as `unvouched`. GitHub can still calculate the size label without running your code. For a contributor PR, @carlsp3r reviews and approves the current commit before applying `vouched`. On his own PRs, the label is his approval. Only @carlsp3r can start the test job by adding this label. GitHub may also ask a maintainer to allow workflows on a fork.

After a change, wait for the new review. To revoke approval, remove `vouched` or add `unvouched`. This blocks merging and does not cancel a job already in progress.
