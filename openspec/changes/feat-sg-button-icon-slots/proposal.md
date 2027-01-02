# Change: Button head/tail icon slots + rounded-end optical padding

Owner 2027-01-03 (issue #225, reference video BV1CS27zREuP "圆角按钮里的字为什么显挤？").
On top of `sg-v2.14.1` (branch `feat/sg-button-icon-slots`). Additive public API; no breaking
change; no theme/motion/runtime/version change.

## Why

Owner ask (issue #225): "我希望我们的 button 组件原生支持图标 ... 按钮的头尾都要支持自定义图标".
1. `Button` (`src/sg/kit/base.tsx`) and `Btn` (`src/sg/ui.tsx`) only take a Lucide `IconName` on
   `icon`/`iconRight`; a caller cannot put a custom node (a brand mark, an avatar, a counter, a
   custom Canvas) in the head or tail icon slot with the fixed icon box and the same press/layout
   behaviour. `IconButton.icon` has the same restriction.
2. The reference video shows a 40 pt pill (r = 20) with 16 pt horizontal padding still feeling
   crowded at the text end: the rounded end pulls its edge inward near the text block's top/bottom
   edge by `r - sqrt(r² - (contentHalf)²)` (≈ 3 pt for a 15 pt label), so the text end needs
   ≈ +4 pt (16 → 20); an icon end instead aligns the icon centre to the cap centre
   (`capRadius - iconSize / 2`: a 24 px icon in r = 20 → 8 pt), keeping the gap unchanged. A
   square custom node at a pill end needs its own inset and a `concentric(R.pill, pad)` radius
   (documented guideline, not auto-drawn by Button — the video's album-cover example).

## What changes

- **Internal `src/sg/button-slots.tsx`** (not exported from the barrel, like `./capsule` and
  `./ground`): `BUTTON_LINE_HEIGHT = 1.2` (the real laid-out label line box; the label sets no lineHeight), `ButtonShape = "control" | "pill"`,
  `ButtonIcon = IconName | JSX.Element`, `hasButtonSlot`, `buttonContentHeight(fontSize, iconSize)`
  = `max(fontSize * 1.2, iconSize)`, the pure geometric `opticalEndInset(radius, height,
  contentHeight)` (`cap = min(radius, height / 2)`, `content = min(contentHeight, height)`,
  `top = (height - content) / 2`, `depth = max(0, cap - top)`, `inset = round(cap - sqrt(max(0,
  cap² - depth²)))`, non-finite/non-positive → 0), `buttonLeftEnd`/`buttonRightEnd`,
  `buttonEndPadding` (empty end → base pad; control end → base +
  `opticalEndInset(R.control, height, contentHeight)`; pill icon end → `round(max(0, height / 2 -
  iconSize / 2))`; pill content end → base + `opticalEndInset(height / 2, height, contentHeight)`),
  and `IconSlot` (a string name draws through `Icon` with the old size/tint; any custom node
  renders as-is in a fixed `size × size` View, centred, `flexShrink: 0`, `pointerEvents: "none"`
  so the button keeps the press).
- **`Button` / `IconButton` / `Btn` / `LiquidButton`**: `Button.icon`/`iconRight`,
  `IconButton.icon`, `Btn.icon` (+ additive `iconRight`) and `LiquidButton` (fallback + native)
  take `ButtonIcon`; `Button`/`Btn` gain additive `shape?: "control" | "pill"` (default
  `"control"`; `"pill"` = `corners(R.pill)`); per-end `paddingLeft`/`paddingRight` replace the flat
  `paddingHorizontal`; slot order stays `leading → icon/spinner → label → children → iconRight →
  trailing`; `loading` still takes only the head slot and `iconRight` keeps rendering; the capsule
  spread stays LAST in every style array (rule ag). `opticalEndInset` and the two types are
  re-exported from `kit/base.tsx` (barrel via `export * from "./kit/base"`, allowlisted in
  `check-kit-coverage`). `LiquidButtonProps` omits `shape` from `ButtonProps` and maps capsule →
  `shape="pill"` on its fallback `<Button>` and its native end padding, rounded → control (11).
- **Tests**: `src/sg/kit/icon-slots.fixture.tsx` + `icon-slots.test.tsx` (10 tests: pure
  `opticalEndInset` table + edge cases; custom head/tail order and fixed boxes; string `IconName`
  still through `Icon`; loading head-only + `iconRight`; sm/lg boxes, icon-only, `IconButton`
  custom node; measured md/sm/lg pill-vs-control end gaps; `Btn` head+tail+pill; `LiquidButton`
  fallback and macOS 27 native tiers); `liquid.test.tsx` fallback radius expectations updated
  (capsule 999, rounded 11); Preview `panel.test.tsx` Button variant test; mobile Media page
  control rows wrap at 320 px (the new `Btn` end padding made the fixed video row overflow by
  9 px; `flexWrap: "wrap"` + `minWidth: 0` on the status text fixes it).
- **Preview**: Button manifest gains `pill` and `custom-icon` variants (5 → 7;
  `preview.variant.customIcon` en + zh-CN, 4001 → 4002 i18n keys); the specimen uses the real kit
  `Button` for both.
- **Contract gate rule (ah)**: 54 `problems.push` probes + 47 self-test negatives (985 → 1032
  self-checks). **Docs**: AGENTS.md bullet + current counts, INTEGRATION catalog / Action slots /
  next-tag migration note on top of `sg-v2.14.1`, skill `components.md`/`upgrading.md`,
  `llms.txt`/`llms-full.txt` regenerated (153 480 B ≤ 153 600 B bound), README ×12 test counts.

## Scope notes

- `Button`/`Btn` do not auto-draw or auto-inset square custom nodes at pill ends; the guideline
  (inset the node, `concentric(R.pill, pad)` radius) is documented in the code comment and
  INTEGRATION.
- No theme token, material, motion, runtime pin or `SG_VERSION` change. The capsule radius still
  wins last for in-capsule actions. `leading`/`trailing` remain unwrapped arbitrary nodes.
- Limits: headless nsh 0.11.1 geometry only (pure table + measured gaps); no real-host screenshot
  re-measure.
