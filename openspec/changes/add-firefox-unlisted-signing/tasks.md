# Tasks

## 1. Permanent add-on identity

- [x] 1.1 Add `browser_specific_settings.gecko.id` (stable add-on ID) and `browser_specific_settings.gecko.data_collection_permissions.required: ["none"]` to `manifest.json`, keeping `strict_min_version: "160.0"`; verify with `node -e "const m=require('./manifest.json'); const g=m.browser_specific_settings?.gecko; if(!g?.id || !g?.data_collection_permissions?.required?.includes('none') || g.strict_min_version!=='160.0') process.exit(1)"` exiting 0.
- [x] 1.2 Confirm the chosen ID format matches Firefox's rules (email-like string or GUID) and record the final value in the README; verify the recorded value equals the manifest's `gecko.id`.

## 2. Firefox packaging and signing tooling

- [x] 2.1 Add `web-ext` as a dev dependency and confirm `npx web-ext --version` prints a version after `npm install`.
- [x] 2.2 Add `scripts/package-firefox.mjs` that runs the existing build and stages only `manifest.json`, `LICENSE`, `dist/` (excluding `dist/assets/screenshots/`), and `assets/icons/` into a staging directory; verify the staged directory contains no `screenshots/` entries and does include `manifest.json`, `dist/content-bundle.js`, `dist/background.js`, `dist/popup.html`, and `assets/icons/icon128.png`.
- [x] 2.3 Add npm scripts for the Firefox flow (for example `firefox:package`, `firefox:lint`, `firefox:sign`) that use `web-ext` on the staged directory with `--channel=unlisted` for signing; verify each script exists in `package.json` and `npm run firefox:package` completes.
- [x] 2.4 Run `web-ext lint` on the staged package and resolve any blocking errors; verify the linter reports no errors (warnings about Chrome-only keys may remain).
- [x] 2.5 Add the staging directory and `web-ext-artifacts/` to `.gitignore`; verify `git status` stays clean after running the package script.

## 3. Sign and install the unlisted add-on

- [x] 3.1 Document the AMO API credentials used by the sign script (`WEB_EXT_API_KEY` / `WEB_EXT_API_SECRET`) and confirm no credentials are committed; verify `git grep` finds no key material in tracked files.
- [ ] 3.2 Sign the current version unlisted and confirm a signed `.xpi` is produced in `web-ext-artifacts/`; verify the file exists and `web-ext sign` reports the add-on as signed.
- [ ] 3.3 Install the signed `.xpi` from file in `about:addons` and verify the add-on appears as a normal (non-temporary) extension.
- [ ] 3.4 Restart Firefox and verify the add-on remains enabled, then create groups/channels/notes/settings and restart again to verify the data persists.
- [x] 3.5 Confirm the Vite bundle does not require extra AMO source handling (minification stays off) and note the source-archive steps to use if AMO requests source; verify the build runs with `minify: false` and the noted steps reference `npm run build`.

## 4. Documentation and migration

- [x] 4.1 Update the README to make installing the signed XPI from file the primary Firefox path; verify the documented steps and file names match the actual signing output.
- [x] 4.2 Document that unlisted add-ons do not auto-update and that each new version must be signed and installed from file; verify the update notes state this explicitly.
- [x] 4.3 Document the export-before / import-after migration for existing temporary-add-on users; verify the migration note names the dashboard export and import controls.
- [x] 4.4 Relegate the temporary-add-on instructions to a development section so they are no longer presented as the user installation path; verify the README's main setup section no longer leads with temporary installation.

## 5. Integration verification

- [ ] 5.1 Confirm the `add-firefox-160-support` manual browser checks are complete or repeat them, since this change depends on that cross-browser behavior; verify the extension loads and runs in Firefox 160 before signing.
- [ ] 5.2 Rebuild and load the same `dist/` as an unpacked extension in Chrome to confirm no regression; verify the background starts, the popup loads, and YouTube content-script features still work.
- [ ] 5.3 Confirm version discipline: each signing uses a version higher than the last; verify `package.json` and `manifest.json` versions match and both are greater than the previously signed version.

## Workflow follow-up

- Archive the change after signing and the manual install/restart verification are complete.
- Sync the `firefox-distribution` delta spec into `openspec/specs/` as part of archiving.
