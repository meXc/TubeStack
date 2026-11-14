# Tasks

## 1. Handle collection and persistence

- [x] 1.1 Extend channel detail fetching to extract the channel handle from the browse response (`vanityChannelUrl` first, page-header metadata as fallback) and return it with name and avatar; verify a channel with a known handle returns a `@handle` value while a response without one returns `null` instead of throwing.
- [x] 1.2 Read the `@handle` from each subscription channel renderer and carry it through collection and merge, filling it only when the stored entry has no handle; verify Refresh Details on `/feed/channels` adds handles to new entries and leaves an existing handle, groups, note, and watch history unchanged.
- [x] 1.3 Record the handle when registering a channel from its channel page, including when the entry already has an avatar, and never overwrite an existing handle; verify in extension storage that the entry gains `handle` and keeps its previous name, avatar, and groups.
- [x] 1.4 Include entries whose `handle` is `undefined` in enrichment eligibility, merge a fetched handle without overwriting existing fields, and store `handle: null` when a successful detail fetch finds no handle; verify a second enrichment run does not fetch the same channel again and an unrelated failed fetch leaves the entry retryable.

## 2. Dashboard Channels tab

- [x] 2.1 Add an identity line under each channel name showing the `@handle` and raw channel ID with YouTube links, truncated values, and full-value hover titles, and extend the search predicate to match `handle`; verify handled and handle-less rows render correctly and searching by handle, ID, or name finds the same channel.
- [x] 2.2 Format `firstWatched.watchedAt` and `lastWatched.watchedAt` as localized date/time values and render them in `<time>` elements next to the corresponding watched video links with full values on hover; verify rows with timestamps show both time and link, rows with older entries show the link without a time, and rows with no history still show the muted placeholder.
- [x] 2.3 Add an "Ungrouped only" checkbox to the Channels toolbar whose predicate composes with the text search before sorting, counting, slicing to 100 rows, and rendering; verify only ungrouped channels remain when enabled, the filter narrows search results when combined, turning it off restores search results, and the count and empty state match the visible rows.
- [x] 2.4 Add styles for the channel identity line, handle, channel ID, watched time, and filter control in `src/styles/global.css`; verify the rows stay readable in narrow and wide Dashboard widths and in both light and dark themes without overlapping the avatar, group chips, or group picker.

## 3. Compatibility and integration verification

- [x] 3.1 Verify existing stored channels with no `handle` render the name and raw ID without an empty handle element, gain a handle after enrichment when one is available, and survive an export/import round trip with the optional field intact.
- [x] 3.2 Run `npm run verify` and `npm run build`; verify both commands succeed and the content bundle plus stylesheet are generated in `dist/`.
- [ ] 3.3 Load the built extension in Chrome and Firefox and confirm the Channels tab still supports search, group assignment, notes, and Refresh Details while showing handles, watched times, and the ungrouped filter without console errors.

## Workflow follow-up

- Archive the change after review and browser verification are complete.
- Sync the `subscription-import` and `channel-watch-history` delta specs into `openspec/specs/` during archiving.
