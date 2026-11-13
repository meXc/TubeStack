# group-notes Specification

## Purpose

Lets users attach a personal free-text note to each subscription group so group-specific context stays with the group in the Dashboard and its feed.

## Requirements

### Requirement: Store a personal note per group

The extension SHALL store an optional personal free-text note on each group record in the groups data.

#### Scenario: Note is saved
- **WHEN** the user enters a note for a group
- **THEN** the note is stored on that group's record

#### Scenario: Group without a note remains valid
- **WHEN** a group has no note stored
- **THEN** the group remains usable and its note field is treated as empty

#### Scenario: Note survives reload
- **WHEN** the page is reloaded after a group note is saved
- **THEN** the saved note is still shown for that group

#### Scenario: Notes are independent per group
- **WHEN** a note is saved for one group, including a nested group
- **THEN** that group's name, icon, children, and channel membership are unchanged and every other group's note is unchanged

### Requirement: Group notes are editable inline in the Dashboard

The Dashboard Groups tab SHALL show an always-editable single-line note field for every group and SHALL save changes without leaving the Dashboard.

#### Scenario: Existing note is editable
- **WHEN** the user opens the Groups tab for a group with a saved note
- **THEN** the group row shows an editable field containing that note

#### Scenario: Edit is saved on commit
- **WHEN** the user changes a group note and leaves the field or presses Enter
- **THEN** the new note value is saved for that group

#### Scenario: Escape discards an uncommitted edit
- **WHEN** the user presses Escape while editing a group note
- **THEN** the field returns to the last saved note and no write occurs

#### Scenario: Empty note shows a placeholder
- **WHEN** a group has no note or its note is cleared
- **THEN** the field shows an empty-note placeholder and the stored note is empty

#### Scenario: Editing one group leaves others unchanged
- **WHEN** the user edits a note in one group row
- **THEN** other groups' notes, names, icons, and channel counts are unchanged

#### Scenario: Long notes remain usable
- **WHEN** a note is longer than the available row width
- **THEN** the field remains editable and the full note value is preserved

### Requirement: Group notes are shown in the group feed

The GroupFeed header SHALL display the selected group's saved note read-only below the group name.

#### Scenario: Saved note is displayed
- **WHEN** the user opens the feed for a group that has a note
- **THEN** the note is shown in the feed header beneath the group name

#### Scenario: Long note is truncated with full text available
- **WHEN** the displayed note is longer than the header width
- **THEN** the visible text truncates and the full note is available on hover

#### Scenario: Group without a note shows no note text
- **WHEN** the user opens the feed for a group with an empty note
- **THEN** the header shows the group name without any note placeholder

#### Scenario: Note updates while the feed is open
- **WHEN** the stored note changes while the group feed is open
- **THEN** the feed header shows the updated note without reopening the feed

### Requirement: Group notes are never overwritten automatically

Existing group operations and channel data updates SHALL NOT replace or clear a saved group note.

#### Scenario: Rename and icon changes preserve the note
- **WHEN** a group is renamed, given a different icon, or reordered
- **THEN** the group's stored note is unchanged

#### Scenario: Channel updates preserve group notes
- **WHEN** channels are enriched, grouped, regrouped, imported from subscriptions, or have notes edited
- **THEN** every group's stored note is unchanged

#### Scenario: Deleting a group removes its note
- **WHEN** the user deletes a group
- **THEN** the group and its note are removed while the group's channels remain stored

### Requirement: Group notes travel with group backups

Group notes SHALL be included in backup export and native import because they are stored with group data.

#### Scenario: Note is exported
- **WHEN** the user exports a backup after saving group notes
- **THEN** the exported group data includes each stored note

#### Scenario: Note is imported with a new group
- **WHEN** the user imports a native backup that adds a group with a note
- **THEN** the note is shown for that group in the Dashboard after import

#### Scenario: Older backups remain valid
- **WHEN** an imported backup or PocketTube export contains groups without notes
- **THEN** those groups are imported normally with an empty note
