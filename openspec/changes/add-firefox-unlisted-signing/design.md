# Design

## Context

See `proposal.md` for motivation. Current constraints that shape the approach:

- `manifest.json` declares `browser_specific_settings.gecko.strict_min_version` but no `gecko.id` and no `data_collection_permissions`.
- `scripts/build.mjs` produces one cross-browser `dist/` and copies all of `assets/` into it, so `dist/assets/screenshots/` (~2.8 MB of repo-only images) is part of any package built from `dist/`.
- `.github/workflows/release.yml` builds and uploads a GitHub release ZIP on tags; it does not sign anything and skips patch releases by design.
- The `add-firefox-160-support` change added the cross-browser manifest and the Node build, but left Firefox installation as a documented temporary add-on.

## Goals / Non-Goals

**Goals:**

- One permanent Firefox identity so the add-on keeps its ID and stored data across restarts.
- A repeatable local path from a clean build to a signed, installable unlisted XPI.
- Clear documentation for installing permanently, updating manually, and migrating data.
- No regression to the Chrome build or the cross-browser manifest.

**Non-Goals:**

- Public AMO listing, automatic updates, or an `update_url` host.
- Chrome Web Store publishing.
- Automated signing in CI (no credentials in the repository).
- Splitting into per-browser manifests.
- Fixing the release workflow's patch-skip rule.

## Decisions

### Permanent add-on ID declared in the shared manifest

Add to `manifest.json`:

```json
"browser_specific_settings": {
  "gecko": {
    "id": "tubestack@tubestack.dev",
    "data_collection_permissions": { "required": ["none"] },
    "strict_min_version": "160.0"
  }
}
```

Manifest V3 signing requires an explicit ID, and Firefox keys `storage.local` (and other ID-dependent features) to that ID. `data_collection_permissions` is required for new AMO submissions and `"none"` matches the extension, which stores everything locally and only talks to YouTube.

Alternatives considered:

- **GUID-style ID** (`{...}`). Valid, but the email-like form is easier to read and reason about; either is permanent once signed.
- **Let AMO assign an ID.** Not possible for Manifest V3.

### Keep one shared manifest; do not fork per browser

The Firefox package uses the existing cross-browser `manifest.json` unchanged, including `background.service_worker`. Firefox ignores that key and uses `background.scripts`, which is how the temporary add-on already runs. Forking a Firefox manifest now would create two sources of truth for a key that has not caused a failure.

Alternatives considered:

- **Generate a Firefox-only manifest at package time** (strip `service_worker`). Rejected as the default to avoid divergence; it remains the fallback if AMO validation rejects the key.

### Dedicated Firefox packaging script that stages runtime files only

Add a small Node script (for example `scripts/package-firefox.mjs`) that:

1. Runs the existing `npm run build`.
2. Copies only `manifest.json`, `LICENSE`, `dist/` (minus repo-only assets), and `assets/icons/` into a staging directory.
3. Hands the staging directory to `web-ext sign --channel=unlisted`.

This keeps the release ZIP workflow untouched and guarantees the XPI does not ship screenshots or source. `dist/assets/screenshots/` is excluded during staging rather than by changing the shared build, so the Chrome/GitHub flow keeps its current output.

Alternatives considered:

- **Sign the existing release ZIP.** Rejected: it carries screenshots and its layout is optimized for GitHub releases, not AMO.
- **Change `scripts/build.mjs` to stop copying screenshots.** Rejected for now: it changes the Chrome build's `dist/` contents, which is out of scope.

### Sign unlisted through `web-ext` with environment credentials

Use `web-ext sign --channel=unlisted`, reading the AMO API key and secret from environment variables (for example `WEB_EXT_API_KEY` / `WEB_EXT_API_SECRET`). Output lands in `web-ext-artifacts/`, which is added to `.gitignore`. The script is exposed as an npm script so the flow is one command after a build.

Alternatives considered:

- **Manual upload in the AMO Developer Hub.** Rejected: less repeatable and easy to mislabel the channel.
- **AMO submission API directly.** Rejected: `web-ext` already wraps it and adds linting.

### Unlisted means manual updates

No `update_url` is added. A self-distributed add-on without one does not auto-update, so each new version is signed and installed from file. Listing on AMO later is the path to automatic updates and is deliberately deferred.

Alternatives considered:

- **Host an `updates.json`.** Rejected: adds hosting and signing-key management for a single-user flow.
- **List on AMO now.** Deferred; it needs listing assets and review.

### Migration is export then import

Because the current temporary add-on's `storage.local` is removed on unload, the documentation tells users to export their groups from the dashboard before switching and import them after the permanent install. There is no storage-key migration to perform; the data format is unchanged.

Alternatives considered:

- **Rely on storage surviving the switch.** Rejected: Firefox removes temporary add-on storage on unload.

## Risks / Trade-offs

- **The add-on ID is permanent; changing it later looks like a new extension and loses data** → Finalize the ID before the first signing and document that it must not change.
- **AMO may require source code for the Vite bundle** → `minify: false` is already set; be prepared to attach the source archive and `npm run build` instructions during submission.
- **Unlisted add-ons do not auto-update** → Document the manual re-sign/re-install step; listing on AMO remains the upgrade path.
- **AMO may reject or warn about `background.service_worker`** → Fallback is to strip that key while staging the Firefox package; the shared manifest stays the source of truth.
- **Existing temporary-add-on users lose their data on switch** → Document export-before/import-after migration.
- **Signing requires AMO credentials and a unique ID** → Keep credentials in the environment only and never commit signed artifacts; add the output directory to `.gitignore`.
- **Packaging drift from the release ZIP** → The packaging script reuses `npm run build` and only filters files; CI is untouched.
- **This change depends on the cross-browser support that `add-firefox-160-support` has not fully verified** → Complete that change's manual browser checks before or alongside signing.

## Migration Plan

1. Add the manifest identity and data-collection declaration.
2. Add the Firefox packaging script, npm scripts, and `.gitignore` entry.
3. Sign the current version unlisted and install the XPI from file; verify the add-on persists and its data survives a restart.
4. Update the README to make the signed install the primary path and document updates and migration.
5. Rollback: uninstall the signed add-on and fall back to the existing GitHub ZIP / temporary-add-on flow, which stays available for development.

## Open Questions

- The exact add-on ID string (`tubestack@tubestack.dev` is the proposed default). It only needs to be final before the first signing and does not change the specs, approach, or task breakdown.
