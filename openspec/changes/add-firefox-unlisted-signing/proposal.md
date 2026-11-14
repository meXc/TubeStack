# Proposal

## Why

Firefox users can only load TubeStack today as a temporary add-on through `about:debugging`. Because the manifest has no stable add-on ID, Firefox assigns a new ID on every load and removes `storage.local` when the add-on unloads, and temporary add-ons disappear entirely when Firefox restarts. Groups, channel assignments, notes, and settings therefore cannot survive a session. An add-on signed by addons.mozilla.org (AMO) and installed from a file installs permanently and keeps its stored data across restarts.

## What Changes

- Give the extension a permanent identity in `manifest.json`.
  - Add `browser_specific_settings.gecko.id` with a stable, unique ID. Manifest V3 signing requires an explicit ID; AMO does not generate one.
  - Add `browser_specific_settings.gecko.data_collection_permissions` with `required: ["none"]`, which is mandatory for new AMO submissions since November 3, 2025 and matches the extension's local-only data handling.
- Add a repeatable way to produce a signed Firefox package for unlisted self-distribution.
  - Package only the files the extension needs (manifest, `dist/`, `assets/icons/`, `LICENSE`) into an XPI.
  - Sign it through AMO's unlisted channel with `web-ext sign --channel=unlisted`, using developer API credentials supplied through the environment.
  - Expose the lint/package/sign steps as npm scripts.
- Document permanent installation and the update model.
  - Explain installing the signed XPI from file in `about:addons`.
  - State that unlisted add-ons do not auto-update: a new version requires signing and re-installing the XPI (or later listing the add-on on AMO).
- Document data continuity.
  - Because the current temporary add-on's storage is discarded, instruct users to export their groups from the dashboard before switching, then import them after the permanent install.
- Keep Chrome behavior, the storage schema, and the message protocol unchanged.
- No AMO public listing, no automatic update channel, and no Chrome Web Store publishing in this change.

Assumptions:

- The target is Firefox 160+ desktop, matching the existing `strict_min_version`.
- Distribution is unlisted (self-distributed); automatic updates are explicitly out of scope.
- Signing runs locally and interactively with AMO API credentials in the environment; no credentials or signed artifacts are committed.
- The proposed add-on ID is `tubestack@tubestack.dev`. It must be finalized before the first signing because the ID is permanent; changing it later makes Firefox treat the extension as a new add-on with fresh storage.
- The extension transmits no user data off the device, so `data_collection_permissions.required` is `["none"]`.

## Capabilities

### New Capabilities

- `firefox-distribution`: The extension has a permanent Firefox identity, can be packaged and signed for unlisted self-distribution, installs permanently from a signed file, keeps its data across browser restarts, and documents how users install and update it.

### Modified Capabilities

None. No existing spec describes Firefox packaging, identity, or installation.

## Impact

- `manifest.json`: stable `gecko.id` and `gecko.data_collection_permissions`.
- `package.json`: lint/package/sign scripts for the Firefox artifact.
- New Firefox packaging script under `scripts/` that assembles the XPI and optionally drops the Chrome-only `background.service_worker` key.
- `README.md`: replace the temporary-add-on instructions with permanent install and update steps, plus the export/import migration note.
- `.gitignore`: ignore the local signing output (for example, `web-ext-artifacts/`).
- No changes to stored data, group/feed behavior, or user-facing UI.
