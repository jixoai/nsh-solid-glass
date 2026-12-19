# consumer-api Specification Delta

## ADDED Requirements

### Requirement: Action tooltips and slots

`Button` and `IconButton` SHALL accept `tooltip?: string`. The hint SHALL use the same glass bubble as `Tooltip`
and attach to the control's own host, adding no layout wrapper. `Button` SHALL accept `leading` and `trailing`
arbitrary nodes and render its slots in this order: `leading`, `icon`, `label`, `children`, `iconRight`, `trailing`.
While `loading`, the spinner SHALL take the `icon` slot only; the other slots SHALL keep rendering, and press
behaviour SHALL stay unchanged.

#### Scenario: Hint without a wrapper

- **WHEN** a button is given `tooltip="Save the project"`
- **THEN** resting the pointer on the button shows the glass hint, the button's layout and press are unchanged,
  and an icon button with `tooltip` behaves the same.

#### Scenario: Arbitrary slots

- **WHEN** a button is given `leading` and `trailing` nodes
- **THEN** the leading node renders before the icon and the trailing node after the trailing icon.

### Requirement: Controlled and uncontrolled fields

`Input` and `Textarea` SHALL make `value` optional, support `defaultValue` for uncontrolled use, and accept
`onFocus`, `onBlur` and `invalid?: boolean`. `invalid` SHALL merge with `error?: string`: either one paints the
destructive edge (at rest and while focused) and sets `accessibilityState.invalid`. Controlled `value` + `onChange`
usage SHALL keep working unchanged.

#### Scenario: Uncontrolled typing and blur

- **WHEN** an uncontrolled input with `defaultValue` is typed into and then blurred
- **THEN** its own value persists, `onFocus`/`onBlur` fire in order, and no controlled-value warning or reset occurs.

#### Scenario: Invalid state

- **WHEN** a field is given `invalid` or `error`
- **THEN** its frame shows the destructive edge at rest and while focused, and screen readers receive an invalid
  state.

### Requirement: Dialog size and height

`Dialog` SHALL accept `size?: "sm" | "md" | "lg"` mapping to 360, 420 and 640 pt (`md` default) and
`maxHeight?: number`. An explicit `width` SHALL win over `size`. When `maxHeight` is set, the body SHALL scroll
inside the panel while the header and footer stay fixed; `popupStyle` SHALL remain an override.
`ConfirmDialog`/`AlertDialog` SHALL accept and pass through the same options, preserving their 400 pt default width
when no `size` is given.

#### Scenario: Capped large dialog

- **WHEN** a `size="lg"` dialog with `maxHeight` renders long content
- **THEN** its panel is about 640 pt wide and no taller than `maxHeight`, and the body scrolls.

### Requirement: Fullscreen sheet

`Sheet` SHALL accept `fullscreen?: boolean`. A fullscreen sheet SHALL fill the window on every side, keep
safe-area insets around its content, retain the grabber/header/close/footer structure and native sheet motion, and
override `width`/side sizing while `side` still selects the slide edge. Controlled and uncontrolled opening SHALL
both work.

#### Scenario: Filling sheet

- **WHEN** a fullscreen sheet opens on a 1280 × 900 window
- **THEN** its panel and body fill the window (minus safe-area padding) and its close control dismisses it.

### Requirement: ScrollArea height semantics

`ScrollArea` SHALL document that `height` fixes the viewport, `maxHeight` caps a content-sized viewport and scrolls
inside it, and with neither it fills its parent's height. The kit's rounded scrollbar thumb SHALL remain.

#### Scenario: Capped and filled scroll areas

- **WHEN** a `maxHeight` scroll area and a no-height scroll area inside a fixed-height parent render ten rows
- **THEN** the last row is clipped before scrolling and visible after scrolling in both cases.

### Requirement: Data-driven toasts

`ToastViewport` SHALL accept `toasts?: readonly ToastItem[]` and `onDismiss?: (id: string) => void`, exporting
`ToastItem` as `{ id, title, description?, tone?, icon?, action?, closeLabel?, onClose? }`. It SHALL render data
toasts oldest first and before `children`, which SHALL remain supported; closing SHALL call `onDismiss(id)` then
`item.onClose()`. No auto-dismiss timer SHALL be introduced because `nsh/base` exposes no toast clock.

#### Scenario: Data toast action and dismissal

- **WHEN** a data toast with an action renders beside a `children` toast and its close control is pressed
- **THEN** the action runs, `onDismiss` and `onClose` receive the toast, and the children toast is unaffected.

### Requirement: Items-driven tabs

`Tabs` SHALL keep `items` + `value` + `onChange` and own no content; `PanelTabs.renderPanel` SHALL remain the
content path. No shadcn-style `TabsList`/`TabsContent` children API SHALL be added, and this decision SHALL be
documented for consumers.

#### Scenario: Documented path

- **WHEN** a consumer reads `INTEGRATION.md` for tab composition
- **THEN** it names `items` and `PanelTabs.renderPanel` as the supported APIs and explains the low-level `Tab` export.
