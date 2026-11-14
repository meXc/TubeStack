# Proposal

## Why

The Dashboard Channels tab lists every stored channel, but a row only shows the display name, avatar, description, and the titles of the first and last watched videos. Users cannot tell which YouTube handle or channel ID a row belongs to, cannot see when those videos were watched, and must scan the entire list (or search by name) to find channels that are not assigned to any group. These gaps make sorting and verifying channel data slower than it should be.

## What Changes

- Store each channel's YouTube handle when one is available.
  - Read the handle from subscription-page markup during Refresh Details.
  - Read the handle from the channel page when a channel is registered there.
  - Fill missing handles during channel detail enrichment and mark a channel as checked when YouTube exposes no handle, so it is not fetched repeatedly.
  - Keep `handle` optional: existing channel entries, older backups, and channels without a handle remain valid.
- Show channel identity in the Dashboard Channels tab.
  - Display the name, the `@handle` when stored, and the raw channel ID for every row.
  - Match the handle and raw channel ID in the existing channel search.
- Show watched times in the Dashboard Channels tab.
  - Display the observation time next to each First watched / Last watched video link.
  - Keep the existing muted placeholder for missing watch history, and render videos recorded before timestamps were stored without a time.
- Add an "Ungrouped only" filter checkbox to the Channels tab.
  - When enabled, list only channels with no group assignments.
  - Combine the filter with the existing text search and keep the result count consistent with the visible rows.
- Keep the channel map shape backward compatible. No storage migration, backup format change, or message-protocol change is required.

## Capabilities

### New Capabilities

None. The changes extend existing Dashboard and channel capabilities.

### Modified Capabilities

- `subscription-import`: Store channel handles from the subscription page and enrichment, show the handle and raw channel ID in the Channels tab, and let the Channels tab filter to ungrouped channels.
- `channel-watch-history`: Show the watch time next to the first and last watched videos in the Channels tab.

## Impact

- `src/content/components/Dashboard.jsx`: channel identity line, watched timestamps, ungrouped filter, and search/count behavior.
- `src/content/hooks/useStorageSync.js`: persist handles during enrichment without overwriting existing channel data.
- `src/content/utils/subscription-import.js`: read and merge channel handles from the channels page.
- `src/content/utils/youtube-api.js`: extract handles during channel detail fetches.
- `src/content/components/ChannelPageButton.jsx`: record a handle when registering a channel from its channel page.
- `src/styles/global.css`: styles for the identity line, watched timestamp, and filter control.
- Channel map entries gain an optional `handle` field (for example `@mychannel`); stored data, exports, and imports remain compatible.
