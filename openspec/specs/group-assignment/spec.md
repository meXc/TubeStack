# group-assignment Specification

## Purpose

Lets users create and reuse groups directly from channel-assignment popups, including nested group paths, without leaving the channel or watch page.

## Requirements

### Requirement: Create a group from an assignment popup

Each channel-assignment popup (channel page button, watch page button, and Dashboard Channels tab picker) SHALL offer a "➕ new group" action that creates a group from the entered name and assigns the current channel to it.

#### Scenario: New top-level group from channel page
- **WHEN** the user opens the channel page group dropdown, chooses "➕ new group", enters "Tech", and confirms
- **THEN** a new top-level group named "Tech" exists and the current channel is a member of it

#### Scenario: New group from watch page
- **WHEN** the user creates a new group from the watch page group dropdown
- **THEN** the video's channel is added to the new group and the existing channel data is preserved

#### Scenario: New group from Dashboard channel row
- **WHEN** the user creates a new group from a Dashboard Channels tab row's group picker
- **THEN** the new group appears in the Dashboard and the channel's group count reflects the new membership

#### Scenario: Empty or whitespace-only name
- **WHEN** the user confirms the new-group input with no non-whitespace characters
- **THEN** no group is created and the channel's group assignments are unchanged

### Requirement: Create missing parent groups from a slash path

A group name containing `/` SHALL be interpreted as a path of nested groups, and the extension SHALL create any missing parent groups and nest the new child under its parent.

#### Scenario: Create parent and subgroup together
- **WHEN** the user enters "Tech/AI" in a new-group input while neither group exists
- **THEN** a "Tech" group with a nested "AI" child is created and the current channel is assigned to the "AI" group

#### Scenario: Create subgroup under an existing parent
- **WHEN** the user enters "Tech/AI" while "Tech" already exists and "AI" does not
- **THEN** the existing "Tech" group is reused unchanged except for its new "AI" child, and the channel is assigned to "AI"

#### Scenario: Deeper nested path
- **WHEN** the user enters "Tech/AI/Tools" while none of those groups exist
- **THEN** the extension creates the nested hierarchy "Tech" > "AI" > "Tools" and assigns the channel to "Tools"

#### Scenario: Case-insensitive parent matching
- **WHEN** a parent group named "tech" exists and the user enters "Tech/AI"
- **THEN** the existing "tech" parent is reused rather than creating a duplicate parent

### Requirement: Warn before reusing an existing group

When the entered new-group path resolves to a group that already exists, the popup SHALL show a ⚠️ warning and SHALL require explicit confirmation before assigning the channel to that existing group.

#### Scenario: Existing group shows a warning
- **WHEN** the user enters the name of an existing group in the new-group input
- **THEN** the popup displays a ⚠️ warning indicating the group already exists and does not create a duplicate group

#### Scenario: Confirmation adds channel to existing group
- **WHEN** the user confirms the ⚠️ warning for an existing group
- **THEN** the current channel is added to that existing group and no new group record is created

#### Scenario: Existing nested group is reused
- **WHEN** the user enters "Tech/AI" and the nested "AI" group under "Tech" already exists
- **THEN** the popup shows the ⚠️ warning and, on confirmation, assigns the channel to that existing "AI" group

#### Scenario: Warning is dismissed
- **WHEN** the user cancels or dismisses the ⚠️ existing-group warning
- **THEN** groups and the channel's group membership remain unchanged

### Requirement: Assignment popups list nested groups

All channel-assignment popups SHALL display nested groups alongside top-level groups using path labels or indentation so any group's membership can be inspected and toggled.

#### Scenario: Subgroup is visible and toggleable
- **WHEN** a channel member of "Tech/AI" opens an assignment popup
- **THEN** the "Tech/AI" subgroup is listed with its membership checked and can be toggled off

#### Scenario: Add channel to an existing subgroup
- **WHEN** the user clicks a listed nested group in an assignment popup
- **THEN** the current channel is added to or removed from that nested group without changing other group assignments

#### Scenario: No groups exist
- **WHEN** the user opens an assignment popup with an empty group list
- **THEN** the "➕ new group" action is still available to create the first group
