# channel-notes Specification

## Purpose

Lets users attach a personal free-text note to each stored channel so channel-specific context stays with the channel in the Dashboard.

## Requirements

### Requirement: Store a personal note per channel

The extension SHALL store an optional personal free-text note with each channel map entry.

#### Scenario: Note is saved
- **WHEN** the user enters a note for a channel
- **THEN** the note is stored with that channel's entry in the channel map

#### Scenario: Channel without a note remains valid
- **WHEN** a channel has no note stored
- **THEN** the channel remains usable and its note field is treated as empty

#### Scenario: Note survives reload
- **WHEN** the page is reloaded after a note is saved
- **THEN** the saved note is still shown for that channel

#### Scenario: Note does not change other channel data
- **WHEN** a note is saved for a channel
- **THEN** that channel's name, avatar, description, groups, and watch history are unchanged

### Requirement: Notes are editable inline in the Dashboard

The Dashboard Channels tab SHALL show an always-editable note field for every stored channel and SHALL save changes without leaving the Dashboard.

#### Scenario: Existing note is editable
- **WHEN** the user opens the Channels tab for a channel with a saved note
- **THEN** the channel row shows an editable field containing that note

#### Scenario: Edit is saved on commit
- **WHEN** the user changes a note and leaves the field or confirms the edit
- **THEN** the new note value is saved for that channel

#### Scenario: Empty note shows a placeholder
- **WHEN** a channel has no note or its note is cleared
- **THEN** the field shows an empty-note placeholder and the stored note is empty

#### Scenario: Editing one channel leaves others unchanged
- **WHEN** the user edits a note in one channel row
- **THEN** other channels' notes and details are unchanged

#### Scenario: Long notes remain usable
- **WHEN** a note is longer than the available row width
- **THEN** the field remains editable and the full note value is preserved

### Requirement: Notes are never overwritten automatically

Channel enrichment and subscription import SHALL NOT replace an existing personal note with data read from YouTube or imported channel details.

#### Scenario: Enrichment preserves notes
- **WHEN** channel detail enrichment updates a channel's name or avatar
- **THEN** the channel's stored note is unchanged

#### Scenario: Subscription import preserves notes
- **WHEN** subscription import encounters a channel that already has a note
- **THEN** the existing note is preserved

### Requirement: Notes travel with channel backups

Notes SHALL be included in backup export and native import because they are stored with channel data.

#### Scenario: Note is exported
- **WHEN** the user exports a backup after saving notes
- **THEN** the exported channel data includes each stored note

#### Scenario: Note is imported
- **WHEN** the user imports a native backup that contains notes
- **THEN** those notes are shown in the Dashboard after import

#### Scenario: Older backups remain valid
- **WHEN** an imported backup contains channels without notes
- **THEN** those channels are imported normally with an empty note
