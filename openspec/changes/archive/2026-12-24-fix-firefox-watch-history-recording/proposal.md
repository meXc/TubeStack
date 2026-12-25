# Proposal

## Why

The Dashboard Channels tab can miss or stop updating a channel's "First watched" and "Last watched" videos, especially on Firefox. The current watch-page observer is coupled to channel-map re-renders and can cancel or lock out an in-progress recording, so valid watch events are sometimes never persisted.

## What Changes

- Make watch-page observation resilient to normal channel-map updates so a page view is recorded once unless the storage write actually fails.
- Prevent transient storage/write failures from permanently skipping a watch event for the current video page.
- Make watch-event persistence confirm the channel-map write before updating in-memory state, so failed writes do not leave the UI and storage out of sync.
- Keep the existing watch-history rules unchanged: only stored channels get history, first watched keeps the earliest event, last watched keeps the most recent event, and manual watched marks still count.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `channel-watch-history`: Watch observation and watch-event recording become reliable across channel-map updates and Firefox content-script/storage timing, without changing the stored fields or history semantics.

## Impact

- `src/content/components/WatchPageObserver.jsx`: observation lifecycle and retry/recording guards.
- `src/content/hooks/useStorageSync.js`: watch-event write result handling and state update ordering.
- `src/content/utils/storage.js`: only if write-result handling needs to be surfaced (expected no API shape change).
- Manual verification focus: Firefox watch pages, SPA navigation between videos, and Dashboard first/last watched updates.
