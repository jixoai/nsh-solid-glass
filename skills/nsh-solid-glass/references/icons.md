# App icon — the Vitro standard (recommended, not enforced)

A **SHOULD**, not a hard rule: apps built with Solid Glass make their app icon with
[Vitro](https://github.com/jhao941/Vitro) (MIT) from **one LOGO artwork only**, so every platform
— macOS, iOS, Windows, Linux, Android and web — ships the same **macOS squircle (continuous-corner)
Liquid Glass** icon. The canonical document is `docs/ICONS.md` (shipped next to this skill on the
repo and docs site); this page is self-contained so the recipe works before that document is read.

## Why LOGO-only + one squircle

- One artwork, one source of truth: replacing the logo re-exports the whole icon set.
- The macOS 26+ icon shape (the superellipse squircle) plus the layered Liquid Glass finish is the
  reference look across platforms; do not draw your own rounded-square mask, bake shadows/highlights
  into the artwork, or add text that is not essential (HIG).
- Keep the icon layers flat, full-canvas 1024 × 1024 SVG/PNG artwork (text and strokes converted to
  outlines) inside an Icon Composer `.icon` document; Vitro writes/reads `.icon` folders.

## Prerequisites and limits (be honest)

- Vitro is a macOS app + CLI (`vitro` lives in `Vitro.app/Contents/Resources/vitro`; install the
  release dmg or build it from source). `vitro doctor` checks its private-framework renderer and
  Xcode tools after a macOS/Xcode update.
- Rendering uses macOS 27 private frameworks; they can break across OS updates — run `vitro doctor`
  after updates.
- `vitro verify` and `vitro export car` (compiled `Assets.car` / `AppIcon.icns`) need Xcode's
  `actool`/`ictool`; `vitro new`, `vitro render`, `vitro fix strokes`, `vitro fit-groups` and
  `vitro export iconset` work without Xcode.
- Xcode's asset compiler rejects more than four visible groups per appearance ("Too many visible
  groups") — `vitro fit-groups` merges them.
- OS 26 fills SVG strokes; `vitro fix strokes` converts them to outlines.

## Copy-paste path from one LOGO to the platform icon set

```sh
# 0. one 1024 × 1024 full-canvas SVG/PNG LOGO; optionally copy the template assets/icon.icon
#    (built from assets/icon.svg) and replace its artwork instead of starting empty:
vitro info assets/icon.icon                                  # template: lists the Logo group/layer

# 1. build an icon from the LOGO (each --group is a group, top to bottom; files are its layers)
vitro new my-app.icon --group Logo=logo.svg                  # add --vector for one layer per SVG element

# 2. check and fix renderer limits
vitro check my-app.icon                                      # group count, missing assets, strokes, soft images
vitro fix strokes my-app.icon --in-place                     # when check reports SVG strokes / invisible shapes
vitro fit-groups my-app.icon --in-place                      # when more than four groups are visible

# 3. look at every appearance over light and dark
vitro render my-app.icon --appearance all --overview -o renders   # default/dark/clear/tinted, four groups

# 4. export the platform icon set (PNG sizes + .icns; works without Xcode)
vitro export iconset my-app.icon -o out --icns --sizes mac,ios,all
#   --sizes: full (canvas), all (every device size), mac, ios, watchos, or explicit pixel sizes
#   --appearance default|dark|clear-light|clear-dark|tinted-light|tinted-dark|all
#   --plain draws what Icon Composer / the system draw without Vitro's own effects
vitro export car my-app.icon -o out --platform macos         # optional: Assets.car via Xcode actool
vitro verify my-app.icon -o verify-out                       # optional: compares with Icon Composer (Xcode)
```

`vitro export iconset` writes PNGs named `<Name>-<Appearance>-1024.png` (with `--sizes all`) and
`<Name>-<Appearance>-<Device>-<Point>@<Scale>.png`, plus `.icns` files per appearance; take the
1024 × 1024 RGBA PNG as the app's icon source and resize/assign it to the `nsh.json` `icon` map:

```json
{
  "icon": {
    "macos": "assets/icon-macos.png",
    "web": "assets/icon.png",
    "windows": "assets/icon.png",
    "linux": "assets/icon.png",
    "ios": "assets/icon.png",
    "android": "assets/icon.png"
  }
}
```

- `web`/`windows`/`linux`/`ios`/`android` use a full-bleed 1024 × 1024 square PNG; `macos` uses the
  transparent-canvas 1024 PNG whose opaque artwork is inset ~100 pt on every side (the 824/1024
  macOS grid — see this repo's `assets/icon-macos.png` and `scripts/check-icon.mjs`).
- `vitro skill install` installs Vitro's own bundled `app-icons` agent skill
  (`/Applications/Vitro.app/Contents/Resources/Skills/app-icons/SKILL.md`) if the agent wants the
  full layered-icon workflow (materials, dark/clear/tinted appearances, techniques).
- Never use SF Symbols or Apple artwork in an icon/logo (license); imported system icons are for
  study only.

## This repository's state

- The demo's own 1024 PNGs (`assets/icon.png`, `assets/icon-macos.png`) and the icon gate
  (`node scripts/check-icon.mjs`, rule (c) every `nsh.json` icon path exists) are unchanged.
- The template `assets/icon.icon` (a Vitro/Icon Composer document built from the canonical
  `assets/icon.svg`) is the reference a consumer copies and replaces with its own LOGO; see
  `docs/ICONS.md` for its full description (planned in parallel in #206 — if the file is not in your
  checkout yet, generate it yourself with `vitro new assets/icon.icon --group Logo=assets/icon.svg`).
