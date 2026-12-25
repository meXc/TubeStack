# Design

## Context

See `proposal.md` for motivation.

- `WatchPageObserver` mounts on watch pages (`content-main.jsx`) keyed by the current video ID and records one watch event through `useGroups().recordWatchEvent`.
- The observer currently depends on `channelMap`. Storage sync updates `channelMap` for unrelated changes (enrichment, imports, settings-driven refreshes, other channel edits), which re-runs the effect and cancels the in-flight observation.
- The observer resolves the current channel asynchronously (`resolveCurrentWatchChannelId`) and only records when the resolved channel already exists in the channel map. It sets its local "recorded" guard before the async storage write completes.
- `recordWatchEvent` reads fresh `channelMap` from storage, merges `firstWatched`/`lastWatched`, writes via `StorageAPI.localSet`, then updates React state. `StorageAPI.localSet` returns `false` on failure, but the current flow does not use that result.
- Watch history uses direct `chrome.storage.local` access from content scripts; it does not depend on background message handlers. Firefox runs the same content script but has different extension timing, which makes cancellation/race windows more visible.

## Goals / Non-Goals

**Goals:**
- Record a stored channel's watch event once per actual watch-page view, even when channel-map state changes during resolution.
- Retry the same page view when identity resolution or persistence fails transiently.
- Avoid false "recorded" state when storage persistence fails.
- Preserve existing watch-history semantics and data shape.

**Non-Goals:**
- Recording history for channels not present in the channel map.
- Reconstructing history from YouTube watch history or old watched marks.
- Changing Dashboard presentation, backup format, or storage keys.
- Diagnosing unrelated background worker lifecycle logs beyond confirming watch recording does not depend on them.

## Decisions

### Decouple observation from channel-map re-renders

The observer should key its work to the mounted watch page (`videoId`) and loading state, not to the full `channelMap` object. Channel membership checks should read a current ref/snapshot at observation time.

**Why:** The full map changes for legitimate unrelated reasons. Tying the effect to it cancels in-flight work and creates the sporadic miss reported by the user.

**Alternatives considered:**
- Keep `channelMap` dependency but avoid cancellation: still restarts and repeats async resolution on every map update.
- Move observation to background/service worker: unnecessary; content already has the page context and direct storage access.

### Only mark a page view recorded after persistence succeeds

The per-mount guard should flip only after `recordWatchEvent` confirms the event was persisted or intentionally recognized as a no-op that does not need retry. If the write fails, the observer should leave the page eligible for retry.

**Why:** marking before `await` prevents duplicates in the happy path but turns transient failures into silent permanent misses.

**Alternatives considered:**
- Keep pre-write guard and add separate retry flag: more state with same outcome.
- Remove the guard entirely: risks duplicate writes on rapid re-renders.

### Treat storage write result as authoritative

`recordWatchEvent` should check the `StorageAPI.localSet` result. On failed write it should not update React state and should return failure so callers can retry/log accurately.

**Why:** state/storage divergence can hide failures and makes debugging sporadic behavior harder, especially on Firefox.

**Alternatives considered:**
- Keep optimistic state update: UI may show history that is not actually saved.

### Keep watch-event merge rules unchanged

The read/merge/write flow remains atomic and continues to preserve unrelated channel fields. First/last selection rules stay as specified.

**Why:** the bug is lifecycle/persistence reliability, not history semantics.

## Risks / Trade-offs

- [Retry loop repeats failed writes] -> Bound retries with the existing small attempt window/logging; stop after the page is no longer mounted.
- [Duplicate record on rapid remount] -> Keep one success guard per mounted video page and keep merge idempotent for same/older timestamps.
- [Channel becomes stored after mount] -> The observer can re-check current channel-map ref during retries; if it was not stored at first check, normal retry window may pick it up only while mounted.
- [Background crash reports distract debugging] -> Document that watch history uses direct content-script storage writes; do not couple fix to background messaging.

## Migration Plan

1. Update the watch observer lifecycle/guards and watch-event write result handling.
2. Manually verify on Firefox: open a stored channel video, confirm first/last watched updates; navigate SPA to another video; refresh; trigger channel enrichment/import while on watch page.
3. Rollback by reverting the observer/hook changes; stored watch-history data remains compatible.
