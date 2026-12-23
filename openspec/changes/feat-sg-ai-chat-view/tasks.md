# Tasks: feat-sg-ai-chat-view

Stage 1 design proposal + unexported spike only. No merge, no PR, no public
export, no tag.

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
- [x] Controller tests `src/sg/views/ai-chat/controller.test.ts` (22 tests,
  fake transport + injected `now` + manual coalescing scheduler): streaming
  finalize, stop/abort, error+retry, non-retryable/dismiss, sync throw, tool
  lifecycle + approvals (approve/deny/stop/fail/capability-off), attachments,
  model switch + capability resolution, labels, determinism, telemetry ring,
  and the bounded-memory proofs (10 000-message paging budget + re-fetch,
  char budget + bounded context, delta coalescing + truncation, lazy-part LRU,
  `loadAround` dedupe, optimistic id reconciliation, `release`/`clearCache`).
- [x] Phase 2 skeleton — `src/sg/views/ai-chat/view.tsx` (unexported):
  `AIChatProvider`/`useAIChat` context, primitives (`AIChatMessageRow`,
  `AIChatMessagePartView`, `AIChatComposerSlot`, `AIChatErrorSlot`,
  `AIChatApprovalDefault`) and `AIChatView` default composition with slots,
  render props and `layout`; `view.fixture.tsx` + `view.test.tsx` (3 live
  tests: header slot + empty + send/stream, stop + error/retry +
  `renderMessagePart`, model switch + tool + approval).
- [x] Validation: `nsh check`, `nsh test` (controller + view + full suite),
  `nsh build`, all gates + `--self-test`, `git diff --check`.
- [x] Commit explicit paths with the release marker; push branch
  `feat/sg-ai-chat-view`; do not open a PR or merge.
- [ ] Phase 2 completion (follow-up change): virtualized/windowed transcript
  in nsh 0.10.1, real polite live region for status transitions, loading
  skeleton for `ensureLoaded("older")`, "load earlier messages" affordance,
  scroll anchor by message id via `setAnchor`, Preview entries (`AI Chat` /
  `AI Chat View`), INTEGRATION catalog + matrix, accessibility/label audit,
  kit-coverage allowlist or catalog row when exported.
- [ ] Public surface decision (follow-up OpenSpec change + PR + independent
  review + tag): barrel export names (`AIChatView`, `createAIChat`, types),
  naming/location (`src/sg/views/ai-chat/`), transport/history adapter helper,
  approval event form for server-driven turns, custom-part registry,
  `AIChatLabels` copy trees in `locales/*.en.yml` + `*.zh-CN.yml` for the
  Preview page.
- [ ] Phase 3: optional second view / presets on the same controller to
  validate the "View" convention; generalise only after two views.
- [ ] Independent review of the proposal; Owner sign-off on the open design
  questions before implementation beyond the spike.
