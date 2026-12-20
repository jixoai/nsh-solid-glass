# Tasks: fix-sg-contrast-followups

- [x] Fix `Link` hover/active states for brand/default/muted tones to clear 4.5:1 in light and dark on background/card/panel.
- [x] Replace class-string brand/primary accents that fail contrast (Forms calendar, Collections pagination/tree, kit date classes, RichEditor checkbox if needed) with accessible recipes (glass-state pane + foreground ink; token focus ring/edge).
- [x] Route Text page semantic samples through `toneInk()`.
- [x] Extend `scripts/check-contrast.mjs`: Link state probes, nav active icon on the selected tile, focus edges, class-string raw brand scan; add `--self-test` red probes for each.
- [x] Add or record File "renamed" demo evidence.
- [x] Run `nsh check`, targeted tests, `nsh test .`, all gates (incl. `check-contrast --self-test`/`--report`), `nsh build`; commit.
