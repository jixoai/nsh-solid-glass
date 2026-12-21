# Tasks: refactor-shell-unification

- [ ] Inventory duplication across `src/sg/layout.tsx`, `src/sg/native-shell.tsx`, `src/sg/unified-shell.tsx` and extract `src/sg/shell-core.tsx` shared helpers (sidebar scroll measurement/ramp rows, selected pane, brand mark, appearance button, floating canvas wrapper/panels, content scroll + PageStack + ambient light, status area).
- [ ] Unify prop contracts across the shells (contentMode union, status slots, onCollapsedChange, labels, sidebarBlur/floating where supported); mark intentional skin-specific slots; update types and components.
- [ ] Update demo wrappers/pages/preview specimens/tests for renamed props; add parity tests (shared core behavior, status slot, onCollapsedChange, floating canvas).
- [ ] Rewrite INTEGRATION "Which layout" as a decision matrix + prop table + migration notes; update AGENTS.md/README shell descriptions; clarify Preview shell labels/order without breaking `?entry`/`?variant` links.
- [ ] Rebase onto edge-ramps (#32) and scrollbar-gutter PRs once merged; resolve conflicts keeping both sets of behavior.
- [ ] Run `nsh check`, `nsh test .`, all `scripts/check-*.mjs`, `lint-solid-glass --root .`, `nsh build`; commit (explicit git add, marker `🤖jixoai/nsh-solid-glass@tube95⌨️`).
