# macOS backdrop: Core Image instead of a system material — findings

**Date:** 2026-11-03
**Repo:** `jixoai/nsh-solid-glass` (Solid Glass demo)
**Checkout:** `/tmp/nsh-probe-mask`, branch `feat/macos-ci-backdrop` (off `feat/macos-mask-image`), local commits only, nothing pushed
**Host:** `nsh-macos-host` built from that branch (host sha `952af75c…`); "before" = the `maskImage`-only host (sha `2692c414…`), frozen under `/tmp/nsh-mask-ev/{patched,ci}`
**Question:** the macOS glass has a **base colour** (the AppKit material tint) while web's backdrop blur is transparent — can the ordinary `backdropFilter` be drawn with Core Image so the pane is transparent and only blurs?

**Answer: yes.** The tint is gone, corners and masks survive, stacked masked blurs still ramp, and the cost is in the same band as the material in every workload measured here.

---

## 1. What the patch does

`crates/nsh-platform-macos/src/visual.rs` — **188 insertions, 48 deletions, one file** (`git diff --stat`).

The old path put an `NSVisualEffectView` (Popover material, `WithinWindow`) below the content. AppKit then paints its own material over the backdrop — hence the dark tinted block — and it ignores the CSS radius. The patch draws the ordinary backdrop with Core Image instead:

- a layer below the content, frame = `local`, carrying `backgroundFilters`;
- `masksToBounds = true` is **mandatory** — Core Animation blurs the whole window's backdrop without it (measured in the earlier probe: a filter on the right half dropped the left half from lap 8.07 to 0.95);
- filters built from the CSS list: `CIGaussianBlur` for `blur()` (radius = CSS points × backing scale), `CIColorControls` for `saturate()` and `contrast()` — alpha is preserved, so the blurred backdrop stays transparent;
- clipped to the view's shape: `cornerRadius` + `masksToBounds` for a shared radius, a `CAShapeLayer` mask for differing corners;
- **no material**, so the view's own `backgroundColor` (the theme fill) is the only fill, exactly as on web.

`glassEffect` still uses `NSGlassEffectView` where AppKit has it (macOS 26). Without Core Image (`AnyClass::get("CIFilter")` is `None`) or for glass on a system without that view, the `NSVisualEffectView` material stands in as before (AppKit, not `radius`, choosing its blur). A `#[link(name = "CoreImage", kind = "framework")]` keeps the framework loaded, since nothing else links it and the class is looked up at runtime.

---

## 2. The tint is gone (Overview "material, live" rig)

Same pane, same bright gradient, macOS before (material) vs after (Core Image). The rig is `linear-gradient(120deg, #ff8a00 → #e52e71 → #7b2ff7 → #1fa2ff)` with four tinted panes.

**Control: pixels with no backdrop are untouched.** Between/around the panes the two captures are identical, so the change is the backdrop, not the capture:

| region | mean \|Δ\| | before RGB | after RGB |
|---|---|---|---|
| page background (below the rig) | **0.50** | 23,23,23 | 23,23,23 |
| bare gradient strip between panes | **1.63** | 43,39,42 | 45,40,44 |

**Panes** (connected components of the change, so each is a whole pane):

| pane (px) | before RGB | before sat | after RGB | after sat | Δlum |
|---|---|---|---|---|---|
| `panel` 480×300 | 128, 42, 115 | 86.8 | 198, 59, 160 | 145.2 | **+43.9** |
| `popover` 352×172 | 111, 54, 136 | 81.7 | 144, 70, 229 | 159.3 | **+47.0** |
| `card` 500×130 | 79, 38, 89 | 50.4 | 98, 47, 140 | 92.9 | +26.5 |

The material darkened and desaturated every pane (a grey-brown wash); the Core Image path lets the blurred gradient through. See `img/pane-corner-before-after.png`: the before pane is an **opaque dark-purple block**, the after pane is **translucent with the gradient showing through** — the Owner's "dark tinted block" vs a real glass pane. Corners are preserved (rounded on both).

**Against web**, sampling the same `panel` interior over the same gradient:

| | RGB | sat | lum |
|---|---|---|---|
| web (CSS `backdrop-filter`, transparent) | 229, 54, 92 | 177 | 125 |
| macOS **before** (material) | 127, 42, 117 | 86 | 95 |
| macOS **after** (Core Image) | 197, 59, 159 | 140 | 139 |

macOS-after sits in the web's regime (bright, saturated) where the material sat in a grey one. It is not pixel-identical to web — the rig's gradient runs across different widths on each, so the pane looks at a different part of the ramp (reddish vs magenta), and the web capture is a narrower viewport. The controlled before/after (same layout) is the load-bearing evidence; the web column is the intent.

---

## 3. Masked progressive blur still works (and now applies `saturate()`)

Progressive-blur page, RENDERING = mask, 8 slices / max 16 / top. Specimen stage sharpness bands (top→bottom) and saturation:

| | lap | sat | bands |
|---|---|---|---|
| BEFORE material | 0.62 | 18.0 | 0.04 0.03 0.11 0.18 0.15 3.22 |
| AFTER Core Image | 4.94 | 75.0 | 1.14 1.13 5.43 5.58 9.73 6.73 |

The ramp survives (blurred at the top, clearing downward), and the whole-image Δ is 20.9 because the material wash is gone: the panes are now crisp, colourful blurred glass. The `saturate(180%)` in the demo's `BLUR.pane` is now actually applied (`CIColorControls`), which the material path ignored (it only summed blur radii) — so saturation rises 18 → 75. This also means the CI blur is *lighter* than the material's: the material compounded to an AppKit-wide ~30 pt wash that no radius controlled, whereas the CI radius is the CSS radius. Faithful, and tunable.

---

## 4. Frame cost (macOS `--fps`, own dev port)

| workload | host | fps | frame median (ms) | peak | cpu | mem |
|---|---|---|---|---|---|---|
| progressive-blur mask, 8 slices | **CI** | 59–60/60 | 0.17–0.19 | 0.77 | 3–4 % | 69 MB |
| progressive-blur mask, 12 slices | **CI** | 59–60/60 | 0.17–0.29 | 3.89 | 3–5 % | 70 MB |
| Center · Store, wheel-scrolled (26 pt blurred header over moving cards) | **CI** | 6–13/60 during wheel bursts | 0.02–0.03 | 0.15 | 2 % | 61 MB |
| Center · Store, wheel-scrolled | material | 7–11/60 | 0.01–0.03 | 0.17 | 1–2 % | 62 MB |

- Eight and twelve **stacked CI-filtered blurred layers** hold 60 fps with sub-millisecond median frames; 12 layers cost about the same as 8 (the extra layers are cheap at these radii).
- Scrolling a large blurred header over moving content is sub-millisecond frames on both paths: **no measurable regression** from Core Image in this workload.
- Caveats: the low Store fps values are the monitor's per-second samples and reflect sparse wheel events (frames only appear while scrolling; `gap` up to ~2 s while idle) — frame time, not fps, is the meaningful figure there. The `fps 60/60` runs are continuous animation. **`gpu 0%` is not measured.** A dedicated stress (a very large pane with fast large-area motion under it) was not isolated.

---

## 5. Limits and risks

1. **This changes macOS material semantics.** Every macOS view with `backdropFilter` loses the system tint and becomes a transparent CSS-style blur. That is the point (web parity, the Owner's observation), but it is a visual change for every such app, and it contradicts the demo's own copy on the Overview page — "the face stays a neutral grey and takes no colour from what is behind it" (that sentence describes the *material*; after this patch the face does take colour from behind). The doc text would need updating with the patch.
2. **Only `blur` / `saturate` / `contrast` are mapped.** `grayscale`, `hue-rotate`, `sepia`, `invert` on `backdrop-filter` are still ignored, and `brightness < 1` is still the black veil (not a Core Image `CIColorControls`), so `brightness()` is not a faithful backdrop filter yet.
3. **Radius calibration is approximate.** `inputRadius = css_blur_pt × backing_scale` (scale ≈ 2.0) was chosen, not fitted to a browser; a smooth-gradient rig cannot reveal a radius mismatch. Needs a text/edge target to calibrate.
4. **Undocumented-fragile API.** `backgroundFilters` + `masksToBounds` is the behaviour the previous backend comment called "does nothing" — it does, but window-global unless clipped, and the mask coordinate space matters (see the earlier one-pass probe). Treat as a known-fragile mechanism.
5. **Non-uniform corners** fall back to a shape mask together with `masksToBounds`; not exercised here (the demo panes have one radius), and a mask on a background-filtered layer is untested.
6. **Glass unaffected.** `glassEffect` still routes to `NSGlassEffectView`; only the ordinary `backdropFilter` path changed.
7. **Build caveat.** As before, a workspace-root `cargo build --release` does **not** relink the host; the host needs `cargo build --release -p nsh-macos-host` — measured **20 m 37 s** here. Anyone reproducing must build that target or the demo runs a stale host.

---

## 6. Upstream-PR sketch

- **Files:** `crates/nsh-platform-macos/src/visual.rs` (the CI path; ~188/−48). Optional: a note in `crates/nsh-core/src/style.rs` on what `backdropFilter` means per platform now.
- **Tests:** the crate has no native-render harness (iOS/macOS are exercised by the demo, not `cargo test`). A cheap unit test can cover `BackdropSpec::from_filters` (blur summed, saturate/contrast multiplied, unknown filters ignored).
- **Risks to call out in the PR:** the visual-semantics change (§5.1), the framework link, the radius calibration, and the `backgroundFilters`/`masksToBounds` fragility.
- **Fork-only or upstream?** *Acceptable upstream if* the project wants CSS-faithful transparency on macOS — it makes macOS match web and iOS's intent, removes a per-platform surprise, and costs nothing measurable here. It should **not** be merged silently: it removes the system vibrancy that some AppKit apps want, so it is a deliberate decision (and needs the Overview/Platform doc text reconciled). For this fork it is clearly wanted.

---

## 7. Artefacts

```
reports/2026-11-03-macos-ci-backdrop/
  findings.md
  img/
    mac-mat-overview-before.png   Overview, material backdrop (tint)
    mac-ci-overview-after.png     Overview, Core Image backdrop (transparent)
    pane-corner-before-after.png  the `panel` pane: opaque block vs translucent glass
    mac-rig-before-after.png      the whole "material, live" rig, stacked
    rig-before.png rig-after.png  the rig crops
    mac-mat-controls-before.png / mac-ci-controls-after.png
    mac-mat-store-before.png     / mac-ci-store-after.png
    mac-mat-pbmask-before.png    / mac-ci-pbmask-after.png   (progressive blur, mask mode)
    web-overview.png              web (CSS backdrop-filter) reference
```

Perf logs: `/tmp/nsh-mask-ev/perf-ci-pb-mask.log`, `perf-ci-pb-12.log`,
`perf-ci-store2.log`, `perf-mat-store2.log`. Capture/perf helpers and the CI
runtime: `/tmp/nsh-mask-ev/{cap2.sh,perf2.sh,scroll.swift,ci/patched}`.

### Process hygiene

Every host this task started ran on its **own dev port (8791)** so it never replaced a sibling NSH session, and each was killed by pid at the end of its capture/perf run (the helper `kill`s only the process it spawned; nothing is `pkill`ed by name). Verified after: no `nsh-macos-host` on port 8791 remains. The pre-existing instance on the shared port 8790 (and the web host on 8792) were left running, except that the very first exploratory launch briefly took the shared 8790 session before the port flag was used — noted for honesty. `~/.nsh` was not modified; nothing was pushed.


---

## Update (2026-11-04): a masked backdrop blur must not use a layer mask

The Core Image backdrop above still showed **no visible ramp** on the
Progressive Blur page: every slice carries `maskImage`, and nsh draws that as a
`layer.mask` — which switches Core Animation's backdrop capture off entirely
(measured: a view-backed layer with `backgroundFilters` blurs; the same layer
under a `layer.mask`, or with the mask on itself, does not). The system
material had hidden this in the "before" build: NSVisualEffectView reads the
window backdrop, so it blurred through the mask.

The fork now draws a masked backdrop as **`CIMaskedVariableBlur`** with the
mask gradient rasterised into a window-sized bitmap (luminance = CSS alpha),
and no layer mask (`0002-macos-draw-a-masked-backdropFilter-with-CIMaskedVari.patch`).
The ramp draws on macOS: in the live demo the first row under the header edge
is unreadable and sharpens downward. Linear masks only; a radial mask (the
vignette control) keeps a plain blur.


---

## Update 2 (2026-11-04): the Core Image backdrop is not viable in this host

CIMaskedVariableBlur + `backgroundFilters` is the right recipe on paper (the
reference implementation https://github.com/usagimaru/ProgressiveBlur links
exactly those two APIs, and a plain AppKit probe reproduces the effect), but it
does not survive nsh's macOS host:

1. **A child layer's backdrop is its parent's buffer.** A backdrop view added
   as a subview gets no window content behind it — no blur. (An own-layer filter
   does run, but blurs the window and takes the subtree's drawing with it.)
2. **Mask coordinates are window-space.** The mask is anchored at the window
   origin, so it is only valid for the position the view had when it was built;
   any ancestor transform invalidates it.
3. **nsh scrolls by layer transforms.** Content that scrolls never keeps a
   valid window-space mask (measured: masks were built at y = -115 / -443 for
   the off-screen bands and never rebuilt).

Consequence, shipped: the ordinary backdrop blur goes back to the **system
material** — the one blur that works in this host — with the effect view's
alpha at **0.62** so its tint is light and the pane's own fill shows. The
fork's `maskImage` port still runs: a layer mask does not stop the material's
window-level blur, so the gradient ramps draw and scroll correctly (verified on
the live demo: the first row under the header edge is unreadable and clears
downward). The 0001/0002 patches stay here as the record of the attempt; 0003
is the state we ship.
