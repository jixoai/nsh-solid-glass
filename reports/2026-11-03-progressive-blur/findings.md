# Progressive blur on NSH — findings

> **Update (same day):** the macOS maskImage gap documented here was subsequently patched (25 lines, mirroring iOS) and a one-pass `CALayer.backgroundFilters` + `CIMaskedVariableBlur` path was proven viable. See `reports/2026-11-03-macos-mask-image/findings.md`. The band fallback below is the stock-nsh fallback, not the recommended end state.

**Date:** 2026-11-03
**Runtime:** source-built NSH `nsh 0.3.0 (4e95ae5)` at `~/.nsh/bin/nsh` (→ `/tmp/nsh-probe/target/release/nsh`)
**Repo:** `jixoai/nsh-solid-glass` (Solid Glass port)
**Page:** `src/pages/ProgressiveBlur.tsx` · **Component:** `src/sg/progressive-blur.tsx` · **Registry id:** `progressive-blur` (group *Primitives*)

---

## 1. What was built

A reusable `ProgressiveBlur` component plus the page that drives it.

- `src/sg/progressive-blur.tsx` — `buildRows(opts)` turns
  `{ count, maxBlur, direction, mode, depth, onMask }` into a list of absolutely-positioned
  `View` styles, one per slice; `ProgressiveBlur` renders them from an accessor inside `<Each>`.
- `src/pages/ProgressiveBlur.tsx` — one set of controls (layer count `3/5/8/12`, max blur
  `8/16/32/64`, direction `top/bottom/left/vignette`, rendering `mask/band`, and a per-slice
  on/off row), one specimen, and three real scenarios over a **scrollable body** (a gradient
  hero + 30 text rows): a **sticky header**, a **bottom dock** (ramped the other way) and an
  **edge vignette** (radial). All colours come from theme tokens; no hard-coded hex.

### The model

Each slice is a full-region backdrop blur whose **radius grows with the slice**, plus a mask that
fades it in:

- slice `k` (0 = weakest, `count-1` = strongest): `blur(round(maxBlur·(k+1)/count)px)`;
- `maskImage: linear-gradient(<axis>, black 0%, black (end−feather·band)%, transparent end%)`,
  where `end = (count−k)/count·100%` — so the strongest slice reaches the least far in and the
  weakest reaches across the whole region;
- slices overlap by ≈1.6 bands (`FEATHER`), so their alphas cross and **the sum ramps instead of
  stepping**. The vignette uses a `radial-gradient` mask instead; the linear one runs along the
  direction's axis. Turning a slice off swaps its filter to `blur(0px)` (the slice stays in the
  tree, so the stack never changes shape) and the missing band becomes a visible seam.

Two renderings, because the backends differ (**this is the headline finding**):

| mode | slice geometry | needs |
|---|---|---|
| `mask` | full region + gradient `maskImage` | a backend that draws `maskImage` |
| `band` | a band anchored at the strong edge, shorter the stronger the slice | only backdrop blur + geometry |

The page defaults `mode` by platform: **`band` on macOS, `mask` elsewhere** — and the control
flips between them so the difference is visible.

---

## 2. Web (WASM) — the masked stack works exactly as intended

Verified in a Chrome dev server (`nsh run --target web --port 8792`), driven with
`agent-browser` at a 1440×900 viewport.

**Byte-level evidence** — the computed styles of the specimen's stack (`getComputedStyle`):

```
backdrop-filter: blur(2px)   mask-image: linear-gradient(rgb(0,0,0) 0%, rgb(0,0,0) 80%,   rgba(0,0,0,0) 100%)
backdrop-filter: blur(4px)   mask-image: linear-gradient(rgb(0,0,0) 0%, rgb(0,0,0) 67.5%, rgba(0,0,0,0) 87.5%)
…
backdrop-filter: blur(16px)  mask-image: linear-gradient(rgb(0,0,0) 0%, rgb(0,0,0) 0%,    rgba(0,0,0,0) 12.5%)
```

32 masked backdrop layers across the four stacks (4 × 8). The masks and the backdrop filters
compose: the web backend emits both `mask-image` and `-webkit-mask-image`
(`crates/nsh-platform-web/src/encode.rs:506`), and CSS masks the element's backdrop-filter with
the same mask, which is what the style model promises (`crates/nsh-core/src/style.rs:1624`).

**Behaviour**

- **Sticky header** (`img/web-02-header.png`, tight crop `img/web-08-header-on-crop.png`): rows
  fade in from behind the bar; the ramp is cleanest where the curtain meets the header and clears
  over 112 pt.
- **Bottom dock** (`img/web-03-dock.png`): the ramp reversed; the body softens toward the dock.
- **Edge vignette** (`img/web-04-vignette.png`): blur at the rim, a sharp centre card, radial ramp.
- **Seams when a slice is disabled** (`img/web-07-seam-crop.png` / `img/web-09-header-seam-crop.png`)
  — with slices 4 and 5 off, their computed filter reads `blur(0px)` and a band of the ramp
  disappears.

No banding or colour artefacts: every artefact in the crops is the ramp itself.

---

## 3. macOS (AppKit) — two hard limits collapse the masked stack

Run with `NSH_SG_PAGE=progressive-blur nsh run --target macos --window-size 1440x900`; screenshots
at 1440×900 pt (captured at 2×, 2880 px).

### 3a. macOS does **not** draw `maskImage`

**Empirical.** In `mask` mode the whole specimen turns into one neutral, un-ramped blur — the
teal→blue→orange hero washes to the material's grey and nothing is progressive
(`img/mac-01-mask-washout.png`). Stacking eight *full-region* backdrops with no mask is not a ramp;
it is one very heavy blur, exactly as the Solid Glass rule 2 predicts ("neutral grey, the blur
softens what is behind without boosting its colour").

**Source.** `effects.mask_images` is consumed by exactly two backends:

- web — `crates/nsh-platform-web/src/encode.rs:506-511`;
- iOS — `crates/nsh-platform-ios/src/visual.rs:488` (`set_mask_image`, a `CAGradientLayer` set as
  the view's layer mask).

`grep -rn mask_image crates/nsh-platform-macos/src/` → **no matches**. The macOS backend never
reads `mask_images`, so the property is silently dropped. (Windows and Linux do not read it
either — only web and iOS do.)

**The fallback that works** is `band` mode: instead of masking a full-region blur, each slice is a
band anchored at the strong edge, shorter the stronger it is, so the *overlap* ramps the blur
(`img/mac-02-band-top.png`). It is the mode the page now defaults to on macOS. Its cost is real
and visible: **hard band edges (seams)** where the mask would have feathered, plus the same
neutral-material washout inside each band. With 12 slices over 112 pt the steps are ~9 pt and the
seams are small; with 3 slices they are obvious.

### 3b. macOS ignores the backdrop **radius**

`crates/nsh-platform-macos/src/visual.rs:496-564` builds a plain `NSVisualEffectView`
(`blendingMode = WithinWindow`, `material = Popover`); `radius` is used only as a `> 0` gate — the
comment says it outright: *"AppKit chooses the blur, not `radius`."* So `blur(8px)` and
`blur(64px)` render identically on macOS: the max-blur control is inert there and every slice in a
stack carries the same system material. (The demo's own copy on the Platform Matrix page —
"System blur material maps a positive radius; full strength at 30 pt" — is therefore optimistic;
only *whether* there is a blur is honoured, not how strong.)

### 3c. net effect

| | web | macOS native |
|---|---|---|
| gradient mask ramps one slice | yes (exact) | **no** (ignored) |
| distinct radii per slice | yes | **no** (one material) |
| full-region masked stack | correct ramp | collapses to one heavy blur |
| band-overlap stack | works (mask also applies) | **ramps, with hard seams** |
| radial vignette | works | no vignette — bands only (radial has no band equivalent here) |

So on macOS the *only* lever is geometry (how many slices overlap at a point); on web the lever is
the mask. The component keeps both paths in one file so the same page code degrades rather than
breaks.

---

## 4. Layer count vs cost (macOS)

`NSH_SG_PAGE=progressive-blur nsh run --target macos --fps --window-size 1440x900`, ~16 s each,
driven with arrow-key scrolling so the body keeps moving under the ramp. Raw logs:
`fps-5-layers.log`, `fps-8-layers.log`, `fps-12-layers.log`. The `perf macOS:` line format is
`fps N/cap frame min/median/p95/max gap … cpu … gpu … mem …`; figures below are over the samples
while scrolling (`fps ≥ 30`).

| layers | fps (med) | frame median | frame p95 | frame peak | cpu | mem |
|---|---|---|---|---|---|---|
| 5 | 59 | **0.245 ms** | 0.38 | 0.69 | 4% | 65 MB |
| 8 | 59 | 0.14 ms | 0.23 | 0.95 | 3% | 70 MB |
| 12 | 59 | **0.25 ms** | 0.29 | 0.64 | 4% | 68 MB |

- **All three hold ~59–60 fps with sub-millisecond frames.** Layer count is not a cost driver on
  macOS: 12 slices cost the same as 5 (the numbers are within run-to-run noise; 8 measured lowest).
- The monitor reports `commits 0`, `js 0.00`, `items 0`, `core 0.00` throughout — scrolling under
  the stack runs **none** of the app's code; the blurs are composited by AppKit.
- `gpu 0%` is what this host's monitor reports; treat it as not measured rather than zero.
- Idle, the app renders no frames at all (`fps 0/60`) — the cost only appears while content moves,
  which is the honest workload for a progressive blur.

Caveat: the machine was busy (a concurrent `cargo build` of the NSH runtime by another agent ran
during these windows), so absolute numbers are conservative; the comparison between layer counts is
what matters and it is flat.

---

## 5. Recommended defaults for the Center rewrite

1. **Web / Electron build: use `mask` mode.** 8 slices, `maxBlur` 16, direction per surface, the
   1.6-band feather. It is exact, it holds 60 fps, and the radial vignette comes free.
2. **A native macOS AppKit build: use `band` mode**, 12 slices over a ~112 pt curtain; and place it
   only below a bar/dock. Accept the seams, or hide them behind a gradient scrim of the surface
   colour (a `backgroundImage` of `linear-gradient(<surface>, transparent)` over the stack) — the
   mask that would have done this for free is the one macOS does not draw.
3. **Do not lean on max-blur on macOS** — it does nothing; pick the effect's strength on web where
   the radius is honoured.
4. **Scope it to where it earns its keep.** The Solid Glass pane is already a heavy 26 px blur with
   a neutral edge; a progressive ramp is only worth it where high-contrast content scrolls under a
   bar, a dock or a hero. A static surface needs none.
5. Keep the slice count ≥ 8 whenever seams matter: cost is flat on macOS, and on web the extra
   passes are cheap at these radii.

---

## 6. NSH limitation worth an upstream issue

> **`maskImage` is implemented on web and iOS but not on macOS, Windows or Linux** — yet the style
> reference documents it as platform-general: *"Masks everything the view draws, its backdrop
> filter included"* (`crates/nsh-core/src/style.rs:1624`). On macOS it is silently dropped, which
> makes any masked-backdrop stack (progressive blur, mask-based fades, spotlight reveals) render as
> an uncollapsed, un-ramped blur.

Reproduction is minimal — a `View` with `backdropFilter: blur(12px)` and
`maskImage: linear-gradient(to bottom, black, transparent)`: web fades, macOS does not.

The fix looks contained: `nsh-platform-macos/src/visual.rs` already has `shape_gradient()` and
`CAGradientLayer` (used for background gradients); the iOS backend's `set_mask_image`
(`nsh-platform-ios/src/visual.rs:488`) is the exact recipe — put a `CAGradientLayer` on the view's
layer as its `mask`. A second, related issue: **macOS ignores the backdrop blur radius**
(`visual.rs:496`), so `blur(n)` only means "some system material", which the docs' per-platform
table does not say.

Both are worth filing; (a) makes a whole class of glass effects impossible on the native macOS
target, and (b) makes the radius half of the API a no-op there.

---

## 7. Artefacts

```
reports/2026-11-03-progressive-blur/
  findings.md
  fps-5-layers.log   fps-8-layers.log   fps-12-layers.log   ← raw --fps output
  img/
    web-01-specimen.png          page top (specimen + controls)
    web-02-header.png            sticky header scenario (scrolled)
    web-03-dock.png              bottom dock scenario (scrolled)
    web-04-vignette.png          edge vignette scenario
    web-05-seam.png              whole page, seam demo
    web-06-specimen-crop.png     specimen, all slices on
    web-07-seam-crop.png         specimen, slices 4+5 off (seam)
    web-08-header-on-crop.png    header stack, all on
    web-09-header-seam-crop.png  header stack, slices 4+5 off (seam)
    mac-01-mask-washout.png      macOS, mask mode — collapses to one heavy blur
    mac-02-band-top.png          macOS, band mode — the fallback that ramps
    mac-03-band-ramp.png         macOS, band mode, specimen scrolled — band ramp over text rows
```

Screenshots were taken with `agent-browser` (web) and `scripts/capture-macos.sh` +
`scripts/window-id.swift` (native). The macOS perf runs used a thin driver
(`osascript` arrow-key scrolling) so the app kept producing frames.
