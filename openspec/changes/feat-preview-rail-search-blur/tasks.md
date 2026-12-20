# Tasks: feat-preview-rail-search-blur

- [x] Move search, count and clear into an overlay header inside the wide preview rail; remove the global search row.
- [x] Make the rail `Scroll` span the rail top with content padding for the overlay and bottom ramp; calculate top/bottom ramps from measured overflow and scroll offset via `sidebarRampFor`/`buildRows`/`ProgressiveBlur`.
- [x] Keep search above the component picker in the narrow layout; add short placeholder copy in en/zh-CN.
- [x] Add panel tests for overlay geometry, top/middle/end ramp states and narrow layout; update `src/preview/README.md`.
- [ ] Run `nsh check`, targeted/full tests, build, gates, visual check, independent review, merge and Pages publish.
