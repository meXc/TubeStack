# Proposal

## Why

The TubeStack control injected into YouTube's masthead renders as a filled tonal pill with an icon and "TubeStack" label. In dark mode it does not match the neighboring icon-only masthead controls, so it looks misplaced right before the first signed release.

## What Changes

- Replace the masthead button's YouTube tonal button classes with the icon-only class set used by neighboring masthead controls, so it inherits YouTube's own light/dark theming instead of drawing a filled pill.
- Render only the TubeStack icon, with an accessible name and hover tooltip so the action stays discoverable without the visible label.
- Keep the existing dashboard opening behavior and the current injection point (`ytd-masthead #end #buttons`).
- Remove the stale, unused `.ytsm-masthead-btn*` rules from the live stylesheet. Leave the unimported duplicate `src/content/styles/main.css` untouched, per the project's existing convention.
- Verify the control in both light and dark YouTube themes, including hover, focus, and keyboard activation.

## Capabilities

### New Capabilities

- `dashboard-entry-point`: How users reach the TubeStack Dashboard from YouTube's masthead, including the control's placement, accessible naming, and theme-consistent appearance.

### Modified Capabilities

<!-- None. Existing specs describe notes, watch history, and subscription import behavior, which this change does not alter. -->

## Impact

- `src/content/components/MastheadButton.jsx`: masthead control markup and classes.
- `src/content/content-main.jsx`: injection point unchanged; only verified.
- `src/styles/global.css`: live content stylesheet; replace or remove stale masthead button rules.
- `src/content/styles/main.css`: unimported duplicate; intentionally left untouched.
- No data model, storage, permissions, or API changes.
