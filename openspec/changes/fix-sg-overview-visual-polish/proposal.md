# Change: Overview narrow-window responsive layout, visual evidence and polish (#24, #32, #33 Batch 3)

## Why

Issue #24 recorded that the Overview page (an older page predating the
container-query pass) still breaks at 420 pt: its hero uses absolute-positioned
fixed-width cards (240/250/230/176 at left 26/292/578/806) inside a 250 pt
tall frame, and the `compact()` branch only switches below the container-query
720 pt — at phone widths the hero shrinks into a single column, but the page
was designed for 720+ and the 420 case was reported squeezed/clipped. Also
recorded: Kit page lower sections captured ad hoc with dead column gaps in
Actions/Display, copy polish (zh punctuation, hero gradient small-text
contrast — `rgba(255,255,255,0.85)` on a bright orange/pink gradient), and
32px-icon inner contrast. `NativeShell` More-sheet grabber centering had only
visual verification (P3).

## What Changes

- Make Overview responsive at 420 pt (and 320/390/768): verify with the mobile
  test harness (`src/pages/mobile.test.tsx` already walks all pages at 320,
  390, 768 and asserts no overflow — extend with 420 and explicit Overview
  checks); fix any real overflow/clipping in the hero, the verdict rows, the
  changes grid (4 × `flexBasis: "48%"` cards) and the matrix rows. Use
  `containerQuery()` thresholds; keep the compact single-column branch.
- Rebalance the Kit page column gaps if present: check Actions/Display sections
  at wide widths (`gridStyle(flex, minWidth)`) and ensure rows don't leave
  dead columns (e.g. `display` badge/avatar/loading cards at 280–300 minWidth
  in a 3-col row); a modest layout tweak only, no content loss.
- Hero gradient small-text contrast: replace `rgba(255,255,255,0.85)` with a
  colour that clears contrast over the gradient (this is one of the few
  allowed non-token literals — a gradient overlay label — or add a token-based
  scrim; keep no raw hex if possible, or use `token("primary-foreground")` /
  white with a dark scrim). Measure with the contrast math in your head/simple
  script and note the number.
- 32px icon inner contrast: audit icon tiles / `Icon` usage at ~32 pt (Kit
  IconButton sizes, Icon page preview, shell compact rail, media) for inner ink
  contrast in light and dark; fix failing ones with `toneInk`/foreground tokens
  (check `src/sg/Icon.tsx`, `src/sg/kit/base.tsx` IconButton, `src/pages/Media.tsx`).
- zh copy polish in `locales/*.zh-CN.yml` (showcase/kit and any half-width
  colons/commas in prose; leave code/technical strings). Keep en/zh key parity.
- Add a NativeShell More-sheet grabber centering test (assert the grabber view
  is horizontally centered in the sheet — find it in `src/sg/native-shell.tsx`
  around `grabberContent` and give it a testID if needed).
- Capture and commit an updated visual evidence set for Kit (lower Navigation/
  Overlays/Motion sections) and Overview at 420 in `.agents/reports/2026-12-21-batch3/`
  if feasible in the worktree with the web dev server (use `nsh run --target
  web --port 1368x` and a browser screenshot; if capturing is not feasible in
  this environment, record what was verified headlessly and note the gap).
- macOS NativeShell native capture: `scripts/capture-macos.sh` exists; attempt
  the native capture only if the screen is unlocked and a window can be raised;
  otherwise keep documented-only and record in the change.

## Impact

Demo pages (`Overview.tsx`, `Kit.tsx`), locale copy, a test or two, optional
screenshot artefacts; no public `src/sg/**` API change unless an icon contrast
fix touches `IconButton` styles (public style fix allowed with tests).
