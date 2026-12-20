# Change: platform facts, Layout readouts and fallback follow-ups (#14, #75)

## Why

Issue #14 registered the non-blocking follow-ups from the native-window-layout
review: the Android row in `research/platform-matrix-0.10.md` and locale copy
misstates the supported floor (`Android 12+`, iOS-only `30 pt`), the Layout
page's `Shell rail` readout hard-codes the expanded rail instead of following
the shell's actual collapsed state, the Layout page's narrow threshold (760)
does not trigger at the minimum 760x560 window, the AppShell dock ramp ignores
the explicit fallback mode, and several readout/title-bar facts lack tests.
Issue #75 needs the official NSH-only consumption boundary recorded in
`INTEGRATION.md`.

## What Changes

- Correct Android facts everywhere they repeat (`research/platform-matrix-0.10.md`,
  `locales/platform.*`, `locales/overview.*`, README if needed): Android 8+ is
  supported, blur is a system material from API 31, remove the iOS-only
  "30 pt" claim, keep the opaque fallback below API 31.
- Make the Layout page `Shell rail` readout follow the real shell state: add
  optional `defaultCollapsed`/`onCollapsedChange` to `AppShell` (mirroring
  `UnifiedShell`), pass it through the demo wrapper into a shared signal the
  Layout page reads; add tests.
- Raise the Layout page's narrow-layout threshold so the minimum 760x560 window
  stacks the panes (choose a value around 800–860 and cover it with a test).
- Verify AppShell/NativeShell left/right safe-area handling; fix any remaining
  gap and note the verification in the issue/change.
- Apply the `sidebarBlurMode` (or default `nativeMode()`) fallback mode to the
  AppShell dock ramp and NativeShell phone ramp so a GPUI/fallback host gets
  the opaque ramp; add tests.
- Add readout/title-bar tests that fail if the readout stops reflecting the
  actual state.
- Document in `INTEGRATION.md` that Solid Glass is NSH-only (no npm package,
  React or DOM adapter; non-NSH React/Vite apps are not supported — migrate to
  the nsh web target), closing #75.

## Impact

Additive AppShell props (`defaultCollapsed`, `onCollapsedChange`), demo/kit-copy
and research-doc corrections, Layout page threshold and readout behaviour,
fallback-mode propagation; no theme/runtime change.
