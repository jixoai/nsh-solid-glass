# Change: pin Submenu keyboard routing headlessly and close a stale recorded limitation

Test/docs-only change on top of `sg-v2.9.2`: re-verify the `sg-v2.3.0` recorded
limitation "`Submenu` arrow roving does not reach headless default-list rows"
on the pinned nsh 0.11.0 runtime (`02c8f4f`), pin the measured keyboard
routing in a live test, and correct the current limitation statement while
keeping the historical `sg-v2.3.0` migration note frozen.

## Why

The `sg-v2.3.0` migration notes (and the archived `fix-sg-overlay-a11y-coverage`
spec) record that `Menu`/`Submenu` rows are not reached by arrow keys in the
kit's default list presentation on headless macOS (pointer selection and
Escape work; the submenu's `expanded` state is exposed on its trigger). That
note predates the nsh 0.11.0 pin and the `Submenu` wrapper's current default
trigger (`BaseMenuItem` trigger with `accessibilityLabel`). Headless probes on
nsh 0.11.0 show the base menu now routes the keys correctly:

- Down moves the roving focus through the fixture menu's rows
  (Rename → Save → Share → wraps to Rename); Enter chooses Rename / toggles
  Save.
- On the submenu trigger, Right and Space open the submenu (`expanded` turns
  true, the child rows appear), Right again keeps it open, Left closes only
  the submenu (the parent menu stays open and `expanded` turns false), Down
  + Enter inside picks the child (`menu:copy`/`menu:email`) and closes the
  menu, and Escape closes the menu.
- Left then Down on the trigger moves back to an earlier row; Enter on the
  trigger after Left+Down+Enter picks Rename (it does not open the submenu).

The existing `overlay-a11y.test.tsx` Menu test only reaches Save with Down and
never drives the submenu with the keyboard, so the limitation stayed
recorded. This change turns the probe into a live regression test and updates
the documentation.

## What changes

- **`src/sg/kit/overlay-a11y.test.tsx`:** extend (or add beside) the
  `Menu, Submenu and MenuSectionHeading` test with the real keyboard submenu
  path: reopen the menu, Down ×3 to Share (`expanded` false, `role="menuitem"`),
  Right opens (`expanded` true, child rows visible), Down to Copy link and
  Enter reports `menu:copy` and closes the menu; reopen, Down ×3, Space opens
  the submenu; Left closes only the submenu (menu stays open, `expanded`
  false); Escape closes the menu. Assertions use `accessibility(...)` and the
  fixture's log/state readouts only.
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
