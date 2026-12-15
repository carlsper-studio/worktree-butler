# Worktree Butler

Scan Git worktrees for local changes, locks and commits outside a chosen base. Read-only by design.

## Local checks

Use Node.js 22 and npm with Git. The package uses JavaScript modules and has no dependencies or build step.

```sh
npm test
npm pack --dry-run
```

## Source and tests

`cli.js` parses NUL-delimited Git worktree records and reports each checkout relative to a base commit.
`test.js` runs with the built-in Node.js test runner. Scan a disposable Git repository with a locked worktree and an untracked file. Compare the worktree list and file status before and after the scan.

## Conventions

Keep scans read-only. Preserve NUL delimiters for paths. Report unknown state explicitly when inspection fails. A clean checkout can still be active.

Keep the README examples aligned with the public interface. If the package contents change, check the `files` list in `package.json`.

## Review

Leave CI approval to Carl. Do not apply `vouched` or submit a review on his behalf. Keep privileged label jobs metadata-only. Test code belongs in the read-only pull request workflow.
