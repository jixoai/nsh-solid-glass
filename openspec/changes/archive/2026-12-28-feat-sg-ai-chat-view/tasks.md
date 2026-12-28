# Tasks: feat-sg-ai-chat-view

Stage 1 design proposal + unexported spike only. No merge, no PR, no public
export, no tag. Archived 2026-12-28: all deliverables shipped through the
follow-up changes `feat-sg-ai-chat-view-public` (sg-v2.4.0),
`feat-sg-ai-chat-attachment-thumbnails` (sg-v2.4.1) and
`feat-sg-ai-chat-command-view` (sg-v2.6.0); the one unchecked line is the
optional follow-ups waiting for a consumer ask.

- [x] Design proposal: `proposal.md` (problem framing, decision matrix,
  frontier findings, chosen hybrid, memory & infinite-context invariants,
  accessibility, nsh constraints, phased plan, open questions, neutrality).
- [x] Spec draft: `specs/ai-chat-view/spec.md` (controller state/actions,
  transport, parts, approvals, capabilities, labels, telemetry, bounded
  memory, accessibility, gates, non-goals, phases).
- [x] Phase 1 spike — headless controller `src/sg/views/ai-chat/controller.ts`
  (unexported from the barrel): signals/actions, transport `send`/`cancel`/
  `loadPage`/`loadAround`/`loadPart`, capabilities, labels + English defaults,
  parts model, default-deny approvals, attachments queue, model switch,
  telemetry ring, bounded window (`maxMessages`/`maxChars`), delta coalescing
  + part cap + lazy-ref LRU, `adopt-id` reconciliation, `cacheStats`,
  `clearCache`, `release`.
- [x] Controller tests `src/sg/views/ai-chat/controller.test.ts` (35 tests,
  fake transport + injected `now` + manual coalescing scheduler): streaming
  finalize, stop/abort, error+retry, non-retryable/dismiss, sync throw, tool
  lifecycle + approvals (approve/deny/stop/fail/capability-off), attachments,
  model switch + capability resolution, labels, determinism, telemetry ring,
  and the bounded-memory proofs (10 000-message paging budget + re-fetch,
  char budget + bounded context, delta coalescing + truncation, lazy-part LRU,
  `loadAround` dedupe, optimistic id reconciliation, `release`/`clearCache`).
  Review follow-ups: streaming part/char ceiling under data/notice/tool/
  approval floods, terminal `release`/`clearCache` with late loads, concurrent
  `loadPart` dedupe, budgeted `clearCache({ keep })` with truthful edges,
  oversized single-page trim keeping anchor/newest + gap-free dropped-side
  reload, loadAround duplicate-id assertion, loadAround refusal while
  streaming; hard streaming ceiling on every mutation (tool-end huge fields,
  approval-heavy flushDeltas, tool-start + deltas, default-deny when an
  approval cannot fit, never displacing a pending approval); `clearCache`
  clearing a stuck `loading()` with a stale epoch ignored and a later
  `ensureLoaded` succeeding; `AIChatView` `options` live test proving the
  owned controller's `release()` runs on unmount (`transport.cancel` spy).
- [x] Phase 2 skeleton — `src/sg/views/ai-chat/view.tsx` (unexported; reads
  the bounded window, not virtualized; `options` ownership calls `release()`
  in an `effect` cleanup; passed controller is caller-owned):
  `AIChatProvider`/`useAIChat` context, primitives (`AIChatMessageRow`,
  `AIChatMessagePartView`, `AIChatComposerSlot`, `AIChatErrorSlot`,
  `AIChatApprovalDefault`) and `AIChatView` default composition with slots,
  render props and `layout`; `view.fixture.tsx` + `view.test.tsx` (3 live
  tests: header slot + empty + send/stream, stop + error/retry +
  `renderMessagePart`, model switch + tool + approval, owned `options`
  lifecycle release-on-unmount).
- [x] Review follow-up (P1/P2): streaming part/char ceiling + field caps,
  terminal `release()`/`clearCache()` (cache epoch, deduped `loadPart`,
  budgeted `clearCache`, truthful edges), anchor-safe single-page trimming
  with gap-free reload, owned `options` lifecycle calling `release()` in an
  `effect` cleanup, `search` dead claim removed, docs/test-count honesty,
  render-prop `computed`-once, `removeAttachment` label, attachment `status`.
- [x] Validation: `nsh check`, `nsh test` (controller + view + full suite),
  `nsh build`, all gates + `--self-test`, `git diff --check`.
- [x] Commit explicit paths with the release marker; push branch
  `feat/sg-ai-chat-view`; do not open a PR or merge.
- [x] First-consumer alignment (consumer app issue #604, 2026-12-23): recorded the consumer's
  hard requirements and seams in the proposal — windowed/virtualized transcript
  with a host `scroller`/`renderTranscript` override, `renderApproval` state +
  extra protocol fields, `renderModelPicker`/models slot, `composer` slot for
  a rich editor, `Suggestion` size/row variant, attachment thumbnails,
  data-gap parts staying dark, transport/cursor glue. Comments posted on
  sg#139 and the consumer issue; `await-owner` cleared.
- [x] Phase 2 completion (delivered by the follow-up change
  `feat-sg-ai-chat-view-public`, 2026-12-24): virtualized transcript on nsh
  0.11.0 `List`, visible status live region, static loading skeleton for
  `ensureLoaded("older")`, scroll anchor by message id via `setAnchor`,
  controlled `Tool` for tool rows (keyed remount removed), Preview entry
  `AIChatView` (variants default/empty/streaming/tools/approval/paged/compact;
  states default/empty/error), INTEGRATION catalog + seams + next-release
  migration note, barrel export with coverage allowlist. IME/CJK composition
  reported as open question #8 is resolved by
  `openspec/changes/fix-sg-composer-ime-composition/`: nsh 0.11.0 measurement,
  `compositionGate()` in the kit `Composer`/`PromptInput` (and therefore the
  `AIChatView` default composer), live `app.compose` tests, 17 contract cases.
  Real-host IME confirm remains unverified (macOS/Windows).
- [x] Public surface decision — delivered (follow-up OpenSpec change
  `feat-sg-ai-chat-view-public` + PR #149 + independent review + tag
  `sg-v2.4.0`, 2026-12-23): barrel export names (`AIChatView`, `AIChatProvider`,
  `useAIChat`, `createAIChat`, `DEFAULT_AI_CHAT_LABELS`, `resolveAIChatLabels`
  + public types), naming/location (`src/sg/views/ai-chat/`), `AIChatLabels`
  copy trees in `locales/*.en.yml` + `*.zh-CN.yml` for the Preview page.
- [ ] Optional follow-ups waiting for a consumer ask (not part of the
  shipped surface): transport/history adapter helper, approval event form for
  server-driven turns, search action + bounded results, custom-part registry.
- [x] Phase 3 (delivered by the follow-up change
  `feat-sg-ai-chat-command-view`, 2026-12-25): the second view
  `AIChatCommandView` over the same headless controller validates the "View"
  convention — a single-line, IME-gated command row over the kit inline
  `InputGroup` and a bounded latest-exchange result pane
  (`aiChatCommandSlice`, `COMMAND_RESULT_LIMIT` 4) rendered with the shared
  `AIChatMessageRow`/part primitives, slots (`header`/`leading`/`trailing`/
  `result`/`empty`/`footer`/`error`) and renderers
  (`AIChatCommandRenderers` = `AIChatRenderers` minus `renderModelPicker`).
  No preset bundle API in this change; the full transcript stays
  `AIChatView`'s job. Preview entry `AIChatCommandView`, 8 live tests (7 + IME) plus the pure slice unit,
  contract gate rule (m). Generalising preset bundles waits for a consumer ask.
- [x] Independent review of the proposal + Owner direction (recorded
  2026-12-24/25): implementation went through independent review agents on
  every public change PR (#139, #149, #152, #153, #154, #155, #156 — each
  MERGE with P0=0/P1=0), and the Owner directed the AI Chat View work
  (frontier research → design → phase 2 → public module → second view) plus
  the first-consumer alignment. The open design questions were resolved by
  the shipped implementation (IME #8 via `fix-sg-composer-ime-composition`);
  the remaining notes (transport vs adapter, cursor contract, approval event
  form, search, custom-part registry) stay recorded as optional follow-ups,
  not blockers.
