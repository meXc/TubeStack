# Proposal

## Why

The Dashboard's channel list only fills after a user visits each channel or video page and adds that channel individually. YouTube already renders the full subscription list on `https://www.youtube.com/feed/channels`, so users expect "Refresh Details" there to populate the dashboard from their existing subscriptions. This is the next usability gap now that the extension loads in Firefox, and it applies equally to Chrome.

## What Changes

- Add a content-script collector that reads the channel entries YouTube renders on the `/feed/channels` subscriptions page.
  - Extract channel ID, display name, avatar, description, and handle from each rendered channel entry.
  - Prefer the channel ID exposed in the page markup; fall back to resolving the channel handle through the existing YouTube API helper.
- Extend the Dashboard Channels tab so **Refresh Details** first imports any subscriptions found on the current `/feed/channels` page, then runs the existing detail enrichment.
  - Merge discovered channels into `channelMap` instead of replacing it.
  - Add missing channels with an empty `groups` array and the collected description; fill missing name/avatar/description on existing entries; never drop existing groups or channels and never overwrite an existing description.
  - Add a per-channel group picker so imported channels can be assigned to groups directly from the Channels tab.
  - Display each channel's stored description in the Channels tab.
  - Report how many channels were found and added, and explain when the current page has no subscription entries.
- Extend the stored channel shape with an optional `description` field; existing entries without one remain valid.
- Leave storage keys, background messaging, popup, manifest, and build unchanged.
- Work identically in Chrome 121+ and Firefox 160+.

Assumptions:

- `/feed/channels` renders subscription channels as `ytd-channel-renderer` elements that expose a UC channel ID (for example via `data-channel-external-id`) or a resolvable `/@handle` link, plus a description element when the channel has one.
- Only channels currently rendered in the page are importable. YouTube lazy-loads the list, so a user with many subscriptions may need to scroll before refreshing again.
- Importing subscriptions is an explicit user action; the extension does not scrape subscriptions automatically on page load.
- Channels stored before descriptions were supported keep working and show no description until a later import supplies one.

## Capabilities

### New Capabilities

- `subscription-import`: Importing the subscribed channels rendered on YouTube's channels page into the extension's channel map, including merge and feedback behavior.

### Modified Capabilities

None. No existing specs are present in this repository.

## Impact

- `src/content/utils/subscription-import.js`: collector and merge helper, now including channel descriptions.
- `src/content/hooks/useStorageSync.js`: new import action that merges collected channels into `channelMap` and updates React state.
- `src/content/components/Dashboard.jsx`: Channels tab "Refresh Details" handler, import status messaging, per-channel group picker, and description display.
- `src/content/components/ChannelGroupPicker.jsx`: reusable group picker used by the Dashboard channel rows.
- `src/styles/global.css`: styling for the channel description and row action area.
- No changes to `manifest.json`, storage keys, background handlers, popup, or build output.
- Manual verification completed in Firefox 160 on a signed-in `/feed/channels` page, including descriptions and in-dashboard group assignment. Chrome 121+ verification is deferred to a follow-up change.
