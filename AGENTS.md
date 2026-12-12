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

Use current Node 22 (22.18+) for development and tests that run native TypeScript. `pnpm run type-check`
checks the library and the CI and release scripts. Reproduce the Test Suite with
one visible run followed by the report reader from the repo root.

```sh
pnpm run test:coverage --reporter=default --reporter=json --outputFile.json=coverage/tests.json
node scripts/ci/coverage-summary.ts
```

CI also enables the GitHub Actions reporter for inline failure annotations.
Totals include tooling. V8 cannot attribute the subprocess reader's execution
to its parent test. Keep the example lockfile aligned with the root package's
engines and peers when updating them.

After building, run `pnpm --dir .github/scripts install --frozen-lockfile` and
`pnpm exec tsc -p .github/scripts/tsconfig.json` to check the installed example.
The hosted E2E job also runs it through the published v1 action. Maintainers
should review action SHA updates against their upstream tags. See
[Writing GitHub Actions with TypeScript](obsidian://open?file=03%20-%20Areas%2FEngineering%2FConventions%2FCI%2FWriting%20GitHub%20Actions%20with%20TypeScript)
or the [Foundations convention](https://github.com/tkstang/foundations/blob/main/conventions/git-ci-release.md#external-typescript-workflow-logic).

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
