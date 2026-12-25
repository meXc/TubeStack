# Proposal

## Why

Users can only create groups from the Dashboard Groups tab, so while assigning a channel on a channel page, watch page, or Dashboard channel row they must leave their current context to create a group first. Creating nested groups is especially cumbersome because the Dashboard create bar only makes top-level groups.

## What Changes

- Add a "➕ new group" action to all three channel-assignment group popups (channel page button, watch page button, Dashboard Channels tab picker) so a channel can be assigned to a brand-new group directly from the popup.
- Accept a slash-separated group path (`group/subgroup`, including deeper paths such as `a/b/c`) in the new-group input, creating any missing parent groups and nesting each child under its parent.
- Show a ⚠️ warning in the popup when the entered group path already exists; on confirmation, add the current channel to that existing group instead of creating a duplicate group.
- Flatten nested groups in those popups with path labels so subgroups are visible and their channel membership can be toggled like top-level groups.
- Keep the existing Dashboard Groups tab creation behavior, group record shape (`{ id, name, children, ... }`), channel map shape, and backup format unchanged.

## Capabilities

### New Capabilities

- `group-assignment`: Creating groups (including parent groups from slash-separated paths) from channel-assignment popups, warning before reusing an existing group, and exposing nested groups for channel assignment.

### Modified Capabilities

None.

## Impact

- `src/content/components/ChannelPageButton.jsx`, `src/content/components/VideoPageButton.jsx`, `src/content/components/ChannelGroupPicker.jsx`: add the "➕ new group" entry, existing-group ⚠️ confirmation, and flattened nested group display.
- New shared helper/component under `src/content/` for path parsing, group hierarchy creation/matching, and flattened group listing (to avoid duplicating logic across three popups).
- `src/content/hooks/useStorageSync.js`: expose or reuse a storage-safe action for creating a group path and assigning a channel without clobbering concurrent group/channel edits.
- `src/styles/global.css` and/or `src/content/styles/main.css`: styles for the new-group input row, ⚠️ warning state, and indented nested group labels.
- Firefox and Chrome both: content-script UI, no new permissions, no manifest or background message-protocol changes.
