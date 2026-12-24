# Tasks: feat-sg-ai-chat-command-view

Additive second view on the same headless AI Chat controller (phase 3 of the
AI Chat View design: validate the View convention with a command/result view,
not a controller fork). Based on `sg-v2.6.0`; merged via PR #155 and released
in `sg-v2.7.0` (archived).

- [x] `src/sg/views/ai-chat/command-view.tsx`: `AIChatCommandView` (shared
  controller ownership: `controller`/`options`/`AIChatProvider`; owned `options`
  released in an `effect` cleanup), `AIChatCommandViewProps`,
  `AIChatCommandViewSlots` (`header?`, `leading?`, `trailing?`, `result?`,
  `empty?`, `footer?`, `error?`), `AIChatCommandRenderers` (`Omit<AIChatRenderers,
  "renderModelPicker">`), `COMMAND_RESULT_LIMIT` (4), pure
  `aiChatCommandSlice`; single-line inline `InputGroup` + `InputGroupInput`
  command row with `compositionGate()`, Send/Stop marks and IME-gated submit;
  bounded latest-exchange result pane over the kit `MessageScroller` with the
  shared `AIChatMessageRow`/part primitives (compact), empty state (`Empty` or
  `slots.empty`); visible polite `role="status"` line via `aiChatStatusText`;
  prefixed testIDs (default `ai-chat-command`); no i18n import, no literal hex,
  tokens/surfaces/motion from the shared vocabulary. Exported from
  `src/sg/views/ai-chat/index.ts` and the barrel `src/sg/index.ts` (values +
  types); `aiChatCommandSlice` allowlisted in `check-kit-coverage.mjs`. (Done.)
- [x] Preview: `ai` entry `AIChatCommandView` in `src/preview/manifest.ts`
  (covers `["AIChatCommandView"]`, variants default/empty/streaming/tools/
  approval, states default/empty/error, loading/disabled/hover/focus refused),
  `AIChatCommandViewSpecimen(props)` in `src/preview/specimens/ai.tsx` (scripted
  transport, deferred 0 ms action cleared + controller released in cleanup),
  `catalog.entry.AIChatCommandView.*` en + zh-CN keys, `panel.test.tsx` entry
  count 136 + live variant/state panel test. (Done.)
- [x] Tests: `src/sg/views/ai-chat/command-view.fixture.tsx` +
  `command-view.test.tsx` (7 tests: 6 live — empty state/Enter send/status; Stop +
  error Retry/Dismiss/retry; tool `running -> done` + default-deny approval;
  bounded latest-exchange slice + `renderMessage`; pure slice unit; reactive
  slots/empty slot/`renderMessagePart`; owned `options` release) and
  `command-view.ime.fixture.tsx` + `command-view.ime.test.tsx` (1 `app.compose`
  test). (Done.)
- [x] State matrix: the new entry adds one multi-state entry / 2 non-default
  pairs — 57 multi-state entries / 90 non-default pairs / 147 state cells;
  `gallery.test.tsx` pins + docs updated. (Done.)
- [x] Contract gate `scripts/check-kit-contracts.mjs`: rule (m) probes for the
  command view (module/barrel exports and types, shared controller/provider,
  owned-options release, no i18n/hex, bounded slice + view call, no `List`,
  inline `InputGroup`/`InputGroupInput`/`compositionGate`, Send/Stop marks and
  running swap, visible polite status, reactive slots/renderers, prefixed
  testIDs, Preview manifest/specimen honesty) + 61 self-test cases;
  316 -> 377 self-checks. (Done.)
- [x] Docs: `AGENTS.md` AI Chat View bullet (second-view paragraph + counts),
  `INTEGRATION.md` module table, AI Chat section + next-release migration note
  (`sg-v2.6.0` pin text frozen), `src/preview/README.md`, README×12 counts
  (276 components / 136 entries / 36 modules; 616 tests in 68 files; 57/90/147
  state matrix). (Done.)
- [x] OpenSpec: this change (`proposal.md`, `specs/ai-chat-command-view/spec.md`,
  `tasks.md`); marks phase 3 of `openspec/changes/feat-sg-ai-chat-view/tasks.md`
  done with a reference to this change. (Done.)
- [x] Gates with nsh 0.11.0 (`02c8f4f`): `nsh check`, `nsh test .` (616 tests /
  68 files), `nsh build`, every `scripts/check-*.mjs` (+ `--self-test`),
  `lint-solid-glass.mjs --root .`, `gen-icon-data.mjs --check`,
  `check-upstream-pin.mjs --local`, `git diff --check`. (Done.)
- [x] Commit explicit paths with the marker
  (`🤖jixoai/nsh-solid-glass@tube95⌨️`); PR #155 opened, reviewed (MERGE),
  follow-up `f2dedc8` (test-breakdown counts 7 + 1, module 61); merged and
  released in `sg-v2.7.0`.
  (Done.)
