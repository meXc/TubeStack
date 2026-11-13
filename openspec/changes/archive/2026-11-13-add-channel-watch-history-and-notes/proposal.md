# Proposal

## Why

The Dashboard Channels tab lists every stored channel but only shows identity details (name, avatar, description) and group membership. Users cannot see which video they first or last watched from a channel, and they have nowhere to keep channel-specific context. The extension already loads on watch pages, so it can observe watch activity locally and surface it beside each channel without a YouTube API key.

## What Changes

- Observe YouTube video watch pages in the content script and record a local watch event for the video's channel.
  - Store the video ID, title, and observation time.
  - Record only for channels that already exist in the stored channel map; observation does not create channel entries.
  - Resolve the channel from the page, including handle-based pages, using the existing channel resolution helper.
- Maintain, per stored channel, the first watched video and the last watched video.
  - First watched is the earliest observed watch event for that channel.
  - Last watched is the most recently observed watch event, updated when the same video is watched again.
  - Manual "mark as watched" toggles on feed cards also count as watch events. Unmarking a video does not erase watch history.
- Add a personal note to each stored channel.
  - Notes are free text, stored with the channel, and included in existing backup export/import through the channel map.
  - Notes are edited inline in the Dashboard Channels tab and save without leaving the Dashboard.
- Extend the Dashboard Channels tab channel row to show the note field, the first watched video, and the last watched video.
  - First/last watched titles link to the video and show a muted placeholder when no watch event has been observed yet.
  - Empty notes show an inline placeholder.
- Keep existing behavior unchanged for `watchedVideos` feed checkmarks, groups, descriptions, enrichment, import, storage keys, and permissions.

Assumptions:

- "Watched" means the extension observed a YouTube watch page for that video. It does not inspect playback position, watch duration, or YouTube's own watch history.
- Watch history starts with this change. Existing manual watched marks have no stored channel or title metadata and cannot be attributed retroactively; channels show placeholders until a new watch event is observed.
- Watch history for a channel is kept only while that channel exists in the channel map. Watching a channel that is not in the channel map does not add it.
- A personal note is plain text owned by the user. It is never overwritten by channel enrichment or subscription import.
- No new browser permissions, background storage keys, network endpoints, or YouTube API usage are required.

## Capabilities

### New Capabilities

- `channel-watch-history`: Observing watch pages, recording local per-channel watch events, and deriving the first and last watched video for each stored channel.
- `channel-notes`: Storing and editing a personal free-text note on each stored channel.

### Modified Capabilities

None.

## Impact

- `src/content/content-main.jsx`: mount a watch-page observer while the current page is a video watch page.
- New watch-observation component or hook under `src/content/`: resolve the current video and channel and report the watch event once per page view.
- `src/content/utils/youtube-api.js`: reusable helper for parsing the current watch page's video ID and title if the existing parsing is insufficient.
- `src/content/hooks/useStorageSync.js`: atomic actions to record watch events and update channel notes in `channelMap`.
- `src/content/components/GroupFeed.jsx` and `src/content/components/VideoCard.jsx`: pass video metadata into the manual watched toggle so manual marks can be recorded as watch events.
- `src/content/components/Dashboard.jsx`: Channels tab first/last watched links and inline note editor.
- `src/styles/global.css` and/or `src/content/styles/main.css`: layout and styling for the new channel-row details and note input.
- `channelMap` entry shape gains optional `firstWatched`, `lastWatched`, and `note` fields. Older entries and backups without those fields remain valid.
- No changes to `manifest.json`, background message handlers, popup, build tooling, or the `watchedVideos` storage key's existing meaning.
