# macOS `maskImage` port + one-pass native blur — findings

**Date:** 2026-11-03
**Repo:** `jixoai/nsh-solid-glass` (Solid Glass demo)
**Checkout:** `/tmp/nsh-probe-mask` (snapshot of `nsh` @ `4ef1bd3`, branch `feat/corner-shape`)
**Branch:** `feat/macos-mask-image` (off `4ef1bd3`), local commits only, nothing pushed
**Demo page:** `src/pages/ProgressiveBlur.tsx` (`NSH_SG_PAGE=progressive-blur`), RENDERING = **mask**

This report answers four things: (1) porting `maskImage` to macOS actually works,
(2) a possible **one-pass** native alternative was probed, (3) the patch's cost and PR shape,
(4) honest limitations. Throughout, "lap" = mean absolute Laplacian of the greyscale image
(a sharpness proxy: crisp text/grid ≈ 6–12, heavy blur ≈ 0.3–0.6); "sat" = mean max−min channel
(colour retention).

---

## 1. The patch — `maskImage` on macOS

`grep -rn mask_image crates/nsh-platform-macos/src/` was empty before this work: the macOS
backend never read `Effects::mask_images`, so `maskImage` was silently dropped there. The
iOS backend already implements it (`crates/nsh-platform-ios/src/visual.rs:488`,
`set_mask_image`): a `CAGradientLayer` built from the mask gradient, set as the **view layer's
`mask`**, last in `apply` so it covers the content, the background, the shadows and the
backdrop view alike.

The port mirrors that exactly. The macOS `Visual` already had `shape_gradient()` and
`CAGradientLayer` (used for background gradients), so only the wiring was missing.

`git diff --stat` (one file, +25 / −0):

```
 crates/nsh-platform-macos/src/visual.rs | 25 +++++++++++++++++++++++++
 1 file changed, 25 insertions(+)
```

What it does:

- adds `mask_image: Option<Retained<CAGradientLayer>>` to `Visual`;
- calls `self.set_mask_image(layer, effects.map_or(&[][..], |e| &e.mask_images[..]), local)`
  as the **last** step of `apply`, after `set_backdrop` — same position as iOS;
- `set_mask_image` builds/reuses a `CAGradientLayer` via the existing `shape_gradient()`
  (linear / radial / conic all go through it) and sets it as the view layer's mask;
  an empty mask list clears the mask.

The mask gradient (`buildRows` in `src/sg/progressive-blur.tsx`) is
`linear-gradient(<axis>, black 0%, black start%, transparent end%)`; the existing
`shape_gradient` already substitutes a transparent stop's hue from its opaque neighbour, so the
alpha ramp (`1 → 0`) is correct and no new gradient code was needed.

### 1a. Proven against the demo (before / after)

Both captures are single runs of the demo (launch → AX-press the **Rendering mask** button →
screenshot the window by id at 2×). "Before" uses a **frozen copy of the unpatched host**
(sha `660383c2…`); "after" uses the rebuilt host (sha `2692c414…`). Freezing both
CLI+runtime under `/tmp/nsh-mask-ev/{baseline,patched}` keeps the comparison independent of the
sibling `/tmp/nsh-probe` checkout.

| | unpatched host `660383c2…` | patched host `2692c414…` (size +128 B) |
|---|---|---|
| specimen stage, lap per band (top→bottom of the 300 pt stage) | 0.00 0.01 0.02 0.03 0.02 0.01 | 0.04 0.03 0.11 0.18 0.15 **3.18** |
| stage overall lap / sat | 0.02 / 12.7 | 0.62 / 17.9 |

See `img/specimen-before-after.png` (same crop, stacked) and the full-window
`img/mac-pb-mask-before.png` / `img/mac-pb-mask-after.png`.

- **Before:** flat 0.00–0.03 across the whole stage — the eight full-region backdrops (mask mode
  geometry, mask ignored) collapse into one uniform heavy blur, hero colours gone (sat 12.7).
- **After:** 0.04 → 3.18 monotonically down the stage — the top is fully blurred (strongest slice
  at the edge), content sharpens toward the bottom; the last band (3.18) is the sharp row text
  emerging below the ramp. No hard seams between slices.

That is the success criterion: a visible blur ramp with hero colours retained, not a single
washed-out material.

---

## 2. Material strength ladder — **stopped (superseded)**

The ladder experiment (map slice index → different `NSVisualEffectMaterial` to fake a strength
ramp) was **not run**. It was superseded mid-task by the Owner's pivot to the one-pass Core
Image path (§3), which is the better answer to the same question ("macOS ignores the blur
radius, so how do we get a strength ramp?"). Recorded here as deliberately skipped, not as a
result. If the one-pass path lands, the ladder is moot; if it does not, the ladder is only
worthwhile if AppKit's materials turn out to be distinguishable at all.

---

## 3. One-pass native path (`backgroundFilters` + `CIMaskedVariableBlur`)

**Verdict: viable on public API.** A stand-alone AppKit probe (`/tmp/nsh-mask-ev/probe.swift`,
Swift, ~150 lines) shows a single overlay layer can carry a *localized, variable* backdrop blur —
no stacking. The enabling detail is `layer.masksToBounds = true`.

### 3a. `backgroundFilters` are inert-by-default and **window-global** unless clipped

The macOS backend comment says Core Animation `backgroundFilters` "do nothing in AppKit
windows". Measured: they *do* something, but without `masksToBounds` they blur the **whole
window backdrop**, not the layer's region.

Three sibling panels over a detailed grid+text background (left = no filter, mid =
`CIGaussianBlur r=28`, right = `CIMaskedVariableBlur r=48`):

| probe | left (control) | mid (gauss) | right (masked) |
|---|---|---|---|
| **without** `masksToBounds` (lap / sat) | **1.25 / 35.4** (blurred!) | — | 1.62 / 33.2 |
| **with** `masksToBounds` (lap / sat) | **8.49 / 159** (crisp) | 1.31 / 42.4 | 1.70 / 51.5 |

A filter over the **right half only** makes the point: without clipping both halves blur
(left 0.95, right 1.35); with clipping, left stays crisp (8.07) and only the right blurs (1.31).
Empty `backgroundFilters = []` on a full-window layer leaves the window crisp (6.43 vs 6.58
baseline), so it is the *filter*, not the layer, that blurs.

Screenshots: `img/probe-3panel-nomasks.png` (all three blurred),
`img/probe-3panel-maxtobounds.png` (control crisp, mid uniform, right ramped),
`img/probe-half-maxtobounds.png` (localized to the half).

### 3b. `CIMaskedVariableBlur` ramps — but the mask must be in the **layer's** space

A 150 pt "curtain" strip at the top, one overlay layer with `masksToBounds = true` and
`CIMaskedVariableBlur r=48`. Sharpness bands over the full height (top→bottom; band 1 is the
crisp label drawn on top, bands 2–3 the strip, bands 5+ below it):

| mask built in | bands (top→bottom) | reading |
|---|---|---|
| window space (`0…H`) | 8.49 **0.53 0.39** 3.78 **7.86** 6.74 5.79 7.37 | strip uniformly blurred; no internal ramp |
| **layer space** (`0…stripH`) | 10.69 **2.82 3.89 4.12** 7.86 6.74 5.79 7.37 | strip visibly softer at the mask-black end, ramping; below the strip crisp |

So the variable blur is real and localized (nothing below the strip is blurred: 7.86), but the
mask's coordinate space matters — a window-space mask produced a near-uniform blur, the
layer-space mask produced the ramp (2.82 → 4.12 across the strip). The exact mask orientation/
mapping (which end of the gradient is "blurriest") needs to be pinned down during integration.
Screenshots: `img/probe-strip-windowspace.png` vs `img/probe-strip-layerspace.png`.

### 3c. Cost (moving content)

`/tmp/nsh-mask-ev/probe-anim.swift`: a 1200×500 window, a 1400 pt content layer scrolled
continuously by a `CVDisplayLink` (~2 px/frame), a 180 pt curtain carrying the filter.
6 s per mode, `getrusage` CPU over wall clock:

| curtain filter | ticks/s (display link) | process CPU |
|---|---|---|
| none | 60.0 | 4.2 % |
| `CIGaussianBlur r=24` | 59.8 | 2.5 % |
| `CIMaskedVariableBlur r=48` | 59.1 | 3.9 % |

The Core Image path did **not** stall the display link and stayed a few percent of one core at
this size; the spread between modes is within noise. Caveats: ticks/s measures display refresh
(a dropped frame would not show here), and this is **CPU, not GPU** — the GPU cost of a CI
backdrop filter is not measured by this probe.

### 3d. How the macOS backend would use it (sketch, not implemented)

For a view with `backdropFilter` + optional `maskImage`, replace (or supplement) the
`NSVisualEffectView` backdrop with a Core Image path on the view's own layer:

1. `layer.masksToBounds = true` (mandatory — see §3a).
2. `layer.backgroundFilters = [CIMaskedVariableBlur]` with `inputRadius` mapped from the CSS
   blur radius (`radius * k`, tune k); the mask is a `CILinearGradient` (et al.) built from the
   view's `maskImage`, **authored in the layer's bounds** and cropped to them.
3. `sat_urate(180%)` etc. → append `CIColorControls` / `CIColorMatrix` to the filter chain.
4. Corner radius interacts: `masksToBounds` clips to the rectangle, not the rounded corners, so
   the layer also needs a corner path mask (or a rounded container clip) to stay on-brand.

**Risks / open questions:** CI filtering on live scrolling content (cheap here at 1200×500, but
a full-window retina surface is a different workload and GPU cost is unmeasured); the mask must
be re-authored whenever the layer's size changes; corner-radius interaction (§3d.4); and this
path **bypasses `NSVisualEffectView`**, so it loses the system material's tint/vibrancy (a
`CIColorControls` can approximate saturation but not the material's colour response).

**Recommendation:** the one-pass path **supersedes the previous "band fallback" recommendation
for macOS** (see `reports/2026-11-03-progressive-blur/findings.md` §5.2). If it is adopted,
progressive blur on macOS is one layer, one CI pass, no stacking — but it is a backend change
(new CI filter path), not the 25-line `maskImage` port.

---

## 4. Cost, PR shape, independence

- **Patch size:** 25 insertions, 1 file (`crates/nsh-platform-macos/src/visual.rs`).
- **Build times (measured):** a workspace-root `cargo build --release` finished in **23.6 s** but
  **did NOT relink the host** (it builds the CLI/xtask; the demo host kept its old timestamp).
  The host needs `cargo build --release -p nsh-macos-host`, which took **9 m 36 s**
  (compiles `nsh-platform-macos` + `nsh-macos-host` + links). **Anyone reproducing must build
  the `-p nsh-macos-host` target explicitly** — otherwise the demo silently runs the stale host.
- **Independent of the `cornerShape` prototype:** yes. `4ef1bd3` (cornerShape) touches
  `nsh-core/{lib,style}.rs`, `nsh-platform-macos/decor.rs`, `nsh-platform-web/encode.rs`,
  `nsh-platform-windows/decor.rs`; this patch touches only `nsh-platform-macos/visual.rs`.
  No file overlap (`comm -12` of the two file lists is empty), so it applies cleanly to `main`
  without the `cornerShape` prototype.
- **A clean upstream PR would contain:** the 25-line `visual.rs` change; a test that a masked
  backdrop view emits a `CAGradientLayer` mask (there is no native-render test harness in this
  checkout—iOS and macOS are exercised by the demo, not `cargo test`); and a doc note on
  `style.rs:1624` (already documented as "masks everything the view draws, its backdrop filter
  included"). Risk: low — it adds a mask where there was none and only when `maskImage` is set.

---

## 5. Limitations (read before shipping)

1. **Topmost mask layer only.** CSS composites several mask layers; like iOS, this draws only
   `mask_images.first()`. Fine for a one-edge fade; not for stacked masks.
2. **The mask is set on the view's own layer, so it can displace corner clipping.** In
   `decor.rs`, a view with odd corners / clipping sets a *shape* mask on the same layer
   (`clip_layer = container.unwrap_or(layer)`); `set_mask_image` runs after and replaces it.
   A `maskImage` on a view that also relies on that shape mask would lose its corner clip.
   Not hit by the progressive-blur demo (the slices have square, non-clipping corners), but it
   is a real interaction to guard. iOS has the same behaviour.
3. **The blur radius is still ignored.** This patch does not touch `set_backdrop`; macOS still
   draws a fixed `NSVisualEffectView` (Popover) and chooses the blur itself. Every slice in a
   masked stack carries the same material — the *ramp* now comes from the mask, not from
   per-slice radius. Fixing the radius needs the §3 path (or the §2 ladder).
4. **`backgroundFilters` behaviour is undocumented fragile ground.** It is window-global unless
   `masksToBounds` is set, and the mask coordinate space matters (§3). Treat §3 as a probe, not
   a shipped contract.
5. **Perf numbers are noisy.** The earlier 8-layer macOS perf log
   (`reports/2026-11-03-progressive-blur/fps-8-layers.log`) shows runs with `gap …/3100 ms` and
   an `fps 0/60` sample — multi-second stalls while a concurrent `cargo build` of the NSH
   runtime ran on the same machine. The §3c cost numbers are similarly single-run and
   CPU-only. Do not read absolute figures from either; only the relative comparison holds.

---

## 6. Verdict

- **`maskImage` on macOS: works.** The 25-line port makes the demo's mask-mode progressive blur
  a real ramp again (sharpness 0.04 → 3.18 down the stage, vs a flat 0.0–0.03 before) with hero
  colours retained and no seams. Contained, low-risk, independent of the cornerShape prototype.
- **One-pass native blur: viable, with caveats.** A single overlay layer with `masksToBounds`
  and a `CIMaskedVariableBlur` (layer-space film mask) produces a localized variable blur at a
  few percent of one core (CPU) on a 1200×500 surface — no stacking. It supersedes the band
  fallback *if* the backend grows a Core Image backdrop path; that is a larger change than the
  mask port, loses the system material's tint, and needs its mask/orientation and corner-radius
  interaction worked out.
- **Progressive Blur is therefore viable on macOS by both routes** — the mask+stack route today
  (this patch), and the one-pass CI route with a backend follow-up.

---

## 7. Artefacts

```
reports/2026-11-03-macos-mask-image/
  findings.md
  img/
    mac-pb-mask-before.png          demo, unpatched host, mask mode (washed out)
    mac-pb-mask-after.png           demo, patched host,   mask mode (ramped)
    specimen-before-after.png       the two stage crops, stacked + labelled
    specimen-before.png             stage crop, before
    specimen-after.png              stage crop, after
    probe-3panel-nomasks.png        probe: 3 panels, NO masksToBounds (all blurred)
    probe-3panel-maxtobounds.png    probe: 3 panels WITH masksToBounds (localized)
    probe-half-maxtobounds.png      probe: filter on the right half only (localized)
    probe-strip-windowspace.png     probe: curtain, window-space mask (near-uniform)
    probe-strip-layerspace.png      probe: curtain, layer-space mask (ramps)
```

Probe sources (outside the repo): `/tmp/nsh-mask-ev/probe.swift`,
`/tmp/nsh-mask-ev/probe-anim.swift`, `dump-cap.sh`, `ax.swift`, `axdump.swift`.

### Process hygiene

Every host and probe started here was killed (`pkill -f nsh-macos-host`,
`pkill -f "nsh run --target macos"`, `pkill -f probe.swift`, `pkill -f probe-anim.swift`).
Verified after cleanup: `ps`/`pgrep` show **no** `nsh-macos-host`, `nsh run --target macos`,
`probe.swift` or `probe-anim.swift` processes. The two listeners remaining on 13645/13670 are
unrelated long-running processes (bun, python), not started by this task. `~/.nsh` and its
symlink were not modified; nothing was pushed to GitHub.
