# Tasks: fix-sidebar-scroll-edge

- [x] AppShell rail/drawer: make nav `Scroll` full-height to the sidebar panel top; overlay brand row + search above it; add scroll content top padding for header clearance.
- [x] NativeShell sidebar/drawer: same full-height scroll + overlay header/search + content top padding; keep collapsed/mobile/drawer behavior.
- [x] Keep `sidebarBlur` top ramp anchored to top edge overlay, bottom ramp above footer; preserve auto/always/off, fallback tint and reduced motion.
- [x] Reverted UnifiedShell sidebar layout to previous (scroll below floating controls/header; no ramp contract); documented scope.
- [x] Add/adjust geometry tests for scroll top, first-item clearance, ramp anchoring, drawer and collapsed states; run `nsh check`, targeted tests, `nsh build` and all gates.
- [x] Independent review BLOCK→fix→MERGE (P0=0, P1=0) at `53f9349`; PR #82 rebase-merged (`a7a3e8e`); archived and tagged `sg-v1.7.2`; release/Pages/consumer notification completed in the release cut.
