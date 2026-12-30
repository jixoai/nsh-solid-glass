# Back-routing spec (NavPage official mechanism + conditional shell listener)

## ADDED Requirements

### Requirement: shell BackHandler listener registers only while it may take the press

Each shell (`AppShell`, `NativeShell`, `UnifiedShell`) MUST register its
`BackHandler.on("press")` listener in an `effect` that reads its own overlay
state (drawer / overlay sidebar) and `props.onBack`, and MUST return before
registering when neither is available. While the shell's overlay is open the
listener closes it (UnifiedShell also reports `onCollapsedChange(true)`) and
returns `true` without calling `onBack`. When `onBack` is provided and the
overlay is closed the listener returns `props.onBack?.() === true`. When the
overlay is closed and `onBack` is omitted, no listener exists and nsh's default
back (top `NavStack` pop / app exit) applies untouched.

#### Scenario: overlay closed, no onBack
- **WHEN** the shell is mounted with no `onBack` and its drawer/overlay is closed and the host presses back
- **THEN** the shell registers no `BackHandler` listener and the top `NavStack` page pops natively

#### Scenario: overlay open
- **WHEN** the drawer/overlay is open and the host presses back
- **THEN** the shell closes the overlay and consumes the press (the nested `NavStack` does not pop, `onBack` is not called); the listener is unregistered once the overlay closes

#### Scenario: onBack provided
- **WHEN** the host provides `onBack` and the overlay is closed and the host presses back
- **THEN** `onBack` runs at press time; returning `true` handles the press and returning `false` falls through to nsh's default back (pinned nsh 0.11.1)

### Requirement: NavPage follows the official nsh navigation back contract

The kit `NavPage`/`NavStack` MUST pass `popOnBack`, `onBackPress`, `onDismiss`
and `popOnSwipe` through to `nsh/base` (no wrapper override) and its doc
comment MUST state the official contract: `popOnBack` is a reactive boolean prop
(default true), `onBackPress` reports every back press, `onDismiss` fires after
the route is removed, the desktop/web `header` is app-drawn with a back control
calling `pop()`, and iOS/Android draw the system header back button.

#### Scenario: guarded page keeps its route
- **WHEN** a `NavPage` sets `popOnBack={false}` and the host presses back
- **THEN** `onBackPress` fires, the route stays on the stack and no `onDismiss` fires; after `popOnBack` becomes true a back press pops the route and fires `onDismiss`

### Requirement: Preview NavStack specimen demonstrates the official back mechanism

The Preview `NavStack` specimen MUST NOT draw a hand-rolled external "Back"
button; its `NavPage` `header` carries the back control calling `state.pop()`
while a page stands below, and the specimen exposes `popOnBack={!guarded()}`,
`onBackPress` (press count + blocked readout) and `onDismiss` (dismiss count)
with en + zh-CN copy.

#### Scenario: header back and guard
- **WHEN** the specimen is inspected
- **THEN** pressing "Open details" pushes a page, pressing the header back control pops it, a toggled guard makes `app.back()` report a blocked press without popping, and unguarding lets back pop and increments the dismiss readout.
