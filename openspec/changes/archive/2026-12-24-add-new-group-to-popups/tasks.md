# Tasks

## 1. Group path helpers and flattened listing

- [x] 1.1 Create `src/content/utils/group-path.js` exporting `parseGroupPath`, `flattenGroups`, `findGroupByPath`, `createGroupPath`, and `makeGroupId` per `design.md` (case-insensitive matching, missing parents created with `{ id, name, children: [] }`, existing group fields preserved, empty segments ignored). Verify with `npm run verify` and a Node spot-check covering `Tech/AI`, `Tech/AI/Tools`, `tech/AI` parent reuse, and empty input.

## 2. Storage-safe group creation and channel assignment

- [x] 2.1 Add `createGroupPathAndAssign(path, channelId)` to `src/content/hooks/useStorageSync.js` and expose it through `GroupsContext`. Read fresh `groups` and `channelMap` once, reuse/create the path hierarchy, append the leaf group ID to the channel's `groups` (creating a minimal entry only if the channel is unstored), write once via `StorageAPI.localSet`, and update React state only after a successful write. Return `{ ok, existing, group }`. Verify with `npm run verify` and `npm run build`; then confirm in DevTools that a new group path and channel assignment persist together without dropping concurrent group notes or other channel entries.
- [x] 2.2 Verify failure handling of `createGroupPathAndAssign`: a failed `StorageAPI.localSet` returns `{ ok: false }` and leaves both React `groups` and `channelMap` unchanged, while assigning an already-stored channel to an existing group writes no duplicate group record. Confirm with a DevTools storage check and `npm run verify`.

## 3. Shared new-group form and popup integration

- [x] 3.1 Create `src/content/components/NewGroupForm.jsx` implementing the inline `➕ new group` action with text input, Save/Cancel, Enter/Escape keys, ⚠️ existing-group warning with explicit confirmation, and no write on empty or dismissed input. Verify with `npm run verify`.
- [x] 3.2 Update `ChannelPageButton.jsx` to render flattened groups with path labels for nested groups and include `NewGroupForm` wired to `createGroupPathAndAssign`. Verify in Firefox on a channel page that `Tech/AI` is listed as `Tech/AI`, a new subgroup can be created, and an existing group name triggers the ⚠️ warning before assignment.
- [x] 3.3 Update `VideoPageButton.jsx` with the same flattened group list and `NewGroupForm` integration. Verify in Firefox on a watch page that a new group/subgroup assigns the video's channel, preserves existing channel data, and reuses an existing group only after ⚠️ confirmation.
- [x] 3.4 Update `ChannelGroupPicker.jsx` (Dashboard Channels tab) with the flattened group list and `NewGroupForm` wired to `createGroupPathAndAssign` from `useGroups`. Verify in Firefox that creating a group from a channel row updates the Dashboard group list and the row's group count, and that ⚠️ confirmation reuses an existing group without duplicates.

## 4. Styling and cross-browser verification

- [x] 4.1 Add styles for the `➕ new group` footer, compact input row, ⚠️ warning state, and depth-indented nested group labels in `src/content/styles/main.css` and `src/styles/global.css` as applicable, using existing theme variables so light/dark themes work. Verify with `npm run verify` and visual inspection of all three popups in Firefox light and dark themes.
- [x] 4.2 Run `npm run verify` and `npm run build`, then check end-to-end in Firefox: create `Tech/AI/Tools` from a channel page when none exist, confirm `Tech` > `AI` > `Tools` and channel membership persist after reload, toggle the nested group off from the watch page and Dashboard pickers, and confirm entering `Tech/AI` again shows ⚠️ and adds the channel to the existing `Tools` group on confirmation.
