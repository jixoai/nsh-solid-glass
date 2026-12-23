# Change: upgrade to nsh 0.11.0 and add gradient text (`backgroundClip: "text"`)

## Why

The Solid Glass AI elements were traced from upstream's own agent set, but one upstream capability was
omitted: the `status-shimmer` gradient-clipped text used by `TurnStatus` and the streaming `Reasoning`
summary. nsh 0.10.1 had no `background-clip: text`, so those labels fell back to a static muted text.
nsh 0.11.0 (`02c8f4f`) adds `backgroundClip: "border-box" | "text"` on every platform (plus `clipPath`,
`fontVariationSettings` and the `ShortcutInput` base component), so the runtime pin moves and the missing
capability is implemented.

## What changes

- **Runtime pin 0.10.1 (`b799cb0`) → 0.11.0 (`02c8f4f`)** across the docs, locales, shell chips, CI,
  `check-nsh-release.mjs`, platform facts and research notes. `nsh check`, `nsh test .` and `nsh build`
  pass under 0.11.0; nothing in the 0.11 base declarations broke this app.
- **Public `GradientText`** in `src/sg/kit/base.tsx` (barrel wildcard; no new module) with the pure
  `gradientTextStyle({ tone, angle, stops })` recipe. It renders a real `Text` with
  `color: "transparent"`, a token-built `linear-gradient` and `backgroundClip: "text"`. Tones
  `brand`/`signal`/`foreground`/`shimmer`; type props (`fontSize`/`fontWeight`/`lineHeight`/`numberOfLines`),
  `style`, `testID`, `accessibilityLabel`. The text stays selectable and readable to assistive technology.
- **AI wiring**: `TurnStatus`'s label is `GradientText tone="shimmer"` (12.5/18, one line, truncating);
  `Reasoning`'s streaming summary is the same gradient, and its rest state stays `muted-foreground`.
  The `shimmer` preset is upstream's exact `.status-shimmer` palette
  (`muted-foreground 35% → foreground 50% → muted-foreground 65%`, 100°).
- **Token discipline**: every stop is a theme token or the shared `toneInk()` readable mix. Raw `brand`
  (2.17:1 light) and `signal` (4.10:1 light) are below AA as text, so the brand/signal presets use
  `toneInk("brand")`/`toneInk("signal")`; `toneInk` gains the `signal` token. `foreground`,
  `muted-foreground` and the shimmer stops clear AA on background/card/panel in both schemes.
- **Preview**: a new `display` entry `GradientText` (variants `brand`/`signal`/`foreground`/`shimmer`,
  state `default`) with a live specimen and en/zh-CN copy.
- **Tests and gates**: a live `base.test.tsx` test (text renders, transparent resolved ink, tone switch,
  the pure recipe's `backgroundClip: "text"`/`linear-gradient`/shimmer stops), updated `check-ai-parity`
  probes (112), a contrast-gate measurement of every gradient stop (+ the source recipe), a contract-gate
  rule for the helper and the AI wiring, and the coverage allowlist for `gradientTextStyle`.
- **Docs/counts**: README ×12, AGENTS, INTEGRATION catalog and `research/solid-glass-ai-parity.md`,
  `research/platform-matrix-0.10.md` (content updated to NSH 0.11.0, filename kept for links) and the
  small `src/sg/**` version comments.

## Non-goals

- **No shimmer sweep animation.** nsh 0.11.0 has no `backgroundPosition`/`backgroundSize`, no custom
  keyframes (only `spin`/`ping`/`pulse`/`bounce`) and `transitionProperty` does not animate
  `backgroundImage`; `maskImage` masks the whole view (glyphs included), so it cannot move a highlight
  inside the glyphs. The static mid frame is delivered and the sweep is recorded as a limitation.
- No new theme token (the `signal` ink reuses `toneInk`'s 40/60 recipe), no file asset, no new module,
  no SG version bump or tag in this change (the public-surface tag is a later release decision).
- No mutation of frozen `sg-v2.2.0` migration notes.

## Success criteria

- `nsh check`, `nsh test .` (522 tests / 57 files), `nsh build` and every repository gate plus
  `--self-test` are green under nsh 0.11.0.
- `GradientText` renders live text with transparent ink and a token gradient clipped to the glyphs; its
  recipe returns `backgroundClip: "text"` and no literal hex.
- `TurnStatus` and the streaming `Reasoning` summary carry the upstream shimmer palette; the idle
  summary stays muted.
- The Preview catalog reports 133 entries / 271 components in 35 modules, and the coverage gate finds
  every public component catalogued, documented and tested.
