# Change: pin Submenu keyboard routing headlessly and close a stale recorded limitation

Test/docs-only change on top of `sg-v2.9.2`: re-verify the `sg-v2.3.0` recorded
limitation "`Submenu` arrow roving does not reach headless default-list rows"
on the pinned nsh 0.11.0 runtime (`02c8f4f`), pin the measured keyboard
routing in a live test, and correct the current limitation statement while
keeping the historical `sg-v2.3.0` migration note frozen. Merged via PR #160 and released in `sg-v2.9.3`.

## Why

The `sg-v2.3.0` migration notes (and the archived `fix-sg-overlay-a11y-coverage`
spec) record that `Menu`/`Submenu` rows are not reached by arrow keys in the
kit's default list presentation on headless macOS (pointer selection and
Escape work; the submenu's `expanded` state is exposed on its trigger). That
note predates the nsh 0.11.0 pin (pinned in `sg-v2.3.0`, runtime moving 0.10.1
→ 0.11.0); the kit's `submenuTrigger` (`BaseMenuItem` trigger with
`accessibilityLabel`) is byte-identical since `a376c49` (`6cd3d39f7499`), so
the changed behaviour comes from the runtime's menu keyboard routing rather
than a trigger redesign. Headless probes on nsh 0.11.0 show the base menu now
routes the keys correctly:

- Down moves the roving focus through the fixture menu's rows
  (Rename → Save → Share → wraps to Rename); Enter chooses Rename / toggles
  Save.
- On the submenu trigger, Right and Space open the submenu (`expanded` turns
  true, the child rows appear), Right again keeps it open, Left closes only
  the submenu (the parent menu stays open and `expanded` turns false), Enter
  alone picks the first child (`menu:copy`) because Right leaves focus on it,
  Down then Enter picks the second (`menu:email`), each closing the menu, and
  Escape closes the menu.

The existing `overlay-a11y.test.tsx` Menu test only reaches Save with Down and
never drives the submenu with the keyboard, so the limitation stayed
recorded. This change turns the probe into a live regression test and updates
the documentation.

## What changes

- **`src/sg/kit/overlay-a11y.test.tsx`:** extend (or add beside) the
  `Menu, Submenu and MenuSectionHeading` test with the real keyboard submenu
  path: reopen the menu, Down ×3 to Share (`expanded` false, `role="menuitem"`),
  Right opens (`expanded` true, child rows visible) with focus already on
  `Copy link`, so Enter alone reports `menu:copy` and closes the menu; reopen,
  Down ×3, Right, Down and Enter reports `menu:email` and closes the menu;
  reopen, Down ×3, Space opens the submenu; Left closes only the submenu (menu
  stays open, `expanded` false); Escape closes the menu. Assertions use
  `accessibility(...)` and the fixture's log/state readouts only.
- **Docs:** `INTEGRATION.md` adds the next-release (`sg-v2.9.3`) migration note
  recording the verification (the frozen `sg-v2.3.0` note stays verbatim);
  `AGENTS.md` current-tree wording names the pinned Submenu keyboard path.
- **OpenSpec:** this change's proposal/spec/tasks.

No public API, component, theme token, motion, runtime or version change.

## Limits

- Headless nsh 0.11.0 on `platform: "macos"` (same boundary as the rest of the
  overlay a11y suite); the native macOS host press path is not re-captured.
- The pointer-open/hover path and the sheet presentation on phones are the
  base `Menu`'s own contract, unchanged.
