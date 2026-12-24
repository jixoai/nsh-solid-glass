# Tasks: fix-sg-composer-ime-composition

IME / CJK composition gating for the kit composers and the AI Chat View
default composer. Additive on top of `sg-v2.4.1`; no public component or
Preview entry added; merged via PR #151 and released in `sg-v2.4.2` (archived).

- [x] Measure nsh 0.11.0 (`02c8f4f`) headless with a disposable
  `app.compose` probe (removed before commit), recording: composition true
  without `onChange`/`onSubmit`/value change; keyboard Enter commits natively
  without submit; `app.submit` ends the composition synchronously and then
  fires `onSubmit` with the pre-commit value; a send-button press leaves the
  composition open and fires `onSubmit`; the event order places `onSubmit`
  before `setTimeout(0)` so the gate needs a macrotask hold.
- [x] `src/sg/kit/composition.ts`: internal `compositionGate(onChange?)`
  (`composing`, `blocked = composing || pendingEnd`, boolean `handler`, raw
  `eventHandler`), pending-end held one macrotask with `cleanup` release.
- [x] `Composer` (`solid-ai.tsx`): build the gate, wire the raw
  `onCompositionChange` from `BaseTextInput`, refuse `submit()` while
  `blocked()` (covers Enter/submit and the send mark), add
  `onCompositionChange?: (composing: boolean) => void`.
- [x] `PromptInput` (`ai.tsx`): build the gate, wire the boolean handler into
  `InputGroupTextarea`, refuse `submit()` while `blocked()`, add the additive
  prop; `InputGroupInput`/`InputGroupTextarea` accept and forward the boolean
  prop; `InputSurface` maps the native event.
- [x] `AIChatView` default composer inherits the gate through the kit
  `Composer` (no view change needed); documented in INTEGRATION/AGENTS.
- [x] Tests: `src/sg/kit/composer-ime.test.tsx` + fixture (3 live tests:
  Composer programmatic submit/send press refused then send after end; Enter
  during composition commits natively + CJK sample; PromptInput) and
  `src/sg/views/ai-chat/ime.test.tsx` + fixture (default composer never
  reaches `controller.submit()`/transport while composing). Full suite 589
  tests in 64 files.
- [x] Contract gate: 20 IME composition self-test cases (rule (k)) for the
  helper shape, both composers' gate wiring/submit refusal, the
  `InputSurface` forwarding and both prop docs; 262 -> 282 self-checks.
- [x] Docs: `AGENTS.md` AI Chat View + AI Elements bullets, counts 589 tests /
  64 files, 282 self-checks; `INTEGRATION.md` composer + AI Chat View notes,
  current-pin tag-time counts and next-release migration note; README x12
  counts; `src/preview/README.md` AI Chat View line; OpenSpec #8 in
  `feat-sg-ai-chat-view` updated to resolved with a pointer here.
- [x] Gates with nsh 0.11.0 (`02c8f4f`): `nsh check`, `nsh test .`,
  `nsh build`, every `scripts/check-*.mjs` (+ `--self-test`),
  `lint-solid-glass.mjs --root .`, `gen-icon-data.mjs --check`,
  `check-upstream-pin.mjs --local`, `git diff --check`.
- [x] Commit explicit paths with the release marker; push branch
  `fix/sg-composer-ime-composition`; no PR, no tag.

## Limits

- A real-host IME confirm (macOS Pinyin, Windows IME) remains unverified on a
  physical host; the evidence is the nsh 0.11.0 headless engine plus its
  `onCompositionChange` contract.
- A send press while composing is refused, not commit-and-send; a host that
  wants that should call `InputRef.commitComposition()` in its own send path.
