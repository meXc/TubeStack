# Design

## Context

See `proposal.md` for motivation. Relevant current state:

- `src/content/hooks/useStorageSync.js` owns `groups`, `channelMap`, `settings`, and `watchedVideos` state. It loads once through `StorageAPI.localGet` and writes through `StorageAPI.localSet`, updating React state on `chrome.storage.onChanged`.
- `channelMap` entries currently use `{ name, avatar, groups }`. The Dashboard Channels tab renders avatars, names, and group chips, but has no group editing and no description display.
- `enrichChannels(force)` only fills names and avatars for channels already in `channelMap`; it never discovers new channels or descriptions.
- `src/content/components/Dashboard.jsx` renders the Channels tab from `channelMap` and wires the **Refresh Details** button to `enrichChannels(true)`.
- `src/content/utils/youtube-api.js` already exposes `resolveChannelId(input)` (handle/slug to UC ID via InnerTube) and `fetchChannelDetailsBatch(ids, onProgress)`.
- The content script runs on YouTube pages, so the Dashboard can read the current page DOM directly. `dom-observer.js` currently classifies `/feed/channels` as generic `feed`, and no code reads subscription entries from it.

## Goals / Non-Goals

**Goals:**

- Discover the subscription channels rendered on `/feed/channels` and merge them into the existing `channelMap`.
- Capture each channel's description from the channels page and store it as an optional field.
- Keep the merge non-destructive and idempotent: preserve groups and existing entries, only fill missing details.
- Let users assign imported channels to groups directly from the Dashboard Channels tab.
- Display stored channel descriptions in the Channels tab.
- Reuse the existing storage, enrichment, and dashboard state paths.
- Report what happened so the user knows whether the page contained importable channels.

**Non-Goals:**

- Automatically importing on page load or on dashboard open.
- Scrolling or paginating to load every subscription on very large accounts.
- Detecting unsubscribes or deleting channels missing from the page.
- Backfilling descriptions for channels that are not rendered on the channels page.
- Editing or formatting descriptions; the stored value is plain text from YouTube.
- Calling InnerTube's `FEchannels` browse feed or the YouTube Data API.
- Changing storage keys, the manifest, the background worker, or the popup.

## Decisions

### Scrape the rendered channels page instead of calling InnerTube

Add a pure DOM collector that reads the subscription entries already rendered on `/feed/channels`.

- Scope the query to `ytd-browse[page-subtype="channels"]` so unrelated channel renderers elsewhere on YouTube are ignored.
- Read `ytd-channel-renderer` / `ytd-grid-channel-renderer` elements.
- Resolve the UC channel ID in priority order:
  1. `data-channel-external-id` on the renderer when it starts with `UC`.
  2. A `/channel/UC…` link inside the renderer.
  3. The `/@handle` link resolved through the existing `resolveChannelId`.
- Read the display name from `#channel-title` / `yt-formatted-string#text`, the avatar from `#avatar img` / `yt-img-shadow img`, and the description from `#description` / `yt-formatted-string#description`.
- Deduplicate by channel ID and skip entries with no resolvable ID. When duplicates carry different fields, keep the first non-empty name, avatar, and description.

Rationale: the content script already has the rendered page, this needs no extra permissions or API keys, and it matches the user action described in the proposal. Alternatives considered:

- **InnerTube `browse` with `browseId: FEchannels`.** More complete and paginated, but adds request parsing, auth/context handling, and a second source of truth for channel identity.
- **YouTube Data API subscriptions endpoint.** Requires an API key and OAuth, which contradicts the project's "no API key" design.

### Separate collector module

Put DOM parsing in `src/content/utils/subscription-import.js` and export `collectSubscribedChannels(root = document)`. It returns `{ channels, skipped }`, where each channel is `{ id, name, avatar, description }` with `description` set to `null` when the page does not render one.

Rationale: keeps selector logic out of React and storage code, makes it easy to adjust when YouTube markup changes, and allows handle resolution with bounded concurrency instead of blocking the UI serially.

### Merge in the storage hook, not in the dashboard

Add `importSubscribedChannels()` to `useStorageSync`. It:

1. Calls `collectSubscribedChannels()`.
2. Reads a fresh `channelMap` from storage (same pattern as `updateChannelMap`) to avoid stale React state.
3. For each discovered channel:
   - If absent, adds `{ name, avatar, description, groups: [] }`.
   - If present, preserves `groups` and any existing description, and fills only missing `name`/`avatar`/`description`.
4. Writes the merged map once, updates React state, and returns `{ found, added, updated, skipped }`.

Rationale: `useStorageSync` already owns the atomic read/merge/write contract for `channelMap`, so the import shares the same race-safe behavior as manual group assignment. Doing the merge in the Dashboard would duplicate that logic and risk stale writes.

### Refresh Details runs import then enrichment

In `Dashboard.jsx`, replace the direct `enrichChannels(true)` click with a handler that:

1. Shows a scanning status.
2. If the page is the channels page (`location.pathname === '/feed/channels'` or the `ytd-browse[page-subtype="channels"]` container exists), awaits `importSubscribedChannels()`.
3. Awaits `enrichChannels(true)` so any still-missing names or avatars are filled.
4. Shows a result message based on the import counts.

On other YouTube pages the import is skipped and the button behaves as it does today, matching the spec's safe-fallback requirement.

### Status messaging stays local to the dashboard

Add a small `refreshStatus` state in `Dashboard.jsx` and render it above the channel list, reusing the existing toolbar/status styling. Messages:

- `Scanning subscriptions…`
- `Imported N new channels (M found).`
- `No subscription channels found. Open youtube.com/feed/channels and scroll to load more, then refresh again.`

Rationale: the existing `enrichmentStatus` is owned by the storage hook and describes enrichment progress only; a local status avoids overloading it with import phases.

### Dashboard group picker reuses the existing dropdown pattern

Add `src/content/components/ChannelGroupPicker.jsx`, a small presentational component that renders the existing `ytsm-group-dropdown-*` trigger and `ytsm-mini-checkbox` menu items. Each Dashboard channel row renders one picker.

- The picker receives the channel ID, its current group IDs, the available groups, and an `onToggleGroup(channelId, groupId)` callback.
- The Dashboard's toggle handler calls `updateChannelMap({ [channelId]: { groups: nextGroups } })`. Because `updateChannelMap` merges the partial entry into fresh storage, this changes only `groups` and cannot overwrite name, avatar, or description with stale React state.
- The menu closes on outside click, matching `ChannelPageButton` and `VideoPageButton`.
- The trigger shows `Add to Group` when the channel has no groups and `N Group(s)` otherwise.
- When no groups exist, the menu explains that groups must be created first.

Rationale: users should not have to leave the Dashboard and visit each imported channel page just to organize the channels they just imported. Reusing the existing classes keeps the interaction consistent and avoids a second visual language.

### Channel descriptions render as clamped secondary text

Add a description line below the channel name in each Channels-tab row.

- Render the line only when `entry.description` is a non-empty string, so older entries stay clean.
- Normalize whitespace during collection; store the full plain-text description.
- Clamp the display to two lines with CSS and expose the full text through the `title` attribute.
- Keep the existing name, group chips, and avatar layout intact; the description sits inside `.ytsm-channel-info`.

Rationale: descriptions help distinguish similarly named channels after a bulk import, but channel rows are compact, so the full text must not expand the list.

## Risks / Trade-offs

- **YouTube markup changes** (renamed renderers, missing `data-channel-external-id`, changed description selector) → Centralize selectors in the collector, try multiple ID sources, fall back to handle resolution, treat a missing description as optional, and skip unresolvable entries without failing the import.
- **Handle resolution cost** on pages without embedded UC IDs → Prefer page IDs, deduplicate first, and resolve handles with a small concurrency limit (4) rather than one request per channel in parallel.
- **Lazy-loaded subscription list** → Only rendered channels are imported; the message tells the user to scroll and refresh again, and the merge never deletes channels that are absent.
- **Write volume** → The whole `channelMap` is written once per refresh, matching the existing `updateChannelMap` behavior. No new storage key is introduced.
- **Race with automatic enrichment** → The Dashboard awaits import before enrichment, and both paths re-read storage before writing, so a concurrent write is merged rather than clobbered.
- **Older channel entries lack descriptions** → `description` is optional; rows render without it and the import fills it when the page supplies one.
- **Long descriptions in compact rows** → CSS line clamping and the full-text `title` keep the list readable.
- **Dropdown overflow inside the modal** → Right-align the picker menu within the row and keep the existing elevated z-index so it is not clipped by the list.
- **Firefox temporary add-on storage lifetime** → Unchanged and out of scope; temporary add-ons still lose storage when Firefox restarts, as documented in the existing Firefox change.

## Migration Plan

1. Ship the collector, the hook action, and the dashboard handler together.
2. No storage migration is needed: `description` is optional, and imported channels use the existing `channelMap` shape with `groups: []`.
3. Rollback is reverting the change; any imported channels and descriptions remain valid and usable by the previous build, which ignores the extra field.
4. Firefox 160 verification is complete for import, idempotency, lazy loading, descriptions, and in-dashboard group assignment. Chrome 121+ verification is deferred to a follow-up change.
