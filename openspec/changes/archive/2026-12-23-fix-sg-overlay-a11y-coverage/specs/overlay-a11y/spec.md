# Overlay and control-family accessibility, keyboard and focus spec (issue #33 Batch 3, slice 3)

## Requirement: Modal overlays (Dialog, ConfirmDialog, Sheet, Drawer) report their role and contain focus
- **WHEN** `Dialog` is open
  **THEN** it has `role="dialog"`, its accessible label is the title and its
  description is the description; Tab stays inside its stops (body and footer
  actions are reached, the page trigger is not); Escape closes it.
- **WHEN** `ConfirmDialog` or `AlertDialog` is open
  **THEN** it has `role="alertdialog"` named by the title, the cancel and
  confirm actions are `button`s, Escape reports a cancel, and Tab to the
  confirm action then Space reports confirm.
- **WHEN** `Sheet` or `Drawer` is open
  **THEN** the sheet root has `role="dialog"` named by its title, focus lands
  inside its panel (never on the page trigger), Tab cycles through the panel
  stops (body and footer), Escape closes it and returns focus to the trigger,
  and Space on the restored trigger opens it again.
- **WHEN** `Drawer` has no footer
  **THEN** its first control is the header's Close button, so Space right
  after opening dismisses it; reopening and Tab reaches the body action.

## Requirement: Anchored overlays report expanded state and return focus
- **WHEN** `Popover` is open
  **THEN** its trigger reports `expanded`, the content pane exposes its
  `accessibilityLabel`, Tab moves focus into the pane, Space activates the
  focused action, and Escape closes it and returns focus to the trigger.
- **WHEN** `HoverCard` is controlled open
  **THEN** its body is labelled and visible; Escape closes it.
- **WHEN** `DropdownMenu`, `ContextMenu`, `Menu`, `Submenu` or
  `MenuSectionHeading` renders an open menu
  **THEN** the popup has `role="menu"`, rows are `menuitem` (a checked row is
  `menuitemcheckbox` with `checked`), a section heading is a level-3 `header`
  (not a row), a submenu trigger reports `expanded`, arrows and Enter skip
  disabled rows, Escape closes; ContextMenu opens from Enter on the focused
  trigger.
- **WHEN** `MenuButton` is pressed on macOS
  **THEN** its trigger is a `button`, the system menu lists the items with
  disabled state and choosing a row reports through `onSelect`.

## Requirement: Form and selection controls report roles, states and keyboard semantics
- **WHEN** `Command` renders
  **THEN** its list is `role="listbox"` named by `accessibilityLabel` with
  `option` rows (disabled rows `disabled`), loading marks the list `busy` and
  hides the empty pane, arrows move the highlight past the disabled row, Enter
  picks, Escape clears the query first and then reports cancel.
- **WHEN** `Combobox` renders
  **THEN** its input is `role="combobox"` with `expanded` and `value`; a
  disabled combobox reports disabled; arrows skip disabled options and wrap,
  Enter picks and closes, Escape closes without changing the value.
- **WHEN** `Calendar`, `DatePicker` or `TimeField` renders
  **THEN** day cells are `button`s with `selected` and `disabled` states,
  weekday headers are `columnheader`s, the DatePicker trigger is a `combobox`
  reporting `expanded` and its formatted value, Enter opens and Escape closes
  it with focus back on the trigger (Space reopens), and TimeField segments
  step and move with arrow keys.
- **WHEN** `EmojiPicker` renders
  **THEN** its list is `role="listbox"` with `option` cells, a query with no
  match shows the empty copy and no cells, arrows and Enter select, and Escape
  reports cancel.
- **WHEN** `ColorPicker` prints its parts
  **THEN** `ColorArea` and `ColorSlider` are `adjustable` with their values,
  `ColorSwatch` is a `button` with `selected`, `ColorField` keeps its label,
  and an arrow on the focused area changes the colour.
- **WHEN** `ResizablePanelGroup` is in a Tab-stop environment (web)
  **THEN** its divider is `adjustable` named by `handleAccessibilityLabel`
  and responds to Right/Left by moving the panels.

## Requirement: Collections, navigation and feedback report roles, states and keyboard semantics
- **WHEN** `Carousel` renders
  **THEN** it is a `region` named by `accessibilityLabel` with `group` slides
  and `button` controls/pagination items carrying `selected` and `disabled`;
  Right/End/Home move the slide when focus is inside.
- **WHEN** `DataTable` renders
  **THEN** it is a `grid` with `row`, `cell` and `columnheader` nodes, the
  selected row reports `selected`, and Down moves the row selection.
- **WHEN** `Tree` renders
  **THEN** it is a `tree` with `treeitem` rows carrying level, `expanded` and
  `selected`; Down selects, Right expands, End goes to the last visible row, a
  disabled tree marks every row disabled and refuses presses.
- **WHEN** `Accordion`, `Collapsible`, `Tabs`, `Segmented` or `Pagination`
  renders
  **THEN** triggers/cells expose their roles and `expanded`/`selected`/
  `disabled`/`current: "page"` states; Space/Enter toggle disclosures, arrows
  rove tab lists and skip disabled tabs, and Space activates the focused pager
  button.
- **WHEN** `ToastCard`, `Alert`, `Progress`, `Spinner` or `Tooltip` renders
  **THEN** the toast is an `alert` named by title/description with button
  actions and Dismiss, Escape cancels the stack, Alert is an `alert` with a
  `button` action, Progress/Spinner are `progressbar`s named by their labels,
  and keyboard focus on a Tooltip target shows the hint on the web and moves
  it away when focus leaves.
- **WHEN** `AspectRatio` renders with `accessibilityLabel`
  **THEN** the ratio box keeps that label.

## Requirement: Preview state honesty for overlay and form entries
- **WHEN** `Command` declares `loading`
  **THEN** the specimen runs the real `loading` prop: the list reports `busy`,
  the empty pane is hidden, and its own readout replaces the last-command note.
- **WHEN** `Combobox` declares `loading`
  **THEN** the specimen opens the list with `loading`, the list reports `busy`
  and the spinner suffix appears (both the default and credential variants).
- **WHEN** `Segmented` declares `disabled`
  **THEN** every segment is disabled (real disabled tabs, refused presses).
- **WHEN** `Accordion` declares `disabled`
  **THEN** every section trigger is disabled (real disabled rows, open body
  stays readable).
- **WHEN** the catalog matrix is rendered
  **THEN** all 139 declared states over 54 multi-state entries mount in
  `PreviewStates.fixture.tsx`.

## Requirement: Recorded limitations
- `ConfirmDialog`'s first focus stop is the header Close button (not the
  cancel action); the platform's preferred default-deny ordering would
  require a production focus hook.
- `Menu`/`Submenu` rows are not reached by arrow keys in the kit's default
  list presentation on headless macOS; Escape and pointer selection work, and
  the submenu's `expanded` state is exposed on its trigger.
- `Segmented` renders the same `tablist`/`tab` roles as `Tabs` (no dedicated
  segment role exists in the runtime).
- `MenuBar`/`MenuButton` draw and open only on the platforms that own a
  system menu; the native menu is macOS-only in tests.
- `ResizablePanelGroup` handles are Tab stops on Windows/Linux/web; macOS
  follows AppKit and skips split dividers, so the keyboard divider test runs
  on the web platform.
