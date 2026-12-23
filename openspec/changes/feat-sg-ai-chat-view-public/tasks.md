# Tasks: feat-sg-ai-chat-view-public

Phase 2 completion + public surface for the AI Chat View. Additive on top of
`sg-v2.3.2`. PR #149 is open on branch `feat/sg-ai-chat-view-phase2`; no tag
and no archive yet.

- [x] Controller additive fields: `AIChatApprovalRequest.details?: unknown`
  copied onto `AIChatApprovalPart.details?: unknown`; `AIChatModel.data?:
  unknown`; `AIChatLabels` status/skeleton/tool words with English defaults;
  `controller.test.ts` extended (approval details by reference, model data,
  label defaults/override round-trip) — 35 tests green.
- [x] Windowed transcript in `src/sg/views/ai-chat/view.tsx`: `nsh` `List`
  over `controller.messages()` (keyed by id, `initialScrollAtEnd`,
  `alignment="bottom"`, `maintainVisibleContentPosition` 48 pt follow,
  `onViewableItemsChange` → `controller.setAnchor` from the lowest-index
  viewable item, `onLoadMoreAtStart` + header `load-earlier` at the start edge,
  static `AIChatLoadingSkeleton` for `loading() === "older"`, `scrollToEnd`
  jump-to-latest with `atEnd` re-evaluated on `onScroll`/`onContentSizeChange`).
  Part rows key on `${kind}:${id}` and dispatch on the live `part().kind`
  through reactive `If` branches (colliding part ids tolerated across recycled
  cells); row/part testIDs derive from the view `testID` prefix.
- [x] Visible status live region: a small visible muted line (`role="status"`,
  `accessibilityLiveRegion="polite"`, words via `aiChatStatusText`, no
  `opacity: 0` and no 1x1 node); the `List` is the single `role="region"`
  transcript landmark; the error banner keeps its own polite live region.
- [x] First-page auto-load: `AIChatOptions.autoLoadInitialPage` (default true)
  loads the newest page once for an empty paged window via `ensureLoaded`
  (WeakSet-guarded per controller; an empty server page returns false and does
  not loop); live tests prove it with `options` + paged transport.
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
  refusals; `state=empty`/`state=error` honoured, no dead `error` variant),
  specimen in `src/preview/specimens/ai.tsx` (deterministic scripted transport
  with no network, one deferred 0 ms action whose `effect` cleanup clears it
  and releases the controller; paged variant uses auto-load), en/zh-CN
  `catalog.entry.AIChatView.*`, `catalog.variant.*` and
  `catalog.spec.aiChat.*` keys (no `you`; `messageCountOne`); panel count test
  133 → 134 and a panel test proving `state=empty` renders the empty state.
- [x] Tests: `view.fixture.tsx` + `view.test.tsx` 9 live tests +
  `view.features.fixture.tsx`/`view.features.test.tsx` 5 live tests (colliding
  part ids via recycling, paged auto-load + empty-page non-loop + opt-out,
  reactive slots, error slot, default prefix) + 36 controller tests = 50 in the module; full suite 583
  tests / 62 files.
- [x] Contract gate: 40 AI Chat View probes (List/key/lowest-index anchor/
  loadMore/skeleton/status no-opacity-0/visible status/region landmark/part
  kind key + no captured kind + prefixed testIDs/Tool no-remount/seams/
  reactive slots/details/data/auto-load/empty-page guard/plural/empty-state
  honesty/index export syntax) + self-tests (248 checks with the earlier 208).
- [x] Docs: `AGENTS.md` AI Chat View bullet + counts; `INTEGRATION.md`
  catalog row, seams, next-release migration note, pin line at `sg-v2.3.2`
  tag counts with the working-tree addition stated separately, `sg-v2.3.2` in
  the frozen-counts note; `src/preview/README.md`; README ×12 counts
  (273 / 36 / 134 / 583); `openspec/changes/feat-sg-ai-chat-view/tasks.md`
  stage-1 phase 2 completion item is checked `[x]`; phase 3 open.
- [x] Gates with nsh 0.11.0 (`02c8f4f`): `nsh check`, `nsh test .`,
  `nsh build`, every `scripts/check-*.mjs` (+ `--self-test`),
  `gen-icon-data --check`, `lint-solid-glass --root .`, `git diff --check`.
- [x] Commit explicit paths with the release marker; push branch
  `feat/sg-ai-chat-view-phase2`; PR #149 open (no tag, no archive).
- [ ] Independent review of this change (separate subagent) — round 1
  findings fixed; Owner sign-off on the public surface and tag (`sg-v3.0.0`
  or next minor) before tagging.
- [ ] Stage-1 change archive (`feat-sg-ai-chat-view`) — held open until the
  tag; phase 3 (optional second view / presets) not started.
