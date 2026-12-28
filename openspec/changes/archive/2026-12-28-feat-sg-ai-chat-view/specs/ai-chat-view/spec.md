# AI Chat View spec (stage 1, draft pending implementation)

## Requirement: recommended View architecture (controller + primitives + slot view)
- **WHEN** a consumer wants an out-of-the-box AI chat screen
- **THEN** the layer offers a **headless controller/runtime**
  (`createAIChat(options) => AIChatController`) that owns state, actions,
  transport, capabilities and the UX invariants, separate from rendering and
  from i18n (copy via `labels`, English defaults).
- **WHEN** a consumer customizes the chat UI
- **THEN** `AIChatView` is a default composition of context-reading primitives
  (not a feature-switch matrix): slots (`header`, `empty`, `composerLeading`,
  `composerActions`, `error`, `footer`), render props (`renderMessage`,
  `renderMessagePart`, `renderToolStep`, `renderApproval`, `renderAttachment`,
  `renderData`), and structural props (`layout: "full" | "compact"`, `testID`,
  `style`). Missing slot/renderer = upstream additive PR; examples are live
  Preview specimens/INTEGRATION recipes importing the barrel, never forked
  copies.
- **WHEN** a feature's availability changes
- **THEN** it is driven by controller capabilities (`tools`, `approvals`,
  `attachments`, `models`) and state (streaming → Stop, pending approval →
  Approve/Deny, error → Retry), never by `showX` flags.

## Requirement: controller state and actions
- **WHEN** the controller is created
- **THEN** `options = { transport, initialMessages?, draft?, models?,
  defaultModel?, capabilities?, labels?, now?, events?, maxMessages?,
  maxChars?, maxContextMessages?, pageSize?, maxPartChars?, maxLoadedParts?,
  maxLoadedPartChars?, maxEvents?, coalesce? }`.
- **WHEN** state is read
- **THEN** accessors expose `capabilities`, `labels`, `models`, `model`,
  `status` (`idle | streaming | awaiting-approval | error`), `messages`
  (retained window + active streaming assistant), `draft`, `attachments`,
  `pendingApproval`, `error`, `canSubmit`, `hasOlder`, `hasNewer`, `loading`.
- **WHEN** actions are called
- **THEN** the API is `setDraft`, `submit(text?, attachments?)`, `stop`,
  `retry`, `approveTool(id)`, `denyTool(id)`, `setModel(id)`, `attach`,
  `removeAttachment`, `dismissError`, `ensureLoaded(target)`, `setAnchor(id |
  null)`, `loadPart(ref)`, `cacheStats()`, `recentEvents()`,
  `clearCache({ keep? })`, `release()`.
- **WHEN** `submit` runs
- **THEN** the user message is optimistic (part `text` + `attachment` parts),
  one streaming assistant placeholder starts, `status` is `streaming`,
  `draft`/queue clear, and the transport gets `{ turn, message, context
  (last maxContextMessages), contextCursor, model, attachments }` — never the
  full transcript.
- **WHEN** the run settles
- **THEN** the assistant finalizes to `done` (or `stopped` after `stop`,
  `error` after a failure); an empty assistant placeholder is dropped; a new
  submit is refused while `streaming`/`awaiting-approval`.
- **WHEN** `stop` runs
- **THEN** the active run's `AbortSignal` aborts, `transport.cancel` (if any)
  is called, pending approvals default-deny, and the assistant becomes
  `stopped` (late events/settle ignored).
- **WHEN** a failure occurs
- **THEN** `status` is `error`, `error` records `{ message, code?, retryable,
  turn }`; `retry()` (when retryable) re-runs the same user message with fresh
  context without duplicating it; `dismissError()` clears it; non-retryable
  errors cannot retry.
- **WHEN** `setModel` is called
- **THEN** it succeeds only with `capabilities.models` and a listed id; the
  selected model rides the next request.

## Requirement: transport interface
- **WHEN** the host injects a transport
- **THEN** it provides `send(request, run)` (`run.signal`, `run.emit(event)`,
  `run.requestApproval(call) => Promise<boolean>`), optional `cancel(request)`,
  optional `capabilities`, optional `loadPage(request)`,
  `loadAround(messageId)`, `loadPart(ref)` (`search` is not declared yet).
- **WHEN** events are emitted
- **THEN** the union is `text-delta`, `reasoning-delta`, `tool-start`,
  `tool-end`, `data`, `notice`, `adopt-id { messageId, serverId }`; events
  from a non-current/aborted run are ignored.

## Requirement: parts model
- **WHEN** messages are stored
- **THEN** each message is `{ id, role: "user" | "assistant" | "system",
  parts, status?, createdAt }`; a part is `text | reasoning | tool | approval
  | data | notice | attachment`; tool steps (`running → done | error | denied`)
  and approvals (`pending → approved | denied`) live in order with text.
- **WHEN** a large part is received
- **THEN** text/reasoning/tool input/output/error are capped at `maxPartChars`
  with a `…` marker, `truncated: true` and a lazy `ref` (`loadPart(ref)` LRU);
  attachments are metadata/lazy handles (`assetId`, `uri`, `thumbnailUri`,
  `mimeType`, `sizeBytes`), never inline bytes.

## Requirement: tools and default-deny approvals
- **WHEN** `capabilities.tools` is off
- **THEN** tool events are ignored, no tool/approval state or actions exist,
  and `requestApproval` resolves `false`.
- **WHEN** `capabilities.tools` and `capabilities.approvals` are on
- **THEN** `requestApproval(call)` appends a pending approval part, sets
  `status = awaiting-approval` and blocks submit; `approveTool(id)` resolves
  `true`, `denyTool(id)` resolves `false` and marks the pending tool `denied`;
  resolving twice is a no-op; stop/failure/run-finish default-denies; an
  approval without `tools` is forced off.

## Requirement: attachments and capabilities
- **WHEN** `capabilities.attachments` is on
- **THEN** `attach` queues a unique-id attachment, `removeAttachment` removes,
  attachments alone can submit, they ride the user turn as
  `attachment` parts and `request.attachments`, and the queue clears on send.
- **WHEN** capabilities are resolved
- **THEN** transport claims are overridden by `options.capabilities`;
  `models` defaults to `models.length > 0`; `approvals` requires `tools`.

## Requirement: labels and telemetry
- **WHEN** copy is shown
- **THEN** it comes from `Partial<AIChatLabels>` over `DEFAULT_AI_CHAT_LABELS`
  (English defaults: send/stop/retry/dismiss/jumpToLatest/loadEarlier/empty
  copy/approve/deny/…; `removeAttachment(name)` builder); no i18n import.
- **WHEN** `events` is set
- **THEN** telemetry reports `send`, `stop`, `retry`, `tool`, `approval`,
  `error`, `ttft` (throw-swallowed), and a local ring holds the last
  `maxEvents` (`recentEvents()`).

## Requirement: memory & infinite context
- **WHEN** history is larger than the budget
- **THEN** the controller retains at most `maxMessages` and `maxChars`; pages
  are loaded on demand through `loadPage` (`older`/`newer`, page size
  `pageSize`) or `loadAround`; `hasOlder`/`hasNewer` report edges; eviction
  drops pages farthest from `setAnchor` first (single oversized page trimmed
  from the far side); evicted pages re-fetch from the surviving edge cursor.
- **WHEN** streaming emits many deltas or parts
- **THEN** text/reasoning deltas coalesce through `coalesce.schedule`/`cancel`
  (default 16 ms) with `maxPendingChars` forcing a flush; the streaming
  message lives outside the page store (`streamingChars`) until finalize; all
  part fields (text/reasoning/tool fields, serialized `data` payloads,
  `notice.text`, approval title/description/toolName) are capped at
  `maxPartChars` with `truncated`/`ref`; the streaming message is capped at
  `maxStreamingParts` (default 64) and `maxStreamingChars` (default 32 000,
  floor 120) at every streaming mutation (tool-start, tool-end, delta flush,
  data, notice, approval): the last part and existing pending approvals are
  protected, the longest shrinkable part shrinks field-by-field with
  `truncated`/`ref`, oldest droppable non-approval parts drop next, a pending
  approval that has to drop resolves `false` (default deny), and an approval
  that cannot fit alongside existing pending ones is refused `false` without
  displacing them; the message records `truncated`/`droppedParts`.
- **WHEN** a single page exceeds the budget
- **THEN** it is trimmed from the side farthest from `setAnchor` (anchor null
  = newest), never dropping the anchor; a start trim records `trimmedOlderId`
  while keeping `prevCursor`, an end trim records `trimmedNewerId` while
  keeping `nextCursor`; `ensureLoaded` reloads around the handle and merges
  overlapping items deduped by id.
- **WHEN** `clearCache({ keep })` is called
- **THEN** pages and parts clear, the kept tail is still subject to
  `enforceBudget`, edge cursors/trimmed handles are preserved so
  `hasOlder`/`hasNewer` stay truthful, and a cache epoch is bumped.
- **WHEN** `release()` is called (view unmount)
- **THEN** the active run aborts (and `transport.cancel` runs), the flush timer
  cancels, approvals resolve false, the epoch bumps and `loadingSignal`
  clears so late `loadPage`/`loadAround`/`loadPart` resolutions are ignored and
  `loading()` never stays stuck, concurrent `loadPart` calls
  share one promise without double-counting, and `cacheStats()` is all zeros
  (messages, chars, pages, streamingChars, pendingChars, parts, partChars,
  events). `AIChatView` with `options` creates and owns the controller and
  calls `release()` in an `effect` cleanup (proved by the live unmount test: a
  pending run aborts and `transport.cancel` fires); a passed
  `controller`/`AIChatProvider` is caller-owned.
- **WHEN** `loadPart(ref)` is called
- **THEN** it caches loaded text in an LRU bounded by `maxLoadedParts` and
  `maxLoadedPartChars`; missing loader returns `null`.
- **WHEN** `adopt-id` arrives
- **THEN** the optimistic message id becomes `serverId` idempotently, duplicate
  ids collapse, and the pending request/failed-turn state follows the new id.

- **WHEN** the transcript renders (skeleton today, phase 2 for virtualization)
- **THEN** the skeleton renders the bounded window with a `load earlier`
  affordance when `hasOlder`; phase 2 virtualizes the list (visible + overscan
  rows only), bounds the measurement cache, anchors scroll by message id via
  `setAnchor`, auto-follows only near the bottom, and triggers
  `ensureLoaded("older")` with a skeleton near the top.
- **WHEN** `loadAround` is requested while a turn streams
- **THEN** it is refused so the optimistic user turn and streaming slot stay
  intact; `clearCache` preserves the streaming slot and pending approvals.

## Requirement: accessibility
- **WHEN** the view renders
- **THEN** the surface is a `region` labelled by `labels.transcript`; the error
  banner is `role="alert"` with `accessibilityLiveRegion="polite"`; approvals
  are `role="alert"` through `Confirmation`; a hidden polite status node
  mirrors status/model/count for AT and tests; the composer uses native
  Enter-submit / Shift+Enter newline; focus rings come from the kit; all
  state transitions use `motion()`/`MOTION` (0 ms under reduced motion) and
  no animation is required to convey state; the `error` slot renders the
  consumer's node as-is (bind retry/dismiss via `useAIChat()`).

## Requirement: nsh constraints and gates
- **WHEN** the spike is built
- **THEN** `nsh check`, the headless tests, `nsh build` pass; tokens only via
  `token()`, radii via `corners()`, motion via `motion()`/`MOTION`, no hex, no
  file assets in `src/sg`, no i18n import in the view, neutrality holds; the
  module is not exported from `src/sg/index.ts` (kit coverage stays at the
  released counts) in this change.

## Requirement: non-goals
- **WHEN** the first release is scoped
- **THEN** no hosted persistence/titles/run reports/cost/OTel/analytics, no
  declarative generative DSL or iframe/MCP surface, no multi-thread manager,
  edit/regenerate/branch UX or markdown renderer in phase 1; telemetry is an
  optional sink only; no public export until a follow-up change.

## Requirement: phased plan
- **WHEN** the design is accepted
- **THEN** phase 1 = controller (spiked here); phase 2 = AIChatView +
  primitives + virtualized transcript + Preview specimens + INTEGRATION;
  phase 3 = optional second view/presets to validate the pattern.
