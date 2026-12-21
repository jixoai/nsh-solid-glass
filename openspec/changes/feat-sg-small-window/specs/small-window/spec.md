# Small window spec (draft, pending design)

## Requirement: small window shell variants
- **WHEN** an app shows a login, OTP, or native dialog in a compact window
- **THEN** the window can reveal the native glass material on its top band,
  bottom action band, or whole pane (variant chosen by the app), and falls back
  to an opaque Solid Glass surface where the backend has no backdrop blur.

## Requirement: design exploration evidence
- **WHEN** the design stage is reviewed
- **THEN** an HTML prototype on a vivid multi-colour background shows each
  variant in light and dark, with login and dialog content and interactive
  controls; audit gate passes (no must-fix).
