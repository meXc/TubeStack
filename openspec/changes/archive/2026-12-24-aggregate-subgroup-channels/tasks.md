# Tasks

## 1. Shared effective-membership helpers

- [x] 1.1 Add `findGroupById`, `collectGroupIds`, and `getEffectiveChannelIds` to `src/content/utils/group-path.js` per `design.md` (recursive descendant IDs, single `channelMap` scan, deduplicated channel IDs, read-only). Verify with `npm run verify` and a Node spot-check covering `Tech/AI`, `Tech/AI/Tools`, duplicate channel across two subgroups, and a parent with no descendants.

## 2. GroupFeed aggregation

- [x] 2.1 Update `src/content/components/GroupFeed.jsx` to use the shared `findGroupById` and `getEffectiveChannelIds` for the opened group's video fetch, its header channel count, and every group switcher channel count. Verify with `npm run verify` and `npm run build`; then confirm in DevTools that opening "Tech" with channels only in "Tech/AI" fetches those channels' videos and shows the correct channel count, while switching to "Tech/AI" fetches only its branch.

## 3. Counts and subscription filter

- [x] 3.1 Update `src/content/components/SidebarSection.jsx` and `src/content/components/Dashboard.jsx` (GroupRow channel count and `getGroupName`) to use `getEffectiveChannelIds` and `findGroupById`. Verify with `npm run verify` and by checking in the Dashboard that a parent group's count equals the deduplicated union of its direct and descendant channels, and that nested group IDs in channel rows display their names.
- [x] 3.2 Update `src/content/components/SubscriptionsFilter.jsx` to render `flattenGroups(groups)` with path labels and filter `/feed/subscriptions` videos by `getEffectiveChannelIds`. Verify with `npm run verify` and on YouTube's subscriptions page that a "Tech" chip shows subgroup videos, a "Tech/AI" chip is listed and filters to its branch, and "All" restores all videos.

## 4. Integration verification

- [x] 4.1 Run `npm run verify` and `npm run build`, then check end-to-end in Firefox: assign one channel to "Tech", two to "Tech/AI", one to "Tech/AI/Tools" (plus one channel in both "Tech/AI" and "Tech/News"), and confirm "Tech" shows the deduplicated union across GroupFeed, sidebar, Dashboard, group switcher, and subscriptions filter with stored `groups`/`channelMap` unchanged.
