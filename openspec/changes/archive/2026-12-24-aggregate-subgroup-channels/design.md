# Design: Aggregate Subgroup Channels in Parent Groups

## Context

See `proposal.md` - Why. Current state:

- `groups` is a tree of `{ id, name, children: [] }`. `channelMap[chId].groups` stores IDs of the groups a channel belongs to, including nested group IDs.
- Five UI surfaces resolve membership with `entry.groups?.includes(singleGroupId)` or `entry.groups?.includes(group.id)`: `GroupFeed.jsx` (video fetch + switcher counts + badge), `SidebarSection.jsx` (count), `Dashboard.jsx` (GroupRow count), and `SubscriptionsFilter.jsx` (DOM filter + top-level-only chips).
- `src/content/utils/group-path.js` already provides `flattenGroups`, `findGroupByPath`, `createGroupPath`, and `makeGroupId`; `GroupFeed.jsx` contains its own `findGroupById` helper.

## Goals / Non-Goals

**Goals:**
- One shared, read-only definition of effective membership used by every group view.
- Deduplicated channels/videos across arbitrarily deep subgroup hierarchies.
- Nested groups selectable in the subscriptions filter with path labels.

**Non-Goals:**
- Writing aggregated group IDs into `channelMap` or flattening the stored group tree.
- Changing group assignment toggles, group notes, icons, or the Dashboard Groups tab create/rename/delete behavior.
- Changing `getGroupVideos` fetching/sorting logic beyond the channel IDs passed to it.

## Decisions

### Shared membership helper in `src/content/utils/group-path.js`

Add pure helpers:
- `findGroupById(groups, id)`: recursive lookup across `children` (moved from `GroupFeed.jsx` so Dashboard can reuse it).
- `collectGroupIds(group)`: returns a `Set` of `group.id` plus every descendant `id` recursively, guarding against malformed/missing `children`.
- `getEffectiveChannelIds(groups, channelMap, group)`: resolves `group` (by object or ID via `findGroupById`), builds `collectGroupIds(group)`, and scans `Object.entries(channelMap)` once, collecting each `chId` whose `entry.groups` contains any ID in that set. Returns a unique array in `channelMap` key order.

Rationale: a single helper avoids five subtly different membership implementations and makes deduplication automatic. Alternative considered — storing parent IDs on channel entries — was rejected because it duplicates state, requires updates on every group tree edit, and risks stale membership.

### Surface integration

- `GroupFeed.jsx`: replace local `findGroupById` with the shared import. Replace `getGroupChannelIds` with a `useCallback` over `getEffectiveChannelIds(groups, channelMap, g)` (or memoized map of effective IDs). The existing `maxPerCh = Math.max(5, Math.ceil(defaultFetchVolume / channelIds.length))` continues to cap total fetch volume as parent groups include more channels. Fetch effect dependencies include `groups` so adding/removing a subgroup refreshes an open parent feed; group note edits also change `groups` and may cause one extra fetch, acceptable for this content-script architecture.
- `SidebarSection.jsx`: remove local `countGroupChannels`; use `getEffectiveChannelIds(groups, channelMap, group).length`. Keep local `flattenGroups` for sidebar `depth` display (or reuse shared `flattenGroups`).
- `Dashboard.jsx`: compute `GroupRow`'s `channelCount` from `getEffectiveChannelIds(groups, channelMap, group).length`; use shared `findGroupById` in `getGroupName` so nested group IDs in channel row tags render their names instead of raw IDs.
- `SubscriptionsFilter.jsx`: render `flattenGroups(groups)` with `group.path` as the chip label and `data-depth` styling, and pass `groups` into `filterSubscriptionVideos` so it filters against `new Set(getEffectiveChannelIds(groups, channelMap, group))` instead of exact `group.id`. Existing DOM matching by channel ID or channel name is preserved; only the membership set changes.

### Compatibility and storage

No storage migration, manifest change, or message-protocol change. Existing backups and Firefox/Chrome installs keep working; parent groups that previously looked empty immediately reflect descendant memberships on load.

## Risks / Trade-offs

- **[Performance] Large channel maps × deep hierarchies**: `channelMap` is scanned once per group view render. → `getEffectiveChannelIds` is O(channels × groups-per-channel) with a `Set` lookup; for typical subscription maps this is negligible. `GroupFeed` computes effective IDs once per fetch and per switcher render.
- **[Fetch volume] Parent group with many descendant channels**: fetching videos for every channel can be slower. → Existing `maxPerCh` formula divides the configured fetch volume across the effective channel count, with a floor of 5 per channel; concurrency remains 6.
- **[Extra refetch] Group metadata edits while feed open**: note/icon edits change `groups` and trigger the feed effect. → Low frequency; keeps feed membership always consistent without custom change-diffing.
- **[Duplicate video IDs] Same video surfaced by two channels**: `getGroupVideos` is unchanged. → Existing behavior only dedupes by channel membership (deduplicated channel IDs), not video IDs; acceptable since one video belongs to one channel.

## Migration Plan

No migration required. Deploy with the standard build/package flow; rollback by reverting the UI helper changes with no storage cleanup.

## Open Questions

None. Scope (all group views) and depth (all descendants, deduplicated) were confirmed with the user.
