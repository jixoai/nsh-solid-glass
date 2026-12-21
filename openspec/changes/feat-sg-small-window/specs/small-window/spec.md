# Small window spec (draft, pending implementation)

## Requirement: small window shell variants and scenarios
- **WHEN** an app shows a login, OTP, or native dialog in a compact window
- **THEN** the window can reveal the native glass material on its top band
  (`top`, 44 pt), bottom action band (`bottom`, 64 pt), or whole pane (`whole`),
  and falls back to an opaque Solid Glass surface where the backend has no
  backdrop blur.
- **WHEN** `top` or `whole` is used
- **THEN** the platform's native window controls are present and the header
  reserves their space (macOS traffic lights left, 80 pt; Windows 11 caption
  buttons right, 138 pt; iOS safe area + grabber; web fallback simulated close),
  never overlapping header text or the kind label.
- **WHEN** `bottom` is used
- **THEN** no close button appears at the top (no native or simulated window
  controls); the face card is inset 4 pt top/sides and the actions live in the
  64 pt bottom glass band.
- **WHEN** `whole` is used without a form (text/images/AI Live)
- **THEN** the whole-window material carries the content; default mapping is
  login → top or whole, dialog → bottom.

## Requirement: SmallWindow is the native dialog window
- **WHEN** an app needs a native dialog window (independent OS window with native window controls and system material)
- **THEN** it uses `SmallWindow`; `sg` `Dialog` / `ConfirmDialog` / `AlertDialog` remain in-window modals over `nsh/base Dialog` and do not open a native window.

## Requirement: platform material tiers (Nex alignment)
- **WHEN** the platform is macOS 26+
- **THEN** Liquid Glass (`glassEffect: "regular"` + `glassTintColor`) over a
  transparent window with 0.56/0.66 wash + 0.28/0.65 tint; inactive window opaque.
- **WHEN** the platform is macOS < 26
- **THEN** `underWindowBackground` `behindWindow` `active` backdrop + 0.80 wash.
- **WHEN** the platform is Windows 11
- **THEN** default Acrylic window backdrop (`backdrop: "popover"`), frameless,
  app-drawn `desktop.windowControl` captions, 0.84 wash; optional Mica path
  (`backdrop: "window"|"sidebar"`, opaque, nsh captions).
- **WHEN** the platform is iOS / Android / Linux / GPUI / TUI / web
- **THEN** iOS material + safe-area/sheet; Android API 31+ else opaque; Linux,
  GPUI, TUI opaque fallback; web CSS blur fallback (0.80 wash).

## Requirement: titleBar height
- **WHEN** `bottom` is chosen (no native controls)
- **THEN** `titleBar` height 0 is valid (content/action band only).
- **WHEN** `top`/`whole` with native controls
- **THEN** reserve a 44 pt band (hidden title bar + `controlsOffset` on macOS;
  frameless + `titleBar()` 0 + `windowControl` views on Windows Acrylic; hidden
  title bar + nsh captions on Mica); web simulates; iOS uses safe area/sheet.

## Requirement: surface is a pure layout
- **THEN** `SmallWindow` exposes slots (`header?`, `children`, `footer`) and no
  baked-in OTP/confirm/progress presets; those stay Preview demo specimens.

## Requirement: design exploration evidence
- **WHEN** the design stage is reviewed
- **THEN** an HTML prototype on a vivid multi-colour background shows each
  variant × platform in light/dark with login/dialog/OTP/progress/AI Live
  content and interactive controls; audit gate passes (must-fix 0); design-lint
  0 violations; contrast math recorded.
