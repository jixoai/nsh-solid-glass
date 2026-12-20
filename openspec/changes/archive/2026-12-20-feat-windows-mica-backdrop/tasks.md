# Tasks: feat-windows-mica-backdrop

- [x] Add `windowBackdrop?: "blur" | "window"` to `NativeShell`; Windows native-glass `"window"` washes Mica with `floatingWindowChrome()` and skips the per-view host blur; card stays opaque/readable.
- [x] Export `floatingWindowChrome()` from `materials.ts` through the barrel; allowlist in kit coverage gate; add index/material tests.
- [x] Add `native-shell-floating-mica.fixture.tsx` and tests for Windows wash, default blur unchanged, macOS unchanged, `nativeGlass={false}` fallback.
- [x] Update `INTEGRATION.md`, `AGENTS.md`, `research/platform-matrix-0.10.md`, platform locales and README release mentions; bump `src/sg/version.ts` + `nsh.json` to `sg-v1.9.0`.
- [x] Run `nsh check`, full `nsh test`, `nsh build`, all repository gates and self-tests; OpenSpec strict validate.
- [x] PR #89 merged (`39411aa`) after CI `nsh check · test · build` SUCCESS; independent review pending for the release cut.
