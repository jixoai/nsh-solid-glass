# Change: composer IME / CJK composition gating

## Why

Stage-1 open question #8 of the AI Chat View ("the composer relies on the
native textarea's composition handling; Enter-to-send while an IME composition
is active must be verified on a real host … nsh exposes `onCompositionChange`
but the spike does not gate submit on it") was never closed. A Chinese-first
product must not send a message because a Pinyin/kana confirm Enter reaches the
composer, and must not drop the marked text by clearing the draft mid-
composition. This change measures nsh 0.11.0, records the evidence, and gates
both composer inputs on composition.

## Measured nsh 0.11.0 behaviour (`02c8f4f`)

All measurements are the live `nsh/test` API on the headless engine
(`platform: "macos"`), through a disposable fixture (removed before commit):

- `app.compose(selector, "ni")` fires
  `onCompositionChange({ composing: true, text: "ni" })`; `onChange` does not
  fire, `onSubmit` does not fire, and the input's `value` is unchanged (the
  platform shows the marked text separately). `Composer`/`PromptInput`'s
  controlled value therefore stays at the pre-composition draft.
- A **keyboard Enter** (`app.keyboard.press("enter")`) during an active
  composition is consumed natively as the IME commit: the composed text
  reaches `onChange` (e.g. `"World" + "你好"`), the composition ends, and
  **`onSubmit` does not fire**. Enter-to-send during composition is already
  safe at nsh level.
- `app.submit(selector)` (the API for the return key as `submitBehavior`
  says) during an active composition ends the composition **synchronously**
  (`onCompositionChange(false)`), then delivers `onKeyPress("Enter")` and
  `onSubmit` with the pre-commit value in the same step. nsh does not
  suppress this path; the app must gate it.
- A **send-button press** (a `View role="button"` `onPress`) during an active
  composition leaves the composition open and fires `onSubmit` synchronously
  with the pre-commit value. The app must gate this path too.
- `InputRef.commitComposition()` (measured for evidence) commits the marked
  text into `onChange` and ends the composition; the kit does not use it
  because gating (not commit-and-send) is the requested behaviour.
- Event-loop ordering inside one `app.submit` step:
  `onCompositionChange(false)` → microtask → `onSubmit` → `setTimeout(0)` →
  `requestAnimationFrame`. A microtask-deferred reset is therefore too early
  (it clears before `onSubmit`); a macrotask hold sees the composition end at
  submit time, and a `setTimeout(0)` timer flushes between test steps, so a
  later send after the commit works normally.

Conclusion: nsh suppresses Enter-to-send natively, but **does not suppress a
programmatic submit or a send-button press while composing**. The kit needs a
gate, and the gate must survive nsh's synchronous composition-end-before-
submit ordering.

## Decision

- New internal `src/sg/kit/composition.ts` exports `compositionGate(onChange?)`:
  `composing()` is true while a composition is active; `blocked()` is
  `composing() || pendingEnd`, where `pendingEnd` is held for one macrotask
  after the composition-end event (so a submit delivered in that same turn is
  refused) and cleared by `cleanup` on unmount. `handler(composing: boolean)`
  serves kit props and `eventHandler(event)` adapts nsh/base's raw event.
- `Composer` (`src/sg/kit/solid-ai.tsx`) wires `onCompositionChange` from its
  `BaseTextInput` into the gate, refuses `onSubmit` while `blocked()`, and the
  send mark's `onPress` routes through the same gated `submit()`.
- `PromptInput` (`src/sg/kit/ai.tsx`) does the same; `InputGroupInput` and
  `InputGroupTextarea` accept an additive boolean
  `onCompositionChange?: (composing: boolean) => void` and forward it to the
  native input (the surface maps the raw event to the boolean).
- Additive props: `ComposerProps.onCompositionChange` and
  `PromptInputProps.onCompositionChange` (boolean, reported when a composition
  starts/ends). `ComposerProps.textareaProps` keeps its id/label/hint shape;
  the gate owns the native event and the component prop is the host surface.
- `AIChatView`'s default composer is the kit `Composer`, so it inherits the
  gate; its `onSubmit={() => controller().submit()}` is never called while
  composing. A host `slots.composer` owns its own gating.
- No theme/token, motion, i18n or runtime change; no breaking API change; no
  version bump/tag in this change.

## Tests

- `src/sg/kit/composer-ime.test.tsx` + `composer-ime.fixture.tsx`, three live
  `app.compose` tests:
  1. Composer: composing reports true without changing value; `app.submit`
     during composition is refused; send press is refused and leaves the
     composition active; ending the composition lets the send deliver.
  2. Composer: a keyboard Enter during composition commits natively without
     sending (CJK sample `你好`); the committed text sends afterwards.
  3. PromptInput: the same gate (programmatic submit, send press, end, send).
- `src/sg/views/ai-chat/ime.test.tsx` + `ime.fixture.tsx`: the `AIChatView`
  default composer does not reach `controller.submit()`/the transport during
  composition; after the composition ends the send works.
- Full suite: 589 tests in 64 files.

## Contract gate

17 new self-test cases for rule (k): `compositionGate` shape (signal,
pending-end hold/release, timer cleanup, `blocked() = composing || pending`);
`Composer` builds the gate, wires the raw event, and refuses `blocked()`
submits; `PromptInput` builds the gate, passes the boolean handler to its
`InputGroupTextarea`, and refuses `blocked()` submits; `InputSurface` forwards
the boolean; both prop docs exist. Contract gate 262 → 279 self-checks.

## Limits

- Real-host IME confirm (macOS Pinyin, Windows IME) remains unverified on a
  physical host: the evidence is the nsh 0.11.0 headless engine plus its
  `onCompositionChange` contract. The macrotask hold assumes the composition
  end and its submit arrive in the same event turn (measured); a later user
  key event is a separate turn, so the next Enter/Send works.
- A send press while composing is refused, not commit-and-send; a host that
  wants commit-and-send should call `InputRef.commitComposition()` in its own
  send path (nsh documents that pattern) instead of using the kit default.

## Capabilities

### New Capabilities
- `composer-ime`: IME/CJK composition gating on the kit composer inputs.

### Modified Capabilities
- none.
