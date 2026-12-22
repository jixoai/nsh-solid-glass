# Small window spec (draft, pending implementation)

## Requirement: small window shell variants and scenarios
- **WHEN** an app shows a login, OTP, or native dialog in a compact window
- **THEN** the window can reveal the native glass material on its top band
  (`top`, 44 pt), bottom action band (`bottom`, 64 pt minimum), or whole pane
  (`whole`), and falls back to an opaque Solid Glass surface where the backend
  has no backdrop blur.
- **WHEN** `top` or `whole` is used
- **THEN** the platform's real window controls are present where the platform
  has them and the header reserves their runtime space: macOS
  `titleBar().left` (zoom right edge + 8; ≈77 pt on macOS 27.2, never a
  hard-coded 80); Windows Mica `titleBar().right` (138); Windows Acrylic
  frameless reports 0, so the app reserves 138 pt for its own `windowControl`
  views; iOS has no window buttons and paints its own safe-area + grabber row;
  web draws only a simulated close. The header never overlaps its text or the
  kind label.
- **WHEN** `bottom` is used
- **THEN** no close button appears at the top (no native or simulated window
  controls); the face card is inset 4 pt top/sides and the actions live in a
  bottom glass band of at least 64 pt that grows with wrapped AI content.
- **WHEN** `whole` is used without a form (text/images/AI Live)
- **THEN** the whole-window material carries the content; default mapping is
  login → top or whole, dialog → bottom.

## Requirement: SmallWindow is the native dialog window
- **WHEN** an app needs a native dialog window (independent OS window with native window controls and system material)
- **THEN** it uses `SmallWindow`; `sg` `Dialog` / `ConfirmDialog` / `AlertDialog` remain in-window modals over `nsh/base Dialog` and do not open a native window.

## Requirement: platform material tiers
- **WHEN** the platform is macOS 26+
- **THEN** Liquid Glass (`glassEffect: "regular"` + `glassTintColor`) over a
  transparent window with 0.56/0.66 wash + 0.28/0.65 tint (Nex); inactive
  window opaque (macOS 26+ only).
- **WHEN** the platform is macOS < 26
- **THEN** `underWindowBackground` `behindWindow` `active` backdrop + 0.80 wash
  (Nex). An inactive window stays translucent there (the opaque inactive rule
  is macOS 26+ only).
- **WHEN** the platform is Windows 11
- **THEN** default Acrylic window backdrop (`backdrop: "popover"`), frameless,
  app-drawn `desktop.windowControl` captions, 0.84 wash (Nex); optional Mica
  path (`backdrop: "window"|"sidebar"`, opaque, nsh captions) with a
  prototype 0.86 wash.
- **WHEN** the platform is iOS / Android / Linux / GPUI / TUI / web
- **THEN** iOS uses the system material plus app-drawn sheet chrome (0.80/0.78
  prototype washes; nsh 0.10.1 has no sheet window kind and no window-level system grabber API — nsh/base Menu's sheet grabber is a menu option, not a window sheet);
  Android API 31+ uses a system material else opaque; Linux, GPUI, TUI are
  opaque; web uses a CSS blur fallback (0.80 prototype wash and prototype blur
  radii). The iOS/Mica/web fills and all blur/saturation values are prototype
  design choices, not Nex facts.

## Requirement: titleBar height
- **WHEN** `bottom` is chosen (no native controls)
- **THEN** a `titleBar` height of 0 is not representable: nsh 0.10.1
  `title_bar_height()` rejects non-positive values and `sanitize()` turns 0
  into `None`, so the platform default bar is used. Use `frame: "none"`
  (macOS borderless, no standard buttons; Windows frameless, no caption band)
  or `titleBar: { style: "hidden", controls: "app" }` (traffic lights hidden, empty captions,
  left/right 0).
- **WHEN** `top`/`whole` with native controls
- **THEN** reserve a 44 pt band (hidden title bar + `controlsOffset` on macOS;
  frameless + app-drawn `windowControl` views with a self-reserved 138 pt on
  Windows Acrylic; hidden title bar + nsh captions on Mica); web simulates; iOS
  draws its own safe-area inset + 36×5 grabber row (no OS sheet). Headers
  consume runtime `titleBar().left/right`; only the Windows Acrylic frameless
  path hard-codes its own 138 pt reserve.

## Requirement: surface is a pure layout
- **THEN** `SmallWindow` exposes slots (`header?`, `children`, `footer`) and no
  baked-in OTP/confirm/progress presets; those stay Preview demo specimens.

## Requirement: design exploration evidence
- **WHEN** the design stage is reviewed
- **THEN** an HTML prototype on a vivid multi-colour background shows each
  variant × platform in light/dark with login/dialog/OTP/progress/AI Live
  content and interactive controls; audit gate passes (must-fix 0); design-lint
  0 violations; contrast math recorded over the four wallpapers' 29 stops plus
  a pure black/white stress set for the whole-glass inks.
