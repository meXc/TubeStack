# subscription-import Specification

## Purpose

Lets users populate the TubeStack channel map from the subscription channels YouTube already renders, instead of visiting every channel individually, and manage the imported channels from the Dashboard.

## Requirements

### Requirement: Import subscribed channels from the channels page

When the user triggers Refresh Details while viewing YouTube's `/feed/channels` page, the extension SHALL add the subscribed channels rendered on that page to the stored channel map.

#### Scenario: New subscriptions are added
- **WHEN** the user opens the Dashboard on `https://www.youtube.com/feed/channels` and activates Refresh Details
- **THEN** each rendered subscription channel that is not already in the channel map is added with its channel ID, display name, avatar and description when available, and an empty group list

#### Scenario: Channel description is captured
- **WHEN** a rendered subscription channel exposes a description in the page markup
- **THEN** the extension stores that description with the channel

#### Scenario: Channel description is optional
- **WHEN** a rendered subscription channel has no description in the page markup
- **THEN** the extension still imports the channel and stores it without a description

#### Scenario: Channel identity comes from the page
- **WHEN** a rendered subscription channel exposes a UC channel ID in the page markup
- **THEN** the extension stores that ID without an additional lookup

#### Scenario: Channel identity falls back to handle resolution
- **WHEN** a rendered subscription channel exposes only a channel handle or URL
- **THEN** the extension resolves the handle to a UC channel ID before storing the channel

#### Scenario: Unresolvable entries are skipped
- **WHEN** a rendered subscription entry cannot be associated with a UC channel ID
- **THEN** the extension skips that entry and continues importing the remaining entries

### Requirement: Import merges with existing channel data

Importing subscriptions SHALL merge into the existing channel map and MUST NOT remove channels or group assignments that are already stored.

#### Scenario: Existing channel keeps its groups
- **WHEN** an imported channel is already present in the channel map with one or more groups
- **THEN** its group assignments are preserved and only missing name, avatar, or description details are filled from the page

#### Scenario: Existing description is preserved
- **WHEN** an imported channel is already present with a description
- **THEN** the stored description is not overwritten by the value rendered on the page

#### Scenario: Entries without a description remain valid
- **WHEN** the channel map contains entries created before descriptions were supported
- **THEN** those entries remain valid and gain a description only when the page supplies one

#### Scenario: Channels outside the current page are retained
- **WHEN** the channel map contains channels that are not rendered on the current channels page
- **THEN** those channels remain in the channel map after the import

#### Scenario: Repeated imports are idempotent
- **WHEN** the user runs Refresh Details twice on the same channels page without changing subscriptions
- **THEN** the second import does not create duplicate channels or change existing group assignments

### Requirement: Refresh Details remains safe outside the channels page

When the current page does not render subscription channels, Refresh Details SHALL run the existing detail enrichment without adding or removing channels and SHALL tell the user that no subscription channels were found.

#### Scenario: User is on a different YouTube page
- **WHEN** the user activates Refresh Details while the Dashboard is open on a YouTube page other than `/feed/channels`
- **THEN** no channels are imported and the channel map is left unchanged apart from existing enrichment behavior

#### Scenario: Channels page has no rendered entries
- **WHEN** the channels page is open but no subscription channel entries are currently rendered
- **THEN** the extension reports that no subscription channels were found and does not clear the channel map

### Requirement: Import feedback updates the dashboard

The Dashboard SHALL report how many subscription channels were found and how many were added, and the Channels tab list SHALL reflect the imported channels without requiring a page reload.

#### Scenario: Import reports counts
- **WHEN** an import finds and adds channels
- **THEN** the Dashboard displays how many channels were found and how many were newly added

#### Scenario: List updates after import
- **WHEN** the import completes successfully
- **THEN** the Channels tab shows the newly imported channels and their updated channel count without a page reload

### Requirement: Only rendered subscriptions are imported

The import SHALL consider only the subscription channels currently rendered in the page and MUST NOT treat channels absent from the page as unsubscribed or remove them.

#### Scenario: Lazy-loaded list is partially imported
- **WHEN** the channels page has loaded only part of a large subscription list
- **THEN** only the rendered channels are imported and previously stored channels remain untouched

### Requirement: Dashboard assigns channels to groups

The Dashboard Channels tab SHALL let the user add or remove any stored channel from groups without leaving the Dashboard.

#### Scenario: Assign an imported channel
- **WHEN** the user opens the Channels tab and chooses groups for a channel
- **THEN** that channel's group assignments are updated in storage and reflected in the list

#### Scenario: Group changes are scoped to one channel
- **WHEN** the user toggles a group for one channel
- **THEN** other channels' groups and details are unchanged

#### Scenario: No groups exist
- **WHEN** the user opens the group picker and no groups have been created
- **THEN** the picker explains that no groups exist and does not change the channel

### Requirement: Dashboard shows channel descriptions

The Dashboard Channels tab SHALL display a channel's stored description when one is present and SHALL render channels without a description normally.

#### Scenario: Imported description is visible
- **WHEN** a channel with a stored description is listed in the Channels tab
- **THEN** the description is shown with the channel

#### Scenario: Missing description is tolerated
- **WHEN** a channel has no stored description
- **THEN** the row still shows the channel name, avatar, and groups without an empty description element

#### Scenario: Long descriptions do not break the list
- **WHEN** a stored description is longer than the available row space
- **THEN** the Channels tab truncates it visually while preserving the full stored value
