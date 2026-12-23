# AI Chat View spec (phase 2 completion + public surface)

## ADDED Requirements

### Requirement: Virtualized transcript over the bounded window

The default transcript SHALL be a virtualized list over the controller's
bounded message window, with rows keyed by message id and only near-viewport
rows mounted.

#### Scenario: Windowed transcript mounts near-viewport rows only

- **GIVEN** an `AIChatView` with a paged controller holding many messages
- **WHEN** the transcript mounts
- **THEN** it renders one `nsh` `List` keyed by message id; rows far from the
  viewport are not mounted; `empty` shows the `Empty` default or the `empty`
  slot when there are no messages

### Requirement: Auto-follow near the bottom and jump-to-latest

The transcript SHALL follow new content only while the reader is near the
bottom and offer a jump-to-latest control once the reader leaves it.

#### Scenario: Reader scrolled away

- **GIVEN** a transcript scrolled away from the end
- **WHEN** the reader presses jump-to-latest
- **THEN** the list scrolls to the end (`ListRef.scrollToEnd`) and the control
  disappears

### Requirement: Scroll anchor by viewable message id

The transcript SHALL report the first viewable message id to
`controller.setAnchor`, returning null at the newest edge.

#### Scenario: Viewable items change

- **GIVEN** the list reports `onViewableItemsChange`
- **WHEN** the viewable set changes
- **THEN** `controller.setAnchor(firstViewableKey)` runs, or `null` when the
  newest message is viewable or nothing is viewable

### Requirement: Older-history loading with a static skeleton

Scrolling near the start and the always-reachable load-earlier control SHALL
call `ensureLoaded("older")`; a static muted skeleton shows while loading.

#### Scenario: Load earlier

- **GIVEN** `hasOlder()` is true
- **WHEN** the reader scrolls near the start or presses load-earlier
- **THEN** `ensureLoaded("older")` runs; `loading() === "older"` shows the
  load-earlier loading state and the static skeleton (no animation loop)

### Requirement: Visible status live region

The status region SHALL announce real changing words (status + message
count) in a polite live region.

#### Scenario: Status transitions

- **GIVEN** idle → streaming → awaiting approval → error transitions
- **WHEN** the status changes
- **THEN** a `role="status"` polite region carries the words from
  `labels.status*` and `labels.messageCount` (e.g. `Ready · 2 messages`,
  `Responding · 2 messages`, `Waiting for approval · 2 messages`,
  `Error · 3 messages`)

### Requirement: Reactive tool steps

Tool parts SHALL use the controlled kit `Tool` so `running → done` updates
the same row in place without remounting.

#### Scenario: Tool finishes

- **GIVEN** a running tool part
- **WHEN** the tool ends with output or error
- **THEN** the same row updates its status word and shows output/patch/error
  without a keyed remount

### Requirement: Host seams

`AIChatView` SHALL expose `renderTranscript`, `renderModelPicker`,
`slots.composer`, approval `details` and model `data` while keeping
controller-owned state and capability gating.

#### Scenario: Host plugs its own list and picker

- **GIVEN** a host `renderTranscript` using `api.renderMessage`
- **WHEN** it renders
- **THEN** it replaces the default list, keeps every configured message
  renderer, and `api.setAnchor`/`api.ensureLoaded` reach the controller
- **AND** `renderModelPicker` receives `models`/`model`/`setModel`/`labels`/
  `capabilities` and switches the controller's model
- **AND** `slots.composer` replaces the default composer while
  `useAIChat()` binds draft/submit/stop and approval `details` reach
  `renderApproval`; `AIChatModel.data` is preserved by reference

### Requirement: Public surface, Preview and gates

The module SHALL be exported from the barrel with a covered Preview entry,
docs, tests and gates.

#### Scenario: Export and coverage

- **WHEN** the change is built
- **THEN** `src/sg/index.ts` exports `AIChatView`, `AIChatProvider`,
  `useAIChat`, `createAIChat`, `DEFAULT_AI_CHAT_LABELS`,
  `resolveAIChatLabels` and the public types; the Preview `ai` entry
  `AIChatView` covers both components; INTEGRATION and tests name every
  covered component; `check-kit-contracts.mjs` pins the List, anchor,
  load-more, skeleton, status, Tool, seams, details/data and barrel; no hex,
  tokens only, `corners()`, `MOTION`/`motion()`, no i18n import in `src/sg`,
  no file assets, Lucide only; neutrality holds.

## MODIFIED Requirements

### Requirement: nsh constraints and gates

The AI Chat View SHALL be a public module (formerly unexported in the stage-1
spike), built on the nsh 0.11.0 virtualized `List`, with the Preview entry,
INTEGRATION recipe, locale copy and gates above.

#### Scenario: nsh 0.11.0 build

- **WHEN** `nsh check`, `nsh test .` and `nsh build` run on nsh `0.11.0`
  (`02c8f4f`)
- **THEN** they pass; the catalog is 134 entries / 273 components / 36
  modules with 576 tests in 61 files and 222 contract self-checks.

## REMOVED Requirements

(none)

## Non-goals

- No tag, PR, archive or phase 3; no attachment thumbnails dependency; no
  invented data-gap parts; no search/multi-thread/edit/regenerate/markdown/
  IME-gating work.
