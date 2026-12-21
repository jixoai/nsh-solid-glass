# Tasks: feat-sg-small-window

- [x] Design exploration: HTML prototype under `原型/` using the design skill
  (colourful background; top/bottom/whole variants; platform control macOS 26 /
  macOS 15 / Windows 11 / iOS / Web; native control simulation; AI Live
  no-form specimen; light/dark/fallback; audit clean).
  - Chosen direction: **方向 A「材质贴边」** — one full-window material layer,
    `data-variant` `top` (44 pt title glass band) / `bottom` (64 pt action glass
    band, no window buttons) / `whole` (whole-window material, AI Live).
    Deliverables: `原型/小窗-方向A.html`, `design-system/solid-glass.md`,
    evidence in `.agents/reports/2026-12-21-small-window-design/`.
- [x] Owner/design review (2026-12-21): decisions recorded in `proposal.md`
  and `notes.md` — all three variants with scenarios; native controls only in
  top/whole, none in bottom; macOS Nex Liquid Glass / pre-26 `underWindowBackground`;
  Windows 11 Acrylic `backdrop: "popover"` + 0.84 wash (optional Mica path);
  `titleBar` height analysis (0 valid for bottom, 44 pt band for top/whole);
  Q5 decided: pure layout slots, no presets.
- [ ] Implementation OpenSpec + native nsh `SmallWindow` in `src/sg/**`
  (variants top/bottom/whole, platform material tiers, `TitleBar`/`desktop.windowControl`
  chrome, slots, `corners`/`motion`, Preview entries + AI Live demo specimen,
  INTEGRATION matrix row, tests + kit coverage/gates).
- [ ] Run `nsh check`, `nsh test .`, all gates, `nsh build`; release tag;
  notify consumers.
