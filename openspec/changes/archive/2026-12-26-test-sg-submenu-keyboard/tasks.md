# Tasks: test-sg-submenu-keyboard

Merged via PR #160 and released in `sg-v2.9.3` (archived).

Test/docs-only change on top of `sg-v2.9.2` — re-verify the `sg-v2.3.0`
recorded limitation "Submenu arrow roving does not reach headless default-list
rows" on nsh 0.11.0 and pin the measured keyboard routing. No public API,
theme, motion, runtime or version change.

- [x] `src/sg/kit/overlay-a11y.test.tsx`: extend the `Menu, Submenu and
  MenuSectionHeading` test (or add a sibling test) with the keyboard submenu
  path — Down ×3 to Share (`expanded` false), Right opens (`expanded` true,
  child rows shown), Enter picks Copy link (`menu:copy`, menu closes) and
  Right + Down + Enter picks Email (`menu:email`, menu closes), reopen +
  Down ×3 + Space opens, Left closes only the submenu (menu stays open),
  Escape closes the menu.
- [x] Docs: `INTEGRATION.md` next-release migration note (`sg-v2.9.3`, frozen
  `sg-v2.3.0` note stays verbatim); `AGENTS.md` current-tree wording.
- [x] Gates with nsh 0.11.0 (`02c8f4f`): `nsh check`, `nsh test .`, `nsh build`,
  every `scripts/check-*.mjs` (+ `--self-test`), `lint-solid-glass --root .`,
  `gen-icon-data --check`, `check-upstream-pin --local`, `git diff --check`.
- [x] Commit explicit paths with the marker
  (`🤖jixoai/nsh-solid-glass@tube95⌨️`); push `test/sg-submenu-keyboard`.
