# Tasks

## 1. Confirm the neighboring masthead markup

- [x] 1.1 With the extension loaded, inspect `ytd-masthead #end #buttons` in devtools and record the exact class list and wrapper markup used by the neighboring icon-only controls (bell/avatar) in dark mode; confirm the same variant appears in light mode.
- [x] 1.2 Confirm the TubeStack control's current classes (`--tonal`, `--icon-leading-trailing`) are the only difference producing the filled pill; note any additional wrapper or spacing rules `#buttons` applies to its children.

## 2. Update the masthead control

- [x] 2.1 In `src/content/components/MastheadButton.jsx`, replace the tonal/text classes with the icon-only class set recorded in task 1.1, keeping the native `type="button"` element.
- [x] 2.2 Render only the 24px TubeStack icon, remove the text container and icon-to-label margin, and keep the wrapper flex/center behavior; verify the button still mounts without console errors.
- [x] 2.3 Add `aria-label="Open TubeStack dashboard"` and a matching `title` tooltip; verify the accessible name is announced and the tooltip appears on hover.
- [x] 2.4 Remove the unused `ysm-tags` class from the wrapper after confirming no stylesheet rule references it; verify the button remains aligned in the masthead.
- [x] 2.5 Add scoped `.ytsm-masthead-button:hover` and `:focus-visible` rules in `src/styles/global.css`, using `currentColor` so feedback follows the active theme.

## 3. Clean up stale styles

- [x] 3.1 Delete the unused `.ytsm-masthead-btn*` rules from `src/styles/global.css`; verify no remaining selector or component reference uses those class names.
- [x] 3.2 Leave `src/content/styles/main.css` untouched, then run `npm run build` and confirm the content bundle builds successfully.

## 4. Verify the release candidate

- [x] 4.1 Run `npm run verify` and confirm formatting and lint checks pass.
- [x] 4.2 On a production build, verify the masthead control in YouTube dark mode: icon-only appearance, no filled pill, size/alignment and hover treatment match the neighboring controls.
- [x] 4.3 Repeat the same checks in YouTube light mode and confirm the icon remains visible with the same icon-only treatment.
- [x] 4.4 Verify keyboard focus, Enter/Space activation, tooltip, and that the control survives in-page navigation between YouTube views.
- [x] 4.5 Run `npm run firefox:lint` (or the packaged Firefox build) and confirm the same masthead behavior before signing the first version.

## Workflow follow-up

- Archive the change after the release verification passes and the first signed build is produced.
