# maintainermate-action

[![CI](https://github.com/maintainermate/maintainermate-action/actions/workflows/ci.yml/badge.svg)](https://github.com/maintainermate/maintainermate-action/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

GitHub Action wrapper for [MaintainerMate](https://github.com/maintainermate/maintainermate) PR triage. Zero dependencies, Node 20, builtins + `fetch` only — it never checks out or runs PR code; it reads the PR through the GitHub API.

On each pull request it:

- fetches the changed files and their patches,
- scans **added lines** for secret patterns — Stellar secret seeds (`S…`), GitHub tokens, AWS access keys, private keys — with redacted findings,
- suggests labels from changed paths (`contracts`, `documentation`, `tests`, `ci`, `dependencies`),
- posts **one** triage summary comment and updates it on later runs (marker-based, no thread spam),
- optionally fails the run when possible secrets are found.

For Stellar/Soroban-specific checks (full StrKey checksum validation, Soroban heuristics, Horizon tx verification) see [maintainermate-stellar](https://github.com/maintainermate/maintainermate-stellar).

## Usage

```yaml
name: MaintainerMate triage
on:
  pull_request:
    types: [opened, synchronize, reopened]
permissions:
  contents: read
  issues: write
  pull-requests: write
jobs:
  triage:
    runs-on: ubuntu-latest
    steps:
      - uses: maintainermate/maintainermate-action@v1
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
          fail-on-secrets: 'true'
```

A copy-ready example lives in [`examples/triage.yml`](examples/triage.yml).

## Inputs

| Input | Description | Required | Default |
| --- | --- | --- | --- |
| `github-token` | Token used to read PR files and post/update the triage comment | Yes | `${{ github.token }}` |
| `config-path` | Path to an optional MaintainerMate config file in your repo | No | `.github/maintainermate.yml` |
| `fail-on-secrets` | Fail the run when possible secrets are found in added lines | No | `false` |

## Outputs

| Output | Description |
| --- | --- |
| `labels` | Comma-separated suggested labels |
| `secret-findings` | Number of possible secrets found in added lines |
| `summary` | One-line triage summary |

## Permissions

The workflow needs `pull-requests: write` and `issues: write` (to post/update the comment) and `contents: read`. No checkout of PR code is required or performed.

## Development

```bash
npm test   # node:test unit tests for the pure triage helpers
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md). Security reports: [SECURITY.md](SECURITY.md).

Maintained by Naajih Siraj (Kaduna, Nigeria). MIT licensed.
