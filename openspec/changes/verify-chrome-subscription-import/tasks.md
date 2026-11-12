# Tasks

## 1. Chrome import and idempotency

- [ ] 1.1 Run `npm run build`, load `dist/` as an unpacked extension in Chrome 121+, sign in, and open `https://www.youtube.com/feed/channels`.
- [ ] 1.2 Open the Dashboard Channels tab, activate Refresh Details, and confirm the rendered subscriptions are imported and the list updates without a page reload. Record the channel count before/after.
- [ ] 1.3 Activate Refresh Details a second time without changing subscriptions and confirm no duplicate channels appear and existing group assignments are unchanged.
- [ ] 1.4 Scroll to load more subscriptions, refresh again, and confirm newly rendered channels are added while earlier and non-rendered stored channels remain untouched.

## 2. Chrome descriptions and group assignment

- [ ] 2.1 Confirm imported channels with a page-rendered description show it in the Channels tab, and that a channel without a description renders without an empty description line.
- [ ] 2.2 Assign an imported channel to a group from the Dashboard and confirm the assignment persists in storage and is reflected in the list.
- [ ] 2.3 Confirm toggling a group for one channel leaves other channels' groups and details unchanged.

## 3. Non-channels and empty-page behavior

- [ ] 3.1 On a non-channels YouTube page (for example the home feed or a watch page), activate Refresh Details and confirm no channels are imported or removed and enrichment still runs.
- [ ] 3.2 On the channels page with no rendered subscription entries, activate Refresh Details and confirm the channel map is not cleared and the no-channels message is shown.
- [ ] 3.3 Confirm the message tells the user to open `youtube.com/feed/channels` and scroll to load more, matching the implemented copy.

## 4. Dark-mode description contrast

- [ ] 4.1 Rebuild after the `src/styles/global.css` fix, reload the extension, and refresh the YouTube tab so the new `dist/content-bundle.css` is active.
- [ ] 4.2 With YouTube dark mode active, open the Dashboard Channels tab and confirm channel descriptions render as light secondary text with readable contrast against the row background.
- [ ] 4.3 Repeat in light mode and confirm the description remains readable, and confirm long descriptions stay clamped to two lines with the full text available via `title`.
- [ ] 4.4 If contrast is still insufficient, adjust the color in `src/styles/global.css`, rebuild, and repeat 4.1–4.3.

## 5. Wrap-up

- [ ] 5.1 Record browser version, page, and observed result for each check in this task list.
- [ ] 5.2 Fix any defects found in `src/content/utils/subscription-import.js`, `src/content/hooks/useStorageSync.js`, `src/content/components/Dashboard.jsx`, `src/content/components/ChannelGroupPicker.jsx`, or `src/styles/global.css`, then rebuild and re-run the affected checks.
- [ ] 5.3 Confirm `openspec validate verify-chrome-subscription-import --type change` passes, then archive the change.
