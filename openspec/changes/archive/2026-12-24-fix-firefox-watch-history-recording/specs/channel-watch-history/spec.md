# Spec Delta

## MODIFIED Requirements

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
