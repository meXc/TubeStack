# Design

## Context

See `proposal.md` for motivation and `specs/channel-watch-history/spec.md` plus `specs/channel-notes/spec.md` for requirements.

The content script already knows when YouTube shows a watch page through `getPageContext()` in `src/content/utils/dom-observer.js`, and `VideoPageButton` already resolves the current video's channel from the page. Channel data lives in `channelMap` under `chrome.storage.local` and is updated through an atomic read-merge-write helper in `useStorageSync`. `watchedVideos` remains a separate `videoId → manual-mark timestamp` map used only for feed card checkmarks.

Constraints:

- No new browser permissions or storage keys.
- Existing channel entries and backups must remain valid.
- Both Chrome 121+ and Firefox 160 must behave the same; do not rely on browser-specific APIs.
- The Dashboard already truncates the channel list to the first 100 entries unless the user searches, so row additions must stay compact.

## Goals / Non-Goals

**Goals:**

- Record watch events locally and derive first/last watched per stored channel.
- Keep watch history and notes attached to the existing channel map for persistence, export, and import.
- Add the new information to the existing Dashboard channel row without a new tab or modal.
- Reuse existing channel resolution and atomic channel-map update patterns.

**Non-Goals:**

- No playback-position, watch-duration, or YouTube-history integration.
- No automatic creation of channel entries from watch pages.
- No editing or deletion of watch history beyond future observations.
- No new note search, filtering, tags, or rich-text formatting.
- No changes to background message handlers, popup stats, or manifest permissions.

## Decisions

### Store watch history and notes inside each `channelMap` entry

Extend the optional channel shape to:

```js
{
  name, avatar, description, groups,
  note?: string,
  firstWatched?: { videoId, title, watchedAt },
  lastWatched?: { videoId, title, watchedAt },
}
```

`watchedAt` is a numeric millisecond timestamp, matching the existing `watchedVideos` values. All new fields are optional.

Rationale: channel-specific metadata already lives in `channelMap`, which is exported and imported as a unit. This avoids a second storage key, a migration, and an import/export code path. The alternative — a separate `watchHistory` key keyed by channel ID — would let the extension record events before a channel is stored, but adds a join, a new merge path, and duplicate ownership of channel data. The chosen approach matches the spec rule that history is recorded only for stored channels.

### Observe watch pages from a dedicated mount-point component

Mount a small `WatchPageObserver` from `AppController` when `pageContext.pageType === 'watch'`, keyed by `pageContext.videoId`. It:

1. Waits for the channel map to finish loading.
2. Resolves the channel with the existing `parseCurrentVideoChannelId()` helper, falling back to handle resolution through `resolveChannelId()`.
3. Reads the video title from the watch metadata heading, with the page title as fallback.
4. Records at most one event per mount through a `recordedRef`, so storage-driven re-renders do not duplicate the observation.
5. Skips silently when the channel is not in `channelMap` or cannot be resolved.

Rationale: keeping observation out of `VideoPageButton` avoids coupling a background data concern to a UI dropdown that returns `null` while loading. Keying by video ID naturally treats SPA navigation between videos as separate observations. The alternative — recording inside `VideoPageButton` — would tie history capture to whether the group menu renders.

### Record events through one atomic channel-map action

Add `recordWatchEvent(channelId, video)` to `useStorageSync`. It reads fresh `channelMap` from storage, merges only `firstWatched`/`lastWatched`, writes once, and updates React state, mirroring `updateChannelMap`.

Merge rules:

- Set `firstWatched` when absent, or replace it when the event timestamp is earlier.
- Set `lastWatched` when absent, or replace it when the event timestamp is at least as recent as the stored one.
- Do not touch any other channel fields.

Manual watched toggles call this action after updating `watchedVideos`, passing the video metadata already available on the feed card. `toggleWatched` therefore accepts the video object instead of only the ID. Removing a watched mark changes only `watchedVideos`; history is an observation log and is not recomputed from the current checkmarks.

Rationale: history cannot be rebuilt from `watchedVideos` because that map has no channel or title metadata. Reusing the atomic read-merge-write pattern prevents a manual mark in one tab from clobbering concurrent channel updates.

### Notes are a per-row draft committed on blur or Enter

Add a small `ChannelNoteEditor` used inside each Dashboard channel row. It keeps a local draft initialized from `entry.note`, and commits through `updateChannelMap({ [chId]: { note } })` on blur or Enter. Escape restores the stored value. An empty committed value clears the note and shows a placeholder.

Rationale: writing on every keystroke would generate excessive storage writes and storage-change broadcasts. The alternative of a separate notes storage key would require extra export/import work and split channel data ownership.

### Render compact watched links and the note below channel identity

Inside the existing `ytsm-channel-info` block, after the description and before the group chips, render:

- A note input with placeholder text such as “Add a personal note…”.
- Two compact metadata lines, “First watched” and “Last watched”, each rendering the stored title as a link to `https://www.youtube.com/watch?v=<videoId>` or a muted placeholder when absent.

Long titles reuse the existing truncation approach used for descriptions and expose the full title through the `title` attribute. New styles live with the other channel-row styles in `src/styles/global.css` and/or `src/content/styles/main.css`, matching current spacing and colors.

Rationale: the Channels tab is already the place where users manage a channel's metadata; adding a separate panel would increase navigation cost. A compact layout keeps the list usable at 100 rows.

## Risks / Trade-offs

- **Accidental watch pages count as watched** → The event only records video identity and time, not watch duration; the title link makes the recorded observation clear. This matches the agreed definition of “observed by the extension”.
- **Existing manual marks are not attributed** → Users see placeholders until new observations occur; the proposal states this assumption and older data stays valid.
- **Simultaneous updates in multiple tabs** → Every write re-reads storage and merges only history/note fields, so unrelated changes are preserved; a true simultaneous last-write-wins on the same field is accepted.
- **Channel resolution failures on rare page layouts** → Observation fails closed: no write occurs when the video or channel cannot be resolved. Handle-based pages reuse the existing resolution helper with the same retry behavior as `VideoPageButton`.
- **Notes are overwritten by a native backup import** → Native import merges `channelMap` entries, so an imported note can replace a local note. This follows the existing backup semantics; subscription import and enrichment preserve notes.
- **Larger channel entries** → Two small video objects and a note string per channel add negligible storage compared with existing avatars and descriptions.

## Migration Plan

- No schema version bump or storage migration is required; all new fields are optional and absent fields are treated as empty.
- Existing `watchedVideos` data keeps its current meaning and continues to drive feed checkmarks.
- Rollback is a code revert. Extra optional fields left in `channelMap` are ignored by the previous code, so no data cleanup is needed.
