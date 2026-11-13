# Proposal

## Why

Groups are the primary way users organize subscriptions, but a group only carries a name and an optional emoji icon. Users have nowhere to record why a group exists, what they curate it for, or a reminder about its contents. The extension already supports personal notes on channels, so groups are the remaining organizational unit without one.

## What Changes

- Add an optional personal free-text note to each group record in the stored `groups` array.
  - The note is plain text owned by the user and is independent of the group name and icon.
  - Nested groups each keep their own note; notes are not inherited by children.
- Add an inline note editor to each row in the Dashboard Groups tab.
  - It keeps a local draft and commits on blur or Enter, with Escape restoring the last saved value.
  - An empty committed value clears the note and shows an inline placeholder.
- Show the note read-only in the GroupFeed header below the group name.
  - Long notes truncate in the header and expose the full text on hover.
  - The displayed note follows live storage updates, so edits made in the Dashboard appear without reopening the feed.
- Preserve notes across existing group operations.
  - Rename, icon change, and reordering keep the group's note.
  - Deleting a group removes its note with the group.
  - Channel enrichment and subscription import never touch group records.
- Carry notes through existing backup export/import because they live on the group records.
  - Native import keeps notes on newly added groups.
  - PocketTube imports and older backups without notes create groups with an empty note.
- Keep all existing group, channel, feed, and storage behavior unchanged.

Assumptions:

- A group note is a single-line plain-text field, matching the existing channel note editor; no rich text, tags, or search.
- The note is not shown in the sidebar group list, to avoid crowding that navigation surface.
- No new browser permissions, background message handlers, storage keys, or network requests are required.

## Capabilities

### New Capabilities

- `group-notes`: Storing, editing, displaying, and preserving a personal free-text note on each subscription group.

### Modified Capabilities

None.

## Impact

- `src/content/hooks/useStorageSync.js`: atomic action to update a single group's fields without clobbering concurrent group edits.
- `src/content/components/Dashboard.jsx`: group row note editor and plumbing to persist the note.
- New `src/content/components/GroupNoteEditor.jsx`: inline draft/commit editor modeled on `ChannelNoteEditor`.
- `src/content/components/GroupFeed.jsx`: read-only note display in the feed header.
- `src/styles/global.css`: styling for the group-row note field and feed-header note.
- Group record shape gains an optional `note` field. Existing groups, backups, and PocketTube imports without it remain valid.
- No changes to `manifest.json`, channel data, `watchedVideos`, or the background service worker.
