# Design

## Context

See `proposal.md` for motivation. Relevant current state:

- The subscription import is implemented and archived in `openspec/changes/archive/2026-11-12-import-subscriptions-from-channels-page/`.
- `openspec/specs/subscription-import/spec.md` is the authoritative behavior contract; this change must not alter it.
- Firefox 160 verified import, idempotent refresh, lazy loading, descriptions, and Dashboard group assignment.
- The dark-mode description color was fixed by moving `.ytsm-channel-description` from the unused `src/content/styles/main.css` into `src/styles/global.css`, which `src/content/content-main.jsx` actually imports.
- The deferred checks are archived task 4.1 (Chrome import/idempotency), 4.3 (non-channels/empty page), 4.6 (Chrome descriptions/groups), and 4.7 (dark-mode contrast).

## Goals / Non-Goals

**Goals:**

- Confirm the shipped implementation satisfies the existing `subscription-import` spec in Chrome 121+.
- Confirm the safe-fallback behavior on non-channels and empty channels pages.
- Confirm the dark-mode description fix is loaded and readable.
- Record evidence per check so the follow-up can be archived.

**Non-Goals:**

- Changing import, merge, storage, or Dashboard behavior unless verification exposes a defect.
- Adding new requirements or modifying `openspec/specs/subscription-import/spec.md`.
- Re-testing Firefox behavior already verified, beyond using it as a baseline for regressions.
- Automating browser verification or adding test infrastructure.

## Decisions

### Verification-only change with `skip_specs: true`

No spec-level behavior changes, so the change sets `skip_specs: true` in `.openspec.yaml` instead of inventing a delta requirement. The existing `subscription-import` spec remains the contract under test.

### Verify against the production build, not the dev server

Load `dist/` as an unpacked extension in Chrome 121+ after `npm run build`, because the build pipeline is what bundles `src/styles/global.css` into `dist/content-bundle.css`. A dev-server check would not prove the packaged extension has the fix.

### Chrome DevTools dark-mode emulation for contrast

Use Chrome DevTools rendering emulation (`prefers-color-scheme: dark`) or YouTube's dark theme, then inspect a channel row's description. Readability is judged from the rendered result; no code change is planned unless the text is still low contrast. If a defect is found, fix it in `src/styles/global.css` and rebuild before re-checking.

### Empty channels page via a filtered or new account

The empty case can be exercised by temporarily using a YouTube account/session with no subscriptions, or by loading the channels page in a state where no renderers are present. The check asserts that no channels are added or removed and that the no-channels message appears.

### Record results in `tasks.md`

Each verification task carries its evidence inline (browser version, page, observed result) so archiving does not depend on conversation history.

## Risks / Trade-offs

- **Chrome session availability** → Requires a signed-in Chrome profile with subscriptions. If unavailable, record the check as blocked rather than marking it passed.
- **YouTube markup differences between browsers** → Chrome may render slightly different DOM than Firefox; a failure here is a real collector defect and should be fixed in `src/content/utils/subscription-import.js`.
- **Theme mismatch** → YouTube dark mode and OS `prefers-color-scheme` are not the same trigger; verify the theme actually active in the dashboard before judging contrast.
- **Empty-account testing** → Creating or switching accounts is intrusive; a filtered/zero-subscription session is preferred, and the check may be simulated only if it still exercises the real DOM path.
- **No automated coverage** → Manual verification can miss regressions; the task list keeps the exact steps so they can be repeated.

## Migration Plan

1. Build with `npm run build` and load `dist/` in Chrome 121+.
2. Run the Chrome import/idempotency, description/group, and dark-mode checks.
3. Run the non-channels and empty-channels checks.
4. Fix defects in the existing modules and rebuild if any check fails, then repeat that check.
5. Archive this change after all checks pass or are explicitly recorded as blocked, and sync nothing because `skip_specs` is set.
