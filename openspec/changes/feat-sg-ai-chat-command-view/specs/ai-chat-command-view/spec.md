# AI Chat Command View spec

Additive on `sg-v2.6.0`. No existing prop, default, testID, controller
behavior or contract changes. The second View over the same headless
controller.

## ADDED Requirements

### Requirement: Second view on the same controller

`AIChatCommandView` SHALL render a controller owned by the caller
(`controller` prop or a surrounding `AIChatProvider`) or created from `options`
(created once inside the view and released in an `effect` cleanup on unmount),
through the same `AIChatProvider`/`useAIChat` context as `AIChatView`.

#### Scenario: Owned options release on unmount

- **GIVEN** an `AIChatCommandView` with `options` and no `controller`
- **WHEN** it unmounts while a turn runs
- **THEN** the `effect` cleanup calls `controller.release()`, which aborts the
  run and calls `transport.cancel`; a remount starts a fresh empty controller.

#### Scenario: Provider or controller ownership

- **GIVEN** a `controller` prop or an enclosing `AIChatProvider`
- **WHEN** the view unmounts
- **THEN** the view does not release the controller (the caller owns it).

### Requirement: Single-line command row

The view SHALL render one single-line command row at the top using the kit
`InputGroup orientation="inline"` and `InputGroupInput`, bound to
`controller.draft()`/`setDraft`, submitting through `controller.submit()` on
Enter or the Send mark, and swapping Send for Stop while a turn runs
(`streaming` or `awaiting-approval`; Stop calls `controller.stop()`).

#### Scenario: Typing and Enter send

- **GIVEN** an empty command view
- **WHEN** the user types a prompt and presses Enter
- **THEN** the draft is sent, the optimistic user turn and the assistant turn
  render in the result pane, and the status line reports
  `Responding · 2 messages`.

#### Scenario: Stop while streaming

- **GIVEN** a streaming turn
- **WHEN** the user presses Stop
- **THEN** `controller.stop()` aborts the run, the Send mark returns, the
  assistant message shows `Stopped`, and the status line reports `Ready`.

#### Scenario: IME composition gated

- **GIVEN** an active IME composition in the command input
- **WHEN** a programmatic submit or Send press arrives (or in the turn the
  composition ends)
- **THEN** `compositionGate().blocked()` refuses it and nothing reaches the
  controller; after the composition ends, Send works normally.

### Requirement: Bounded latest-exchange result pane

The result pane SHALL show only the latest exchange: `aiChatCommandSlice`
returns at most `COMMAND_RESULT_LIMIT` (4) messages starting at the last `user`
message in the controller window, or the newest message only when no user
message exists. The pane SHALL render rows through the shared
`AIChatMessageRow`/part primitives in compact density so tool, approval,
notice, data and attachment parts match `AIChatView`, and SHALL NOT mount the
virtualized `List` or page history.

#### Scenario: Latest exchange only

- **GIVEN** a controller seeded with two exchanges
- **WHEN** the view renders
- **THEN** only the later user message and its following assistant message
  render in the result pane; the earlier exchange is absent (it remains in the
  controller's retained window). A new send moves the slice to the new turn.

#### Scenario: Empty window

- **GIVEN** a controller with no messages
- **WHEN** the view renders
- **THEN** the kit `Empty` or `slots.empty` shows in the result pane.

### Requirement: Slots and renderer seams

`AIChatCommandView` SHALL accept `slots?: AIChatCommandViewSlots`
(`header?`, `leading?`, `trailing?`, `result?`, `empty?`, `footer?`, `error?`)
and the `AIChatCommandRenderers` renderers (`renderMessage`,
`renderMessagePart`, `renderToolStep`, `renderApproval`, `renderAttachment`,
`renderData` — `Omit<AIChatRenderers, "renderModelPicker">`). Each slot and
renderer is read through a `computed`/accessor so it stays reactive after
mount; the error slot reuses the shared `AIChatErrorSlot` (default banner with
Retry/Dismiss).

#### Scenario: Reactive slots

- **GIVEN** a host that toggles `slots.header`/`footer`/`result`/`empty` after
  mount
- **WHEN** the slot changes
- **THEN** the view follows without a remount; `slots.result` replaces the
  default result pane inside the outer `<prefix>-result` surface.

#### Scenario: Renderer override

- **GIVEN** `renderMessage` or `renderMessagePart`
- **WHEN** the result renders
- **THEN** the host's node replaces that row/part while the rest keep the
  default shared primitives.

### Requirement: Visible status live region and prefixed testIDs

The view SHALL render a visible polite `role="status"` line with real words
from `aiChatStatusText` (no `opacity: 0`, no 1x1 node), and derive its testIDs
from the view prefix (`testID`, default `ai-chat-command`):
`<prefix>-input-row`, `<prefix>-input`, `<prefix>-send`, `<prefix>-stop`,
`<prefix>-error`, `<prefix>-empty`, `<prefix>-result`, `<prefix>-result-pane`,
`<prefix>-result-scroller`, `<prefix>-result-scroll`,
`<prefix>-result-message-<id>`, `<prefix>-status`, plus the shared
`AIChatMessageRow`/part testIDs.

#### Scenario: Default prefix

- **GIVEN** an `AIChatCommandView` with no `testID`
- **WHEN** it renders
- **THEN** its controls and result rows carry the `ai-chat-command` prefix.

### Requirement: Preview entry and contract gate

The Preview SHALL declare `ai` entry `AIChatCommandView` (covers
`["AIChatCommandView"]`, variants default/empty/streaming/tools/approval,
states default/empty/error — `state=empty` and `state=error` honoured, loading/
disabled/hover/focus refused) with a deterministic scripted transport whose
`effect` cleanup clears its deferred task and releases the controller. The
contract gate SHALL pin the view's module/barrel exports, shared controller
contract, composition gate, bounded slice, no-`List` result, reactive slots,
visible status and Preview honesty (rule (m)).
