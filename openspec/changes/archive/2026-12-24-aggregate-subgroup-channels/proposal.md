# Proposal

## Why

Subgroups are useful for organizing channels, but today a parent group appears empty when its channels are assigned only to nested subgroups: its feed shows no videos, its channel counts show 0, and its subscriptions filter shows nothing. Users expect a parent group to represent everything under it.

## What Changes

- Define effective group membership as the union of a group's direct channel assignments and the assignments of all its descendant subgroups (any depth), deduplicated by channel ID.
- Use that effective membership everywhere groups present channels or videos: the GroupFeed overlay (video grid and channel counts, including the group switcher counts), the sidebar group counts, the Dashboard Groups tab channel counts, and the `/feed/subscriptions` group filter chips.
- Expose nested groups in the `/feed/subscriptions` filter chips and make each chip filter by effective membership, so a parent chip shows videos from its subgroups too.
- Keep stored `groups` and `channelMap` data unchanged: aggregation is derived on read, with no duplication of channel assignments into parent group IDs, and no changes to group notes, icons, or channel membership toggles.

## Capabilities

### New Capabilities

- `nested-group-membership`: Effective membership of a parent group as the deduplicated union of its own channels and all descendant subgroups' channels, and how that membership drives group feeds, counts, and subscription filtering.

### Modified Capabilities

None.

## Impact

- `src/content/utils/group-path.js`: add descendant-ID collection and effective channel-ID resolution helpers shared by group views.
- `src/content/components/GroupFeed.jsx`: resolve effective channel IDs for the opened group and for switcher counts, and aggregate fetch volume accordingly.
- `src/content/components/SidebarSection.jsx` and `src/content/components/Dashboard.jsx`: compute channel counts from effective membership.
- `src/content/components/SubscriptionsFilter.jsx`: list nested groups with path labels and filter by effective membership.
- No storage format, permission, manifest, or background message-protocol changes; works in Firefox and Chrome content scripts.
