# Change: Windows 11 Mica window-backdrop path for NativeShell

## Why

A real Windows 11 consumer (a Windows 11 native desktop consumer, downstream report) needs the Windows 11 **Mica**
window material under the `NativeShell` floating canvas. The current floating chrome
either mounts a per-view `windows={{ backdrop: { material: "blur" } }}` host blur behind
the chrome (a see-through blur, not Mica) or paints an opaque classic chrome; a consumer
that declares the window-level `"backdrop": "window"` Mica material in `nsh.json` has no
way to let it show through the floating chrome with a readable token wash.

## What Changes

- Add `windowBackdrop?: "blur" | "window"` to `NativeShell` (default `"blur"`, unchanged).
  With `floatingCanvas` + native glass on Windows, `"window"`:
  - paints the chrome with the new `floatingWindowChrome()` token wash (40% `background`
    mix, no `backdropFilter`);
  - omits the per-view `windows={{ backdrop: { material: "blur" } }}` on `native-chrome`;
  - keeps the floating card's opaque `floatingSurface()` fill for a readable page.
- Export `floatingWindowChrome()` from `src/sg/materials.ts` through `src/sg/index.ts`
  and allowlist it in `scripts/check-kit-coverage.mjs`.
- Add `src/sg/native-shell-floating-mica.fixture.tsx` and tests proving the Windows wash,
  the unchanged default blur path, macOS unchanged and the `nativeGlass={false}` fallback.
- Document the Mica window wiring (`transparent: false`, `"backdrop": "window"`, hidden
  title bar, native caption controls) in `INTEGRATION.md`, `AGENTS.md`,
  `research/platform-matrix-0.10.md`, the platform page locales and the README release
  mentions; bump the public release to `sg-v1.9.0`.

## Impact

- Additive public API on `NativeShell` + one exported material; no theme token, motion,
  runtime pin or existing-shell behavior changes. The default `"blur"` path, macOS,
  Linux/web/iOS and `nativeGlass={false}` are unchanged.
