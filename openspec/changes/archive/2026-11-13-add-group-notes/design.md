# Design

## Context

See `proposal.md` for motivation and `specs/group-notes/spec.md` for requirements.

Groups live in `chrome.storage.local` under the `groups` key as an array of records shaped `{ id, name, children, icon?, iconType? }`. The Dashboard Groups tab renders each record through its local `GroupRow` subcomponent, and group mutations currently call `updateGroups` with a full array built from React state. `GroupFeed` receives a group snapshot from `AppController` and renders its name in the feed topbar. The storage listener in `useStorageSync` already updates React state when another context writes `groups`.

Constraints:

- No new browser permissions, storage keys, or background message handlers.
- Existing group records, backups, and PocketTube imports must remain valid.
- Chrome 121+ and Firefox 160 must behave the same.
- `src/styles/global.css` is the stylesheet imported by the content bundle; `src/content/styles/main.css` is an unimported duplicate and must not be treated as the live stylesheet.
- The Groups tab rows are compact and already carry an icon, name, channel count, and action buttons.

## Goals / Non-Goals

**Goals:**

- Persist a personal note on each group record, including nested groups.
- Edit notes inline in the Dashboard Groups tab with the same commit semantics as channel notes.
- Show the saved note read-only in the GroupFeed header and keep it current while the feed is open.
- Reuse existing storage and import/export paths without a migration.

**Non-Goals:**

- No note search, filtering, tags, markdown, or multi-line editing.
- No note display in the sidebar group list.
- No new backup format or export version bump.
- No change to channel notes, watch history, group membership, or group ordering.

## Decisions

### Store the note as an optional field on each group record

Extend the group shape to:

```js
{
  id, name, children,
  icon?, iconType?,
  note?: string,
}
```

Rationale: `groups` is already exported and imported as a unit, so a note on the record needs no new storage key, migration, or import/export branch. The alternative — a `groupNotes` map keyed by group ID — would add a second source of truth and require cleanup when groups are deleted or imported.

### Add an atomic `updateGroup(groupId, changes)` action

Add `updateGroup` to `useStorageSync`. It reads fresh `groups` from storage, recursively maps the matching group (including groups nested in `children`) with the partial `changes`, writes the array once, and updates React state. `updateGroups` remains for operations that intentionally replace the whole array, such as reordering.

Rationale: the existing rename/icon handlers build the next array from React state, which can drop a note written by another tab between load and save. Reading fresh storage and merging only the target group's fields makes a note edit safe against concurrent channel-side writes. The alternative — reusing `updateGroups` with a full mapped array — is simpler but retains the stale-state risk that the atomic channel-map helper was introduced to avoid.

### Reuse the channel note editor pattern for a `GroupNoteEditor`

Create `GroupNoteEditor` modeled on `ChannelNoteEditor`:

- Local draft initialized from the group's stored note.
- Commit through `updateGroup(group.id, { note })` on blur or Enter.
- Escape restores the last committed value, skips the resulting blur commit, and returns focus behavior to normal.
- Skip the write when the draft equals the last committed value.
- Empty text is a valid value that clears the note and shows the placeholder “Add a personal note…”.

The editor renders inside the Dashboard group row's info block, below the group name and channel count. The row's existing name-edit mode temporarily replaces that block, so a note edit and a name edit never compete for the same row.

Rationale: matching the channel editor keeps interaction consistent and avoids storage writes on every keystroke. A textarea would require different commit keys and row-height changes that the compact group list does not need.

### Derive the feed's displayed group from live context

`AppController` stores the opened group as a snapshot in `feedGroup`. Add a recursive lookup in `GroupFeed` that resolves the current record from `groups` by ID, falling back to the snapshot when the group no longer exists. Use the resolved record for the feed name and note.

Rationale: storage updates replace group objects, so a snapshot would show a stale note after an edit elsewhere. Resolving by ID also keeps the feed name and note correct after a rename. Showing the previous snapshot after deletion keeps the close behavior stable until the user leaves the feed.

### Render the note as a single truncated line in the feed header

When the resolved group's note is non-empty, render one line below the feed topbar and above the video count. The line uses CSS ellipsis for overflow and sets the full note as the `title` attribute. Empty notes render nothing, matching the requirement that no placeholder appears in the feed.

Rationale: the topbar is a horizontal flex row already crowded by the close button, group switcher, and grid controls. A full-width line below it stays readable at any dashboard width and does not affect switcher/dropdown positioning.

### Restrict styles to the imported stylesheet

Add group-note input styles to `src/styles/global.css`, mirroring `.ytsm-channel-note` dimensions, colors, and focus ring, plus a `.ytsm-feed-group-note` line style. Do not edit `src/content/styles/main.css`; it is not part of the built content bundle.

## Risks / Trade-offs

- **Concurrent whole-array group writes** → Note edits read fresh storage before writing. Rename, icon, and reorder still write a full array from React state, so a truly simultaneous rename and note edit can leave one change winning. The window is small and matches existing group-edit behavior; migrating every group mutation to `updateGroup` is intentionally out of scope.
- **Native import merges groups by name** → A backup note for a group name that already exists is not applied, because native import only adds groups whose names are new. This is existing import semantics; newly added groups do receive their notes.
- **PocketTube imports have no notes** → Imported groups start with an empty note and show the Dashboard placeholder.
- **Long notes in a compact row** → The input scrolls horizontally while preserving the full value; the feed line truncates with the full text on hover. Neither truncates the stored value.
- **Group deleted while its feed is open** → The feed keeps rendering the last snapshot until the user closes it; its note also remains visible until then. No write occurs.

## Migration Plan

- No schema version bump, storage migration, or export format change is required; `note` is optional and absent notes are treated as empty.
- Rollback is a code revert. Extra `note` fields left on group records are ignored by the previous code, so no data cleanup is needed.
