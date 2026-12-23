# Tasks: feat-sg-ai-chat-view-public

Phase 2 completion + public surface for the AI Chat View. Additive on top of
`sg-v2.3.1`. No tag, no PR, no archive.

- [x] Controller additive fields: `AIChatApprovalRequest.details?: unknown`
  copied onto `AIChatApprovalPart.details?: unknown`; `AIChatModel.data?:
  unknown`; `AIChatLabels` status/skeleton/tool words with English defaults;
  `controller.test.ts` extended (approval details by reference, model data,
  label defaults/override round-trip) — 35 tests green.
- [x] Windowed transcript in `src/sg/views/ai-chat/view.tsx`: `nsh` `List`
  over `controller.messages()` (keyed by id, `initialScrollAtEnd`,
  `alignment="bottom"`, `maintainVisibleContentPosition` 48 pt follow,
  `onViewableItemsChange` → `controller.setAnchor`, `onLoadMoreAtStart` +
  header `load-earlier`, static `AIChatLoadingSkeleton` for
  `loading() === "older"`, `scrollToEnd` jump-to-latest).
- [x] Visible status live region: `role="status"`,
  `accessibilityLiveRegion="polite"`, words via `aiChatStatusText`.
- [x] Controlled kit `Tool` for tool parts (keyed remount removed); error
  block and patch children; `running → done` updates in place.
- [x] Seams: `renderTranscript` + `AIChatTranscriptApi`, `renderModelPicker`
  + `AIChatModelPickerApi`, `slots.composer`, `renderMessage`,
  `renderApproval` (with `details`), `renderAttachment`, `renderData`, empty
  slot; `AIChatProvider`/`useAIChat`.
- [x] Public barrel: `src/sg/views/ai-chat/index.ts` + `src/sg/index.ts`
  exports (values + types); coverage allowlist (`createAIChat`, `useAIChat`,
  `DEFAULT_AI_CHAT_LABELS`, `resolveAIChatLabels`).
- [x] Preview: `ai` entry `AIChatView` (variants default/empty/streaming/
  tools/approval/paged/compact; states default/empty/error; four honest
  refusals), specimen in `src/preview/specimens/ai.tsx` (deterministic
  scripted transport, deferred controller actions, `effect` cleanup), en/zh-CN
  `catalog.entry.AIChatView.*`, `catalog.variant.*` and
  `catalog.spec.aiChat.*` keys; panel count test 133 → 134.
- [x] Tests: `view.fixture.tsx` + `view.test.tsx` 9 live tests (plus 35
  controller tests = 44 in the module); full suite 576 tests / 61 files.
- [x] Contract gate: 14 AI Chat View probes (List/key/anchor/loadMore/
  skeleton/status/Tool no-remount/seams/details/data/index) + self-tests
  (222 checks with the earlier 208).
- [x] Docs: `AGENTS.md` AI Chat View bullet + counts; `INTEGRATION.md`
  catalog row, seams, next-release migration note, pin line current counts
  with `sg-v2.3.1` frozen counts; `src/preview/README.md`; README ×12 counts
  (273 / 36 / 134 / 576); `openspec/changes/feat-sg-ai-chat-view/tasks.md`
  phase 2 completion item left unchecked for the stage-1 change, phase 3 open.
- [x] Gates with nsh 0.11.0 (`02c8f4f`): `nsh check`, `nsh test .`,
  `nsh build`, every `scripts/check-*.mjs` (+ `--self-test`),
  `gen-icon-data --check`, `lint-solid-glass --root .`, `git diff --check`.
- [x] Commit explicit paths with the release marker; push branch
  `feat/sg-ai-chat-view-phase2`; no PR.
- [ ] Independent review of this change (separate subagent); Owner sign-off
  on the public surface and tag (`sg-v3.0.0` or next minor) before tagging.
- [ ] Stage-1 change archive (`feat-sg-ai-chat-view`) — held open until the
  tag; phase 3 (optional second view / presets) not started.
