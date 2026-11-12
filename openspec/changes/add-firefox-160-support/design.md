# Design

## Context

See `proposal.md` for motivation. The current build assumes one Chromium runtime:

- `manifest.json` declares only `background.service_worker`, which Firefox 160 does not implement.
- `src/background/service-worker.js` awaits `chrome.storage.local.*` and `chrome.storage.sync.*`. In Firefox, `chrome.*` is callback-based, so those calls resolve to `undefined` and the install/migration handlers misbehave.
- `src/popup/Popup.jsx` awaits `chrome.tabs.query(...)` in two places with the same problem.
- Content scripts already use callback-based `chrome.runtime.sendMessage` and `chrome.storage` listeners, which Firefox supports.
- `package.json` builds with `BUILD_TARGET=... vite build` and `cp -r ... 2>/dev/null`, which fail under Windows `cmd`/PowerShell.
- `vite.config.js` already produces three separate outputs (content IIFE, background ES module, popup) into one `dist/`.

The extension has no build-time browser branching today, and the proposal requires one package for both browsers, so the manifest and API differences must be handled at runtime or through a shared declaration rather than separate builds.

## Goals / Non-Goals

**Goals:**

- One manifest and one `dist/` that load in Chrome 121+ and Firefox 160 desktop.
- A single small abstraction for the awaited storage and tab calls that differ between browsers.
- A build that runs identically on Windows, Linux, and macOS using only Node and existing dependencies.
- Keep the existing storage schema, message protocol, and user-facing behavior unchanged.

**Non-Goals:**

- Publishing to AMO, signing, or assigning a permanent add-on ID.
- Supporting Firefox versions before 160 or Chrome versions before 121.
- Rewriting content-script messaging to promise style.
- Splitting the release into browser-specific ZIPs.
- Adding automated browser UI tests; verification is a documented manual load in each browser.

## Decisions

### One manifest with both background declarations

`manifest.json` will declare:

```json
"background": {
  "service_worker": "dist/background.js",
  "type": "module",
  "scripts": ["dist/background.js"]
}
```

Chrome 121+ uses `service_worker` and ignores `scripts`; Firefox 160 uses `scripts` with `type: module` and ignores `service_worker`. `browser_specific_settings.gecko.strict_min_version` is set to `160.0`, and `minimum_chrome_version` to `121` so unsupported Chrome versions fail clearly instead of silently dropping the background script.

`web_accessible_resources[].matches` will include both `https://www.youtube.com/*` and `https://youtube.com/*` so icon resources resolve on either YouTube host.

Alternatives considered:

- **Two manifests generated per target.** Rejected because it produces two packages and contradicts the single-package requirement.
- **Drop `service_worker` and rely on `scripts` everywhere.** Rejected because Chrome MV3 requires a service worker; Chrome ignores `scripts` in MV3.
- **Drop `scripts` and rely on `service_worker`.** Rejected because Firefox 160 does not implement `service_worker`.

### Browser-first promise access with callback fallback

Add `src/shared/browser-api.js` exporting narrow helpers:

- `storageGet(area, keys)`
- `storageSet(area, items)`
- `tabsQuery(queryInfo)`

Each helper prefers `globalThis.browser.<api>` when it exists, because Firefox and Chrome 148+ return promises there. Otherwise it promisifies the `chrome.*` callback form and rejects on `chrome.runtime.lastError`. This keeps call sites `await`-friendly without assuming one namespace.

The popup's `tabsQuery` wrapper catches query failures (for example, missing host permission) and resolves `[]`, matching the existing `try/catch` fallback in `checkSession`. Background install/migration code keeps its existing `try/catch` around sync migration.

Alternatives considered:

- **Use only `chrome.*` callbacks and promisify everywhere.** Works in both browsers today but gives up native promises where available and spreads callback plumbing into every caller.
- **Use only `browser.*`.** Rejected because Chrome 121–147 does not expose `browser.*`.
- **Feature-detect by browser user agent.** Rejected as brittle; capability detection on the API object is sufficient.

### Content-script messaging stays callback-based

`src/content/utils/storage.js`, `src/content/hooks/useStorageSync.js`, and the popup's `chrome.runtime.sendMessage(..., callback)` calls remain unchanged. Firefox supports the `chrome.*` callback signatures, and the background router already returns `true` to keep the response channel open. Rewriting these would add risk without cross-browser benefit.

### Node-based build orchestration

Add `scripts/build.mjs`, invoked by `npm run build`, that:

1. Removes `dist/`.
2. Runs the Vite build three times by spawning `node node_modules/vite/bin/vite.js build` with `BUILD_TARGET` set to `content` (default), `background`, and `popup` through `process.env`.
3. Copies `assets/` into `dist/assets/` with `fs.cpSync`.

`spawnSync` with an explicit Node executable and an environment object avoids shell-specific syntax on Windows. `fs.cpSync` avoids `cp` and `2>/dev/null`. The existing `build:content`, `build:bg`, and `build:popup` scripts are reimplemented through the same Node script or a small cross-platform argument so every path behaves consistently.

Alternatives considered:

- **Add `cross-env` and `cpy-cli`.** Works, but adds dependencies for behavior Node already provides.
- **Use Vite's JavaScript API in the script.** Possible, but spawning the CLI keeps the current config and output semantics unchanged.

### Release workflow packages the single build

`.github/workflows/release.yml` keeps its existing ZIP layout (`manifest.json`, `LICENSE`, `dist/`, `assets/icons/`) and gains a lightweight manifest check that the background object contains both declarations before zipping. No separate Firefox artifact is produced.

### Verification is manual and documented

Because temporary Firefox add-ons and Chrome unpacked extensions are local developer flows, acceptance is a documented manual check: build once, load `dist/` in Chrome and in Firefox via `about:debugging`, confirm the popup stats load, and confirm content-script features work on YouTube. The README records these steps and the temporary-add-on lifetime caveat.

## Risks / Trade-offs

- **Chrome versions before 121 reject `background.scripts` in MV3** → Declare `minimum_chrome_version: "121"` and state the requirement in the README.
- **Firefox may log a warning about the unsupported `service_worker` key** → Accept the warning; `background.scripts` is authoritative in Firefox. Verify the extension still loads and runs.
- **Firefox event pages unload when idle, unlike a persistent background page** → Keep background code stateless and registration-based, as it is today; do not add in-memory caches.
- **`tabs.query({ url })` can fail or return nothing when host permission is not granted** → Wrap queries so they resolve `[]` and let the popup show its existing "Open YouTube" state.
- **Promisifying `chrome.*` can hide errors if `lastError` is unread** → Read `chrome.runtime.lastError` inside every callback and reject with its message.
- **Temporary Firefox add-ons disappear on restart** → Document reload steps in the README; this is expected and not a packaging defect.
- **Build script drift between local and CI** → CI runs the same `npm run build`; the workflow only validates and zips its output.

## Migration Plan

1. Land the manifest, compatibility module, call-site updates, and build script together so `npm run build` always produces a loadable package.
2. Existing Chrome users keep the same storage keys and message types, so upgrading is a drop-in replacement with no data migration.
3. Firefox users load the built `manifest.json` temporarily through `about:debugging`; no migration from a previous Firefox build exists.
4. Rollback is reverting the change; Chrome storage written by the cross-browser build remains readable by the previous build because the schema did not change.

## Open Questions

None. Browser minimums, packaging model, and API strategy are decided above; remaining unknowns are verification results, which do not change the specs or task breakdown.
