# Change: NavPage back contract in the Preview specimen + conditional shell BackHandler registration

On top of `sg-v2.12.0` (`fd32d9d`). Additive, docs/test/gate change with one
behaviour alignment in the three shells. No theme/motion/runtime/version change;
no breaking public API change (`onBack?: () => boolean` stays).

## Why

Owner 2026-12-30: "有没有可能，你用 https://nsh.dev/docs/navigation/ 来替代返回按钮，会更规范？"
— adopt the official nsh navigation docs' back contract instead of a hand-rolled
back button / always-on back interception.

The official navigation docs (`https://nsh.dev/docs/navigation/`) define:

- **`NavStack` / `NavPage`**: `popOnBack` (reactive boolean prop, default `true`,
  decided natively), `onBackPress` (reports every back press whether or not
  `popOnBack` let it pop), `onDismiss` (after the route is removed), `popOnSwipe`
  (gesture only). iOS/Android draw the system header's own back button; on the
  desktops and web the app draws the `header` slot with a back button calling
  `nav.pop()`.
- **Back precedence** (Android back / desktop back keys / browser back): top
  dialog → `BackHandler` press listeners (most recently added first; `true`
  consumes) → the top stack's top page (reports `onBackPress`, pops while
  `popOnBack` is true) → app exits.
- **`BackHandler` registration rule**: "While any listener is registered,
  Android's back gesture does not preview the pop, so register only while it may
  take the press." (docs' idiom: register inside an `effect`, only while
  `open()`/`selecting()` is true.)
- `popOnBack` is a **prop**, not a callback returning true/false, because the
  main thread never waits for app code.

Current gaps against that contract:

1. Every sg shell registers ONE `BackHandler.on("press")` listener for its whole
   mounted life — even when its own drawer/overlay is closed and no `onBack` is
   passed. It returns `props.onBack?.() === true` (i.e. `false` when omitted).
   Per the docs that permanently disables Android predictive-back preview for a
   consumer's `NavStack`; on nsh 0.12.0 a listener returning `false` also
   suppresses the default `NavStack` pop (upstream `longbridge/nsh#9242`,
   reproduced on 0.12.0 headless; on pinned 0.11.1 it still falls through).
2. The Preview `NavStack` specimen (`src/preview/specimens/batch2.tsx`) draws a
   hand-rolled external "Back" `Button` calling `state.pop()`, and its `NavPage`
   `header` is a bare title `View` with no back button — it never shows the
   official `NavPage` `popOnBack` / `onBackPress` / `onDismiss` contract or the
   header back button calling `pop()`.
3. The kit `NavPage` wrapper passes every prop through (so `popOnBack`,
   `onBackPress`, `onDismiss`, `popOnSwipe` already work — verified headless on
   both 0.11.1 and 0.12.0), but its doc comment does not state the official back
   contract.

## What changes

1. **Shells (`src/sg/layout.tsx`, `src/sg/native-shell.tsx`,
   `src/sg/unified-shell.tsx`)**: the `BackHandler.on("press")` listener is
   registered only while the shell can actually take the press — its own overlay
   is open (AppShell/NativeShell drawer, UnifiedShell overlay sidebar) OR the
   caller passed `onBack`. When the overlay is closed and `onBack` is omitted,
   NO listener is registered at all, so nsh's default back (top `NavStack` pop,
   else app exit; Android predictive-back preview) is untouched. While the
   overlay is open the listener closes it (UnifiedShell also reports
   `onCollapsedChange(true)`) and returns `true` without calling `onBack`; when
   `onBack` is provided and the overlay is closed it still returns
   `props.onBack?.() === true` (false/omitted falls through on pinned 0.11.1;
   `longbridge/nsh#9242` tracks the 0.12.0 regression). `onBack?: () => boolean`
   stays public for flat in-shell routing; the docs now state that page-level
   back interception belongs to `NavPage` `popOnBack`/`onBackPress`/`onDismiss`
   (and that `onBack` omits the listener when unused).
2. **Kit `NavPage` doc (`src/sg/kit/layout.tsx`)**: document the official back
   contract: `popOnBack` (reactive boolean, default true), `onBackPress`
   (reports every attempt), `onDismiss` (after pop), `popOnSwipe`;
   desktop/web `header` is app-drawn with a back button calling `nav.pop()`;
   iOS/Android use their system header's back button (`headerBackVisible`,
   `headerBackTitle`). No API change: all props already pass through.
3. **Preview `NavStack` specimen (`src/preview/specimens/batch2.tsx`)**: replace
   the hand-rolled external "Back" `Button` with the official mechanism:
   - the `NavPage` `header` becomes a Solid Glass page header row with a back
     control (`chevron-left`) shown while a page stands below (`state.routes()`),
     calling `state.pop()` (the docs' desktop/web pattern; iOS/Android keep the
     system header back button);
   - a guard control toggles `popOnBack={!guarded()}`; `onBackPress` counts
     every back press and reports whether it was blocked; when guarded, back
     keeps the page and an explicit "Discard and go back" action calls
     `state.pop()`; `onDismiss` counts dismissed pages;
   - keep the "Open details" push control; live readouts (routes, back presses,
     dismisses) + en/zh-CN copy under `catalog.spec.navStack.*`.
4. **Tests**: new `src/sg/kit/navpage-back.fixture.tsx` +
   `navpage-back.test.tsx` (kit `NavPage`/`NavStack`: default `popOnBack` pops +
   reports `onBackPress` + fires `onDismiss`; `popOnBack={false}` keeps the page
   and reports; desktop header back button pops; guarded → unguard → pop on
   macOS and android); `intent.test.tsx` adds/keeps the shell back routing
   behaviour (drawer open closes overlay without `onBack`, `onBack` true handles,
   false falls through to the NavStack pop, unmount removes listener); a panel
   test for the NavStack specimen (header back button, guard + `app.back()`,
   dismiss readout).
5. **Contract gate (`scripts/check-kit-contracts.mjs` rule (x))**: pin the
   conditional listener registration — each shell reads its overlay state and
   `props.onBack` and returns before `BackHandler.on("press")` when neither can
   take the press; the listener still closes the overlay first and returns
   `props.onBack?.() === true`; self-test negatives revert to an unconditional
   registration / drop the guard. Update rule header counts and total
   self-checks.
6. **Docs**: `INTEGRATION.md` (shared contract `onBack` paragraph, NavStack/
   NavPage catalog + next-release migration note), `AGENTS.md` bullet, README
   ×12 test counts, `src/preview/README.md` if it lists counts.

## Out of scope

- Removing `onBack?: () => boolean` (breaking; kept for flat in-shell routing,
  documented as not the page-level mechanism).
- Fixing `longbridge/nsh#9242` (upstream 0.12.0 regression; pin stays 0.11.1).
- Changing `NavStack`/`NavPage` runtime behaviour or adding a new kit component.
- Release/tag/Pages (next release bump happens in its own change).
