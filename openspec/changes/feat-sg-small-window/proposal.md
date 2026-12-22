# Change: small window shell for login, native dialogs and no-form pages

Owner request (2026-12-21): design a compact "small window" (小窗) shell —
sibling to `AppShell`/`NativeShell`/`UnifiedShell` — for login screens,
native dialogs, and modern AI Live-style no-form pages, where the top band,
bottom band or the whole pane can reveal the native glass material (macOS
Liquid Glass / Windows Acrylic / iOS material, with the Solid Glass fallback).
Design exploration (stage 1) is done; this change carries the Owner review
decisions into the implementation scope.

## Why

- Login windows, 2FA/OTP prompts and native dialogs are small, focused windows
  that do not fit the full-page shells; today consumers would hand-draw them
  from `Dialog`/`Card` without native window chrome or material.
- A native small window should surface system material on a header band or a
  footer action bar (or the whole pane), stay readable on backends without a
  backdrop, and follow the same Solid Glass rules (finish at the edge, heavy
  not airy, depth is thickness, one state) plus continuous corners and the one
  motion vocabulary.
- Native window controls must be the platform's real controls (traffic lights /
  system-hit-tested captions; the iOS grabber row is app-drawn because nsh has
  no sheet kind), never overlapped by the header and never faked except on the
  explicit web fallback.

## Owner review decisions (2026-12-21)

1. **All three variants stay**, each with its own scenario:
   - `top` (most general): 44 pt glass band + native window controls. The
     prototype's macOS traffic lights are simulated (3 × 12 pt dots, 20 pt
     centres, 16 pt inset, 80 pt derived content reserve); the runtime keeps
     AppKit's own size/spacing and reports `titleBar().left` (zoom right edge
     + 8; ≈77 pt on macOS 27.2 with 14 pt dots) — consume that, do not
     hard-code 80. Windows 11 frameless Acrylic uses app-drawn captions via
     `desktop={{ windowControl: "minimize" | "maximize" | "close" }}` at right
     (3 × 46 pt, full band height, hover fill, close hover `#c42b1c` + white
     glyph); that path reports `titleBar().right = 0`, so the app reserves
     138 pt itself for its own controls. iOS has no window buttons and no nsh
     sheet kind: the top safe-area inset + centered 36×5 grabber is app-drawn
     chrome (reserve `safeAreaInsets().top`). Web fallback only: simulated close.
   - `bottom`: hosts without native window buttons — opaque face card inset 4 pt
     (top/sides) + 64 pt minimum bottom action band (AI content may grow it);
     **no close button at the top** (neither native nor simulated) and no
     title-bar reserve. No native controls needs `frame: "none"` (borderless /
     frameless) or `titleBar: { style: "hidden", controls: "app" }`; a `titleBar` height of 0 is not
     representable in nsh 0.10.1.
   - `whole`: whole-window material; primarily pages without a form —
     text/images or modern AI Live effects (added non-form AI Live specimen).
   - Default mapping accepted: login → top/whole; dialog → bottom.
2. **Material follows Nex where Nex defines it** (`huacnlee/nex`, pinned facts),
   with prototype-specific extensions marked as such:
   - macOS 26+ Liquid Glass (`glassEffect: "regular"` + `glassTintColor`) over
     a transparent window; ground wash 0.56 light / 0.66 dark + tint 0.28/0.65;
     inactive window opaque (macOS 26+ only).
   - macOS < 26: `macos={{ backdrop: { material: "underWindowBackground",
     blending: "behindWindow", state: "active" } }}` + 0.80 wash.
   - Windows 11 default **Acrylic** (`backdrop: "popover"` → `Backdrop::Popover`
     → `DWMSBT_ACRYLIC`), frameless (`frame: "none"`), app-drawn `windowControl`
     captions, + 0.84 wash (never unwash-transparent). Optional **Mica path**:
     opaque window, `backdrop: "window"` (Mica) / `"sidebar"` (Mica Alt), hidden
     title bar + nsh-drawn native captions (runtime `titleBar().right = 138`).
   - Prototype design choices (not Nex values; Nex has no iOS/Mica/web-blur
     branch): iOS `ios={{ backdropMaterial: "regular" }}` + positive
     `backdropFilter` with 0.80/0.78 prototype washes; Mica + 0.86; web CSS blur
     fallback + 0.80; the blur radii/saturations. Android system material API
     31+ else opaque; Linux/GTK, GPUI, TUI opaque.
3. **titleBar height**: a height of 0 is **not** representable in nsh 0.10.1 —
   `title_bar_height()` filters non-positive values and `WindowAttributes::sanitize()`
   turns 0 into `None`, so the platform default (28 pt macOS / 32 pt Windows /
   natural bar) is used. For `bottom`, use `frame: "none"` (macOS borderless,
   no standard buttons; Windows frameless, no caption band) or
   `titleBar: { style: "hidden", controls: "app" }` (macOS traffic lights hidden, no captions,
   left/right 0). For `top`/`whole`, reserve a 44 pt band (macOS hidden title bar
   with `controlsOffset`; Windows Acrylic frameless + app-drawn `windowControl`
   with a self-reserved 138 pt; Mica hidden title bar + nsh captions); web
   simulates; iOS uses an app-drawn safe-area + grabber row. The header consumes
   runtime `titleBar().left/right` — never a hard-coded 80/138 for macOS/Mica;
   only the Windows Acrylic frameless path reserves 138 itself.
4. **Q5 decided (Owner declined): `SmallWindow` is a pure layout with slots**
   (`header?` / `children` / `footer`) and **no baked-in OTP/confirm/progress
   presets**; those are Preview demo specimens/patterns only.

## Scope boundary: SmallWindow is the native Dialog (Owner 2026-12-22)

Owner clarification: `SmallWindow` is the native-material compact window the
native Dialog use case means — an independent OS window with real window
controls (traffic lights / system-hit-tested captions; iOS has no native sheet
kind or grabber, so its grabber row is app-drawn) and system material. `sg`'s
`Dialog` / `ConfirmDialog` / `AlertDialog` stay **in-window** modals over
`nsh/base Dialog` (desktop/web transparent layer over the window, iOS system
modal, Android dialog window) and are not turned into a native window.
Native-window dialogs (login, confirm, OTP, AI Live, etc.) are built with
`SmallWindow`; no separate `feat-sg-dialog-native-window` change is planned.

## What changes (implementation follow-up)

- New public layout module `SmallWindow` (`src/sg/small-window.tsx`) exported
  from `src/sg/index.ts`:
  - Variants `top` / `bottom` / `whole`; slots only (`header?`, `children`,
    `footer`) plus `title`/`kindLabel`/`brand`, shared `ShellLabels` subset.
  - Platform material tiers per the decisions above (macOS Liquid Glass / pre-26
    `underWindowBackground`, Windows Acrylic + optional Mica, iOS material,
    opaque fallback for Linux/GTK/GPUI/TUI/`nativeGlass={false}`, web CSS blur).
    iOS/Mica/web fills and blur values are prototype design choices, not Nex
    facts.
  - Native window chrome: macOS `titleBar: { style: "hidden", height: 44,
    controlsOffset }`; Windows frameless Acrylic + `desktop.windowControl`
    views with a self-reserved 138 pt (or Mica hidden title bar + nsh captions,
    `titleBar().right = 138`); `bottom` uses `frame: "none"` or
    `titleBar: { style: "hidden", controls: "app" }` (height 0 is not representable); iOS draws its
    own safe-area + grabber row (no native sheet); web simulated close only.
    macOS/Mica headers consume runtime `titleBar().left/right`.
  - Continuous corners (`...corners`, `concentric(18, 4)`), one motion
    vocabulary, bilingual labels via props.
- Preview entries (variants × platform/light/dark/fallback + AI Live specimen),
  INTEGRATION matrix row, tests, gates (`check-kit-coverage`, etc.), migration
  notes.

## Stage 1 (done, design exploration)

- `原型/小窗-方向A.html` — direction A「材质贴边」, live prototype with
  variant/platform/scene/theme/fallback controls, wallpapers, native control
  simulations, AI Live specimen, readout; standalone from `file://`.
- `design-system/solid-glass.md` — tokens incl. per-platform fills and control
  geometry; `notes.md` + PNGs in `.agents/reports/2026-12-21-small-window-design/`.
- Audit must-fix 0 at 1440/1024/768/390; design-lint 0 violations.
