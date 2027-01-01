# App icon standard — Vitro (recommended)

> Status: **recommended (SHOULD), not a gate.** Owner 2026-12-31, issue #206.
> Apps built with nsh-solid-glass SHOULD make their app icon with
> [Vitro](https://github.com/jhao941/Vitro) from a single LOGO artwork, and ship
> the same macOS squircle (continuous-corner) Liquid Glass icon on every
> platform — macOS, iOS, Windows, Linux, Android and web. Nothing in
> `scripts/check-icon.mjs` or CI enforces this for consumers.

## The standard

- **One icon source.** The app has one Icon Composer document, `app.icon`,
  composed with Vitro from **one LOGO artwork** (`logo.svg` or `logo.png`, full
  1024 × 1024 canvas) and an optional background.
- **LOGO only.** The artwork inside the icon is the LOGO mark and nothing
  else: no app-name text, wordmark, tagline, shortcut hint or UI chrome. The
  system draws the rounded-rectangle shape, rim highlights, specular, shadow
  and translucency; never draw your own rounded corners or frame.
- **macOS squircle Liquid Glass everywhere.** Export the icon once and use the
  same artwork for every platform slot in `nsh.json` `icon`, so Windows, Linux,
  Android and web show the same continuous-corner glass icon as macOS and iOS.
- **Do not hand-author platform PNGs per platform.** The `.icon` (Apple) and
  the 1024 RGBA export (the other slots) carry the shape and the glass; any
  per-platform sizes nsh needs are produced from that one image.

This mirrors the design language of nsh-solid-glass itself: continuous corners
(`borderCurve: "continuous"` / squircle) and the Solid Glass edge finish.

## Why Vitro

Vitro is an open-source (MIT) macOS 27 app and CLI that opens, edits and
renders Icon Composer `.icon` documents using the system app-icon renderer
(the framework behind Icon Composer and Xcode's `ictool`). That gives one
`.icon` the full layered Liquid Glass material with all six appearances —
Default, Dark, Clear Light, Clear Dark, Tinted Light and Tinted Dark — and
exports PNGs and `.icns` at every device size without hand-rolling gradients,
rims or masks per platform.

- Repository: <https://github.com/jhao941/Vitro>
- The same icon then reads correctly on macOS 26+/27, iOS 26+, and (as the
  exported 1024 RGBA PNG) on Windows, Linux, Android and web.

## Install

Requires **macOS 27** (Vitro uses the macOS 27 icon renderer and glass
materials) and, to build from source or run `vitro verify`, **Xcode 27**.
Measured in this repo on 2026-12-31: Vitro 0.2.6 (8), macOS 27.2.1, Apple M6.

- **Release (recommended):** download the latest `.dmg` from
  <https://github.com/jhao941/Vitro/releases/latest>, open it and drag Vitro to
  `/Applications`.
- **Build from source:**

  ```sh
  git clone https://github.com/jhao941/Vitro.git
  cd Vitro
  ./run.sh        # builds .build/Vitro.app and opens it
  ```

- **CLI:** the command ships inside the app bundle at
  `/Applications/Vitro.app/Contents/Resources/vitro` (source builds:
  `.build/Vitro.app/Contents/Resources/vitro`). Put it on `PATH`:

  ```sh
  sudo mkdir -p /usr/local/bin
  sudo ln -s /Applications/Vitro.app/Contents/Resources/vitro /usr/local/bin/vitro
  ```

- **First run after an OS or Xcode update:** `vitro doctor`. It checks the
  private renderer, GPU, `ictool` and `actool`; if a required check fails, do
  not trust `passes`, `maps`, `patch` or `verify`.
- `vitro help` lists every command, `vitro help <command>` its options. Vitro
  ships an app-icons authoring skill (design guide and references); run
  `vitro skill install` to copy it to `~/.claude/skills/app-icons` (or
  `--dir PATH`). The app does not install it on its own.

Without Xcode (the state on this machine) `vitro doctor` passes except for
`ictool` and `actool`; `vitro render` and `vitro export iconset --icns` still
work, while `vitro verify` and `vitro export car` are unavailable.

## Recipe: one LOGO to the platform icon set

Start from the repo template (`assets/icon.icon`) or from a bare `vitro new`.

### A. From the template (recommended)

```sh
cp -R assets/icon.icon app.icon
vitro replace app.icon logo.svg --layer Logo/icon --in-place
```

`vitro replace` swaps the artwork inside the template's `Logo` group, keeping
the layer's place, scale and glass style. `Logo` has one layer, `icon`
(`Assets/icon.svg` in the template) — replace `logo.svg`/`logo.png` with your
full-canvas 1024 × 1024 logo. To rebuild the layer from scratch instead:

```sh
vitro remove app.icon --layer Logo/icon --in-place
vitro add app.icon logo.svg --group Logo --in-place
```

### B. From a new document

```sh
vitro new app.icon --group Logo=logo.svg --background "linear:#8EC5FF,#1E5BD8"
```

`--group [NAME=]FILE` adds one group (top to bottom) with that file as a
layer; files are copied into the icon and centered at their own size, so
export the logo at the full 1024 × 1024 canvas. `--background FILL` is
optional: omit it and the background is `automatic` (System Light, i.e. white
in a `--no-shape` square export); pass a solid `#RRGGBB` or a
`linear:TOP,BOTTOM` gradient for a brand background. For a dark appearance of
its own:

```sh
vitro set app.icon fill=system-dark --appearance dark --in-place
```

A logo-only group is fine; a second group is only needed for depth (background,
then foreground) and Xcode refuses more than four visible groups (use
`vitro fit-groups` if you hit that). Keep the artwork inside the central
600–800 pt of the canvas and out of the rounded corners.

### Check, fix, render

```sh
vitro check app.icon            # errors fail; warnings name their fix
vitro fix strokes app.icon      # when check reports svg-strokes (iOS 26 fills SVG strokes)
vitro render app.icon --appearance all --overview -o renders
```

`vitro check` reports too many groups, missing assets, names Xcode refuses,
SVG strokes and invisible shapes that iOS 26 fills, upscaled images, platform
leftovers and Vitro-only effects. `vitro fix strokes` converts SVG strokes to
filled outlines and removes invisible shapes (it writes `X Fixed.icon`; `--in-place`
rewrites the document). `vitro render --appearance all --overview` writes one
PNG per appearance plus `app-Overview.png`; look at all six before exporting.

### Export

```sh
vitro export iconset app.icon -o out --icns --sizes mac,ios,all
```

With `--appearance default` (measured on the template) this writes 46 PNGs and
`app-Default.icns`: `app-Default-1024.png` (the 1024 canvas), the macOS set
(`app-Default-Mac-16@1x.png` … `app-Default-Mac-512@2x.png`, the 1024 one),
the iPhone/iPad set (`app-Default-iPhone-60@3x.png` 180 × 180 … ) and watchOS
sizes. `--appearance all` writes every appearance (276 PNGs + 6 `.icns` for
the template). Bit depth (measured): macOS sizes of 256 px and up and watchOS
sizes of 80 px and up are 16-bit RGBA; the iPhone/iPad sizes and the small
macOS/watchOS sizes are 8-bit RGBA. nsh 0.11.1 resizes the icon for macOS
(`sips` + `iconutil` to `AppIcon.icns`), Windows (16–64 px + 256 px), Linux
(256), Android (192) and web (32/180/192/512); the **iOS path copies the PNG
as it is** (no resize — see the `ios` row below). `--sizes ios`/`--sizes mac`
restrict the set, `--sizes 1024` writes one pixel-size PNG, and `--no-shape`
writes a square full-bleed image (see below).

## Mapping exports to `nsh.json` `icon`

`nsh.json` `icon` takes a single path or an object keyed by platform
(`macos`, `ios`, `windows`, `linux`, `android`, `web`); nsh 0.11.1 accepts a
square PNG, an SVG or an Icon Composer `.icon` directory, and for
`macos`/`ios` a `.icon` directory is compiled by Xcode's `actool` (Xcode 26+),
keeping the layers and all appearances. A `.icon` is **Apple-only**: packaging
a non-Apple target whose icon resolves to a `.icon` fails with ".icon is only
for iOS and macOS" (`prepare_package_icon`), so a single-string
`"icon": "app.icon"` breaks Windows/Linux/Android/web — keep the `.icon` on the
`macos`/`ios` keys and give the other platforms a PNG (or omit a key to get
the system default).

| `nsh.json` key | Point at | Notes |
| --- | --- | --- |
| `macos` | `app.icon` (preferred), else `out/app-Default-Mac-512@2x.png` | The `.icon` keeps dark/clear/tinted appearances and is compiled by Xcode 26+ `actool`; without Xcode nsh warns and keeps its default host icon. The PNG fallback is a 1024 × 1024 RGBA image with the macOS squircle drawn and transparent corners; nsh scales it with `sips` + `iconutil` into `AppIcon.icns`. |
| `ios` | `app.icon` (preferred), else `out/app-Default-1024.png` (1024 × 1024) | `.icon` is compiled by `actool` (and its launch screen) when Xcode 26+ is present. The PNG fallback is **copied unchanged** into `AppIcon.appiconset/icon.png` with a single universal 1024×1024 `Contents.json` slot — there is no resize on the iOS path, so a smaller export (e.g. the 180 × 180 `iPhone-60@3x`) fails `actool` ("is 180x180 but should be 1024x1024"). Use a 1024 × 1024 PNG. App Store Connect rejects an icon with an alpha channel (ITMS-90717), and Vitro's `--no-shape` output is still 16-bit RGBA with an alpha channel present (`sips -g hasAlpha` says yes), so for a shipping iOS app use the `.icon`, or a 1024 PNG with its alpha channel removed (export with `--no-shape`, then strip alpha; nsh main, longbridge/nsh#8985, strips unused alpha automatically). Pinned nsh 0.11.1 does **not** check transparency itself (copy-as-is); #8985 merged 2026-12-30, after the `v0.11.1` tag. Vitro's own skill notes `--no-shape` images are not app icons and should not be shipped as the system icon; the system always draws an icon with its shape and rim. |
| `web` | `out/app-Default-1024.png` | nsh resizes it to favicon 32, apple-touch 180, manifest 192 and 512; transparent corners are fine in a browser. |
| `windows` | `out/app-Default-1024.png` | nsh builds 16–64 px and 256 px images into `nsh\icon.ico` (always written). The executable itself gets the icon embedded only when packaging **on Windows**; packaged on macOS/Linux the exe keeps the default Explorer icon and only `nsh\icon.ico` is written (nsh warns). |
| `linux` | `out/app-Default-1024.png` | nsh writes it as `<id>.png` at 256 × 256 (copied only if already 256) and the `.desktop` file names it `Icon=<id>`. |
| `android` | `out/app-Default-1024.png` | nsh resizes it to 192 × 192. For Android adaptive icons (themed icons, foreground/background/monochrome layers), use the nsh object form `{ "foreground": …, "background": …, "monochrome": … }` with your LOGO as the foreground layer. |

```json
{
  "icon": {
    "macos": "app.icon",
    "ios": "app.icon",
    "web": "out/app-Default-1024.png",
    "windows": "out/app-Default-1024.png",
    "linux": "out/app-Default-1024.png",
    "android": "out/app-Default-1024.png"
  }
}
```

**Full-bleed vs macOS inset.** nsh draws platforms differently: the legacy
macOS PNG convention is artwork inset 824 of 1024 on a transparent canvas (the
demo's own `assets/icon-macos.png`, `scripts/check-icon.mjs` rule (b)), while
Windows, Linux and Android fill the canvas. Vitro works in the macOS 26+/27
model: the Icon Composer `.icon` is a full 1024 × 1024 canvas and the system
(or `actool`) applies the continuous-corner squircle mask and rim itself; the
Vitro render and export PNGs (`app-Default-1024.png`, `app-Default-Mac-512@2x.png`)
already show that squircle with transparent corners — byte-identical in our
probe — and do **not** need the 824/1024 inset. Use the `.icon` for Apple
platforms and the same 1024 PNG for the other slots so every platform shows
the same squircle glass icon.

If a non-icon destination needs an opaque full-bleed square (a store tile, a
website hero, a Windows tile), render it with an explicit background and
`--no-shape`:

```sh
vitro render app.icon --appearance default --size 1024 --no-shape -o icon-square.png
vitro export iconset app.icon -o out --sizes 1024 --appearance default --no-shape
```

`--no-shape` is not an app icon: it leaves out the system's rounded-rectangle
shape and rim and keeps the background to the canvas corners, with every other
glass effect kept. It is opaque to the corners (white when the background is
`automatic`; your `--background` colour/gradient when set), so pass a background.

## The repo template: `assets/icon.icon`

`assets/icon.icon` is the Solid Glass icon as a working Vitro / Icon Composer
document, generated from the canonical `assets/icon.svg` with Vitro 0.2.6:

```sh
vitro new assets/icon.icon --group Logo=assets/icon.svg
```

It is committed as the template a consumer copies and re-points at its own
LOGO. Contents (only what Vitro wrote; ~29 KB):

| Path | Size | What |
| --- | --- | --- |
| `assets/icon.icon/icon.json` | 1 050 B | One group `Logo`, one layer `icon` (`image-name: icon.svg`), `squares: shared` (iOS + macOS), watchOS circle allowed, `fill: automatic`, glass on, translucency 30%, neutral shadow 50%. |
| `assets/icon.icon/Assets/icon.svg` | 28 229 B | Byte-identical to `assets/icon.svg` (SHA-256 `05c063be7012c878f5721bf7f3db3fc44c53cb6a6494f14cea79912ff17ba5e5`). |

Measured on 2026-12-31 (Vitro 0.2.6):

- `vitro info assets/icon.icon` — `iOS, macOS + watchOS, 1 group, 1 layer`;
  visible groups 1 in every appearance; group `Logo`: individual lighting,
  specular automatic, translucency 30%, neutral shadow 50%; layer `icon`
  image `icon.svg`, Automatic.
- `vitro check assets/icon.icon` — **0 errors, 1 warning, exit 0**:
  `svg-strokes` — `layer “icon” in “Logo”: iOS 26 draws the SVG's 4 unfilled
  strokes filled (fix: vitro fix strokes)`. `vitro check --strict` exits 1 on
  that warning. The template keeps the canonical `icon.svg` byte-identical so
  the repo gate can verify it; on your own copy, run
  `vitro fix strokes app.icon --in-place` (it writes `Assets/icon-outlined.svg`
  and clears the warning) before shipping to iOS 26.
- `vitro render assets/icon.icon --appearance default --size 256 -o icon.png`
  draws correctly (a dark neutral squircle with the stacked clear-glass panes);
  `--appearance all --overview` writes all six appearances plus the overview.

`scripts/check-icon.mjs` rule (d) keeps the template honest: `assets/icon.icon`
must exist as a folder with valid `icon.json`, at least one group/layer image
referencing an SVG in `Assets/`, and one of those SVGs must be byte-identical
(SHA-256) to `assets/icon.svg`. The self-test mutates a temporary copy to prove
the rule fires.

## Prerequisites and limits

- **macOS 27 only.** Vitro needs macOS 27 (the system icon renderer and the
  glass materials) and is not a cross-platform tool. Run `vitro doctor` first
  after a macOS or Xcode update: `passes`, `maps`, `patch` and `verify` rely on
  private interfaces (the `IconRendering` framework) that can change or break
  on OS updates; while a required check fails, do not trust those commands.
- **Xcode.** `vitro verify` and `vitro export car` need Xcode's `ictool` and
  `actool`; building Vitro from source needs Xcode 27. Without Xcode (measured
  here) `vitro render`, `vitro export iconset` (PNG + `--icns`), `vitro check`,
  `vitro fix strokes` and `vitro info` work.
- **Apple platform packaging.** Pointing `nsh.json` `icon` at a `.icon` makes
  nsh compile it with `actool`, which needs Xcode 26 or later; when compilation
  fails nsh warns and keeps the default host icon (development) or fails
  packaging. Without Xcode on the machine, use the exported PNGs instead.
- **iOS 26 SVG strokes.** The macOS 27 renderer and Icon Composer draw SVG
  strokes as stroked; iOS 26 fills these SVG strokes — `vitro check` warns and
  `vitro fix strokes` outlines them.
- **Not measured here.** No real-device iOS/Windows/Linux/Android icon
  screenshots and no end-to-end `nsh package` run with the `.icon` were
  captured in this docs change; the Vitro commands above were run on macOS
  27.2.1 with Vitro 0.2.6 and their outputs inspected (render image, overview,
  iconset files, `vitro check --json`).
- **The standard is a SHOULD.** `scripts/check-icon.mjs` gates this
  repository's own assets and the template, not a consumer's icon workflow.

## Solid Glass's own icons

The demo's 1024 PNG icons are unchanged by this standard:
`assets/icon.png` (full-bleed, opaque artwork to the 1024 canvas edges) and
`assets/icon-macos.png` (transparent canvas, 824 × 824 opaque artwork at
100 ± 2 pt inset, soft contact shadow), both 1024 × 1024 8-bit RGBA PNGs wired
through `nsh.json` `icon`. `assets/icon-macos.svg` and `assets/icon.svg` remain
the source vectors; the inline brand mark `src/sg/assets/icon.ts` still decodes
to `assets/icon.svg` byte for byte; `scripts/check-icon.mjs` rules (a)–(c) are
unchanged. `assets/icon.icon` is the template/reference added for consumers.

No version, tag or `SG_VERSION` bump was part of this documentation change
(it shipped in `sg-v2.14.0`, and the current pin is `sg-v2.14.1`). See `INTEGRATION.md` §3 "App icon — Vitro
standard (recommended)" for the consumer summary.
