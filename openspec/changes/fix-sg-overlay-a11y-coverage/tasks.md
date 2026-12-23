# Tasks: fix-sg-overlay-a11y-coverage

- [x] Audit the overlay, collection, form and layout kit families for
  accessibility, keyboard and focus gaps, and the preview state matrix for
  declared-but-ignored or missing faithful states.
- [x] Add `src/sg/kit/overlay-a11y.fixture.tsx` (focus-tracked sections,
  interaction log and live state readout) covering Dialog, ConfirmDialog,
  Sheet, Drawer, Popover, HoverCard, DropdownMenu, ContextMenu, Menu,
  Submenu, MenuSectionHeading, Command, Combobox, Calendar, DatePicker,
  TimeField, EmojiPicker, ColorPicker family, Carousel family, DataTable,
  Tree, Accordion, Collapsible, Tabs, Segmented, Pagination, Tooltip,
  ResizablePanelGroup, AspectRatio, ToastViewport, Alert, Progress/Spinner
  and MenuButton.
- [x] Add `src/sg/kit/overlay-a11y.test.tsx` (16 live tests) walking the real
  Tab order and pressing real keys for roles, names, states, focus return
  and Escape/Enter/Space/arrow semantics.
- [x] Preview honesty: `Command` `loading` and `Combobox` `loading` declared
  and rendered with the real `loading` prop (busy list, hidden empty pane,
  own readout); `Segmented` disabled disables every segment; `Accordion`
  disabled disables every section; en/zh-CN copy; panel tests; gallery
  matrix comment 139 pairs / 54 entries.
- [x] Update README ×12 and AGENTS current-state counts (503 → 521 tests in
  57 files); freeze `sg-v2.2.0` INTEGRATION migration notes untouched.
- [x] Validation: `nsh check`, `nsh test .` (521 tests / 57 files),
  `nsh build`, all repository gates with `--self-test`, `git diff --check`;
  explicit-path commit with identity marker; push branch (PR opened by
  MainAgent).
- [x] Report audit findings and limitations to MainAgent.
