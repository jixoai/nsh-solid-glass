# Change: close the recorded `onItemIntent` platform-path test gap (Windows strip + phone tabs)

Test/docs-only patch on top of `sg-v2.9.8`: the `feat-sg-lazy-page-loading` limits record says "Windows nav strip / phone-tab intent paths are wired in `native-shell.tsx` but the live test covers the rail/sidebar rows (hover + Tab focus) only". This change adds the missing live headless coverage so the claim narrows to physical-host-only. Merged via PR #166 and released in `sg-v2.9.9`.

## Why

`onItemIntent` is a public additive prop documented on all three shells and wired on NativeShell's Windows horizontal nav strip (`native-nav-strip`) and phone bottom bar (`native-mobile-nav`). The headless suite already proves the rail/sidebar path in `src/sg/intent.test.tsx`; the two NativeShell-specific layouts have no intent test. Closing the gap keeps the "verified vs documented" boundary honest and catches regressions in those rows.

## What changes

- `src/sg/intent.fixture.tsx` (test fixture): let the test pick `NativeShell` for the Windows strip and phone paths (e.g. an env switch value or a layout hint; the fixture already runs NativeShell when `NSH_SG_INTENT_SHELL=native`).
- `src/sg/intent.test.tsx`: add live tests (headless nsh 0.11.0):
  - **Windows strip** (`platform: "windows"`, 1280×900): hovering a strip item (`id:native-nav-strip >> label:…`) fires `onItemIntent(id)`; focusing via Tab fires it; pressing still navigates.
  - **Phone tabs** (phone width 420×850): hovering/focusing a bottom tab (`id:native-mobile-nav >> label:…`) fires `onItemIntent(id)`; pressing still navigates. Headless phone idioms have neither a mouse (`app.hover` rejects per the testing docs) nor Tab focus stops on nsh 0.11.0, so the bottom-bar hover/focus wiring is measured on the same phone layout forced with `forceMobile` at 420×850 on a desktop engine, while the phone idiom pins press navigation; the docs record that boundary honestly instead of claiming hover/focus coverage there.
- Docs: narrow the `feat-sg-lazy-page-loading` limits in `AGENTS.md` and `INTEGRATION.md` once the tests are proven green (remove "but the live test covers the rail/sidebar rows only" if all paths are covered; otherwise say exactly which path remains unmeasured). Frozen historical clauses untouched.
- OpenSpec: this change's proposal/spec/tasks.

## Limits

- Headless nsh 0.11.0 only (same boundary as `intent.test.tsx`); physical-host hover/focus not re-captured.
- No `src/sg/**` production code change, no theme/motion/runtime/version change, no new public export.
