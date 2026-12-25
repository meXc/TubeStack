# channel-watch-history Specification

## Purpose

Records local watch activity from YouTube video pages so each stored channel can show the first and most recently watched video.

## Requirements

### Requirement: Observe video watch pages

When a YouTube video watch page is open and the extension resolves the current video and its channel, the extension SHALL record a local watch event containing the video ID, video title, channel ID, and observation time.

#### Scenario: Watch page for a stored channel is observed
- **WHEN** the user opens a YouTube watch page for a video whose channel is already stored in the channel map
- **THEN** the extension records a watch event for that video and channel

#### Scenario: Video page navigation is observed
- **WHEN** the user moves between YouTube watch pages without reloading the page
- **THEN** the extension treats each newly opened video page as its own watch event

#### Scenario: Channel is resolved from a handle
- **WHEN** the watch page exposes a channel handle instead of a channel ID
- **THEN** the extension resolves the handle and records the watch event when the resolved channel is stored

#### Scenario: Video identity cannot be resolved
- **WHEN** the extension cannot determine the current video or channel from the watch page
- **THEN** it skips the observation without writing watch history

#### Scenario: Channel data updates during observation
- **WHEN** the channel map changes while the extension is resolving or recording a watch page event
- **THEN** the extension continues the observation for that same page and records the event when the channel is stored

#### Scenario: Recording fails transiently
- **WHEN** recording a watch event fails before it is persisted
- **THEN** the extension allows a later retry for that same watch page instead of treating the page as already recorded

### Requirement: Record watch events only for stored channels

The extension SHALL record watch events only for channels already present in the channel map and MUST NOT create channel entries as a side effect of observing a watch page.

#### Scenario: Unstored channel is watched
- **WHEN** the user watches a video from a channel that is not in the channel map
- **THEN** no channel entry is created and no watch history is stored for that channel

#### Scenario: Channel is added after being watched
- **WHEN** a channel is added to the channel map after videos from it were watched while it was unstored
- **THEN** the channel's watch history starts empty until a new watch event is observed

#### Scenario: Existing channel data is preserved
- **WHEN** a watch event is recorded for a stored channel
- **THEN** that channel's name, avatar, description, groups, and note are unchanged

### Requirement: Maintain first and last watched video per channel

For each stored channel, the extension SHALL keep the earliest observed watch event as the first watched video and the most recent observed watch event as the last watched video.

#### Scenario: First event sets both entries
- **WHEN** a stored channel has no watch history and a watch event is observed
- **THEN** that video becomes both the first watched and last watched video

#### Scenario: Newer event updates last watched
- **WHEN** a newly observed watch event is later than the channel's stored last watched event
- **THEN** the last watched video becomes the newly observed video and the first watched video is unchanged

#### Scenario: Rewatching a video updates last watched
- **WHEN** the user watches or marks the same video again later
- **THEN** the last watched entry is updated with the new observation time and the first watched video is unchanged

#### Scenario: Older event does not replace last watched
- **WHEN** an observed watch event is earlier than the channel's stored last watched event
- **THEN** the last watched entry is unchanged

#### Scenario: Failed persistence does not change visible history
- **WHEN** a watch event cannot be persisted to storage
- **THEN** the channel's stored first and last watched videos remain unchanged until a later event is persisted successfully

### Requirement: Manual watched marks count as watch events

Marking a video as watched from a feed video card SHALL record a watch event using that video's channel, title, and the mark time. Removing the watched mark SHALL NOT remove existing watch history.

#### Scenario: Video is manually marked watched
- **WHEN** the user marks a feed video as watched and its channel is stored
- **THEN** the manual mark updates the channel's first or last watched video as appropriate

#### Scenario: Watched mark is removed
- **WHEN** the user removes the watched mark from a video that previously updated watch history
- **THEN** the channel's existing first and last watched entries remain unchanged

#### Scenario: Manual mark lacks channel metadata
- **WHEN** the user marks a video as watched but the video has no usable channel ID
- **THEN** the watched mark is still saved and no channel watch history is changed

### Requirement: Dashboard shows first and last watched videos

The Dashboard Channels tab SHALL show each stored channel's first watched video and last watched video, with each present video linking to its YouTube watch page and showing the time it was watched when that time is recorded. Watch times SHALL be presented in a readable local date/time form with the full value available on hover.

#### Scenario: Both watched videos are known
- **WHEN** a channel has both first and last watched entries
- **THEN** the channel row shows both video titles with links to the corresponding watch pages and the recorded watch time for each

#### Scenario: Only one watch event exists
- **WHEN** a channel has exactly one watch event
- **THEN** the channel row shows that video as both the first and last watched video with the same watch time

#### Scenario: No watch history exists
- **WHEN** a channel has no observed watch history
- **THEN** the channel row shows a muted placeholder for first and last watched instead of a broken or empty link

#### Scenario: Long watched titles fit the row
- **WHEN** a stored video title is longer than the available row width
- **THEN** the title is truncated visually while the full title remains available on hover

#### Scenario: Watch time is shown in local time
- **WHEN** a watched entry has a recorded timestamp
- **THEN** its watch time is shown next to the video link in the user's local date/time format

#### Scenario: Older watched entry has no timestamp
- **WHEN** a watched entry was stored before watch times were recorded
- **THEN** the video title and link are shown without a watch time and the row remains usable

#### Scenario: Watch time does not replace the video link
- **WHEN** a watched entry has both a video title and a recorded timestamp
- **THEN** the title still links to the YouTube watch page and the watch time is shown near that link

### Requirement: Watch history is stored with channel data

First and last watched video data SHALL be stored with the channel map and SHALL be included in backup export and native import.

#### Scenario: Watch history survives reload
- **WHEN** the page is reloaded after a watch event is recorded
- **THEN** the channel's first and last watched videos are still shown

#### Scenario: Watch history is exported
- **WHEN** the user exports a backup after watch events have been recorded
- **THEN** the exported channel data includes the first and last watched entries

#### Scenario: Watch history is imported
- **WHEN** the user imports a native backup that contains first or last watched entries
- **THEN** those entries are available to the Dashboard after import

#### Scenario: Older channel data remains valid
- **WHEN** a stored channel or backup has no first or last watched fields
- **THEN** the channel remains usable and shows no watch history until an event is observed
