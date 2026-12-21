# Tasks: fix-sg-edge-ramps

## Audit findings (every ProgressiveBlur call site)

- `src/preview/ComponentsPreviewPanel.tsx` — padding inset + square clip + header strength:
  the rail's `<Panel padding: 8>` inset both ramps by 8 pt on every side, the Panel never
  clipped (`overflow` unset) so the ramp could draw square over the rounded pane, and the
  top ramp (3 layers / 2 pt over 44 pt) was far too weak for a 36 pt search field; the
  panel's padding also left an 8 pt strip above the field where scrolled rows painted
  crisp over the search. Fixed: padding moved into the scroll content / search overlay,
  Panel is the rounded clip container (`overflow: hidden` + its `panel()` corners), both
  ramps span the rail's outer box, the top ramp is 6 layers / 24 pt over the 52 pt search
  band, and the overlaid field drops its own `backdropFilter` (the renderer composites a
  filtered child into the ramp's backdrop pass, so the field frame came out blurred with
  the rows) and takes a mostly opaque `foreground`/`background` fill so a softened row
  cannot ghost behind the placeholder.
- `src/sg/layout.tsx` — AppShell rail and dock:
  the dock ramp already spans the content column/card (and is clipped by the floating
  card's `overflow: hidden` + 18 pt radius), no change. The rail panel's padding
  12/8 + safe-area left inset the ramps by that strip on both sides. Fixed: padding moved
  into the nav scroll content, the overlaid header and the footer; ramps span the panel's
  true width (including a landscape notch band) and the bottom ramp still ends at the
  footer's top.
- `src/sg/native-shell.tsx` — NativeShell sidebar, drawer and phone:
  same padding-inset shape (8/6 + safe-area); dock/phone ramps were already edge-to-edge
  inside the card/content column. Fixed the sidebar/drawer panel the same way; the phone
  ramp is unchanged (verified by a new extents test).
- `src/sg/unified-shell.tsx` — no ProgressiveBlur call site (nothing to fix).
- `src/pages/Layout.tsx` — header ramp (height 58 over a 44 pt bar) and dock ramp
  (bottom 38 over a 38 pt bar) both already sit in a `panel()` + `corners(R.control)` +
  `overflow: hidden` stage with no padding; spans the stage edge and is clipped. No change.
- `src/pages/ProgressiveBlur.tsx` — the specimen and edge stages are `stage()` (rounded,
  `overflow: hidden`) with ramps at `top/left/right/bottom: 0`; no padding. No change.
- `src/preview/specimens/shell.tsx` — the specimen box is rounded + `overflow: hidden`,
  the ramp is `left/right/bottom: 0`; no padding. No change.
- `src/sg/kit/**` (overlays/command and every other kit surface) — no ProgressiveBlur use.

## Tasks

- [x] Audit every ProgressiveBlur call site for padding-inset / square-clip / stacking / blur strength issues; list findings in this file.
- [x] Implement edge-hugging corner-clipped ramps (shared helper/API if needed) across preview rail, shells (AppShell/NativeShell/UnifiedShell), pages (Layout, ProgressiveBlur) and preview specimens.
- [x] Fix the preview rail scrolled-row bleed over the search field (ramp strength/placement/search glass opacity/stacking) and verify with screenshots.
- [x] Add/extend headless tests pinning ramp extents, corner clipping and existing panel rail behavior.
- [x] Capture before/after web screenshots (1440+420, dark/light, fallback) in `.agents/reports/2026-12-21-edge-ramps/` and clean up server/browser/ports.
- [x] Run `nsh check`, `nsh test .`, all `scripts/check-*.mjs`, `lint-solid-glass --root .`, `nsh build`; commit (explicit git add, marker `🤖jixoai/nsh-solid-glass@tube95⌨️`).
