# Tasks: feat-sg-hud-primitives

- [x] 1.1 Add `signal`, `signal-soft`, `signal-line`, `hud-fill`, `hud-edge` to `theme/solid-glass.json` (light + dark) and record them in `theme/solid-glass.lock.json` derived + tokenCounts; update `scripts/check-contrast.mjs` with HUD text/mark/token-semantics probes and self-tests.
- [x] 1.2 Add `MOTION.hud` 220, `MOTION.hudMorph` 280, `MOTION.hudPanel` 260, `MOTION.breath` 4800 to `src/sg/motion.ts`.
- [x] 1.3 Add `hudSurface()` and `hudBackdrop()` to `src/sg/materials.ts` (platform material + opaque fallback) and pure `hudWindow()` to `src/sg/window.ts` (anchor, shadowMargin, clamping); unit tests in `src/sg/window.test.ts` / `src/sg/index.test.ts`.
- [x] 2.1 Add `src/sg/kit/hud.tsx` with `Waveform` + pure `AudioLevel` helper object (Canvas 60fps, envelopes, level smoothing, bands, reduced-motion static frame, rAF cleanup).
- [x] 2.2 Add `LiveTranscript` (live region, 2-line clamp, hidden measure overflow, expandable toggle, CJK/long wrap, partial busy, empty no space).
- [x] 2.3 Add `InlineConfirm` (alertdialog, default deny, 10s shared countdown digit/bar, initial focus deny, Esc deny, Tab/Shift+Tab focus trap, no global Enter/Return approve, confirmKey null default, idempotent callbacks, disabled after resolve, reduced-motion countdown).
- [x] 2.4 Forward optional `ref` on kit `Button` for programmatic focus.
- [x] 3.1 Export new components/helpers/types from `src/sg/index.ts`; add `AudioLevel`, `hudSurface`, `hudBackdrop`, `hudWindow` to the kit-coverage allowlist; extend `check-kit-contracts.mjs` with HUD safety/motion/material contracts + self-tests.
- [x] 3.2 Add preview category `hud`, manifest entries (`Waveform`, `LiveTranscript`, `InlineConfirm`), live specimens in `src/preview/specimens/hud.tsx`, registry wiring, en/zh-CN catalog/spec/variant copy; update panel count tests and preview README.
- [x] 3.3 Add `src/sg/kit/hud.fixture.tsx` + `hud.test.tsx` covering Waveform reduced-motion/work counts/AudioLevel, LiveTranscript layout stability/clamp/CJK/expand/empty/partial, InlineConfirm default-deny/Enter/Tab trap/Esc/timeout/focus/alertdialog/reduced motion.
- [x] 3.4 Update `INTEGRATION.md` module table, component catalog, HUD material/tokens/safety/platform docs, deferred #109/#110 composition plan; update `AGENTS.md` HUD rules and README counts (257→260 components, 32→33 modules, 122→125 preview entries).
- [x] 3.5 Visual evidence: preview entries Waveform (listening), LiveTranscript (partial) and InlineConfirm (default) in light/dark plus the HUD fixture, captured through `nsh test --target windows` into `.agents/reports/2026-12-21-sg-hud-primitives/` (gitignored, as the repo records evidence there); macOS and web hosts are UNCOVERED on this machine (web runtime not installed, macOS unavailable). Headless tests cover behaviour and styles; lint/corners/motion cover static rules.
- [x] 4.1 Run `nsh check`, targeted HUD tests, `nsh test .` (356 tests), `nsh build`; all `scripts/check-*.mjs` (+ self-tests), `lint-solid-glass --root .` (+ self-test), `check-upstream-pin --local` and `--check` (network).
- [ ] 4.2 Commit, push branch, open PR with marker `🤖jixoai/nsh-solid-glass@wheat7⌨️` and Refs #104–#110; record target tag `sg-v1.12.0` and deferred notes (#109/#110).
- [ ] 4.3 Independent review and merge/tag by the coordinator (not done in this PR).
