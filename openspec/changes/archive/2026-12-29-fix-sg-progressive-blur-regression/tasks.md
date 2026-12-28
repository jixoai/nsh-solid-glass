# Tasks: fix-sg-progressive-blur-regression

Patch on top of `sg-v2.9.13` (Owner report 2026-12-29: remove the injected base Views, fix the washed host surface). No theme/motion/runtime/version change.

- [x] Diagnose: MagicUI source check (`/tmp/magicui-pb.tsx`) — `buildRows` matches at N=8 (`band = 100/count = 12.5`, 4-stop mask, last layer 87.5→100, blur doubling); default 8 layers / 64 px kept.
- [x] Remove `rampBaseStyle` (`src/sg/progressive-blur.tsx`), `SidebarBlurBase` (`src/sg/shell-core.tsx`), the shell base helpers/usage (`layout.tsx`, `native-shell.tsx`, `unified-shell.tsx`), the rail base Views (`src/sg/preview/panel.tsx`), stage bases (`src/pages/ProgressiveBlur.tsx`), Layout panel bases (`src/pages/Layout.tsx`), specimen base (`src/preview/specimens/shell.tsx`).
- [x] Add `src/sg/ground.tsx` (`groundedFill`, `groundedSurface`, `PageGroundProvider`, `pageGround`) and ground host surfaces: rail Panel, three sidebars, PB stages, Layout panels, specimen; wire `ground` through `PagedContent`/`FilledContent` → `PageStack`'s `ground` prop, which wraps both the live `renderPage` page and the outgoing clone in `PageGroundProvider` (lazy child); shells pass `floating ? [card] : []` / `[contentFillFor()]`. Add page-ground readouts to shell fixtures and a grounded PreviewPanel fixture; extend `layout.test.ts`/`native-shell.test.tsx`/`shell-parity.test.tsx`/`preview/panel.test.tsx`/`shell-core.test.ts`.
- [x] Update tests (`progressive-blur.test.ts` MagicUI count-8 reference, `index.test.ts`, `sidebar-blur.test.tsx`, `preview/panel.test.tsx`, `native-shell.test.tsx`, `unified-shell.test.tsx`), maintaining 715 tests / 77 files.
- [x] Rewrite `scripts/check-kit-contracts.mjs` rule (w) (61 probes + 55 self-test cases → 705 self-checks), drop `rampBaseStyle` from `scripts/check-kit-coverage.mjs` ALLOWLIST.
- [x] Docs: `AGENTS.md`, `INTEGRATION.md`, `research/liquid-glass.md`, `research/platform-matrix-0.10.md`.
- [x] Gates: `nsh check`, `nsh test .`, `nsh build`, every `scripts/check-*.mjs` + `--self-test`, `lint-solid-glass --root .`, `git diff --check`; Chromium pixel probes on the packaged web build.
- [x] Commit + push branch `fix-pb-magicui-parity`, open PR against main with the marker. No merge, tag or release.
- [x] Independent review: round 1 NEEDS FIX (`PageGroundProvider` dead code as `PageStack` child, docs overclaim, gate wiring, migration note/breaking classification) → fix `53602d6` → delta MERGE (P0/P1/P2 = 0) → rebase-merge PR #181 `53c568c` (`53d9dde` + `53c568c`); archived `2026-12-29-fix-sg-progressive-blur-regression`.
