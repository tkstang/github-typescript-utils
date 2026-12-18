---
title: github-typescript-utils agent guide
description: Repository instructions for agents covering checks, CI expectations, release constraints, and package compatibility rules.
---

# github-typescript-utils

ESM utilities for GitHub Actions, supporting Node >=20. Development uses current
Node 22 from `.nvmrc` and pnpm 10.13.1 from `packageManager`. Preserve helper
signatures, marker matching, branch behavior and peer compatibility.

## Checks

- `pnpm install --frozen-lockfile`
- `pnpm run check` and `pnpm run type-check`
- `pnpm run test:run`
- `pnpm run clean && pnpm run build`
- `RELEASE_TAG=v0.2.4 pnpm run release:prepare` validates without publishing.
  Use `pnpm run release:pack` for archive checks without a tag.

## CI

Use current Node 22 (22.18+) for development and tests that run native TypeScript.
`pnpm run type-check` checks the library, `scripts/ci/**/*.ts` and
`scripts/release/*.ts`. The installed example and packed consumer have separate
checks below. Reproduce the [CI workflow](.github/workflows/ci.yml) Test Suite
from the repo root. Read the reports only if coverage succeeds.

```sh
pnpm run test:coverage --reporter=default --reporter=json --outputFile.json=coverage/tests.json &&
  node scripts/ci/coverage-summary.ts
```

CI also enables the GitHub Actions reporter for inline failure annotations.
Totals include tooling. V8 cannot attribute the subprocess reader's execution
to its parent test. Keep the example lockfile aligned with the root package's
engines and peers when updating them.

After building, run `pnpm --dir .github/scripts install --frozen-lockfile` and
`pnpm exec tsc -p .github/scripts/tsconfig.json` to check `.github/scripts/example.ts`.
The hosted E2E job also runs it through the published v1 action. Run
`pnpm run release:pack` to type-check `scripts/release/consumer/consumer.ts`
against the installed tarball and run the consumer smoke check.

Keep workflow logic in checked TypeScript files such as
[scripts/ci/coverage-summary.ts](scripts/ci/coverage-summary.ts) and
[scripts/release/validate-tag.ts](scripts/release/validate-tag.ts) that Node can
[run without a build](https://nodejs.org/api/typescript.html). Review action
SHA updates against upstream tags. Maintainers with private access can also see
the [Foundations convention](https://github.com/tkstang/foundations/blob/main/conventions/git-ci-release.md#external-typescript-workflow-logic)
and the local vault guide [Writing GitHub Actions with TypeScript](obsidian://open?file=03%20-%20Areas%2FEngineering%2FConventions%2FCI%2FWriting%20GitHub%20Actions%20with%20TypeScript).

## Release

Never hand-edit `dist/` or `.release/`. Preserve the existing package payload.
Follow the [README release procedure](README.md#release-preparation); publish the
validated tarball without rebuilding. Release helpers require current Node 22;
only the consumer smoke runs on Node 20. Tags, publication and credential changes
need explicit approval. npm publication uses OIDC from `release.yml` on GitHub-hosted
runners with npm 11.20.0. Keep its filename and environment aligned with the npm
trusted publisher; do not add a publish token. A dry run does not prove npm trust.

PR archive dry runs use `--force` to allow existing versions; `release:pack` still
validates stable SemVer. Never pass `--force` to real publication.
