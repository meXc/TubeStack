# Tasks

## 1. Group Note Data and Dashboard Editor

- [x] 1.1 Add an `updateGroup(groupId, changes)` action to `useStorageSync` that reads fresh `groups` from storage, recursively merges the partial `changes` into the matching group (including groups nested in `children`), writes once, updates React state, and is exposed by the context. Verify with `npm run build` and `npm run lint`; then confirm in DevTools that a note written through this action updates only the target group's record.
- [x] 1.2 Create `GroupNoteEditor` modeled on `ChannelNoteEditor`: local draft from the group's stored note, commit through `updateGroup` on blur or Enter, Escape restores the last saved value without writing, unchanged drafts skip the write, and an empty note shows the “Add a personal note…” placeholder. Verify the component renders with an initial value by temporarily wiring it into a group row.
- [x] 1.3 Render `GroupNoteEditor` in each Dashboard group row below the group name and channel count, passing the group's note and saving through `updateGroup`. Verify that saving a top-level and a nested group note persists across a page reload, clearing a note stores an empty value with a placeholder, Escape discards an edit, and editing one row leaves every other group's note, name, icon, and channel count unchanged.
- [x] 1.4 Add group-note input styles to `src/styles/global.css` beside the existing group-row styles, reusing the channel-note sizing, colors, and focus treatment so rows stay compact. Do not edit the unimported `src/content/styles/main.css`. Verify the Groups tab remains aligned at the default dashboard width with long notes still editable and fully preserved.
- [x] 1.5 Update the README Advanced Group Management section to mention personal group notes. Verify the updated text renders correctly in the README preview.

## 2. Group Feed Note Display

- [x] 2.1 Resolve the open group from live context by ID in `GroupFeed`, falling back to the `AppController` snapshot when the group no longer exists, and use the resolved record for the feed name. Verify renaming a group updates the feed header name without reopening it.
- [x] 2.2 Render the resolved group's note as a read-only single line below the feed topbar when non-empty, with ellipsis overflow and the full note in the `title` attribute. Verify a saved note appears for the selected group, a long note truncates visually while hovering reveals the full text, an empty note shows nothing, and a note edited from another tab appears in the open feed.

## 3. Preservation and Integration Verification

- [ ] 3.1 Verify renaming, changing the icon, and reordering a group preserve its note, and deleting a group removes the group and its note while leaving its channels stored and ungrouped.
- [ ] 3.2 Verify channel enrichment, adding/removing channels to groups, subscription import, and channel note edits leave every group note unchanged.
- [ ] 3.3 Export a backup and confirm the JSON contains each stored group note; import it into a clean profile and confirm notes appear on newly added groups. Verify an older backup and a PocketTube export without notes still import groups with empty notes and no errors.
- [ ] 3.4 Run `npm run verify` and `npm run build`, then load `dist/` in Chrome and Firefox and confirm group notes, feeds, import/export, channel management, and sidebar navigation work without manifest or permission changes.

## Workflow follow-up

- Archive the change after review and verification are complete.
