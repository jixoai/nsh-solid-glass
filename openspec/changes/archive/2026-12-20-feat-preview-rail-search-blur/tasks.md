# Tasks: feat-preview-rail-search-blur

- [x] Move search, count and clear into an overlay header inside the wide preview rail; remove the global search row.
- [x] Make the rail `Scroll` span the rail top with content padding for the overlay and bottom ramp; calculate top/bottom ramps from measured overflow and scroll offset via `sidebarRampFor`/`buildRows`/`ProgressiveBlur`.
- [x] Keep search above the component picker in the narrow layout; add short placeholder copy in en/zh-CN.
- [x] Add panel tests for overlay geometry, top/middle/end ramp states and narrow layout; update `src/preview/README.md`.
- [x] Run `nsh check`, full `nsh test .` (315/315), `nsh build`, all gates clean; visual evidence in `.agents/reports/2026-12-20-preview-search/`; independent review BLOCK→fix→MERGE (P0=0/P1=0) at `5c7b035`; PR #85 rebase-merged at `c644a86`; publication by the release flow.
