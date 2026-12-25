# Design: New Group in Channel-Assignment Popups

## Context

See `proposal.md` - Why. Current state:

- `groups` is an array of `{ id, name, children: [], ... }` records; nested groups live in `children`. IDs are generated as `g_<base36 timestamp>_<random>`.
- `channelMap[channelId].groups` stores an array of group IDs, including IDs of nested groups.
- Three channel-assignment dropdowns render `groups.map(...)` over top-level groups only: `ChannelPageButton.jsx`, `VideoPageButton.jsx`, and `ChannelGroupPicker.jsx` (Dashboard Channels tab). Each manages its own `showMenu` state and outside-click dismissal.
- `useStorageSync` exposes `groups`, `channelMap`, `updateGroups`, `updateGroup`, and `updateChannelMap`. Atomic actions read fresh storage before writing so concurrent edits are not clobbered.
- `Dashboard.jsx` has a separate Groups-tab create bar producing only top-level groups; that behavior stays unchanged.

## Goals / Non-Goals

**Goals:**
- Let the user create a group (or a nested path of groups) and assign the current channel from any of the three assignment popups.
- Reuse existing groups on case-insensitive path match, with an explicit ⚠️ warning and confirmation step before assigning the channel.
- Make nested groups visible and toggleable in all three popups with path labels.
- Preserve the group/channel storage format, backup format, Dashboard Groups tab UI, and existing channel data.

**Non-Goals:**
- Changing the Dashboard Groups tab create bar or group hierarchy UI.
- Adding a new-group action to the GroupFeed switcher dropdown (no channel assignment happens there).
- Renaming, deleting, or reparenting existing groups.
- Changing manifest permissions or background message protocol; the feature runs entirely in the content script on Firefox and Chrome.

## Decisions

### Shared helper module and shared popup UI

Create `src/content/utils/group-path.js` for pure functions and a shared component `src/content/components/NewGroupForm.jsx` (plus `src/content/utils/flattenGroups.js` or both helpers in `group-path.js`). All three popups compose the same list + form so behavior cannot drift:

- `parseGroupPath(input)` splits on `/`, trims segments, drops empty segments, and rejects paths with no segments.
- `flattenGroups(groups, parentPath = '')` walks `children` depth-first and returns `[{ id, name, path, depth }]` where `path` is `'Parent/Child'` (joined display names). Top-level groups have `depth: 0`; nested groups have increasing `depth`. Render `path` as the label with left padding proportional to `depth`.
- `findGroupByPath(groups, segments)` walks the hierarchy matching `name.toLowerCase() === segment.toLowerCase()` at each level, returning the matched group record (or `null` when any segment is missing). Matching is case-insensitive; the existing group's stored name is preserved.
- `createGroupPath(groups, segments, makeId)` walks the hierarchy, reusing case-insensitive matches at each level and appending new `{ id: makeId(), name: segment, children: [] }` records for missing segments. Returns `{ groups: nextGroups, targetGroup }` where `targetGroup` is the leaf (existing or newly created). Existing groups' other fields (`note`, `icon`, `children`, ...) are untouched.

### Atomic persistence in `useStorageSync`

Add `createGroupPathAndAssign(path, channelId)` to `useStorageSync` (exposed via `GroupsContext`) so all three popups share one storage-safe operation:

1. Guard with `loadedRef.current`; reject empty paths or missing `channelId`.
2. Read fresh `groups` and `channelMap` from storage with one `StorageAPI.localGet(['groups', 'channelMap'])`.
3. Run `parseGroupPath`, `findGroupByPath`, and `createGroupPath` against the fresh arrays.
4. Add `targetGroup.id` to `channelMap[channelId].groups` if not already present, preserving all other channel fields. If the channel is not yet in `channelMap`, create a minimal entry `{ name: channelId, groups: [targetGroup.id] }` — assignment popups can appear before enrichment finishes (the channel page button auto-registers the channel on mount; watch page may not).
5. Write once with `StorageAPI.localSet({ groups, channelMap })`, updating both React states only after a successful write.
6. Return `{ ok, existing, group }` where `existing` tells the UI whether an existing leaf was reused and `group` is the leaf record (for messaging). On write failure return `{ ok: false }` without mutating React state.

This mirrors `recordWatchEvent`'s failure handling and avoids the stale-React-state clobbering that `updateGroups([...groups, newGroup])` would cause on concurrent edits.

### Popup interaction flow

Each popup's dropdown gets a persistent separated footer action `➕ new group` (available even when `groups.length === 0`). Activating it swaps the menu body into an inline form with a text input (`placeholder="e.g. Tech/AI"`) and Save/Cancel buttons; Enter submits, Escape cancels. Keeping this inline inside the existing `menuRef` preserves outside-click dismissal and avoids native `prompt()`/`confirm()` dialogs, which behave inconsistently in content scripts.

- On submit: parse the path. If empty, do nothing (no group created, no assignment).
- If `findGroupByPath` finds the leaf: show a ⚠️ warning line in the form (`Group "Tech/AI" already exists. Add <channel> to it?`) and a confirm action. No write happens until confirmed. Cancel/dismiss leaves groups and channel membership untouched.
- If the leaf does not exist (parents may or may not exist): call `createGroupPathAndAssign` directly; no warning is needed for missing parents.
- On success: close the form/menu, clear the input and warning state, and reset `showMenu` to false. `GroupsContext` storage sync refreshes both the group list and the channel's group count.

`ChannelGroupPicker` currently receives `groups`, `entry`, `onToggleGroup` as props from `Dashboard.jsx`. Add `onCreateGroupPath` from `useGroups()` inside `ChannelGroupPicker` (it is already rendered inside `GroupsProvider`) so Dashboard changes are not required, and pass `channelId` into the shared form.

### Existing-group duplicates and naming

- Case-insensitive matching at each hierarchy level prevents `Tech` + `tech` duplicate parents and lets `Tech/AI` reuse an existing `tech` parent (per spec).
- The Dashboard Groups tab still rejects duplicate top-level names on its own create bar; no change there.
- Group IDs remain `g_<timestamp>_<random>` via a small shared `makeGroupId()` used by both the helper and `Dashboard.jsx` if convenient, with no migration needed.

### Styling

Add styles in `src/content/styles/main.css` alongside `.ytsm-group-dropdown-menu` / `.ytsm-dropdown-item`: a divider for the `➕ new group` footer, compact input + button row, ⚠️ warning row using existing theme variables (`--ytsm-warning` if present, otherwise existing text/border variables), and depth-based padding for nested labels. `src/styles/global.css` contains the parallel dashboard-side dropdown rules for `.ytsm-channel-group-picker`; add the shared form/nested-label rules there or ensure the main stylesheet applies to Dashboard injection.

## Risks / Trade-offs

- **Concurrent popups / tabs**: reading fresh `groups` and `channelMap` before a single write prevents clobbering; two simultaneous path creations can still race between read and write. Acceptable for this content-script architecture, consistent with existing atomic helpers.
- **Path separator in group names**: `/` becomes reserved for new groups created through popups. Existing group names containing `/` are unaffected if they were created elsewhere, but `findGroupByPath` would treat them as separators; no migration is attempted.
- **Menu height**: `max-height: 340px` with `overflow-y: auto` is retained; the inline form and flattened nested groups may require scrolling in large hierarchies.

## Open Questions

None. Scope (three channel-assignment popups) and nested-group display (flattened with path labels) were confirmed with the user.
