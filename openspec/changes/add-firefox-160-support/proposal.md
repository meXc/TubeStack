# Proposal

## Why

TubeStack currently assumes a Chromium Manifest V3 service worker. Firefox 160 does not support `background.service_worker`; it runs Manifest V3 background code as an event page declared with `background.scripts`. Firefox also does not provide promise-based results through the `chrome.*` namespace, so the existing `await chrome.storage.*` and `await chrome.tabs.query(...)` calls fail there. Users on Firefox 160 cannot load or use the extension today.

## What Changes

- Make the extension load in both Chrome and Firefox 160 from one cross-browser Manifest V3 manifest.
  - Keep `background.service_worker` for Chrome.
  - Add `background.scripts` (with `"type": "module"`) for Firefox's event-page background.
  - Add `browser_specific_settings.gecko.strict_min_version` for Firefox 160.
- Add a small browser-API compatibility layer so extension code can await storage and tab operations in both browsers.
  - Normalize background storage calls and popup tab queries.
  - Preserve existing callback-based content-script messaging, which Firefox already supports through `chrome.*`.
- Keep the existing Chrome behavior and data format unchanged.
- Make the build work on Windows as well as Linux/macOS.
  - Replace the Unix-only `BUILD_TARGET=...` prefixes and `cp ... 2>/dev/null` step with a Node-based build script.
- Produce one cross-browser `dist/` folder and release ZIP that can be loaded in Chrome or Firefox 160.
- Document local Firefox installation through `about:debugging` and note that temporary add-ons are removed when Firefox restarts.
- No AMO signing, add-on ID, or publishing workflow in this change.

Assumptions:

- Target is Firefox 160.0 desktop, 64-bit, on Windows; browser architecture does not affect the extension package.
- Chrome remains supported at version 121 or newer. A Manifest V3 extension that also declares `background.scripts` is rejected by Chrome versions before 121; from Chrome 121 onward the `scripts` key is ignored.
- Firefox host permissions declared in `host_permissions` are granted at install from Firefox 127 onward, so the existing YouTube host permissions remain sufficient.

## Capabilities

### New Capabilities

- `browser-compatibility`: The extension loads and operates in both Chrome and Firefox 160 using one Manifest V3 manifest and browser-neutral extension API access.
- `build-distribution`: The project builds on Windows, Linux, and macOS and produces one cross-browser package that can be loaded locally in either browser, with documented Firefox installation steps.

### Modified Capabilities

None. No existing specs are present in this repository.

## Impact

- `manifest.json`: cross-browser background declaration, Firefox metadata, and `web_accessible_resources` host matches.
- `src/background/service-worker.js`: use the browser compatibility layer for awaited storage operations.
- `src/popup/Popup.jsx`: use the compatibility layer for awaited tab queries.
- New shared compatibility module under `src/` for browser API access.
- `package.json` and new `scripts/` build tooling: cross-platform build and asset copying.
- `.github/workflows/release.yml`: verify the cross-browser manifest and package the single ZIP.
- `README.md`: Firefox 160 local-install instructions and build notes.
- No changes to stored data, group/feed behavior, or user-facing UI.
