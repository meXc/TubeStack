# Tasks

## 1. Cross-browser manifest

- [x] 1.1 Add `background.scripts` with `"dist/background.js"` alongside the existing `background.service_worker` and `background.type: "module"` in `manifest.json`; verify with `node -e "const m=require('./manifest.json'); if(!m.background.service_worker || !m.background.scripts?.includes('dist/background.js') || m.background.type!=='module') process.exit(1)"`.
- [x] 1.2 Add `browser_specific_settings.gecko.strict_min_version: "160.0"` and `minimum_chrome_version: "121"` to `manifest.json`; verify with `node -e "const m=require('./manifest.json'); if(m.browser_specific_settings?.gecko?.strict_min_version!=='160.0' || m.minimum_chrome_version!=='121') process.exit(1)"`.
- [x] 1.3 Add `https://youtube.com/*` to `web_accessible_resources[0].matches` so icons resolve on both YouTube hosts; verify with `node -e "const m=require('./manifest.json'); const x=m.web_accessible_resources[0].matches; if(!x.includes('https://www.youtube.com/*') || !x.includes('https://youtube.com/*')) process.exit(1)"`.

## 2. Browser API compatibility layer

- [x] 2.1 Create `src/shared/browser-api.js` exporting `storageGet(area, keys)`, `storageSet(area, items)`, and `tabsQuery(queryInfo)` that prefer `globalThis.browser.*` promises and otherwise promisify `chrome.*` callbacks while rejecting on `chrome.runtime.lastError`; verify by importing the module in Node with mocked `browser` and `chrome` globals and asserting each helper resolves the expected value and rejects on `lastError`.
- [x] 2.2 Replace awaited `chrome.storage.local.*` and `chrome.storage.sync.*` calls in `src/background/service-worker.js` with the compatibility helpers; verify no `await chrome.storage` remains (`rg "await chrome\.storage" src/background/service-worker.js` returns nothing) and exercise install/update and message handlers with a mocked runtime to confirm storage reads and writes still work.
- [x] 2.3 Replace both awaited `chrome.tabs.query(...)` calls in `src/popup/Popup.jsx` with `tabsQuery`, and make query failures resolve an empty array so the popup keeps its existing fallback text; verify no `await chrome.tabs.query` remains and `npm run build` produces `dist/popup.js`.
- [x] 2.4 Confirm content-script messaging and storage listeners in `src/content/utils/storage.js` and `src/content/hooks/useStorageSync.js` remain callback-based and unchanged; verify `git diff -- src/content` is empty and the built content bundle still registers `chrome.runtime.onMessage` and `chrome.storage.onChanged`.

## 3. Cross-platform build and Firefox documentation

- [x] 3.1 Add `scripts/build.mjs` that removes `dist/`, runs the three Vite builds with `BUILD_TARGET` passed through `process.env`, and copies `assets/` to `dist/assets/` using `fs.cpSync`; verify `node scripts/build.mjs` exits successfully and `dist/` contains `content-bundle.js`, `content-bundle.css`, `background.js`, `popup.html`, `popup.js`, and `assets/icons/icon128.png`.
- [x] 3.2 Point the `build`, `build:content`, `build:bg`, and `build:popup` entries in `package.json` at the Node build script; verify `npm run build` succeeds and `rg "BUILD_TARGET=|cp -r|2>/dev/null" package.json` returns nothing.
- [x] 3.3 Document in `README.md` that `npm run build` produces one cross-browser `dist/`, that Chrome 121+ is required, and that Firefox 160 users load the built `manifest.json` through `about:debugging` as a temporary add-on and must reload it after Firefox restarts; verify the documented commands and paths match the actual build output.

## 4. Release packaging and integration verification

- [x] 4.1 Update `.github/workflows/release.yml` to assert the built manifest contains both background declarations and still package the single `tubestack-<tag>.zip` with `manifest.json`, `LICENSE`, `dist/`, and `assets/icons/`; verify the manifest assertion passes locally with a Node equivalent and inspect the workflow ZIP file list for a single package.
- [ ] 4.2 Build once and load `dist/` as an unpacked extension in Chrome 121+; verify the background starts, popup stats load, tab session status resolves, and YouTube group/feed content-script features still work.
- [ ] 4.3 Load the same `dist/` temporarily in Firefox 160 via `about:debugging`; verify the background starts from `background.scripts`, popup stats and tab queries resolve, and YouTube content-script features work without errors in the browser console.
- [ ] 4.4 Replace the previous Chrome build with the cross-browser build and verify existing groups, channel mappings, watched videos, and settings remain intact and the storage schema keys are unchanged.

## Workflow follow-up

- Archive the change after implementation and manual browser verification are complete.
- Sync the delta specs into `openspec/specs/` as part of archiving.
