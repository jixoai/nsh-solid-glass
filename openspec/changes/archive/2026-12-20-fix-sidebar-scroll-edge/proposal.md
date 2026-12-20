# Change: sidebar scroll edge — nav scroll reaches the top and overlays the brand header

## Why

Owner request (2026-12-20): in the left navigation the scrollable area starts below
the top logo/brand row and the progressive edge blur only sits under it. Apple's
current iOS/macOS design language (Liquid Glass / HIG Sidebars, Scroll edge effect,
`safeAreaInset` content-under-chrome guidance) expects scrolling content to run to
the top edge beneath the header/controls, with the header overlaying it and a
progressive scroll-edge effect at the edge; the scroll content uses top padding
(or safe-area inset) so rows rest clear of the overlaid header. This also matches
the existing `sidebarBlur` contract.

## What Changes

- AppShell rail/drawer and NativeShell sidebar/drawer: the nav `Scroll` spans the
  full height from the top of the sidebar panel to the footer; the brand/logo row
  (and sidebar search when present) is painted as an overlay above the scroll.
- Give the scroll content top padding equal to the overlaid header height so the
  first nav row rests below the brand/search at offset 0, while scrolled content
  passes beneath the header and the top `sidebarBlur` ramp.
- Keep the top ramp anchored to the panel's top edge and at least as tall as the overlaid
  brand/search header so scrolled content softens behind it; bottom ramp above the footer; preserving `sidebarBlur` auto/always/off, height,
  mode, reduced-motion, fallback tint, measured overflow and drawer behaviour.
- Keep UnifiedShell's previous sidebar layout (scroll below floating controls/header); do not extend it without a ramp contract.
- Update INTEGRATION/AGENTS/README notes, OpenSpec tasks, tests (scroll top geometry,
  first-row clearance, ramp overlay/anchoring, drawer and collapsed modes).

## Impact

Layout-internal structure and visual behavior of the public sidebars; no public
prop additions, no theme/motion/runtime change. Target patch tag `sg-v1.7.2`.
