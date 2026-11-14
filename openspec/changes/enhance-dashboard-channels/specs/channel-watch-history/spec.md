# Spec Delta

## MODIFIED Requirements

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
