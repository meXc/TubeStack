# nested-group-membership Specification

## Purpose

Makes parent groups show the combined channels and videos of their nested subgroups so hierarchical groups behave like folders of their descendants.

## Requirements

### Requirement: Parent group membership includes all descendant channels

A group's effective channel membership SHALL be the deduplicated union of channels assigned directly to that group and channels assigned to any of its descendant subgroups at any depth. Aggregation SHALL be derived without changing stored groups or channel assignments.

#### Scenario: Parent includes channels from an immediate subgroup
- **WHEN** a channel is assigned only to the nested "AI" group under "Tech"
- **THEN** "Tech" has that channel in its effective membership

#### Scenario: Parent includes channels from deep descendants
- **WHEN** a channel is assigned only to "Tech/AI/Tools" and "Tech" has no direct channels
- **THEN** both "Tech" and "Tech/AI" include that channel in their effective membership

#### Scenario: Channel in multiple descendant groups is counted once
- **WHEN** the same channel is assigned to both "Tech/AI" and "Tech/News"
- **THEN** "Tech" includes that channel once in its effective membership

#### Scenario: Stored assignments are unchanged
- **WHEN** a parent group aggregates channels from its subgroups
- **THEN** the channel's stored group IDs and the group tree remain unchanged

### Requirement: Group feed shows videos from descendant channels

When a parent group's feed is opened, the extension SHALL fetch and display videos from every channel in the group's effective membership, deduplicated by video, without showing videos from unrelated channels.

#### Scenario: Parent feed displays subgroup videos
- **WHEN** the user opens the "Tech" group feed while channels exist only in "Tech/AI"
- **THEN** the feed displays videos from those "Tech/AI" channels

#### Scenario: Parent feed with no direct or descendant channels
- **WHEN** the user opens a parent group whose own membership and descendant memberships are all empty
- **THEN** the feed shows the existing empty-group message

#### Scenario: Subgroup feed shows only its own branch
- **WHEN** the user switches from "Tech" to "Tech/AI" in the group feed
- **THEN** the "Tech/AI" feed shows videos from "Tech/AI" and its descendants only, not from sibling subgroups

### Requirement: Channel counts reflect effective membership

Every channel count shown for a group SHALL count the group's effective membership rather than only direct assignments.

#### Scenario: Sidebar and Dashboard counts include subgroups
- **WHEN** one channel is directly in "Tech" and two different channels are in "Tech/AI"
- **THEN** "Tech" shows 3 channels in the sidebar, Dashboard Groups tab, and group feed switcher

#### Scenario: Group switcher count for a subgroup
- **WHEN** the group feed switcher lists "Tech/AI" and "Tech/AI/Tools" with one channel in each
- **THEN** "Tech/AI" shows 2 channels and "Tech/AI/Tools" shows 1 channel

### Requirement: Subscription filter uses effective membership

The `/feed/subscriptions` group filter SHALL expose nested groups with path labels and SHALL show only videos from channels in the selected group's effective membership.

#### Scenario: Filter chip for a nested group
- **WHEN** the user views `/feed/subscriptions` with a "Tech/AI" group present
- **THEN** a "Tech/AI" filter chip is available alongside top-level group chips

#### Scenario: Parent filter chip shows subgroup videos
- **WHEN** the user selects the "Tech" filter chip while channels are assigned only to "Tech/AI"
- **THEN** videos from those "Tech/AI" channels remain visible and unrelated videos are hidden

#### Scenario: Clearing the filter restores all videos
- **WHEN** the user selects the "All" chip after filtering by a parent group
- **THEN** all subscription videos are shown again
