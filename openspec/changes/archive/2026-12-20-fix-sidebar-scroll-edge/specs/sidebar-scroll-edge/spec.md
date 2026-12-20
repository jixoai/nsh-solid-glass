# Sidebar scroll edge spec

## Requirement: full-height nav scroll under the brand header
- **WHEN** AppShell's rail/drawer or NativeShell's sidebar/drawer is rendered on a desktop or in a drawer
- **THEN** the nav `Scroll` viewport starts at the top edge of the sidebar panel (not below the brand row), and the brand/logo row (plus sidebar search when present) is an overlay above the scroll; the scroll content carries top padding of at least the overlay header height so the first nav row rests below it at scroll offset 0.

## Requirement: top scroll-edge ramp anchors to the panel edge
- **WHEN** `sidebarBlur` mounts the top ramp (`auto` while scrolled away from the top, or `always` with content)
- **THEN** the top ramp is anchored at the top of the panel/scroll and its height is at least the overlaid header height (so rows scrolling beneath the brand/search are softened rather than reading as raw text through the logo), while the bottom ramp stays anchored above the footer; auto/always/off, height clamps, paint modes/fallback tint, reduced motion and drawer measurements keep their existing behavior. The overlay header lets wheel/scroll input pass through its non-interactive brand area (header `pointerEvents: box-none`, brand row `none`); paint order keeps the overlay above the top ramp via `zIndex`, while the JSX overlay precedes the Scroll.

## Requirement: no regressions in collapsed/mobile modes
- **WHEN** the rail is collapsed, a drawer opens/closes, or a phone layout omits the sidebar
- **THEN** existing visibility, labels, safe-area and overflow measurements stay intact; no overlay header remains mounted where the sidebar/rail is not shown.
- **WHEN** `UnifiedShell` renders
- **THEN** its sidebar keeps its previous layout: the scroll starts below the floating controls and brand/search header (no regression to controls/logo overlap).
