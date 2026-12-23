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

The transcript SHALL report the lowest-index viewable message id to
`controller.setAnchor`, returning null at the newest edge.

#### Scenario: Viewable items change

- **GIVEN** the list reports `onViewableItemsChange`
- **WHEN** the viewable set changes
- **THEN** `controller.setAnchor(lowestIndexViewableKey)` runs (the minimum
  `index` token, not the first array entry), or `null` when the newest message
  is viewable or nothing is viewable

### Requirement: Older-history loading with a static skeleton

Scrolling near the start and the load-earlier control at the start edge (the
list header scrolls with the content; scroll to the start to reach it) SHALL
call `ensureLoaded("older")`; a static muted skeleton shows while loading.

#### Scenario: Load earlier

- **GIVEN** `hasOlder()` is true
- **WHEN** the reader scrolls near the start or presses load-earlier
- **THEN** `ensureLoaded("older")` runs; `loading() === "older"` shows the
  load-earlier loading state and the static skeleton (no animation loop)

### Requirement: Visible status live region

The status region SHALL be a small visible muted line that announces real
changing words (status + message count) in a polite live region, without
`opacity: 0` or a 1x1 node (Apple platforms can drop such nodes from the
accessibility tree).

#### Scenario: Status transitions

- **GIVEN** idle → streaming → awaiting approval → error transitions
- **WHEN** the status changes
- **THEN** a visible `role="status"` polite line carries the words from
  `labels.status*` and `labels.messageCount` (e.g. `Ready · 2 messages`,
  `Responding · 2 messages`, `Waiting for approval · 2 messages`,
  `Error · 3 messages`; `1 message` singular); the `List` is the single
  `role="region"` transcript landmark, and the error banner keeps its own
  polite live region

### Requirement: Reactive tool steps

Tool parts SHALL use the controlled kit `Tool` so `running → done` updates
the same row in place without remounting.

#### Scenario: Tool finishes

- **GIVEN** a running tool part
- **WHEN** the tool ends with output or error
- **THEN** the same row updates its status word and shows output/patch/error
  without a keyed remount

### Requirement: Recycled list cells and colliding part ids

Rows are keyed by message id and parts by `kind` + `id`; the default part
dispatches on the live `part().kind` so a recycled cell whose part id collides
with another message's part renders the right branch. Message ids are unique
per window (controller-enforced for its own turns; host pages should use
unique message and part ids).

#### Scenario: Colliding part ids across kinds

- **GIVEN** alternating text and tool messages that all share one part id
- **WHEN** the list scrolls and its cells are recycled
- **THEN** text rows render as text bubbles and tool rows as tool steps, never
  the other kind, at the start and at the end of the transcript

### Requirement: First-page auto-load for a paged transport

With `loadPage` and no `initialMessages`, `AIChatView` SHALL load the newest
page once when the window is empty (`AIChatOptions.autoLoadInitialPage`,
default true); an empty server page is the end of history (no loop).

#### Scenario: Paged view without initialMessages

- **GIVEN** `AIChatView` with `options` and a paged transport (no `initialMessages`)
- **WHEN** the view mounts
- **THEN** the first page loads automatically (one `loadPage` request without a
  cursor), rows render, and older loading still works

### Requirement: Reactive slots

`slots.header`, `slots.composer` and `slots.error` SHALL stay reactive after
mount (read through accessors/computed), and row/part testIDs SHALL derive
from the view `testID` prefix (default `ai-chat`).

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
- **THEN** the Preview specimen honours `state=empty` (empty window, no rows)
  and `state=error` (failed turn) with no dead `error` variant, and the
  contract gate proves the empty-state honesty and index export syntax;
  `src/sg/index.ts` exports `AIChatView`, `AIChatProvider`,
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
  modules with 583 tests in 62 files and 248 contract self-checks.

## REMOVED Requirements

(none)

## Non-goals

- No tag, PR, archive or phase 3; no attachment thumbnails dependency; no
  invented data-gap parts; no search/multi-thread/edit/regenerate/markdown/
  IME-gating work.
