# Change: overlay and control-family accessibility, keyboard and focus coverage (issue #33 Batch 3, slice 3)

## Why

Issue #33 Batch 3 asks for per-component state-matrix, keyboard, accessibility
and reduced-motion coverage. An audit of the overlay, collection, form and
layout kit families (`overlays.tsx`, `navigation.tsx`, `base.tsx`,
`data.tsx`, `date.tsx`, `pickers.tsx`, `color.tsx`, `carousel.tsx`,
`layout-parts.tsx`, `layout.tsx`, `toolbar.tsx`) and their existing tests
found the interactive/keyboard/focus paths were only partly exercised, and
two declared preview states were look-alikes instead of real states:

- `Dialog`, `ConfirmDialog`, `Sheet`, `Drawer`, `Popover` and `HoverCard`
  had no test for focus landing inside a modal, Tab containment, focus
  returning to the trigger after Escape, or the opened/closed `expanded`
  state on the anchor trigger.
- `Menu`/`Submenu`/`MenuSectionHeading`, `ContextMenu`, `Command`, `Combobox`,
  `Calendar`/`DatePicker`/`TimeField`, `EmojiPicker`, the color family, the
  carousel family, `DataTable`, `Tree`, `Accordion`, `Collapsible`, `Tabs`,
  `Segmented`, `Pagination`, `Tooltip`, `ToastViewport`, `Alert`,
  `Progress`/`Spinner`, `ResizablePanelGroup`, `AspectRatio` and
  `MenuButton` had no direct assertions on their roles, accessible names,
  selected/checked/disabled states or keyboard semantics (arrows skipping
  disabled rows, Home/End, Enter/Space activation, Escape dismissal).
- Preview `Command` declared only `default`/`empty`, `Combobox` only
  `default`/`disabled`/`empty`, while both have a real `loading` prop that
  the preview could render honestly; `Segmented` and `Accordion` declared
  `disabled` but their specimens only dimmed the container (the segments and
  section triggers stayed pressable).

## What changes

- New live fixture `src/sg/kit/overlay-a11y.fixture.tsx` mounting every
  audited family with a per-section focus tracker, interaction log and
  state readout; new test file `src/sg/kit/overlay-a11y.test.tsx` (16 tests)
  walking the real Tab order and pressing real keys.
- The tests cover: Dialog/ConfirmDialog dialog/alertdialog roles, names,
  descriptions, contained Tab and Escape/confirm activation; Sheet/Drawer
  dialog role, trapped Tab, focus return and re-activation; Popover and
  HoverCard trigger `expanded` and focus return; DropdownMenu/ContextMenu
  menu/menuitem roles, checkable state, disabled skip and Escape;
  Menu/Submenu heading header role, menuitemcheckbox and expanded row;
  Command listbox/option roles, busy under loading, highlight arrows around
  a disabled row, Enter choose, Escape clear-then-cancel; Combobox role,
  expanded, value, disabled option skip and Escape; Calendar day
  button/selected/disabled roles, DatePicker combobox role/value/expanded/
  Escape focus return, TimeField segment keys; EmojiPicker listbox/option,
  empty pane, keyboard pick and cancel; color adjustable values, swatch
  selected and keyboard adjust; carousel region/group/button roles,
  selected dots and arrow/Home/End; DataTable grid/row/cell, row selection
  keys; Tree tree/treeitem roles, levels, expand/select keys, disabled tree;
  Accordion/Collapsible/Tabs/Segmented/Pagination roles and keyboard;
  Toast alert role, dismiss button and Escape cancel; Alert alert role;
  Progress/Spinner progressbar roles; Tooltip keyboard-focus hint on the web;
  Resizable web keyboard dividers; AspectRatio label; MenuButton native menu.
- Preview honesty (specimens, manifest and locales only; no production
  `src/sg/**` change): `Command` declares and renders `loading` (busy list,
  hidden empty pane, own readout), `Combobox` declares and renders `loading`
  (open list, busy state, spinner suffix, own readout), `Segmented` disabled
  disables every segment (real disabled tabs, no dim-only look-alike), and
  `Accordion` disabled disables every section trigger (real disabled rows,
  open body stays readable). Panel tests assert the real states; the gallery
  matrix is 139 pairs over 54 entries.
- Docs/counts: README ×12 and AGENTS current-state counts move from 503 to
  521 tests in 57 files; catalog stays 132 entries / 270 components / 35
  modules. Frozen `sg-v2.2.0` migration notes in INTEGRATION are not edited.

## Non-goals

- No public API, component, theme-token or runtime change.
- No new Preview entries, variants or components.
- No version bump or release tag.
- No production `src/sg/**` edit; the audit found no a11y defect that
  required one (the limitations found are recorded in the spec: toolbar
  segments do not exist for Segmented, Submenu's row cannot be reached by
  arrow keys inside the kit's default list presentation, `ConfirmDialog`
  focus lands on the header Close control rather than Cancel, sheet autoFocus
  depends on the runtime's first-control rule, and MenuButton's system menu
  is macOS-only).

## Success criteria

- Every new assertion fails if the keyboard path, role, state or focus
  return regresses.
- `nsh check`, `nsh test .` (521 tests in 57 files), `nsh build` and every
  repository gate plus its `--self-test` are green.
- No production `src/sg/**` file changes; probe artifacts are not committed.
