# Tasks

## 1. Watch event persistence

- [x] 1.1 Update `recordWatchEvent` in `src/content/hooks/useStorageSync.js` to treat `StorageAPI.localSet` failure as a failed recording: do not update React/channelMap state on write failure, and return `false` so callers can retry. Verify by inspecting the code path and by running the project checks that cover the module.
- [x] 1.2 Keep the existing watch-history merge rules intact (no overwrite of unrelated channel fields; first watched = earliest, last watched = most recent; no entry created for unstored channels). Verify by code inspection against the `channel-watch-history` spec scenarios.

## 2. Watch page observer reliability

- [x] 2.1 Update `src/content/components/WatchPageObserver.jsx` so channel-map updates do not cancel or permanently suppress recording for the current mounted watch page. Use a current channel-map ref/snapshot for membership checks instead of making the whole map an effect dependency that restarts in-flight observation. Verify by code inspection that unrelated `channelMap` changes do not flip the recorded guard before a successful write.
- [x] 2.2 Ensure the observer only marks the page as recorded after a successful persisted/no-op outcome, and that transient resolution/write failures can retry within the same mount (bounded by the existing attempt window). Verify by code inspection and by the manual Firefox checks below.
- [x] 2.3 Run `npm run verify`. If the environment allows, run a focused manual Firefox check: open a stored-channel watch page and confirm Dashboard first/last watched updates; navigate SPA to another stored-channel video and confirm a second update; refresh and confirm values persist; trigger channel enrichment/import while on a watch page and confirm the current page is still recorded.

## Workflow follow-up

- After implementation, run the OpenSpec apply/verify/archive workflow steps requested by the user.
