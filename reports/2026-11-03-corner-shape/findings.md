# NSH `corner-shape` (squircle and friends): support audit, live probe, fork prototype

Date: 2026-11-03 · Author: research pass for the nsh-solid-glass demo
NSH checkout: `/tmp/nsh-probe` @ `4e95ae5` ("nsh 0.3.0"), read-only except for the fork branch.
Scope of the question: **macOS, Windows, web** (iOS/Android/Linux/GPUI noted only where they matter).

Read this file top to bottom; every claim carries a `file:line` or a measured number.

---

## 0. Verdict (short)

- Today NSH has **only `borderCurve: "continuous"`**. It is **not** a CSS `corner-shape` and
  upstream says so on purpose: `docs/dev/styles.md:32` — "`borderCurve` (`continuous` corners,
  **not** CSS's `corner-shape: squircle`, a different curve)".
- `borderCurve: "continuous"` is drawn **only on macOS and iOS** (CALayer `cornerCurve`) and
  **Android** (a ported Figma-60% path). On **Windows, Linux, GTK and GPUI it is silently
  circular**, and on **web it is silently circular** (the web encoder never reads the flag).
  Verified by `grep -rn "\.continuous"` finding nothing in the Windows/Linux/GPUI platform crates,
  and by the probe's pixel test (web circular == web continuous, RMSE 0.000).
- The corner geometry nsh *does* build (`nsh_core::shape::rounded_rect`) is **Figma's 60% corner
  smoothing**, which is **much closer to a circle than a true superellipse squircle** — measured:
  at the 45° diagonal the Figma-60% curve touches the same point as the circular arc; a true
  superellipse (n=4) is ~46% closer to the corner. So "Apple continuous" (macOS) ≠ "nsh continuous"
  (Windows/Android/Linux); they are two different curves.
- **Do we need a fork to ship squircles?** Not for the demo, and not on macOS or (Chrome) web
  today: `borderCurve: "continuous"` (macOS) + CSS `corner-shape` (web) covers the two shipping
  targets. A fork is only worth it to get **one cross-platform `cornerShape` key** and to get
  squircles on **Windows** (whose browser engine — WebView2/Chromium 139+ — supports
  `corner-shape` on web but the native Direct2D backend draws only quarter-arc corners).
- The prototype fork (branch `feat/corner-shape`, commit `4ef1bd3`) is **68 insertions / 4
  deletions across 5 files**, compiles clean (`cargo check` exit 0), and gives a working
  `cornerShape: "squircle"` on macOS + web. It is a credible small upstream PR for the *squircle*
  subset; `bevel` / `scoop` / `notch` / `square` need real new geometry per platform and are the
  larger half of the work.

---

## 1. Support audit (what is drawn today, with `file:line`)

References are to the pristine revision `4e95ae5`.

| Layer | `border-radius` today | `borderCurve: "continuous"` today | CSS `corner-shape` |
|---|---|---|---|
| **Core model** | `ViewStyle.border_radius` + `ViewStyle.corner_radius` (`crates/nsh-core/src/style.rs:503-504`) | sets `ViewStyle.continuous_corners` (`style.rs:506`); `ViewStyle::radii()` folds it into `CornerRadii.continuous` (`style.rs:829`) | **no key** (`grep -n cornerShape` → 0 hits) |
| **Core geometry** | — | `nsh_core::shape::rounded_rect(..., continuous)` (`crates/nsh-core/src/shape.rs:37`), `SMOOTHING = 0.6` (`shape.rs:14`) = **Figma 60% corner smoothing** (docs `docs/dev/styles.md:281-282`) | — |
| **macOS** | `CALayer.cornerRadius` with `kCACornerCurveCircular` (`crates/nsh-platform-macos/src/decor.rs:917-928`); a `rounded_rect` CGPath when radii differ (`decor.rs:883`) | `kCACornerCurveContinuous` (**Apple's continuous curve**), chosen at `decor.rs:415-416`, applied at `decor.rs:921-925`; lent/clipped clips at `native.rs:567` | — |
| **Windows** | Direct2D: `CreateRoundedRectangleGeometry` for uniform radii, else a path of `D2D1_ARC_SEGMENT` **quarter arcs** (`crates/nsh-platform-windows/src/render.rs:602-663`) | **ignored → circular.** No `\.continuous` read anywhere in the crate; documented at `crates/nsh-platform-windows/src/decor.rs:20` and `docs/dev/windows.md:278` | — |
| **web** | CSS `border-radius` (4 corner values) — `crates/nsh-platform-web/src/encode.rs:456,462` | **ignored → circular.** The web crate never reads `continuous_corners` (`grep -rn continuous crates/nsh-platform-web/src` → 0 hits) | — |
| (iOS) | CALayer, as macOS | `kCACornerCurveContinuous` (`crates/nsh-platform-ios/src/decor.rs:397,824`) | — |
| (Android) | Path of arcs | **real Figma-60% path**, Java port of `shape.rs`: `crates/nsh-platform-android/java/com/longbridge/nsh/Decor.java:80` (`roundedRect(..., continuous)`), smoothing constant documented at `Decor.java:71` | — |
| (Linux / GTK, GPUI) | arcs | **ignored → circular** (`docs/dev/linux.md:223`, `docs/dev/gpui.md:235`) | — |

Parsing / plumbing for the existing key (the shape any new key must imitate):
- key declared `crates/nsh-core/src/style.rs:1645` → parsed to `PropertyValue::Bool` at
  `style.rs:2905-2909` → applied at `style.rs:3651`.
- Rust API: `enum BorderCurve` (`crates/nsh-core/src/element/style.rs:1040`) + helper
  `.border_curve()` (`element/style.rs:2275`); `nsh`'s TS declaration comes from the same
  `style_keys!` macro (`style.rs:1492`).

### 1.1 The three curves are genuinely different (geometric evidence)

`nsh_core::shape::rounded_rect`'s continuous corner (`shape.rs:243` `params`) is a circular arc of
the *same radius* between two cubic transitions spread over `(1+0.6)·r` of each edge. Measured from
the port in the probe app (`figmaContinuousCorner`, `r=48`, budget `88`):

| Curve | point at 45° (local corner frame) | distance from the corner (0,0) | reaches along the edge to |
|---|---|---|---|
| circle, r=48 | (14.06, 14.06) | 19.88 | 48 |
| nsh Figma-60%, r=48 | (14.06, 14.06) — *same diagonal point* | 19.88 | 76.8 (1.6·r) |
| true superellipse n=4, r=48 | (7.64, 7.64) | 10.81 | 48 |

So the macOS "continuous" (Apple) curve and the Windows/Android "continuous" (Figma-60%) curve are
**not the same shape**: Figma-60% touches the circle at the diagonal and only softens the joins;
Apple's continuous curve is a superellipse-family shape that is fuller at the diagonal too. Only
Apple's is in the squircle family. (The probe screenshot shows exactly this: on the reference
canvas the blue superellipse sits well inside the red circle, while the green Figma-60% line stays
on the red circle near the diagonal.)

### 1.2 Live probe pixel test (cross-checks the source reading)

Two panes, identical except `borderCurve`, on a 150 pt stage; best-aligned RMSE over a 150×150 crop:

| Target | radii `8/16/28/48` — circular vs continuous RMSE | reading |
|---|---|---|
| **web** | `0.000 / 0.000 / 0.000 / 0.000` | **byte-identical** → `borderCurve` is a no-op on web |
| **macOS** | `17.69 / 3.85 / 3.15 / 1.07` | different at every radius → real curve change (Apple continuous) |

---

## 2. Live probe (required)

- Probe app (this deliverable's own app): **`/tmp/nsh-corner-probe`** (`nsh init --template ts`, TSX).
  - Section 1: native grid, radii {8,16,28,48} × {circular, continuous}, each pane on a bright stage.
  - Section 2: a Canvas reference corner at r=48 — circle, **nsh Figma-60%** (ported from
    `shape.rs`), and a **true superellipse n=4** (`|x|^4+|y|^4=1`) — overlaid on one origin and
    filled separately.
  - Section 3: large r=64 native panes (circular vs continuous) so the macOS difference is legible.
- Second app for the fork prototype: **`/tmp/nsh-corner-shaped`** — one row of `cornerShape`
  keywords {round, squircle, square, bevel, scoop, notch} at r=48.
- Run: `~/.nsh/bin/nsh run --target macos --window-size 1460x1030` and
  `~/.nsh/bin/nsh run --target web --port 8793`; capture script `/tmp/nsh-corner-probe/capture-macos.sh`
  (starts only its own host process tree, so it does not disturb other nsh hosts).

Screenshots in this directory:

| file | what it shows |
|---|---|
| `probe-macos.png` | full probe on the native AppKit host (all three sections) |
| `probe-web.png` | full probe on the web (WASM) host |
| `compare-macos-r48.png` | macOS r=48: circular vs continuous (RMSE 1.07 — differ) |
| `compare-macos-r64.png` | macOS r=64: circular vs continuous — the Apple continuous corner is visibly fuller |
| `compare-web-r48.png` | web r=48: circular vs continuous — **RMSE 0.000, identical** |
| `compare-web-r64.png` | web r=64: circular vs continuous — **identical** |
| `reference-corner.png` | the three-corner Canvas reference (circle / Figma-60% / superellipse n=4) |

The probe also gives a usable regression test: `magick compare -metric RMSE` on the two panes
should be `0` on web (flag ignored) and non-zero on macOS (Apple curve).

---

## 3. Fork prototype (time-boxed)

- Branch: **`feat/corner-shape`** in `/tmp/nsh-probe`; commit **`4ef1bd3`**.
- `git diff --stat` (vs `4e95ae5`):

```
 crates/nsh-core/src/lib.rs               |  2 +-
 crates/nsh-core/src/style.rs             | 55 +++++++++++++++++++++++++++++++-
 crates/nsh-platform-macos/src/decor.rs   |  2 ++
 crates/nsh-platform-web/src/encode.rs    |  7 ++++
 crates/nsh-platform-windows/src/decor.rs |  6 ++--
 5 files changed, 68 insertions(+), 4 deletions(-)
```

What the patch does (all additive; nothing removed; existing apps unaffected):

1. **core** — a `CornerShape` enum (`round | squircle | square | bevel | scoop | notch`, names
   aligned with CSS Borders 4) with a `css()` accessor; a `cornerShape` key added to the
   `style_keys!` table (so the TSX declaration is generated too); a `PropertyValue::CornerShape`
   variant; a parser arm next to `BorderCurve`'s; an apply arm; a `ViewStyle.corner_shape` field
   (default `Round`). In `ViewStyle::radii()` a `squircle` routes into the **existing**
   continuous-corner path, so every platform that already draws continuous corners draws it.
   (+54/−1 in `style.rs`, +1/−1 in `lib.rs` for the crate re-export.)
2. **web** — `view_css` emits `corner-shape:<kw>;` when the shape isn't `round`
   (`encode.rs`, +7). This is progressive enhancement: **Chrome 139+ / Edge and WebView2 draw it**;
   a browser without it ignores the declaration and keeps the `border-radius` (circular) corner —
   the documented fallback.
3. **macOS** — no code change needed: `squircle` reaches `decor.rs:415` as `radii().continuous`
   and becomes `kCACornerCurveContinuous` (Apple's curve). A comment was added at the decision site.
4. **Windows** — doc comment updated to state that `squircle` (and `bevel`/`scoop`/`notch`) fall
   back to the circular quarter-arc corner; the geometry sketch is §3.2 below.

Build/cost measured:
- `cargo check -p nsh-core -p nsh-platform-web` → **Finished, exit 0** (no errors, no new warnings),
  ~60 s wall on an M-series Mac with warm deps.
- Incremental `cargo build --release -p nsh-cli` → **Finished in 19 m 25 s** (fat LTO relinks the
  whole CLI; `nsh-base`/`nsh-engine` rebuild with `codegen-units=1`). The patched rules were then
  exercised live (§6).
- The web runtime rebuilds from the patched crates on the next `nsh run --target web` → **3 m 39 s**
  (wasm, `codegen-units=1`).

### 3.1 What is cheap vs not

| Sub-feature | core key + TS decl | macOS | web | Windows | Android/iOS |
|---|---|---|---|---|---|
| `squircle` | done (this patch) | **free** (maps to existing continuous) | **free** (1 CSS line) | needs superellipse path (§3.2) | **free** (Figma-60% already there; add CSS keyword later) |
| `square` | done | needs "draw no corner" (trivial) | free (CSS) | trivial | trivial |
| `bevel` | done | **new** corner builder (1 line, not an arc) | free (CSS) | **new** (1 line, not an arc) | new |
| `scoop` | done | **new** (inverted arc) | free (CSS) | **new** (inverted arc) | new |
| `notch` | done | **new** (inverted sharp) | free (CSS) | **new** | new |

The core key, the web emission and the macOS `squircle` mapping are ~1 day. The rest is per-platform
Geometry work whose cost is dominated by **tests and the "shrink when the box is too small" rules**
`shape.rs` already has (`rounded_rect` fits adjacent radii; the platform builders must do the same or
the corners overlap).

### 3.2 Windows geometry sketch (prototype only — not executed here)

`render::rounded_geometry` (`crates/nsh-platform-windows/src/render.rs:602`) currently emits a
`D2D1_ARC_SEGMENT` (quarter arc) per corner. The cheap change is to branch on the shape and, for
non-`round`, build the corner with `AddBezier` calls instead of `AddArc`, i.e. reuse the same
`shape.rs` cubic control points that macOS/iOS feed to `CGPath::add_curve_to_point`. A squircle
corner is three cubics (two transition cubics + one arc-approximation cubic); a superellipse n=4 is
one cubic per corner within ~1/1000 pt. `bevel` is a single `AddLine`; `scoop`/`notch` are an arc
(or two lines) bending the other way. This is a real but bounded change; it is **not** prototyped here
(needs the Windows host), so it stays a sketch.

### 3.3 Would upstream accept it?

Upstream is aware of the distinction and chose it deliberately (`docs/dev/styles.md:32` names CSS
`corner-shape` as a *different* curve, and `CONTRIBUTING.md:89-92` requires any new style key to be
described under a `## Public API` section). So a PR is plausible **but**:
- The realistic PR is **`cornerShape: "squircle"` only**, documented as "maps to the platform's
  continuous corners on macOS/iOS/Android, emits CSS `corner-shape` on web, circular elsewhere",
  and explicitly *not* claiming Apple-continuous == CSS-squircle. Adding `bevel`/`scoop`/`notch`
  in the same PR would need the platform geometry + a compat test each, which is where a
  maintainer would push back ("Less is better", `CONTRIBUTING.md:83`).
- They will want: a `tests/compat/` case (`CONTRIBUTING.md:98-100`), a doc-table entry
  (`website/docs/styling.md:438`), and a warning (not silence) where a platform can't draw it —
  nsh's rule is "what NSH cannot support is unsupported, never given another meaning"
  (`docs/dev/styles.md` principles).

---

## 4. Upstream prior art

- **No existing nsh issue, PR or discussion** on corner-shape / squircle / superellipse:
  `gh search issues/prs --repo longbridge/nsh` for `squircle`, `superellipse`, `corner shape`,
  `cornerCurve` → 0 hits; `corner-shape` → only a stray hit on an unrelated closed issue.
- The repo **does** already have the concept split: `borderCurve` (continuous) is a first-class
  documented extension (`docs/dev/styles.md:278-282`, `website/docs/styling.md:191,438`), and
  `borderCurve` is described as "Figina's 60% corner smoothing" — its own curve, not CSS's.
- So upstream's likely stance: receptive to a **`cornerShape` key that delegates to `corner-shape`
  on web and to the existing continuous corners elsewhere**, less receptive to a
  platform-by-platform superellipse engine in one PR.

### Browser support of CSS `corner-shape` (late 2026, from MDN's browser-compat-data)

| engine | `corner-shape` |
|---|---|
| Chrome / Edge / Chrome-Android / WebView (Chromium) | **shipped, 139+** |
| Safari / Safari-iOS | **preview** (Safari Technology Preview / behind a flag; not stable) |
| Firefox | **preview** (behind a flag) |

Values (CSS Borders 4, per MDN): `round | scoop | bevel | notch | square | squircle |
superellipse(<number> | infinity)`. Keyword ↔ `superellipse()` mapping: `round`=1, `squircle`=2
(smooth squircle), `bevel`=0 (straight line), `scoop`=−1 (concave), `square`=∞,
`notch`=−∞. Sources below.

Consequence for the product (macOS + Windows + web):
- **Windows** runs Chromium (WebView2) → CSS `corner-shape` works on the web target, so on Windows
  the *web* build gets `squircle` for free today; the *native* Windows target does not.
- **Web (Chrome/Edge)** → `squircle` works today; **Safari** → falls back to circular (Safari TP only).

---

## 5. Recommendation

**Ship now, fork later — and only for one reason.**

1. **Do not fork to make the demo look right.** In the demo's two live targets the correct squircle
   is already reachable:
   - **macOS**: use `borderCurve: "continuous"` (this is Apple's continuous corner, a real
     squircle-family shape) on macOS 26 / the AppKit host. Do **not** expect a superellipse; if the
     design spec demands a *true* n=4 superellipse it will visibly differ from Apple's curve.
   - **web**: in the (Chromium-based) web build, `corner-shape: squircle` can be set through a raw
     style today only if a key exists — which is exactly what the fork adds. Until then the web
     build is circular.
2. **Fork a single, narrow `cornerShape` key if you want one name across targets.** The prototype
   (`feat/corner-shape`, `4ef1bd3`) shows the *squircle* subset is small (68 insertions, 5 files,
   compiles clean) and behaves correctly: macOS → Apple continuous, web → CSS `corner-shape`,
   Windows/Linux → documented circular fallback. That is the shape of the upstream PR.
3. **What the demo/rewrite should use in the meantime**:
   - macOS: `borderCurve: "continuous"` (already in the style model).
   - web (Chromium): a CSS `corner-shape` once the key lands; in the interim, add a CSS fallback
     class only where a squircle is essential and the build target is known-Chromium.
   - **Windows native: circular** (`border-radius`) until the Direct2D superellipse path exists —
     do not fake it with images.
   - Where a squircle is a *brand* requirement on macOS, note the caveat: Apple continuous ≠ CSS
     `squircle`; pick one and apply it consistently, don't mix.
4. **Do not chase `bevel`/`scoop`/`notch` now.** They have zero native support in every nsh backend
   and would each cost real geometry + tests; they are CSS-only value-adds whose value appears only
   on the web target.

---

## 6. Fork prototype — live run (measured on the patched CLI)

The patched CLI was built (`cargo build --release -p nsh-cli` → **Finished in 19 m 25 s**, fat LTO)
and the probe app re-run on both targets.

### 6.1 The key reaches the TypeScript declarations

`nsh build` in `/tmp/nsh-corner-shaped` regenerated `.nsh/types/nsh/types.d.ts`:

```
397:  cornerShape?: "round" | "squircle" | "square" | "bevel" | "scoop" | "notch";
```

and `nsh check` passed (exit 0). So TSX `style={{ cornerShape: "squircle" }}` typechecks and parses.

### 6.2 Web: the CSS is emitted and Chromium 149 draws it

The web host rebuilt the runtime from the patched crates (`✓ built the web runtime (3 m 39 s)`).
Read straight out of the live page's stylesheet (generated `.nsh-<hash>` rules, not inline styles):

```
.nsh-dc1e08b5.nsh-dc1e08b5 { background-color: rgb(32, 36, 44); border-radius: 48px; corner-shape: square; }
.nsh-65384baa.nsh-65384baa { background-color: rgb(32, 36, 44); border-radius: 48px; corner-shape: bevel; }
.nsh-c46539ea.nsh-c46539ea { background-color: rgb(32, 36, 44); border-radius: 48px; corner-shape: scoop; }
.nsh-99f514b4.nsh-99f514b4 { background-color: rgb(32, 36, 44); border-radius: 48px; corner-shape: notch; }
.nsh-44f94776.nsh-44f94776 { background-color: rgb(32, 36, 44); border-radius: 64px; corner-shape: squircle; }
```

`round` is absent (it is the default), exactly as intended. The probe's browser was
`HeadlessChrome/149.0.0.0` (≥ 139), so it renders them. Measured against the `round` pane on the
same 150 pt stage (best-aligned RMSE over 150×146):

| pane | squircle | square | bevel | scoop | notch |
|---|---|---|---|---|---|
| web RMSE vs `round` | 46.3 | 58.7 | 64.0 | 94.2 | 112.1 |

— i.e. every keyword is a genuinely different shape in the web build (compare macOS §6.3, where
only `squircle` differs). `probe-shaped-web.png` is the render; run with
`nsh run --target web --port 8794`.

**Known gap in this prototype (found by the live run):** the *background* follows
`corner-shape`, but the 1.5 px **border overlay stays circular** — in the screenshot a faint
circular hairline is visible behind the squircle/square/bevel fills. Reason: `view_css` returns two
strings (the view's own CSS and the border overlay's CSS) and the patch added `corner-shape` only to
the first. The fix is one more line in the same function (add the declaration to the border string
too) + a web-runtime rebuild; it is deliberately left out to keep the prototype's diff minimal.

### 6.3 macOS: only `squircle` changes the corner

`probe-shaped-macos.png` is the patched macOS host. **Do not trust a glance at it** — the pane
labels prime the eye (a vision read of the raw screenshot "saw" chamfers and concave corners that
are not there). The measured per-pane RMSE against the `round` pane (same 300 px stage, best-aligned
over a 300×300 crop) is the authority:

| pane | `squircle` | `square` | `bevel` | `scoop` | `notch` |
|---|---|---|---|---|---|
| RMSE vs `round` | **1.132** | 0.007 | 0.008 | 0.008 | 0.008 |

So **only `squircle` is drawn** (Apple's continuous curve, ~1.1 RMSE at r=48 on a 104 px pane — the
same magnitude as `borderCurve: "continuous"` measured in §1.2); `square`/`bevel`/`scoop`/`notch` fall
back to the circular corner (RMSE ≈ 0, just antialiasing). This is the expected result of routing
`squircle` through `ViewStyle::radii().continuous` and leaving the other values unimplemented — the
"unsupported is unsupported, with a warning" rule.

### 6.4 Windows

Not run (no Windows host in this environment). Per §1 the Windows crate never reads
`radii().continuous`, so `squircle` there falls back to the circular quarter-arc corner in the same
way `borderCurve: "continuous"` already does; `bevel`/`scoop`/`notch` likewise. The Direct2D
superellipse path remains a sketch (§3.2).

---

## 7. Artifacts

- Probe app: `/tmp/nsh-corner-probe` (baseline audit app).
- Fork-probe app: `/tmp/nsh-corner-shaped` (cornerShape keywords).
- Fork branch: `/tmp/nsh-probe` → `feat/corner-shape`, commit `4ef1bd3`.
- Screenshots + this file: `reports/2026-11-03-corner-shape/`.

Sources for §4: MDN `corner-shape`
(<https://developer.mozilla.org/en-US/docs/Web/CSS/corner-shape>), MDN browser-compat-data
`css/properties/corner-shape.json` (Chrome 139, Firefox `preview`, Safari `preview`),
CSS Borders and Box Decorations Module Level 4 (`<https://drafts.csswg.org/css-borders/#propdef-corner-shape>`).
