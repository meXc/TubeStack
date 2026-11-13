# Tasks

## 1. Watch Observation and History Data

- [x] 1.1 Add a `recordWatchEvent(channelId, video)` action to `useStorageSync` that reads fresh `channelMap`, merges only `firstWatched` and `lastWatched` with the first-earliest/last-latest rules, writes once, and updates React state. Verify by marking a feed video watched and confirming in DevTools that the entry gains both watched fields while `name`, `avatar`, `description`, `groups`, and `note` are unchanged.
- [x] 1.2 Change `toggleWatched` to accept the video object, record a watch event only when the mark is added, and update the `VideoCard`/`GroupFeed` caller to pass the full video. Verify that adding a manual mark creates watch history and a checkmark, while removing the mark removes only the checkmark and leaves history intact.
- [x] 1.3 Add a watch-page helper that returns the current video ID and title from the watch metadata heading with the page title as fallback, reusing the existing channel parser for the channel ID and handle resolution. Verify the helper returns the expected ID and title on a normal watch page and on a handle-based channel video.
- [x] 1.4 Create a `WatchPageObserver` component and mount it from `AppController` when the page type is `watch`, keyed by the current video ID; it must wait for channel data to load, record at most once per mount, and skip channels missing from the map. Verify a stored channel's watch page records exactly one event, SPA navigation to another video records a new event, and a watch page for an unstored channel writes nothing.

## 2. Dashboard Channel Row

- [x] 2.1 Add a `ChannelNoteEditor` component with a local draft initialized from `entry.note`, commit on blur or Enter through `updateChannelMap`, Escape restore, and an empty-note placeholder. Verify Enter and blur persist the note across a reload, clearing the field stores an empty note, Escape restores the previous value, and editing one row leaves other rows unchanged.
- [x] 2.2 Render the note editor and compact “First watched” and “Last watched” lines inside each Dashboard channel row, using links to `https://www.youtube.com/watch?v=<videoId>` when present and muted placeholders otherwise. Verify rows with both entries, a single entry, and no history, and confirm long titles truncate while exposing the full title on hover.
- [x] 2.3 Add styles for the note field and watched metadata so rows stay compact and match the existing dark channel-list styling. Verify the Channels tab remains readable at the default dashboard width with the search, group picker, description, and group chips still aligned.

## 3. Integration Verification

- [x] 3.1 Verify enrichment and subscription import leave notes, first watched, and last watched unchanged while still filling missing name, avatar, or description details.
- [ ] 3.2 Export a backup and confirm the JSON contains each stored note and watched entry; import it into a clean profile and confirm the Dashboard shows the restored values.
- [x] 3.3 Verify existing behavior is unchanged: feed watched checkmarks, group assignment, channel descriptions, Refresh Details counts, and Dashboard search all still work.
- [x] 3.4 Run `npm run build` and confirm the extension builds and loads from `dist/` in Chrome and Firefox without manifest or permission changes.

## Workflow follow-up

- Archive the change after review and verification are complete.
