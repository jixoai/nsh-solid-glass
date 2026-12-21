# Tasks: feat-sg-small-window

- [x] Design exploration: HTML prototype(s) under `原型/` using the design skill (colourful background, top/bottom/whole glass variants, login + dialog, light/dark, audit clean).
  - Chosen direction: **方向 A「材质贴边」** — one full-window material layer, with `data-variant` `top` (44 pt title glass band) / `bottom` (64 pt action glass band) / `whole` (whole-window vibrancy). Deliverable `原型/小窗-方向A.html`, token file `design-system/solid-glass.md`, evidence in `.agents/reports/2026-12-21-small-window-design/`. Audit must-fix 0 at 1440/1024/768/390; design-lint 0 violations.
- [ ] Owner/design review of directions; pick final direction and variant set.
- [ ] Implementation OpenSpec + native nsh `SmallWindow` layout in `src/sg/**` with tests, Preview entry, INTEGRATION matrix, gates.
- [ ] Run `nsh check`, `nsh test .`, all gates, `nsh build`; release tag; notify consumers.
