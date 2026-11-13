# Tasks

## 1. Setup and configuration

- [ ] 1.1 Record the current working-tree state with `git status --short` so pre-existing changes are not lost, and confirm `dist/`, `node_modules/`, and `package-lock.json` are the only generated paths to exclude.
- [ ] 1.2 Install the pinned dependency with `npm install --save-dev --save-exact @biomejs/biome@2.6.7`; verify `package.json` records exactly `2.6.7` and `package-lock.json` updates.
- [ ] 1.3 Create `biome.json` with the local schema path, `files.includes` scope from design.md, formatter settings (2-space indent, single JS quotes, semicolons, trailing commas, `lineWidth` 100), `linter.includes` for JS/JSX/JSON, and the recommended lint preset; verify `npx biome check .` starts without configuration errors.
- [ ] 1.4 Add `lint`, `format`, `format:check`, and `verify` scripts to `package.json`; verify each script is listed by `npm run` and `npm run verify` invokes Biome.

## 2. Reformat the codebase

- [ ] 2.1 Run `npm run format` to rewrite in-scope files; verify `git diff --stat` lists only files under `src/`, `scripts/`, and the root JS/JSON files, with no changes to `dist/`, `package-lock.json`, `openspec/`, `.github/`, or `assets/`.
- [ ] 2.2 Review the reformat diff for the large `src/styles/global.css` and confirm only whitespace/formatting changed; verify with `git diff --ignore-all-space -- src/styles/global.css` showing no content changes.
- [ ] 2.3 Run `npm run format:check`; verify it exits 0 from the project root.

## 3. Resolve lint diagnostics

- [ ] 3.1 Run `npm run lint` and triage every diagnostic; apply `npx biome check --write` for safe fixes, then manually fix remaining issues in `src/` and `scripts/`.
- [ ] 3.2 For any remaining diagnostic caused by intentional extension code, add the narrowest per-file suppression or rule override in `biome.json` (or inline) with a brief justification; verify no whole rule group is disabled without a documented reason.
- [ ] 3.3 Re-run `npm run lint`; verify it exits 0 and no diagnostics are reported.

## 4. Documentation

- [ ] 4.1 Add a "Code quality" subsection to `README.md` under the source setup instructions describing `npm run lint`, `npm run format`, `npm run format:check`, and `npm run verify`, and stating that `verify` should pass before committing.
- [ ] 4.2 Cross-check the documented commands against `package.json`; verify each command in the README matches a script that exists.

## 5. Integration verification

- [ ] 5.1 Run `npm run verify` from a clean shell; verify it exits 0 with no formatting or lint findings.
- [ ] 5.2 Run `npm run build`; verify `dist/content-bundle.js`, `dist/content-bundle.css`, `dist/background.js`, `dist/popup.html`, and `dist/popup.js` are produced.
- [ ] 5.3 Confirm the change is formatting/tooling-only by reviewing `git diff` for non-formatting logic changes; verify any logic edits are limited to fixes required by lint diagnostics and are explained in the change.

## Workflow follow-up

- Archive the change after the verification tasks pass and the project's review requirements are satisfied.
- No spec sync is needed because this change sets `skip_specs: true`.
