# Change: Solid Glass Views — AI Chat View (design proposal, stage 1)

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
   `loadPage(request)`, `loadAround(messageId)`, `search(query, cursor)`,
   `loadPart(ref)`, and `capabilities`. This is a streaming-event plus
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
- `AIChatView` renders the streaming assistant in a separate slot
  (`streamingSignal`) rather than the page cache; finalized messages become
  cache-eligible.

## Memory & infinite context (hard design constraint)

Owner constraint: assume the Chat View can have **infinite context** — nothing
may grow the heap without bound; everything loads on demand and has a cache
ceiling with explicit release. The invariants are:

- **Paged history, not an unbounded array.** `AIChatMessagePage { items,
  nextCursor?, prevCursor? }`, loaded through `transport.loadPage({ cursor,
  direction: "older" | "newer", limit })`, `loadAround(messageId)` for
  jumps/search and `search(query, cursor)`. The controller keeps a bounded
  window (`maxMessages`, default 200; `maxChars`, default 200 000, measured
  by `messageChars`) and exposes `hasOlder`/`hasNewer`/`loading` and
  `ensureLoaded("older" | "newer" | { aroundId })`.
- **Eviction + re-fetch.** Pages farthest from the viewport anchor
  (`setAnchor(messageId)`) are dropped from memory first; a single oversized
  page is trimmed from the far side. An evicted page is re-fetched from the
  surviving edge cursor when scrolled back. Eviction keeps the anchor page
  and never mutates the caller's page array.
- **Streaming is separate and bounded.** The active assistant message lives in
  `streamingSignal` until finalize, then joins the window and becomes
  cache-eligible. Deltas are coalesced through an injectable scheduler
  (default `setTimeout(flush, 16)`), with `maxPendingChars` (default 8192)
  forcing an immediate flush, so token-per-event never means array-entry-per-
  token. Part text/reasoning/tool output/error are capped at `maxPartChars`
  (default 8000) with a `…` marker, `truncated: true` and lazy `ref` handles
  (`loadPart(ref)` caches in a bounded LRU: `maxLoadedParts` default 32,
  `maxLoadedPartChars` default 64 000). Attachments carry `assetId`/`uri`/
  `thumbnailUri`/`sizeBytes` metadata, never inline bytes.
- **Bounded rings and caches.** Telemetry events (optional sink + local ring)
  are capped by `maxEvents` (default 50). `cacheStats()` reports messages,
  chars, pages, streaming chars, pending chars, loaded parts/chars and event
  count. `clearCache({ keep })` drops pages and parts (keeping the newest
  `keep` messages); `release()` aborts the active run, cancels the flush
  timer, clears approval resolvers, the event ring, pages, parts and errors —
  the view calls it on unmount.
- **Optimistic ids reconcile.** `adopt-id` renames an optimistic message id to
  the server's id (idempotent, deduped by id) and updates the pending request
  and failed-turn retry state, so retry does not duplicate the user turn.
- **View layer (phase 2, specified not yet implemented).** The transcript list
  is virtualized/windowed (only visible + overscan rows mounted), the
  measurement cache is bounded, scroll anchoring is by message id, auto-follow
  only when near the bottom, scroll near the top calls `ensureLoaded("older")`
  with a skeleton/placeholder, jump-to-bottom/jump-to-message use cursors, and
  a "load earlier messages" affordance is always reachable.
- **Cursor semantics when the transport is stateless.** Cursors are opaque
  strings owned by the transport; the controller only echoes them. A
  stateless/offset transport (the spike's fake) may tie them to offsets; a
  real server should use stable message-id or timestamp+id cursors so
  re-fetch is stable. Open question: whether `loadPage` lives on
  `AIChatTransport` (chosen for the spike) or a separate `history` adapter
  composed into the controller — recommendation: keep one `transport` in the
  public API, with an optional convenience `history` adapter that returns
  `{ loadPage, loadAround, search }` and is spread into the transport.
- **Data parts.** `data` payloads are counted in `messageChars`; hosts should
  keep payloads by reference/asset and pass large blobs through `ref` +
  `loadPart`.

## Accessibility

- Transcript viewport: `role="region"`, `accessibilityLabel` from
  `labels.transcript`; message avatar has an accessible name.
- Live regions: the error banner carries `accessibilityLiveRegion="polite"`
  (role `alert` from `Alert`); the streaming indicator and stopped marker are
  visible labels; the approval card is `role="alert"` through `Confirmation`.
  The spike also keeps an off-screen readout (`status=…`) for headless tests
  (spec: replace with a real polite live region on status transitions, not a
  debug readout).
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
  bringing `cacheStats()` to zero.

## Open design questions / trade-offs

1. **Transport vs separate history adapter** for `loadPage`/`loadAround`/
   `search`/`loadPart`: one transport (spike) is simple; a separate `history`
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
6. **Naming/location**: `src/sg/views/ai-chat/` (`controller.ts`, `view.tsx`,
   tests) with `AIChatView`, `createAIChat`, `AIChatController`. Barrel export
   names TBD (`AIChatView`, `createAIChat` + types vs a `views` subpath —
   note the kit-coverage gate requires every barrel export in the Preview
   catalog, INTEGRATION and a test).
7. **Virtualization in nsh**: nsh 0.10.1 `Scroll` has no windowing primitive;
   phase 2 must decide between a manual windowed list (measure/overscan) or
   relying on `Each` with a bounded window and `ensureLoaded`; the spike's
   `AIChatView` currently relies on the bounded controller window and does
   not virtualize yet.
8. **`AIChatRequest.context` shape**: sending recent messages inline is easy
   but repeats tokens; a host that stores history server-side can ignore
   `context` and use `contextCursor` only.
9. **Stream coalescing default** (16 ms timer) assumes nsh's `setTimeout`
   follows the app clock; tests inject a manual scheduler; confirm the
   runtime/frame cadence in phase 2.

## Neutrality note

New copy, sample data and docs stay neutral: no prior product/brand, private
kit name, private host or consumer-repo name (write "consumer app"), fictional
names and reserved `.test` hosts. No file assets or hex in `src/sg`. New
module is unexported from the barrel in this change.
