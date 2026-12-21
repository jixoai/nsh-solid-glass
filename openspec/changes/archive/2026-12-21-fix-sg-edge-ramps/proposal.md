# Change: edge-hugging, corner-clipped progressive blur ramps (#32/#33 UI polish)

## Why

Owner feedback on the live demo (2026-12-21, Components Preview rail):
- The Progressive Blur ramp does not reach the panel's real edge: it sits inside padded ancestors (e.g. the preview rail `<Panel padding: 8>`) so an 8 pt strip at the top/bottom/sides is neither blurred nor faded. The gradient ramp must hug the visual edge and be unaffected by ancestor padding.
- The ramp is not clipped by the panel's rounded corners: it draws as a square overlay across a rounded panel, so blur/fallback tint leaks into the corner radius area instead of following the corner curve.
- On the Components Preview rail the scrolled row bleeds through/overlaps the overlaid search field (the top ramp is too weak / the search glass is too translucent / stacking is wrong), showing an unblurred row above the search.
- Shells' sidebar/dock/phone ramps and page specimens must follow the same edge/corner rules inside and outside the floating card.

## What Changes

- Make ProgressiveBlur (and its callers) edge-hugging and corner-clipped by design:
  - Introduce a shared helper/API (e.g. a clipped/rounded container or `edgeInset`/`radius`/`clip` props on ProgressiveBlur) so ramps are placed relative to the rounded container edge, not inside ancestor padding. At minimum: remove padding from the clipping container (move padding into inner content), give the container `overflow: "hidden"` and `...corners(r)` (concentric as needed), and position ramps `top:0/left:0/right:0/bottom:0` in that container.
  - Callers to fix: `src/preview/ComponentsPreviewPanel.tsx` rail (Panel padding + rounded clip + top/bottom ramp geometry + search overlay/stacking/blur strength so scrolled rows don't bleed over the search field), `src/sg/layout.tsx` (sidebar/rail + dock ramps inside/outside floating card), `src/sg/native-shell.tsx` (sidebar/drawer/phone ramps), `src/sg/unified-shell.tsx` if applicable, `src/pages/ProgressiveBlur.tsx`, `src/pages/Layout.tsx`, `src/preview/specimens/shell.tsx`, `src/sg/kit/overlays.tsx`/command or any kit surface using ProgressiveBlur.
  - Check nsh clip rules: a rounded overflow-hidden container clips children; a clip over `backdrop-filter`ed children keeps circular shape on web (`nsh-curve-clip`) per AGENTS; accept that and avoid claiming visible superellipse where web falls back.
- Capture before/after web screenshots (1440 rail scrolled, top/bottom, light/dark, Linux fallback) into `.agents/reports/2026-12-21-edge-ramps/` incl. notes; clean up own server/browser.
- Headless tests pinning: ramp boxes share the rounded container's edges (x/y/width/height equal to the clipped container, not inset by padding); corner-clip style (`overflow: hidden` + corners) on the clipping container; preview rail: searched/scrolled state does not show a row overlapping the search field in layout geometry? (a layout/test read where possible; at least assert ramp extents and container clip styles + existing panel scroll tests still pass).
- Update docs/INTEGRATION note if ProgressiveBlur API changes (additive), and `openspec/changes/arch` etc.

## Impact

Demo/preview/public ProgressiveBlur call sites; UI-only. No theme token/motion/runtime change.
