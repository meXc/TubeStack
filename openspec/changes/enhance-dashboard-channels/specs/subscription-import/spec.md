# Spec Delta

## ADDED Requirements

### Requirement: Store channel handles

The extension SHALL store an optional YouTube handle (for example `@mychannel`) with each channel map entry when the handle is available from the channels page, a channel page, or channel detail enrichment. Channels without a handle SHALL remain valid, and importing or enriching MUST NOT clear a handle that is already stored.

#### Scenario: Handle is read from the channels page
- **WHEN** a rendered subscription channel exposes both a UC channel ID and a `@handle`
- **THEN** the imported channel entry stores that handle together with the channel ID

#### Scenario: Handle is read from a channel page
- **WHEN** the user opens a channel page whose URL exposes a handle and the channel is registered from that page
- **THEN** the stored channel entry includes that handle

#### Scenario: Enrichment fills a missing handle
- **WHEN** channel detail enrichment can determine a handle for a stored channel that has none
- **THEN** the channel entry gains that handle without changing its name, avatar, description, groups, note, or watch history

#### Scenario: Existing handle is preserved
- **WHEN** subscription import or detail enrichment runs for a channel that already stores a handle
- **THEN** the stored handle is unchanged

#### Scenario: Handle is unavailable
- **WHEN** YouTube exposes no handle for a channel
- **THEN** the channel remains stored and usable without a handle

#### Scenario: Older channel data remains valid
- **WHEN** a stored channel or imported backup has no handle field
- **THEN** the channel is shown normally and gains a handle only when one is discovered

### Requirement: Dashboard shows channel identity

The Dashboard Channels tab SHALL show each channel's display name, its stored handle when one is present, and its raw channel ID. The existing channel search SHALL also match the stored handle and the raw channel ID.

#### Scenario: Handle and channel ID are shown
- **WHEN** a stored channel has a handle
- **THEN** its row shows the display name, the `@handle`, and the raw channel ID

#### Scenario: Handle is missing
- **WHEN** a stored channel has no handle
- **THEN** its row shows the display name and raw channel ID without an empty handle element

#### Scenario: Search matches channel identity
- **WHEN** the user searches by part of a channel's handle or raw channel ID
- **THEN** that channel remains in the filtered channel list

#### Scenario: Long identity values fit the row
- **WHEN** a display name, handle, or channel ID is longer than the available row width
- **THEN** it is truncated visually while the full stored value remains available on hover

### Requirement: Dashboard filters the channel list by group membership

The Dashboard Channels tab SHALL provide an "Ungrouped only" filter control that, when enabled, lists only channels with no group assignments. The filter SHALL combine with the existing text search, and the displayed channel count SHALL describe the rows currently visible.

#### Scenario: Filter shows only ungrouped channels
- **WHEN** the user enables "Ungrouped only"
- **THEN** the list shows only channels whose group assignment list is empty

#### Scenario: Filter combines with search
- **WHEN** the "Ungrouped only" filter is enabled and the user enters a search term
- **THEN** the list shows only ungrouped channels that also match the search term

#### Scenario: No ungrouped channels match
- **WHEN** the filter is enabled and no channel matches the current search
- **THEN** the list shows an empty-state message instead of a blank area

#### Scenario: Filter is disabled
- **WHEN** the user turns off "Ungrouped only"
- **THEN** the list returns to all channels that match the current search

#### Scenario: Count follows the visible rows
- **WHEN** the filter or search changes the visible channel list
- **THEN** the displayed channel count equals the number of rows currently shown
