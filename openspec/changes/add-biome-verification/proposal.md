# Proposal

## Why

TubeStack has no automated code-quality checks. The build only bundles the source, so formatting drift, unused imports, and common JavaScript mistakes are caught only by manual review. Adding a fast local verifier gives contributors a consistent, low-friction way to check the codebase before committing without changing the extension's runtime behavior.

## What Changes

- Add `@biomejs/biome` as a development dependency.
- Add a `biome.json` configuration covering `src/`, `scripts/`, and the root JavaScript/config files, excluding generated output (`dist/`, `node_modules/`).
- Add npm scripts:
  - `npm run lint` - run Biome lint checks.
  - `npm run format` - rewrite files with the formatter.
  - `npm run format:check` - verify formatting without writing.
  - `npm run verify` - run lint and formatting checks together for a single local command.
- Apply the formatter to the existing codebase once so the new checks pass from a clean checkout.
- Document the new commands in the README developer setup section.
- No CI workflow, test runner, or TypeScript migration in this change.

## Capabilities

### New Capabilities

None. This is developer tooling with no runtime or spec-level behavior change.

### Modified Capabilities

None.

## Impact

- `package.json` and `package-lock.json`: new dev dependency and scripts.
- New `biome.json`: lint, formatter, and file-scope configuration.
- Existing source files under `src/` and `scripts/` plus root JS/JSON files: formatting-only edits with no behavior change.
- `README.md`: contributor instructions for the new commands.
- `.openspec.yaml`: sets `skip_specs: true` because no requirement changes.
- Out of scope: GitHub Actions checks, automated tests, type checking, CSS linting beyond Biome's formatter, and any change to `manifest.json` or the build output.
