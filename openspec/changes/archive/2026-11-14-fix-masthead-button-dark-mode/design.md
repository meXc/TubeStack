# Design

## Context

See `proposal.md` for motivation and `specs/dashboard-entry-point/spec.md` for the behavior contract.

The masthead control is rendered by `MastheadButton` and portalled into YouTube's `ytd-masthead #end #buttons` container by `MastheadInjector`. It currently borrows YouTube's `yt-spec-button-shape-next--tonal` variant with `--icon-leading-trailing`, which paints a filled pill and shows a text label. Neighboring masthead controls use the icon-only variant, so in dark mode the TubeStack control reads as a different kind of control.

`src/styles/global.css` is the only stylesheet imported by the content bundle. `src/content/styles/main.css` is an unimported duplicate, so the change must not depend on it.

## Goals / Non-Goals

**Goals:**

- Make the masthead control visually indistinguishable in shape, size, and hover treatment from neighboring icon-only masthead controls in both themes.
- Keep the control's accessible name and tooltip so removing the visible label does not lose discoverability.
- Leave injection, portal behavior, and dashboard opening logic unchanged.

**Non-Goals:**

- Redesigning the Dashboard or its header.
- Changing the channel-page button or any other injected control.
- Refactoring the unimported `src/content/styles/main.css`.
- Adding automated visual-regression coverage.

## Decisions

### Reuse YouTube's icon-only masthead variant

Use the same class set as YouTube's current icon-only buttons. Live production CSS (inspected during implementation) uses the unprefixed names `ytSpecButtonShapeNextHost`, `ytSpecButtonShapeNextMono`, `ytSpecButtonShapeNextSizeM`, and `ytSpecButtonShapeNextIconOnlyDefault`. The older `yt-spec-button-shape-next--*` names are no longer styled, which is why the control rendered as a browser-default filled button. The icon-only variant supplies the 40px circular geometry, transparent fill, and theme color tokens.

Alternatives considered:

- **Style `.ytsm-masthead-btn` with custom colors.** Rejected: it would need separate light/dark token handling and hover/focus states, and the existing stale rules already demonstrate that drift.
- **Keep the tonal pill and only adjust spacing.** Rejected by the chosen direction: the goal is to match neighbors, not to keep a distinct filled control.

The exact class list must be captured from the running masthead during implementation, because YouTube experiments can alter variants. If the live class names change again, match theirs.

### Add scoped hover/focus feedback for the injected button

YouTube's neighboring controls get hover and keyboard-focus feedback from its Wiz wrapper components (`yt-button-shape` / `yt-icon-button`), not from the button classes. Because the control is injected as a raw `<button>`, the icon-only classes alone provide no hover highlight or focus ring. Add two minimal rules in `src/styles/global.css` scoped to `.ytsm-masthead-button`: a translucent `currentColor` hover overlay and a `:focus-visible` outline. Set the button color from YouTube's `--yt-sys-color-baseline--text-primary` token (falling back to `currentColor`), which flips between `#f1f1f1` in dark theme and `#0f0f0f` in light theme, so both states follow the active theme.

Alternatives considered:

- **Inject YouTube's `yt-button-shape` or `yt-icon-button` wrapper.** Rejected: both are Wiz/Polymer components that render and own their children, so wrapping injected markup is fragile and can duplicate or replace the button.
- **Accept no hover/focus feedback.** Rejected: it would not meet the accessibility and hover scenarios in the spec.

### Icon-only markup with an explicit accessible name

Render only the 48px TubeStack icon asset scaled to 24px inside the button. Remove the text container and the `marginRight` used to separate icon from label. Give the button `aria-label` (e.g. "Open TubeStack dashboard") and a `title` tooltip, and keep it a native `<button type="button">` so Enter and Space already work.

Alternatives considered:

- **Visually hidden text label.** Unnecessary complexity; `aria-label` satisfies the accessible-name requirement and `title` supplies the hover tooltip.
- **Icon-only with no tooltip.** Rejected: the control would become opaque to sighted users.

### Keep the wrapper minimal

Retain `ytsm-reset` and the flex/center wrapper so the portal container behaves the same, and drop the unknown `ysm-tags` class (no matching rule exists). Add a small margin only if the live masthead shows uneven spacing; otherwise rely on YouTube's `#buttons` layout.

### Remove only the live stale rules

Delete the unused `.ytsm-masthead-btn*` block from `src/styles/global.css`. Leave `src/content/styles/main.css` untouched, consistent with the project's existing convention that it is not part of the built content bundle.

## Risks / Trade-offs

- **YouTube changes or A/B-tests its masthead classes** → Match the live sibling class list during implementation and verify in both themes; the control degrades to a plain button if a variant disappears, not a broken control.
- **Icon-only reduces discoverability for first-time users** → The `title` tooltip and `aria-label` identify the action on hover and to assistive technology.
- **No automated visual coverage** → Verify manually against a production build in light and dark themes, including hover, keyboard focus, and SPA navigation.
- **Browser-specific portal/masthead differences (Chrome vs Firefox)** → Verify the masthead on both targets before signing, since the change ships immediately before the first signed release.
