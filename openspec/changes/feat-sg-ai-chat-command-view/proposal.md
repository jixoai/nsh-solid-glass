# Change: AI Chat Command View — the second View on the same controller

Phase 3 validation of the AI Chat "View" convention: a second, structurally
different view (`AIChatCommandView`) built on the **same** headless
`createAIChat` controller and the same context-reading primitives, with a
command/result surface instead of a full transcript. Additive on top of
`sg-v2.6.0`; no existing prop, default, testID or contract changes. The
change is not archived until the release tag.

## Why

The `feat-sg-ai-chat-view` design proposal ("Phase 3 — optional second view /
presets") promises to validate the View convention — controller + context-
reading primitives + slot view — by building a second view over the same
controller before generalising preset bundles or a component matrix. Two views
on one controller prove the split is real: the controller owns optimistic
send, streaming, stop, retry, tools, approvals, error and the bounded window,
while each view owns only its layout, slots and renderer seams. A
command/result surface (like a terminal palette or a run-command panel) is
the honest opposite of the full transcript: one single-line command row and a
bounded result pane for the latest exchange.

The second view is deliberately **not** a fork of the controller or the part
primitives: it imports the same `createAIChat`, `AIChatProvider`, `useAIChat`,
`AIChatMessageRow` and `AIChatMessagePartView`, so tool rows, default-deny
approvals, notices, data and attachment parts render identically in both
views.

## What changes

- **Public component `AIChatCommandView`** (`src/sg/views/ai-chat/command-view.tsx`,
  exported from `src/sg/views/ai-chat/index.ts` and the barrel
  `src/sg/index.ts`; public types `AIChatCommandViewProps`,
  `AIChatCommandViewSlots`, `AIChatCommandRenderers`):
  - controller ownership mirrors `AIChatView`: `controller` or a surrounding
    `AIChatProvider` (the caller releases it) or owned `options` (created once
    inside the view and released in an `effect` cleanup on unmount);
  - **command row:** one single-line kit `InputGroup` in its `inline`
    orientation with `InputGroupInput` (Enter submits, `submission` goes
    through the shared `compositionGate()` so a submit or Send press during an
    IME composition — or the turn it ends — is refused), optional `leading` /
    `trailing` slot attachments, and a prefixed Send mark swapped for Stop
    while `status()` is `streaming` or `awaiting-approval` (Stop calls
    `controller.stop()`);
  - **bounded result pane:** the latest exchange only — `aiChatCommandSlice`
    (exported pure helper) takes the last `user` message onward and caps the
    result at `COMMAND_RESULT_LIMIT` (4); with no user message in the window it
    shows the newest message only. Rows render through the shared
    `AIChatMessageRow`/`AIChatMessagePartView` (compact density), over the kit
    `MessageScroller` for auto-follow; the empty state is the kit `Empty` or
    `slots.empty`. The view never pages history and never mounts the virtualized
    `List` — the full transcript stays `AIChatView`'s job;
  - **slots:** `header?`, `leading?`, `trailing?`, `result?` (replaces the
    default result pane; the outer `<prefix>-result` surface stays), `empty?`,
    `footer?`, `error?` (reuses the shared `AIChatErrorSlot` default banner with
    Retry/Dismiss); every slot is read through a `computed` accessor so it stays
    reactive after mount;
  - **renderers:** `AIChatCommandRenderers = Omit<AIChatRenderers,
    "renderModelPicker">` — `renderMessage`, `renderMessagePart`,
    `renderToolStep`, `renderApproval`, `renderAttachment`, `renderData`;
  - **status:** a visible polite `role="status"` line with real words from
    `aiChatStatusText` (no `opacity: 0` or 1x1 node);
  - **testIDs** derive from the view prefix (`testID` default
    `ai-chat-command`): `<prefix>-input-row`, `<prefix>-input`, `<prefix>-send`,
    `<prefix>-stop`, `<prefix>-error`, `<prefix>-empty`, `<prefix>-result`,
    `<prefix>-result-pane`, `<prefix>-result-scroller`, `<prefix>-result-scroll`,
    `<prefix>-result-message-<id>`, `<prefix>-status`; shared row/part testIDs
    (`<prefix>-message-<id>`, `<prefix>-tool-<id>`, `<prefix>-approval-<id>`, ...)
    come from `AIChatMessageRow`/`AIChatMessagePartView`.
  - No i18n import in the view; copy comes from `controller.labels()` with
    English defaults; tokens only via `token()`; surfaces from `panel()`;
    motion through the shared vocabulary; no literal hex.
- **Preview:** new `ai` entry `AIChatCommandView` (covers `AIChatCommandView`;
  variants `default`, `empty`, `streaming`, `tools`, `approval`; states
  `default`, `empty`, `error`; loading/disabled/hover/focus refused with
  reasons), specimen in `src/preview/specimens/ai.tsx` with a deterministic
  scripted transport (no network; one deferred 0 ms action whose `effect`
  cleanup clears it and releases the controller) and
  `catalog.entry.AIChatCommandView.*` en + zh-CN copy (identical key trees).
  The state matrix grows by one multi-state entry with two non-default pairs:
  57 multi-state entries / 90 non-default pairs / 147 state cells (pins updated
  in `src/preview/gallery.test.tsx` and docs).
- **Tests:** `src/sg/views/ai-chat/command-view.fixture.tsx` +
  `command-view.test.tsx` (7 tests: 6 live — empty state + slots + Enter send +
  status; Stop, error Retry/Dismiss and retry; tool `running -> done` and
  default-deny approval; bounded latest-exchange slice and `renderMessage`;
  reactive slots/empty slot/`renderMessagePart`; owned `options` release on
  unmount; plus the pure slice unit test) and `command-view.ime.fixture.tsx` +
  `command-view.ime.test.tsx` (1 `app.compose` test). Module total 61 tests:
  `controller.test.ts` 36 + `view.test.tsx` 11 + `view.features.test.tsx` 5 +
  `ime.test.tsx` 1 + `command-view.test.tsx` 7 + `command-view.ime.test.tsx` 1;
  full suite 616 tests in 68 files.
- **Contract gate (`scripts/check-kit-contracts.mjs`):** new rule (m) probes
  for the command view (module index + barrel exports and types, shared
  controller/provider contract, owned-options `effect` release, no i18n import
  and no literal hex, bounded slice helper + view call, no `List`, inline
  `InputGroup` + `InputGroupInput` + `compositionGate()` gate, Send/Stop marks
  and running swap, visible polite status line, reactive slots/renderers,
  prefixed testIDs, Preview manifest/specimen honesty) with 61 negative
  self-test cases: 316 -> 377 self-checks.
- **Catalog/docs:** Preview entry, `INTEGRATION.md` module symbol table,
  AI Chat section + next-release migration note (`sg-v2.6.0` pin frozen),
  `AGENTS.md`, `src/preview/README.md`, README×12 counts (276 components /
  136 entries / 36 modules; 616 tests in 68 files; 57/90/147 state matrix).
- **OpenSpec:** marks the phase 3 item of `feat-sg-ai-chat-view/tasks.md` done
  with a reference to this change; this change lives under
  `openspec/changes/feat-sg-ai-chat-command-view/` until release.

## Design decisions

- **One module, two views.** `AIChatCommandView` lives in
  `src/sg/views/ai-chat/` beside `AIChatView` and imports its primitives
  directly; no new module count (stays 36), one new public component (275 ->
  276).
- **Latest exchange, not a transcript.** `aiChatCommandSlice` scans back to
  the last `user` message and caps at `COMMAND_RESULT_LIMIT` (4). Older turns
  stay in the controller's bounded window for `AIChatView` or the host; the
  command view documents this limit rather than pretending to be a full
  transcript.
- **Input choice.** The kit `InputGroup orientation="inline"` +
  `InputGroupInput` gives the single-line 36 pt command row with the shared
  field surface, focus edge, prefix/suffix addons and real Enter submit, and
  the shared `compositionGate()` gives IME gating without duplicating the
  `Composer`'s model/attachment toolbar. (The kit `PromptInput` is the
  multi-line stacked composer; `Composer` is the full AI composer; neither is
  a single command row.)
- **No preset API in this change.** The proposal's "presets are option bundles
  over the same primitives" idea is validated by the second view itself; a
  preset bundle helper is not added until a consumer needs one (keeps the
  public surface small and the coverage gate honest).
- **`AIChatCommandRenderers` is `AIChatRenderers` minus the model picker** —
  the command row has no model picker, so the seam type reuses the rest.

## Limitations (honest)

- Shows the latest exchange only (`aiChatCommandSlice`, at most 4 messages);
  the full transcript and history paging remain `AIChatView`.
- No model picker, no attachment picker and no older-history loading in the
  default composition — a host can add them through the `leading`/`trailing`
  slots and the controller's own actions.
- Data-gap parts stay `renderData`/`renderMessagePart` only (same as
  `AIChatView`).
- Presets are not a separate public API in this change.
- Physical-host IME confirm remains unverified (the IME evidence is the nsh
  0.11.0 headless `app.compose` engine, same boundary as `fix-sg-composer-
  ime-composition`).
- `SG_VERSION` / `nsh.json` stay `2.6.0` / `sg-v2.6.0`; no new tag, no theme
  token, no motion token and no runtime change (nsh `0.11.0` `02c8f4f`).
