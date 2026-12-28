# Change: Solid Glass Views — AI Chat View (design proposal, stage 1)

> Archived 2026-12-28: stage-1 deliverables shipped; the public surface landed
> in `feat-sg-ai-chat-view-public` (sg-v2.4.0), attachment thumbnails in
> `feat-sg-ai-chat-attachment-thumbnails` (sg-v2.4.1) and the second view in
> `feat-sg-ai-chat-command-view` (sg-v2.6.0). Optional follow-ups stay listed
> in `tasks.md` waiting for a consumer ask.

Design proposal (stage 1, not a final API) for the first **View** in the Solid
Glass layer: an out-of-the-box `AI-Chat-View` built as a recommended
architecture of **headless controller/runtime + context-reading primitives +
slot view with defaults**, rather than a monolithic `View` with a matrix of
options or a slot-only layout with no UX. The proposal records the Owner
direction, the frontier-library research that informed it, the decision
matrix, the chosen hybrid, its bounded-memory / infinite-context invariants,
the spike evidence, open questions and the phased plan.

No public surface changes in this change: the spike lives in
`src/sg/views/ai-chat/` and is intentionally **not** exported from
`src/sg/index.ts`, has no Preview entry and no INTEGRATION catalog change, so
the kit-coverage gate stays at the released inventory (270 components / 35
modules). A follow-up change promotes the public surface through the usual
OpenSpec change, independent review and tag.

## Why

The layer has shells (`AppShell`, `NativeShell`, `UnifiedShell`,
`SmallWindow`) and 270 components, but a consumer still has to assemble an AI
chat screen from scratch every time: wire streaming, stop, retry, tool steps,
approvals, attachments, models, scrolling and the empty/error states to kit
parts. Copying an example loses upgrade continuity (components are closed;
examples drift) and a `showX` feature matrix becomes rigid and hard to
customize. Owner wants a **View** — complete out-of-the-box screens starting
with AI Chat — and a recommended architecture for how View and Service
compose.

## Expert framing

Three shapes were on the table:

| Shape | What it gives | Failure mode |
| --- | --- | --- |
| Example code copied into the consumer | Full UI and some UX | Drifts; every bug/upgrade must be ported by hand; no shared state contract |
| Slot view only (`AI-Chat-SlotView`) | Ready layout, looks right | "Only solves UI, not UX": the consumer still re-implements streaming, stop, retry, approvals, attachments; slots can silently lose bindings |
| View + Service with a pile of `showX` options | One place for UX + UI | Rigid option matrix, hard to customize; behavior and layout entangled in one component |

### Frontier-library findings (research, 2026-12)

- **assistant-ui** is the closest match to "UX in service + customizable view":
  a **runtime** (one per chat: state + `send`/`edit`/`regenerate`/`cancel`,
  pluggable store adapters such as `useExternalStoreRuntime`) exposed through
  `AssistantRuntimeProvider` context; **Primitives** (viewport, composer
  input/send/cancel/attachments, message, action bar, chain-of-thought, `If`)
  are unstyled, accessible components that read the runtime from context and
  own state wiring, keyboard, auto-scroll, streaming and tool calls;
  **Elements** are styled compositions built from primitives, distributed by
  copy-in so behaviour updates through the package while markup/styles stay
  with the app. Its paid tier (Assistant Cloud) is hosted persistence/titles,
  run reports (status, duration, TTFT, steps, tool calls, tokens, model,
  cost), OpenTelemetry spans joined by trace id and engagement events — a
  runtime-adjacent telemetry product, **not** UI switches.
- **Vercel AI SDK `UIMessage`** is a **parts array** (discriminated union:
  text, reasoning, tool-*, data-*; custom types via generics): tools are
  components through a `toolName → component` registry; a tool part evolves
  call → result; generative UI maps tool results to components.
- **CopilotKit** connects three layers over the AG-UI event protocol (frontend
  SDK, prebuilt chat/sidebar/popup, headless APIs, server runtime handler,
  AG-UI agents) with two-way shared state and generative-UI patterns
  (components-as-tools, tool-call rendering, state rendering, reasoning,
  declarative A2UI schemas, MCP Apps). Its paid Intelligence tier is again
  stream relay, user memory and analytics, not UI switches.
- **OpenAI ChatKit**: server owns history; one `respond(thread, item, ctx)`
  entry for user messages and client tool outputs; JSON widgets served by the
  backend; actions trigger server streams without typing. Lesson: the
  controller's submit channel should accept typed events (user text, tool
  result, action) and support server-driven turns.
- **Thesys/OpenUI Lang, Tambo/A2UI**: declarative streaming-first component
  DSLs. Relevant only as a future optional "generative" part registry, not a
  baseline dependency.

## Chosen hybrid (recommended architecture)

**Headless controller/runtime + primitives that read it from context + a
default `AIChatView` composition, customizable by slots and render props.**

1. **Controller (runtime)** — `createAIChat(options)` returns an
   `AIChatController` (nsh signals + actions + transport + capabilities), with
   no rendering and no i18n import. It owns the UX invariants every chat
   repeats. State: `messages` (parts array, paged/bounded), `status`
   (`idle`/`streaming`/`awaiting-approval`/`error`), `draft`, `attachments`,
   `pendingApproval`, `model`, `error`, `hasOlder`/`hasNewer`/`loading`.
   Actions: `setDraft`, `submit`, `stop`, `retry`, `approveTool`/`denyTool`,
   `setModel`, `attach`/`removeAttachment`, `dismissError`, `ensureLoaded`,
   `setAnchor`, `loadPart`, `cacheStats`, `recentEvents`, `clearCache`,
   `release`.
2. **Transport** — injected by the host:
   `send(request, run) => Promise<void>` where `run` carries
   `signal: AbortSignal`, `emit(event)`, and
   `requestApproval(call) => Promise<boolean>`. Optional `cancel(request)`,
   `loadPage(request)`, `loadAround(messageId)`, `loadPart(ref)`, and
   `capabilities`. This is a streaming-event plus
   bidirectional-approval shape (not an async iterator), so tool approval and
   abort live in one call.
3. **Capabilities instead of `showX`** — `{ tools, approvals, attachments,
   models }` declared by the transport and/or options (`options` override
   transport). `models` is inferred when a model list is given; `approvals` is
   forced off unless `tools` is on; no capability means no state, no action
   and no rendered control.
4. **Primitives** — small context-reading building blocks
   (`AIChatProvider`/`useAIChat`, `AIChatMessageRow`, `AIChatMessagePartView`,
   `AIChatComposerSlot`, `AIChatErrorSlot`, `AIChatApprovalSlot` default) so
   the UX wiring lives in one place and a slot swap keeps the binding to the
   controller. They compose existing kit AI Elements as defaults (`Composer`,
   `MessageScroller`/`Message`/`Bubble`, `Reasoning`, `StepGroup`/`Tool`,
   `Confirmation`, `Attachment*`, `ModelSelector`, `Empty`, `Alert`).
5. **`AIChatView`** — a default composition of those primitives, never a
   feature-switch blob. Customization surface:
   - slots: `header`, `empty`, `composerLeading`, `composerActions`,
     `error`, `footer`;
   - render props: `renderMessage`, `renderMessagePart(part, message)`,
     `renderToolStep`, `renderApproval`, `renderAttachment`, `renderData`;
   - structural: `layout: "full" | "compact"`, `testID`, `style`.
   Feature visibility follows controller capabilities/state (streaming →
   Stop, pending approval → Approve/Deny, error → Retry) — never a flag.
6. **Examples as live Preview specimens / INTEGRATION recipes importing the
   barrel**, never forked source copies; a missing slot/renderer is an
   upstream additive PR, not a supported fork path.
7. **Framework-light** — the "View" pattern is a convention (optional
   controller + slot layout with defaults), no extra abstraction layer. A
   second view later validates the pattern before generalising.

### Changes from the initial sketch (and why)

- Transport is `send(request, run)` with `emit`/`requestApproval`/`signal`
  instead of an async iterator: approvals are a mid-stream back-and-forth and
  stop is an `AbortSignal`; an iterator cannot ask the view a question.
- `AIChatRequest` no longer carries the full transcript. It carries
  `message` (the new user turn), `context` (last `maxContextMessages`),
  `contextCursor` (older-history handle), `model`, `attachments`.
- Messages are a **parts array** (text, reasoning, tool, approval, data,
  notice, attachment) after AI SDK's `UIMessage`, so tool steps/approvals/data
  stay in order with text and custom rendering dispatches on `part.kind`.
- `Caps.approvals` requires `Caps.tools`; passing `capabilities: { tools: true }`
  with a transport that also declares `approvals: true` is the only way to get
  approvals.
- The spike's initial unbounded array was replaced by the bounded paged model
  below (Owner's infinite-context constraint).
- The controller keeps the streaming assistant in `streamingSignal` separate
  from the page store until finalize; finalized messages become cache-eligible.
  `AIChatView` reads the combined `messages()` accessor (retained window plus
  the streaming slot), and its composer binds the streaming state to Stop.

## Memory & infinite context (hard design constraint)

Owner constraint: assume the Chat View can have **infinite context** — nothing
may grow the heap without bound; everything loads on demand and has a cache
ceiling with explicit release. The invariants are:

- **Paged history, not an unbounded array.** `AIChatMessagePage { items,
  nextCursor?, prevCursor? }`, loaded through `transport.loadPage({ cursor,
  direction: "older" | "newer", limit })` and `loadAround(messageId)` for
  jumps and trimmed-edge reloads. The controller keeps a bounded window
  (`maxMessages`, default 200; `maxChars`, default 200 000, measured by
  `messageChars`) and exposes `hasOlder`/`hasNewer`/`loading` and
  `ensureLoaded("older" | "newer" | { aroundId })`. (`transport.search` is
  intentionally not declared yet — search needs its own bounded-results
  action; see open questions.)
- **Eviction + re-fetch.** Pages farthest from the viewport anchor
  (`setAnchor(messageId)`) are dropped from memory first. A single oversized
  page is trimmed from the side farthest from the anchor: the anchor itself
  is never dropped (anchor null or absent = newest, so newer messages stay
  longer and ties drop the newer side). Dropped items stay reachable without a
  gap — a start trim records `trimmedOlderId` (the dropped message adjacent
  to the kept start) while keeping the original `prevCursor`, and an end trim
  records `trimmedNewerId` (the first dropped newer message) while keeping
  `nextCursor`; `ensureLoaded("older" | "newer")` reloads around that handle
  and merges overlapping items into the edge page, deduped by id. Eviction
  keeps the anchor page and never mutates the caller's page array.
- **Streaming is separate and bounded.** The active assistant message lives in
  `streamingSignal` until finalize, then joins the window and becomes
  cache-eligible. Deltas are coalesced through an injectable scheduler
  (default `setTimeout(flush, 16)`), with `maxPendingChars` (default 8192)
  forcing an immediate flush, so token-per-event never means array-entry-per-
  token. Every streaming growth is capped: text/reasoning/tool input/output/
  error/patch, `data` payload serialization (over `streamPartCap` the payload
  is dropped and held as a lazy `ref` with `truncated: true`), `notice.text`,
  approval `title`/`description`/`toolName`, tool `label`/`toolName` — all at
  `streamPartCap = min(maxPartChars, maxStreamingChars)` with a `…` marker,
  `truncated` and lazy `ref` handles (`loadPart(ref)` caches in a bounded LRU:
  `maxLoadedParts` default 32, `maxLoadedPartChars` default 64 000).
  **Hard ceiling:** the invariant `messageChars(streaming) <=
  maxStreamingChars` (default 32 000, floor 120) and `parts.length <=
  maxStreamingParts` (default 64) holds at every streaming mutation —
  tool-start, tool-end, delta flush, data, notice and approval — because
  `enforceStreamingCap` runs on all of them: it drops the oldest droppable
  non-approval part (never the last part), shrinks the longest shrinkable part
  field-by-field (marking `truncated` + `ref`) when still over, and only then
  drops more parts (a dropped pending approval resolves `false`, default deny).
  `requestApproval` projects the cap without side effects and refuses (`false`)
  when the new approval cannot fit alongside every existing pending approval
  (a pending approval is never displaced and never left dangling). The message
  records `truncated` / `droppedParts`. Attachments carry `assetId`/`uri`/
  `thumbnailUri`/`sizeBytes`/`status` metadata, never inline bytes; the queue
  is capped (`maxAttachments`, default 16) and the user turn's text is capped
  at `maxPartChars` with a lazy `ref`. `AIChatMessage` parts are a closed
  union.
- **Late loads and stuck loading.** `clearCache` bumps the cache epoch and
  clears `loadingSignal`, so an in-flight `loadPage`/`loadAround`/`loadPart`
  resolving later is ignored and `loading()` never stays stuck behind a stale
  epoch (a subsequent `ensureLoaded` works); `loadPart` shares one in-flight
  promise per ref.
- **Bounded rings and caches.** Telemetry events (optional sink + local ring)
  are capped by `maxEvents` (default 50). `cacheStats()` reports messages,
  chars, pages, streaming chars, pending chars, loaded parts/chars and event
  count. `clearCache({ keep })` drops pages and parts (keeping the newest
  `keep` messages subject to the budget via `enforceBudget`, preserving the
  older/newer edge cursors or trimmed handles so history stays reachable);
  `release()` aborts the active run, cancels the flush timer, clears approval
  resolvers, the event ring, pages, parts and errors. Both bump a cache
  generation epoch, so in-flight `loadPage`/`loadAround`/`loadPart`
  resolutions that land afterwards are ignored instead of repopulating caches;
  concurrent `loadPart` calls for one ref share one promise and never
  double-count. **Ownership:** `AIChatView` with `options` creates and owns a
  controller and calls `release()` in an `effect` cleanup; a `controller`
  prop or `AIChatProvider` is caller-owned — the caller calls `release()`
  when it unmounts.
- **Optimistic ids reconcile.** `adopt-id` renames an optimistic message id to
  the server's id (idempotent, deduped by id) and updates the pending request
  and failed-turn retry state, so retry does not duplicate the user turn.
- **View layer.** Only a minimal unexported skeleton exists in this spike
  (`AIChatView` + context-reading primitives + a `load earlier` affordance
  when `hasOlder`); it reads the bounded `messages()` window and does **not**
  virtualize yet. Phase 2 (specified): the transcript list is virtualized /
  windowed (only visible + overscan rows mounted), the measurement cache is
  bounded, scroll anchoring is by message id via `setAnchor`, auto-follow
  only when near the bottom, scroll near the top calls
  `ensureLoaded("older")` with a skeleton/placeholder, jump-to-bottom /
  jump-to-message use cursors, and "load earlier messages" is always
  reachable.
- **Cursor semantics when the transport is stateless.** Cursors are opaque
  strings owned by the transport; the controller only echoes them. A
  stateless/offset transport (the spike's fake) may tie them to offsets; a
  real server should use stable message-id or timestamp+id cursors so
  re-fetch is stable. Open question: whether `loadPage` lives on
  `AIChatTransport` (chosen for the spike) or a separate `history` adapter
  composed into the controller — recommendation: keep one `transport` in the
  public API, with an optional convenience `history` adapter that returns
  `{ loadPage, loadAround }` and is spread into the transport.
- **Data parts.** `data` payloads are counted in `messageChars`; hosts should
  keep payloads by reference/asset and pass large blobs through `ref` +
  `loadPart`.

## Accessibility

- Transcript viewport: `role="region"`, `accessibilityLabel` from
  `labels.transcript`; message avatar has an accessible name.
- Live regions: the error banner carries `accessibilityLiveRegion="polite"`
  (role `alert` from `Alert`); the streaming indicator and stopped marker are
  visible labels; the approval card is `role="alert"` through `Confirmation`.
  The skeleton keeps a visually hidden (1×1, `opacity: 0`)
  `accessibilityLiveRegion="polite"` status node for status transitions and
  headless assertions; phase 2 turns its content into a proper status line
  (visible or off-screen text is announced; a hidden node with no text
  changes is not).
- Keyboard: the kit `Composer` textarea uses native `submitBehavior="submit"`
  (Enter sends, Shift+Enter breaks a line); Escape denies an open/floating
  surface it belongs to (the approval is a button pair inside the transcript,
  not a modal, so Escape has no global force); focus rings come from the kit.
  Tab order: transcript → error actions → composer leading → input → send/stop
  → model → composer actions.
- Reduced motion: every state transition uses `motion()`/`MOTION` which collapse
  to 0 ms under `reduceMotion()`; streaming uses no animation loop, so reduced
  motion needs no special path; a future view must not rely on animation to
  convey streaming/approval state (labels do).
- Labels: all copy comes from `labels: Partial<AIChatLabels>` with English
  defaults (`DEFAULT_AI_CHAT_LABELS`), prop-driven; no i18n import in
  `src/sg`. The consumer passes its translated strings (the Preview page will
  pass `t()`).

## nsh constraints

- nsh 0.10.1 signals/computed drive state; components run once, so everything
  that changes is read through accessors/getters; `context` provides the
  controller to primitives (`AIChatContext.Provider`).
- No timers/rAF beyond the coalescing scheduler and the active run's abort;
  both are injectable and cancellable (`release()`), keeping headless tests
  deterministic.
- Tests: pure controller tests (`controller.test.ts`, fake transport, injected
  `now` and manual coalescing scheduler) + live headless view tests
  (`view.test.tsx` over `view.fixture.tsx`) run with `nsh test`.
- Tokens only via `token()`; radii via `corners()`; motion via
  `motion()`/`MOTION`; no hex; no file assets in `src/sg`; no i18n import in
  the kit/view; neutrality (no prior-product/private-kit names; examples use
  "consumer app" and reserved `.test` hosts).

## Non-goals (this change and the first release)

- No public barrel export, Preview entry, INTEGRATION catalog row, version bump
  or tag in this change (stage 1 design + unexported spike).
- No hosted persistence/threads, model-generated titles, cost/run reports,
  OpenTelemetry export or analytics — those are host/paid-tier concerns
  (assistant-ui Cloud, CopilotKit Intelligence), exposed at most through the
  optional telemetry `events` sink and never UI gating.
- No generative declarative DSL (OpenUI/Tambo/A2UI) or MCP Apps/iframe surface;
  only the `data` part + `renderData` registry hook as a future seam.
- No multi-thread/multi-conversation manager, edit/regenerate/branch UX,
  markdown renderer, syntax highlighting, voice/HUD integration or mobile
  drift in phase 1; these can be renderers/parts later.
- No second view in this change (planned to validate the pattern).

## Phased plan

- **Phase 1 — controller (spiked here):** `src/sg/views/ai-chat/controller.ts`
  with state/actions/transport/capabilities/labels/telemetry/bounded memory;
  pure tests.
- **Phase 2 — `AIChatView` + primitives + Preview specimens:** context/
  primitives in `src/sg/views/ai-chat/view.tsx` (spiked skeleton), virtualized
  transcript, slot/render-prop matrix, accessibility/live-region polish,
  Preview entries (`AI Chat` / `AI Chat View`) and INTEGRATION recipes; public
  barrel export decided in a follow-up OpenSpec change.
- **Phase 3 — optional second view / presets:** e.g. a compact chat or
  command-style view built on the same controller to validate the convention;
  presets (e.g. "minimal chat") are option bundles over the same primitives,
  not new component forks.

## Verification and gates

- `nsh check`, `nsh test ./src/sg/views/ai-chat/controller.test.ts`,
  `nsh test ./src/sg/views/ai-chat/view.test.tsx`, full `nsh test .`,
  `nsh build`.
- All repository gates + `--self-test`: neutrality, corners, icon, motion,
  i18n, kit coverage (must stay at the released counts since the view is
  unexported), AI parity, contrast, version, kit contracts, scroll gutter,
  consumer lint, upstream pin (local).
- `git diff --check`.
- Spike tests prove: send → stream → finalize; stop/abort; error + retry; tool
  step + default-deny approval; attachments queue; model switch; capability
  gating; labels override; determinism; and the bounded-memory invariants:
  paging/eviction budget over a 10 000-message history, re-fetch of evicted
  pages, char-budget bound, delta coalescing + part truncation, lazy part LRU,
  `loadAround` dedupe, optimistic id reconciliation, `release()`/`clearCache`
  bringing `cacheStats()` to zero, plus review follow-ups: streaming part/char
  ceiling under data/notice/tool/approval floods, terminal `release`/
  `clearCache` ignoring late loads, concurrent `loadPart` dedupe, budgeted
  `clearCache({ keep })` with reachable edges, and an oversized single page
  keeping the anchor/newest with a gap-free reload of the dropped side.
- Test inventory: 39 spike tests (35 controller + 4 view) in 2 new test files
  (`controller.test.ts`, `view.test.tsx`) on top of the `sg-v2.3.1` base's
  525 tests / 58 files → `nsh test .` runs 564 tests; README ×12, AGENTS.md
  and INTEGRATION.md current-state counts are bumped to 564 / 60, while the
  `sg-v2.3.1` migration note keeps its tag-time 525 / 58. The module stays
  unexported from the barrel, so the catalog (133 entries / 271 components /
  35 modules) and kit-coverage counts are unchanged until the follow-up public
  export change.

## Open design questions / trade-offs

1. **Transport vs separate history adapter** for `loadPage`/`loadAround`/
   `loadPart`: one transport (spike) is simple; a separate `history`
   adapter is cleaner for stateless hosts. Recommendation: one transport plus
   an optional adapter helper.
2. **Cursor semantics**: opaque strings owned by the transport; offset cursors
   work for fixtures but a real server needs stable cursors. Define the
   contract ("cursor is opaque; the page for a cursor is stable") in the
   public spec.
3. **Approval model**: `requestApproval(call)` returns a `Promise<boolean>`
   (default deny). Alternative: approval as an event the client answers via
   an action (`approveTool(id)`), which decouples server-driven turns. The
   spike uses the promise for transport ergonomics while the UI binds
   `approveTool`/`denyTool`; a server-driven transport can emit an approval
   event instead — consider a second event form.
4. **Capability inference**: transport claims + options override + model-list
   inference (spike). Whether `approvals` without `tools` should be refused
   silently or asserted is a policy choice (currently refused).
5. **Custom message parts**: `renderMessagePart` + per-kind renderers; a
   future `dataType → renderer` registry could mirror AI SDK's tool registry.
   Closed union vs extension point is the main API risk.
6. **Search**: `transport.search` is not declared in the spike (no dead
   claim); a search action returning bounded results + a "jump to message"
   flow is a phase-2/3 design item.
7. **Paging while streaming**: `ensureLoaded({ aroundId })` (which replaces
   the window) is refused during an active turn so the optimistic user turn
   and streaming slot are never lost; `ensureLoaded("older" | "newer")` and
   `clearCache` preserve the streaming slot and pending approvals (only pages
   and parts are cleared). Phase 2 may additionally keep an optimistic overlay
   during `loadAround`.
8. **IME / CJK composition — resolved (2026-12-24):** measured on nsh
   0.11.0 (`02c8f4f`) headless. `app.compose` fires
   `onCompositionChange({ composing: true, text })` without changing the value;
   a keyboard Enter during composition commits the marked text natively and
   does not submit; `app.submit` (the return key's `submitBehavior` path) ends
   the composition synchronously and then fires `onSubmit` with the pre-commit
   value; a send-button press leaves the composition open and fires
   `onSubmit`. nsh therefore suppresses Enter-to-send natively but not the
   programmatic submit or send button. `src/sg/kit/composition.ts`'s
   `compositionGate()` now gates both `Composer` and `PromptInput` (and the
   `AIChatView` default composer through `Composer`) while composing or in the
   turn the composition ends; additive `onCompositionChange` props report the
   boolean. See `openspec/changes/fix-sg-composer-ime-composition/` and
   `src/sg/kit/composer-ime.test.tsx` / `src/sg/views/ai-chat/ime.test.tsx`.
   Limitation: a real-host IME confirm (macOS Pinyin / Windows IME) remains
   unverified on a physical host; the evidence is the nsh 0.11.0 headless
   engine plus its `onCompositionChange` contract.
9. **StepGroup single-step reactivity**: the kit `StepGroup` captures
   `defaultOpen` and its single-step branch once in the skeleton's part
   renderer; a run's `running → done` update is not fully reactive there.
   Phase 2 should use the kit `Tool` (controlled `open`) or a keyed
   re-mount for the evolving tool row.
10. **`AIChatErrorSlot` `error` slot contract**: an `error` slot is rendered
    as-is (not wrapped or bound); a consumer replacing it binds retry/dismiss
    through `useAIChat()`. Documented in the slot doc comment.
6. **Naming/location**: `src/sg/views/ai-chat/` (`controller.ts`, `view.tsx`,
   tests) with `AIChatView`, `createAIChat`, `AIChatController`. Barrel export
   names TBD (`AIChatView`, `createAIChat` + types vs a `views` subpath —
   note the kit-coverage gate requires every barrel export in the Preview
   catalog, INTEGRATION and a test).
11. **Virtualization in nsh**: nsh 0.10.1 `Scroll` has no windowing primitive;
   phase 2 must decide between a manual windowed list (measure/overscan) or
   relying on `Each` with a bounded window and `ensureLoaded`; the spike's
   `AIChatView` currently relies on the bounded controller window and does
   not virtualize yet.
12. **`AIChatRequest.context` shape**: sending recent messages inline is easy
   but repeats tokens; a host that stores history server-side can ignore
   `context` and use `contextCursor` only.
13. **Stream coalescing default** (16 ms timer) assumes nsh's `setTimeout`
   follows the app clock; tests inject a manual scheduler; confirm the
   runtime/frame cadence in phase 2.

## First consumer alignment (consumer issue #604 in the host repo, 2026-12-23)

Owner pointed the first consumer app at this design (the consumer's chat-view
AI-Elements adoption issue and its OpenSpec change in the host repo; the
consumer app keeps its own issue numbers). Alignment posted on sg#139 and the
consumer issue; the design absorbs:

1. **Windowed/virtualized transcript is a hard requirement, and the host may
   supply its own list.** The consumer's ChatView keeps a virtualized `List`
   because `MessageScrollerViewport` mounts every child (no recycling, no
   `maintainVisibleContentPosition`, no per-session restore, no Home/End/
   PageUp/PageDown). `AIChatView` must own virtualization (visible + overscan
   rows, bounded measurement cache, anchor by message id, `ensureLoaded("older")`,
   scroll intent/restore) and expose a `scroller`/`renderTranscript` override so
   a host can plug its own virtualized list while keeping the controller.
2. **Approval seam:** host renderers need server-deadline countdown, pause/
   resume self-heal, sensitive mask/reveal, multi-question independent locking
   with remaining count, skip/recommended/descriptions/readonly/conflict/
   timeout/cancelled/answered receipts. The controller exposes approval state +
   `approveTool`/`denyTool`; `renderApproval` lets the host pass its own protocol
   fields (deadline, pause, questions) into its card.
3. **Model picker seam:** `renderModelPicker` + free-form model descriptor
   (session vs default, reset, provider facts, confirm, note/empty/error states).
4. **Composer seam:** the `composer` slot must let a host keep a rich editor
   (`RichEditor`) plus queue/guide/command/completion while the controller owns
   draft, attachments (bounded), submit/stop and capability gating.
5. **Suggestion touch size:** welcome rows at 56 pt (44 pt mobile touch floor)
   vs the kit's ~26–28 pt pills — add a `size`/`row` variant or accept layout-only
   wrappers at call sites.
6. **Attachment thumbnails:** `renderAttachment`/attachment slot renders host
   `Image`/`Skeleton` thumbnails (kit `AttachmentMedia` has no children).
7. **Data gaps stay dark:** Sources/InlineCitation, Context/ContextRing,
   Plan/Task/Checkpoint/StackTrace/TestResults/FileTree/Terminal/Subagent/
   TaskNotice/Diff* and `BubbleReactions` have no projection fields in the
   consumer today; they remain `data` parts / renderers (`renderData`,
   `renderMessagePart`), no invented capability.
8. **Transport glue:** one `transport` (`send`, optional `cancel`,
   `loadPage`, `loadAround`, `loadPart`, optional `history` adapter) with opaque
   stable cursors (message-id or timestamp+id, not offset); the host hides
   transport internals behind its own `send`/`loadPage` modules.

Phase 2 order now starts with the windowed transcript + the `scroller`,
`composer`, `renderApproval`, `renderModelPicker` seams, then public export
and Preview/INTEGRATION recipes. The consumer app's transcript/composer slices A/B
currently adopt the existing AI Elements (`Message`, `Bubble*`, `Reasoning`,
`Tool`, `Trace`, `StepGroup`/`StepRow`, `Marker`, `Attachment*`, `Tag`,
`ComposerFooter*`, `StatusGlyph`/`DotLoader`/`TurnStatus`, `Suggestion`) and
are not blocked by this design.

## Neutrality note

New copy, sample data and docs stay neutral: no prior product/brand, private
kit name, private host or consumer-repo name (write "consumer app"), fictional
names and reserved `.test` hosts. No file assets or hex in `src/sg`. New
module is unexported from the barrel in this change.
