# Contributing to Worktree Butler

Search [issues](https://github.com/carlsper-studio/worktree-butler/issues) and [pull requests](https://github.com/carlsper-studio/worktree-butler/pulls) before filing a new report. Ask usage questions in [Discussions](https://github.com/carlsper-studio/worktree-butler/discussions). Follow the [security policy](./SECURITY.md) for private reports.

## Reproduce the problem

Describe a minimal set of worktrees, the base revision, the command and the flags you observed. Replace private repository paths, usernames and branch names with examples.

## Run locally

Use Node.js 22 with npm and Git. A fresh checkout needs no dependency installation.

```sh
npm test
npm run test:package
```

`npm run test:package` packs the project, checks the file list and installs the tarball offline in a temporary directory. It runs the installed `wtb scan --json` on a fresh Git repository. Use `npm pack --dry-run` to inspect the file list yourself.

`cli.js` parses NUL-delimited Git worktree records and reports each checkout relative to a base commit. Scan a disposable Git repository with a locked worktree and an untracked file. Compare the worktree list and file status before and after the scan.

## Open a pull request

Keep the change focused. Add a case in `test.js` for changed behavior and update the [README](./README.md) if the public interface changes. Include the commands you ran and what you observed.

Keep scans read-only. Preserve NUL delimiters for paths. Report unknown state explicitly when inspection fails. A clean checkout can still be active.

## Review and CI

The [contributor list](./.github/vouched.json) on `main` determines who can run CI. The `vouched` and `unvouched` labels show the author's status. Changing a label or editing the list inside a PR cannot grant access.

The maintainer's own branches run tests directly. For other authors, GitHub reads the list from `main` and requests a test run for the specific commit. Every push from a vouched contributor gets a new run. Unvouched authors can still run `npm test` locally. GitHub may show a separate approval prompt for workflows proposed by forks.

### Manage contributors

Only add people whose code you trust to run on a GitHub runner.

1. Look up the account with GitHub CLI. Replace `USERNAME` with the GitHub login.

   ```sh
   gh api users/USERNAME --jq '{login, id}'
   ```

2. Add the returned object to [the JSON array](./.github/vouched.json) in a pull request. Keep the maintainer entry. Numeric IDs determine access, so renaming an account does not transfer trust.
3. Merge the list change. GitHub rechecks open PRs automatically. To retry, run **Contributor trust** from the Actions tab on `main`.

Remove an entry the same way to stop future runs. Removal does not cancel an active job.

Vouching only allows testing. @carlsp3r still reviews contributor changes before merge.
