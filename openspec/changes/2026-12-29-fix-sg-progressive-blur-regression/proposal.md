# Change: fix the progressive-blur regression — remove injected band-base Views and ground host surfaces

On top of `sg-v2.9.13` (Owner report, 2026-12-29). Replaces the overlay base
approach from `fix-sg-progressive-blur-ramps` (sg-v2.9.12) with host-surface
grounding; the `buildRows` MagicUI algorithm and the scroll-driven reveal are
kept (verified against `/tmp/magicui-pb.tsx`).

## Why

1. **Unwanted base overlay Views.** The Owner saw `preview-rail-blur-base-top`
   and `preview-rail-blur-base-bottom` in the DOM and rejected the approach:
   "你根本没必要叠加 preview-rail-blur-base-top / -bottom，理解吗？" The same
   pattern existed in all three shells (`*-sidebar-blur-base-top/-bottom` behind
   `SidebarBlurBase`), the `ProgressiveBlur` page stages (`pb-stage-base`,
   `pb-edges-base-top/-bottom`), the `Layout` page panels
   (`layout-blur-base-top/-bottom`) and the Preview specimen
   (`preview-blur-base`), all driven by the public `rampBaseStyle` helper.
2. **Washed Preview rail look.** The base overlays flattened the bands to a
   single colour (light 243,244,248; dark flat 37–40) and made the rail read
   washed compared with `sg-v2.9.11`. The Owner's analysis: the parent container
   (dark `panel()` = `rgba(255,255,255,0.043)` + `backdropFilter: BLUR.pane`)
   has a pale fill and the masked child blur pulls that fill into its backdrop;
   the fix is an opaque底色 first and the pale fill on top, not a separate
   overlapping View.
3. **MagicUI algorithm check.** The Owner asked whether MagicUI's source was
   followed. `/tmp/magicui-pb.tsx` (blurLevels `[0.5,1,2,4,8,16,32,64]`,
   `lastStart = 87.5`, layer k `start = k * 12.5`, 4-stop band mask, last layer
   `transparent 87.5%, black 100%`, `to position`) matches our `buildRows` at
   `count = 8` (`band = 100 / count = 12.5`, blur
   `maxBlur / 2 ** (count - 1 - k)`, same last-layer clip); the defaults were
   already 8 layers / 64 px in `fix-sg-progressive-blur-ramps`. No algorithm
   change is needed.

## What changed

- **Removed:** `rampBaseStyle` from `src/sg/progressive-blur.tsx` (and its
  barrel export/tests/coverage allowlist); `SidebarBlurBase` and its base
  wiring from `src/sg/shell-core.tsx`; `railBlurBase`/`sidebarBlurBase` and
  `SidebarBlurBase` mounting in `src/sg/layout.tsx`, `src/sg/native-shell.tsx`
  and `src/sg/unified-shell.tsx`; the four overlay base Views in
  `src/sg/preview/panel.tsx` (`railBaseLayers`, `rail-blur-base-top/-bottom`);
  `stageBase`/`pb-stage-base`/`pb-edges-base-top/-bottom` in
  `src/pages/ProgressiveBlur.tsx`; `layout-blur-base-top/-bottom` in
  `src/pages/Layout.tsx`; `preview-blur-base` in
  `src/preview/specimens/shell.tsx`.
- **Added `src/sg/ground.tsx`** (internal, not in the barrel): `groundedFill(fill,
  ground)` returns `{ backgroundColor: token("background"), backgroundImage:
  one flat linear-gradient per [fill, ...ground] layer }` — the opaque底色 with
  the pale fill on top on the same element as the pane's `backdropFilter`;
  `groundedSurface(fill, blur, ground)` adds `blurStyle(blur)` through the
  central blur gate; `PageGroundContext`/`PageGroundProvider`/`pageGround()`
  carry the layers behind a page (`[token("card")]` on the floating canvas,
  `[]` or `[contentFillFor()]` on the classic column).
- **Grounded hosts:** the PreviewPanel rail `Panel`
  (`groundedSurface(token("panel"), BLUR.pane, pageGround())`), the three shell
  sidebars (`groundedSurface(sidebarFill, BLUR.pane, [])`), the `ProgressiveBlur`
  stages and `Layout` panels (`groundedFill(token("field"/"panel"), [token("card")])`),
  the Preview `ProgressiveBlur` specimen; `PagedContent`/`FilledContent` get an
  optional `ground` prop wrapping their body in `PageGroundProvider`; the three
  shells pass their page ground.
- **Kept:** `buildRows` MagicUI band masks, `rampMounted`/`rampProgress`
  reveal helpers, `ProgressiveBlur` `reveal`/`dir` translate with
  `motion(MOTION.base, MOTION.ease, "transform, opacity")` and opacity 1.

## Pixel evidence (Chromium 1440×900, web packages: old `sg-v2.9.11`, main
`sg-v2.9.13`, fix)

Preview rail (scrolled 220 px, top band y=8/20/40, body 120):

- dark: old 185/127/54 · body 39; main 40/35/34 · body 39; **fix 31/23/23 ·
  body 23 (classic) / 39–40 (floating canvas ground)**, matching old.
- light: old 235/247/241 · body 236–240; main 235/244/242 · body 236–240;
  **fix 229/236/236 · body 236–238** (no pale 244–248 band).
- UnifiedShell sidebar: dark 27 flat for old/main/fix; light old 218,222,231 →
  fix 219,221,226 (grounded over `background`).
- PB stage: dark old body 51 → main 37 (base flattening) → **fix 42** (grounded
  `field` over `card` with the hero intact); light old 251 → fix 249.

## Tasks

- [x] Diagnose root cause (base overlays + nested backdrop-filter translucent host) and verify MagicUI parity.
- [x] Remove `rampBaseStyle` / `SidebarBlurBase` / all injected base Views; add `src/sg/ground.tsx`; wire grounded host surfaces in rail, sidebars, PB page, Layout page, specimen and page-ground context in the shells.
- [x] Update tests (`progressive-blur.test.ts` MagicUI count-8 reference, `index.test.ts`, `sidebar-blur.test.tsx`, `preview/panel.test.tsx`, `native-shell.test.tsx`, `unified-shell.test.tsx`, `layout.test.ts`), keeping 715 tests / 77 files.
- [x] Rewrite contract gate rule (w) (55 probes + 50 self-test cases → 699 self-checks), remove coverage allowlist entry.
- [x] Update `AGENTS.md`, `INTEGRATION.md`, `research/liquid-glass.md`, `research/platform-matrix-0.10.md`; archive this change after merge.
- [x] Gates: `nsh check`, `nsh test .` (715/77), `nsh build`, every `scripts/check-*.mjs` + `--self-test`, `lint-solid-glass --root .`, `git diff --check`; Chromium pixel probes on the web package.
