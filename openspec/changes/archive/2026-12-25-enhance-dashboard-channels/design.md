# Design

## Context

See `proposal.md` for motivation. Current constraints that shape the approach:

- Channel data lives in `channelMap` under `chrome.storage.local`. Entries currently hold `name`, `avatar`, `description`, `groups`, `note`, `firstWatched`, and `lastWatched`; there is no handle or channel-identity field.
- Subscription import reads the rendered `/feed/channels` markup, can already detect a `@handle`, but uses it only to resolve a UC ID and then discards it.
- Channel detail enrichment fetches the InnerTube browse response and extracts the name and avatar. That response also carries the channel's vanity URL (`@handle`), so a handle can be captured without another request.
- Channel pages already expose the handle in the URL and through `parseCurrentChannelInfo`, but registration currently writes only name and avatar.
- The Dashboard Channels tab derives its list from `channelMap` on render: it filters by name/ID search, sorts by name, renders at most 100 rows, and shows first/last watched video titles with links.
- Watch events store `{ videoId, title, watchedAt }` in `firstWatched` / `lastWatched`; the Dashboard currently ignores `watchedAt`.
- The content bundle imports `src/styles/global.css`, so Dashboard styles belong there.

## Goals / Non-Goals

**Goals:**

- Persist an optional channel handle without breaking existing entries, backups, or imports.
- Fill handles from all data sources the extension already reads, and stop retrying when YouTube has no handle.
- Add identity, watched-time, and ungrouped-filter presentation to the Channels tab without changing how watch history is recorded.
- Keep the existing 100-row cap and text-search behavior, applying the new filter before the cap.

**Non-Goals:**

- Manually editing or removing a handle.
- Filtering by specific groups or adding multi-select group filters.
- Persisting the "Ungrouped only" selection across Dashboard sessions.
- Backfilling watch times for events recorded before `watchedAt` existed.
- Changing the backup format, storage keys, or message protocol.

## Decisions

### Store handle as an optional `handle` string on the channel entry

Add `handle` (for example `@mychannel`, including the leading `@`) to channel map entries. It is optional for compatibility, and all presentational code treats `undefined`, `null`, or an empty string as "no handle".

Collection points:

1. **Subscription import** — read the first `/@handle` link in each renderer alongside the UC ID, carry it through collection, and merge it only when the stored entry has no handle.
2. **Channel page registration** — when a channel page exposes a handle through `parseCurrentChannelInfo` or its URL, write it during registration if the entry does not already have one. This path must also run when the channel already has an avatar, unlike the current avatar-only registration condition.
3. **Detail enrichment** — extract the handle from `vanityChannelUrl` in the browse metadata, with the page-header metadata as a fallback, and return it with the existing name/avatar details.

Alternatives considered:

- **Derive the handle from the channel ID on render.** Rejected: it needs an async lookup per row and fails offline.
- **Store a full channel URL instead of a handle.** Rejected: the UI needs the short `@handle` form, and the raw ID already covers the canonical channel URL.

### Use `handle: null` as the "checked, unavailable" marker

Existing entries have no `handle` property (`undefined`). Enrichment treats `undefined` as "not checked yet" and includes those channels in its work list. When a detail fetch succeeds but YouTube exposes no handle, enrichment stores `handle: null`; rendering treats it as absent, and future enrichment does not retry it. If the detail fetch fails entirely, the entry is left unchanged so a later run can retry.

Alternatives considered:

- **A separate `handleChecked` boolean.** Rejected: more schema surface for the same behavior.
- **No marker.** Rejected: handle-less channels would be re-fetched on every enrichment run.

### Backfill missing handles through the existing enrichment pass

The existing eligibility check (missing/id-like name or missing avatar) gains `entry.handle === undefined`, so channels imported before this change get one detail fetch and then stop. This uses the existing chunked fetch, cache, and rate limiting rather than adding a second fetch loop.

Alternatives considered:

- **Only backfill on an explicit Refresh Details click.** Rejected: upgraded users would not see handles until they discover the refresh action.
- **Add a separate handle-fetch workflow.** Rejected: it duplicates the existing enrichment pipeline.

### Render identity in a dedicated line under the channel name

Each channel row gains an identity line containing the `@handle` (linked to `https://www.youtube.com/@handle`) and the raw channel ID (linked to `https://www.youtube.com/channel/<id>`), separated by a middle dot. Missing handle renders just the ID. The line uses truncation with `title` attributes so long names, handles, and IDs remain inspectable without widening the row.

Search extends the existing predicate to include `entry.handle`; the raw ID is already the map key and remains searchable.

Alternatives considered:

- **Append the ID to the display name.** Rejected: it makes names harder to scan and complicates truncation.
- **Show only the ID.** Rejected: the user asked for both the handle and the ID.

### Format watch times in the row with `Intl.DateTimeFormat`

Add a small `formatWatchedAt(timestamp)` helper that returns a localized medium date with short time (for example `Nov 14, 2026, 3:42 PM`). Render it in a `<time dateTime="...">` element after the watched video link, with the full locale string in `title`. If `watchedAt` is missing or invalid, render nothing for the time while keeping the existing title link or muted placeholder.

Alternatives considered:

- **Relative time (`2 days ago`).** Rejected as the primary value because the exact observation time is more useful for auditing channel history; the absolute format avoids a re-render clock.
- **Store a formatted string.** Rejected: timestamps stay numeric in storage and are formatted at render.

### Add a local `ungroupedOnly` checkbox that composes with search

Add an "Ungrouped only" checkbox to the Channels toolbar. Its state is component state in `Dashboard`, so it is shared across tab switches while the Dashboard is open and resets when the Dashboard closes. The derived list applies the search predicate and the ungrouped predicate before sorting, counting, slicing to 100, and rendering. The count label and empty state use the filtered result set.

Alternatives considered:

- **Sort ungrouped channels to the top instead of filtering.** Rejected: the user asked for a checkbox filter, and sorting still leaves grouped channels interleaved visually.
- **Persist the filter in settings.** Rejected: it is a temporary sorting aid, not a stored preference.

## Risks / Trade-offs

- **A large channel map can trigger a burst of detail requests after upgrade for missing handles** → Reuse the existing concurrency limit, chunk delay, and cache; store `handle: null` after a successful fetch so each channel is tried at most once.
- **A handle that changes later is not refreshed automatically** → Subscription import or a later enrichment run can fill a missing handle; changing an existing handle is out of scope and remains a manual/data-refresh concern.
- **Some browse responses may not expose a vanity URL** → Fall back to page-header metadata, then store `null` so the channel is not retried indefinitely.
- **Older watch history has no `watchedAt`** → Render the title/link without a time; no migration or fabricated timestamp.
- **Filtering can hide channels the user expects to see** → The checkbox is explicit, the filtered count updates, and turning it off restores the search results.
- **Three sources may disagree on handle casing** → Store the value as YouTube presents it; display and search are case-insensitive.

## Migration Plan

1. Extend detail fetching, subscription import, and channel-page registration to collect handles; add `handle` to enrichment merges without overwriting existing values.
2. Add the identity line, watched-time formatting, and ungrouped filter to the Dashboard, with styles in `src/styles/global.css`.
3. Build the extension, run `npm run verify`, and manually check the Channels tab in Chrome and Firefox with both handled and handle-less channels and with old watch history.
4. Rollback: remove the new UI and the `handle` writes. The optional `handle` field itself is harmless and can remain in stored data.
