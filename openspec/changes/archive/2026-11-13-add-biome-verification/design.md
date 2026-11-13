# Design

## Context

See `proposal.md` - Why. Relevant current state:

- The project is a Vite-built browser extension with plain JavaScript and JSX (`type: module`), no TypeScript.
- `package.json` only exposes build scripts; there is no lint, format, or test tooling.
- Source uses 2-space indentation, single-quoted JavaScript strings, and semicolons, but formatting is inconsistent (for example, inline multi-statement blocks and trailing whitespace in `src/content/utils/logger.js`).
- The release workflow (`/.github/workflows/release.yml`) builds and packages the extension on version tags. No CI workflow runs on pushes or pull requests.
- `dist/`, `node_modules/`, and `package-lock.json` are generated and must not be reformatted.
- The working tree currently has unrelated modifications and untracked files, so the implementation must avoid reverting or committing user work.

## Goals / Non-Goals

**Goals:**

- Provide a single, fast local verifier for formatting and linting.
- Make formatting deterministic across Windows, macOS, and Linux.
- Bring the existing codebase to a clean `verify` state without changing runtime behavior.
- Document the commands so contributors can run them without reading the config.

**Non-Goals:**

- Adding CI, Git hooks, or editor-specific configuration.
- Adding a test runner or type checker.
- Enforcing CSS or Markdown/YAML lint rules in this change.
- Changing application logic, storage keys, the manifest, or build output.

## Decisions

### Biome instead of ESLint + Prettier

Biome covers formatting, linting, and safe fixes in one dependency and one config file, with native JSX support. ESLint + Prettier would require multiple packages and overlapping configuration, and the project has no existing rule customizations to preserve. Rejected alternatives: ESLint + Prettier (more dependencies, slower), no tooling (status quo).

### Pin Biome exactly

Use `"@biomejs/biome": "2.6.7"` with `--save-exact`, not a caret range. Formatter output can change between Biome minor releases, which would cause unrelated churn on `npm install`. Version upgrades become deliberate changes that include a reformat commit.

### Scope files explicitly

`files.includes` selects only the code this change owns:

```json
{
  "files": {
    "includes": [
      "src/**",
      "scripts/**",
      "*.js",
      "*.json",
      "!!dist/**",
      "!!node_modules/**",
      "!!package-lock.json"
    ]
  }
}
```

This keeps `openspec/`, `.github/`, `.agents/`, `assets/`, and `dist/` out of scope. Force-ignore patterns (`!!`) prevent the scanner from indexing generated output. `package-lock.json` is excluded because npm owns its formatting; `manifest.json` and `package.json` remain covered.

### Format all supported files, lint JavaScript and JSON only

Formatting covers `src/**` (JS, JSX, CSS), `scripts/**`, and root JS/JSON. Linting is narrowed with `linter.includes` to JavaScript, JSX, and JSON so the first change does not introduce CSS lint rules that may not fit the extension's YouTube-specific selectors. CSS linting can be added later without reformatting.

### Match the existing style

- 2-space indentation, spaces.
- Single quotes for JavaScript strings and double quotes for JSX attributes.
- Semicolons always, trailing commas where valid.
- `lineWidth: 100` as a compromise between the existing long lines and readability.
- Biome's `recommended` lint preset, with no blanket rule disabling.

If a recommended rule flags intentional code (for example, a catch binding or an index-based React key), fix the code when safe; otherwise add the narrowest possible per-file suppression or rule override with a comment explaining why. Disabling an entire rule group is not acceptable without a documented reason.

### Lint-driven code adjustments

Resolving the recommended preset required a small number of non-formatting edits. Each stays within the existing UI and data flow:

- Clickable `div` elements became native `<button type="button">` elements, with CSS resets so the rendered layout is unchanged.
- Icon-only SVGs are marked `aria-hidden`, form labels are associated with their selects via `htmlFor`/`id`, and the invalid `role="text"` was removed.
- The Dashboard backdrop keeps its mouse click-to-close behavior and gains an Escape key handler; the redundant inner `stopPropagation` was removed because clicks inside the panel already target a child element.
- The group rename input keeps its focus-on-open behavior through a ref effect instead of the flagged `autoFocus` attribute.
- `Popup` helper functions moved to module scope so the mount-only effect does not depend on re-created functions.
- Module imports were sorted and unused imports removed by Biome's unsafe fixes, along with mechanical rewrites (template literals, optional chaining, `parseInt` radix).
- Intentional patterns use narrow inline suppressions: the Dashboard backdrop and group-icon editor, the `VideoCard` card-wide click, and the static skeleton list keys. Three effects keep mount-only or channel-change dependency semantics with a documented `useExhaustiveDependencies` suppression instead of adding unstable dependencies.

### One verify command

Scripts:

- `lint`: `biome lint .`
- `format`: `biome format --write .`
- `format:check`: `biome format .`
- `verify`: `biome check .` (format check + lint in one pass)

`verify` is the command contributors and reviewers run. No CI wiring is added in this change.

### Format in a dedicated commit

The existing codebase will be reformatted once. Because the working tree contains unrelated changes, the implementation should confirm the current diff, run the formatter, and keep the formatting changes separable from any functional edits (a formatting-only commit where the contributor's workflow allows it). The formatter must not revert or discard existing work.

## Risks / Trade-offs

- **Large one-time diff hides real changes** → Keep formatting and any lint-driven code fixes in separate commits, and review lint fixes independently.
- **Recommended rules flag intentional extension code** → Fix or narrowly suppress each case; document overrides in `biome.json` so future contributors understand them.
- **CSS formatting changes rendering** → Biome's CSS formatter is whitespace-oriented; verify with `npm run build` and a quick extension smoke test after formatting the 42 KB `src/styles/global.css`.
- **Formatter version drift on dependency updates** → Exact version pin plus `format:check` in `verify`.
- **No CI enforcement** → Accepted because this change is local-only; the README states that `npm run verify` is expected to pass before committing. CI can adopt the same command later.
- **Line width still exceeded by long strings/class names** → Expected; `lineWidth` is a preference, and Biome never splits unbreakable strings.

## Migration Plan

1. Install the pinned Biome dependency and add the config and scripts.
2. Run `npm run format` to reformat in-scope files.
3. Run `npm run lint` and resolve diagnostics (safe fixes first, then narrow suppressions).
4. Run `npm run verify` until it exits clean.
5. Run `npm run build` and confirm the expected `dist/` artifacts still build.
6. Update the README contributor section.

Rollback: remove `biome.json`, the dev dependency, and the npm scripts; revert the formatting commit. No runtime or data migration is involved.
