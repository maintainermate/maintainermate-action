# maintainermate-action

GitHub Action wrapper for MaintainerMate PR/issue triage.

## Purpose

Run [MaintainerMate](https://github.com/maintainermate/maintainermate) triage in CI on `pull_request` and `issues` events. The action applies the core triage engine — malware heuristics, spam detection, smart labels, and maintainer summaries — directly from your repository's workflows.

## Planned usage

```yaml
name: MaintainerMate triage
on:
  pull_request:
    types: [opened, synchronize, reopened]
  issues:
    types: [opened, edited]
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
          gemma-api-key: ${{ secrets.GEMMA_API_KEY }}
          config-path: .github/maintainermate.yml
```

## Inputs

| Input | Description | Required | Default |
| --- | --- | --- | --- |
| `github-token` | Token used to read the PR/issue and post labels and summary comments. | Yes | `${{ github.token }}` |
| `gemma-api-key` | API key for the Gemma model used by the triage engine. Store it as a repository secret. | Yes | — |
| `config-path` | Path to the MaintainerMate configuration file in your repository. | No | `.github/maintainermate.yml` |

## Status

Early development. The `action.yml` scaffold, PR summary comments, and example workflows are tracked in this repository's issues. Interfaces may change before `v1`.

## Core repository

The triage engine lives in [maintainermate/maintainermate](https://github.com/maintainermate/maintainermate). Contributions welcome.
