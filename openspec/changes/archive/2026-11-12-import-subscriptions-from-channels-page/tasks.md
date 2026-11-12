# Tasks

## 1. Subscription collector

- [x] 1.1 Create `src/content/utils/subscription-import.js` with `collectSubscribedChannels(root = document)` that scopes to `ytd-browse[page-subtype="channels"]`, reads `ytd-channel-renderer`/`ytd-grid-channel-renderer` entries, extracts UC ID/name/avatar, deduplicates by ID, and returns `{ channels, skipped }`; verify with a Node script that passes a fake root containing two renderers (one with `data-channel-external-id`, one with a `/channel/UC…` link) and asserts two deduplicated channels are returned.
- [x] 1.2 Add the handle fallback so entries exposing only a `/@handle` link are resolved through `resolveChannelId` with a concurrency limit of 4, accepting an optional resolver argument for testability; verify with a fake root plus a stub resolver that the resolved ID is stored, duplicate handles resolve once, and unresolvable entries are counted in `skipped`.
- [x] 1.3 Add and export a pure `mergeImportedChannels(currentMap, channels)` helper that preserves existing `groups`, fills only missing name/avatar, adds new channels with `groups: []`, and reports `added`/`updated`; verify with a Node script covering an existing channel with groups, a new channel, and a repeated import producing no duplicates.
- [x] 1.4 Extend `collectSubscribedChannels` to read each renderer's description from `#description` / `yt-formatted-string#description`, normalize whitespace, include `description` (or `null`) on every collected channel, and keep duplicate merging description-aware; verify with a Node script that a renderer with a description returns it and one without returns `null`.
- [x] 1.5 Extend `mergeImportedChannels` to add `description` to new entries and fill only missing descriptions on existing entries without overwriting an existing value; verify with a Node script covering a new channel, an existing channel with a description, and an existing channel without one.

## 2. Storage hook import action

- [x] 2.1 Add `importSubscribedChannels()` to `src/content/hooks/useStorageSync.js` that calls the collector, reads a fresh `channelMap` from storage, merges with `mergeImportedChannels`, writes once with `StorageAPI.localSet`, updates React state, and returns `{ found, added, updated, skipped }`; verify by running it from the dashboard on `/feed/channels` and confirming `chrome.storage.local` contains the new channels and the hook state updates.
- [x] 2.2 Export `importSubscribedChannels` from the hook's returned store object and confirm existing callers still compile; verify `npm run build` succeeds and `dist/content-bundle.js` contains the new export path.
- [x] 2.3 Confirm the import action passes collected descriptions through the single `StorageAPI.localSet` write without dropping the field; verify `chrome.storage.local` contains a description for an imported channel and that entries without descriptions remain valid.

## 3. Dashboard Refresh Details and messaging

- [x] 3.1 Add a `handleRefreshDetails` handler in `src/content/components/Dashboard.jsx` that detects the channels page, awaits `importSubscribedChannels()`, then awaits `enrichChannels(true)`, and wire it to the Channels tab Refresh Details button; verify on `/feed/channels` that the list gains channels and on another YouTube page that no channels are imported.
- [x] 3.2 Add local `refreshStatus` messaging for scanning, imported counts (`Imported N new channels (M found).`), and the no-channels case, rendered above the channel list; verify each message appears for its case and that the empty-state text is not cleared when no channels are found.
- [x] 3.3 Update `README.md` to document that Refresh Details on `youtube.com/feed/channels` imports rendered subscriptions and that scrolling first loads more; verify the documented page path and button label match the implementation.
- [x] 3.4 Add a per-channel group picker to the Channels tab, reusing the existing dropdown/checkbox styling, and wire toggles through `updateChannelMap` so only that channel's `groups` change; verify an imported channel can be assigned to a group from the Dashboard.
- [x] 3.5 Render each channel's stored description in the Channels tab below its name, truncated with a full-text title, and add the supporting CSS; verify channels with and without descriptions render correctly.
- [x] 3.6 Update `README.md` to mention that imported channels include descriptions and can be assigned to groups from the Dashboard Channels tab; verify the documented UI matches.

## 4. Integration verification

- [ ] 4.1 Build with `npm run build` and verify in Chrome 121+ on a signed-in `/feed/channels` page that Refresh Details imports the rendered subscriptions, the dashboard list updates without reload, and a second refresh adds no duplicates. **Deferred to the Chrome verification follow-up change.**
- [x] 4.2 Load the same build temporarily in Firefox 160 via `about:debugging` and verify the same import, list update, and idempotent second refresh.
- [ ] 4.3 Verify non-channels pages and an empty channels page: Refresh Details runs the existing enrichment without adding or removing channels and shows the appropriate message. **Deferred to the follow-up verification change.**
- [x] 4.4 Verify lazy loading: import a partially loaded channels page, scroll to load more, refresh again, and confirm the new channels are added while earlier and non-rendered stored channels remain untouched.
- [x] 4.5 Verify in Firefox 160 that imported channels show their descriptions and can be assigned to groups from the Dashboard, and that a channel without a description still renders cleanly.
- [ ] 4.6 Verify the same description and group behavior in Chrome 121+. **Deferred to the Chrome verification follow-up change.**
- [ ] 4.7 Confirm the dark-mode description contrast after moving the styles to `src/styles/global.css`. **Deferred to the follow-up verification change.**

## Workflow follow-up

- Archive the change after implementation and manual Chrome/Firefox verification are complete.
- Sync the delta spec into `openspec/specs/` as part of archiving.
