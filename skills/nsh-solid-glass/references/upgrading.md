# Pins, tags and upgrading

## Tag policy

- Releases are tagged `sg-v<major>.<minor>.<patch>`; the public version covers `src/sg/**` (incl.
  the generated inline brand icon) + `theme/solid-glass.json`. `src/pages/**`, `src/shell/**`,
  `src/preview/**` and `App.tsx` are demo code and never part of the version.
- **Current pin:** `sg-v2.14.1` (patch on top of `sg-v2.14.0`: NativeShell top-bar brand, Windows
  sidebar band without the macOS inset, capsule all-pill radius, PreviewPanel `syncStateToVariant`
  opt-in; 1098 tests in 82 files, contract gate 985, i18n 4001 keys; unreleased `feat-sg-button-icon-slots` on top: Button custom icon slots + optical padding, 1109 tests in 83 files, contract gate 1031, i18n 4002 keys). `sg-v2.14.0` was the
  additive minor (unified shell header brand + `brandMode`, `edgeFade`, Liquid Glass nsh#9376
  (`liquidButtonControl`), Vitro icon standard, consumer agent docs/`llms.txt`); README screenshots
  recaptured on `sg-v2.14.1`.
- **Minimum compliant pin:** `sg-v1.4.0` (first tag with the MIT `LICENSE`); `sg-v1.6.0` also ships
  `NOTICE`. Earlier tags predate the license files — do not pin them for new work.
- **Pin a tag or an explicit commit, never a floating branch.** Breaking changes are called out in
  `INTEGRATION.md` §6 migration notes (e.g. `sg-v2.10.0` removed public `rampBaseStyle`;
  `sg-v2.10.0`/`sg-v2.13.0` narrowed `SmallWindowTier`/`nativeToolbarBrandShown` unions).
- **Runtime pin:** nsh **0.11.1** (`9b9260c`); `nsh check`/`nsh test`/`nsh build` are the gate. A
  newer nsh may work but is not what this tag was verified against.

## Upgrading the submodule

```sh
cd vendor/nsh-solid-glass
git fetch --tags origin
git checkout sg-v2.x.y
cd ../..
# 1. read the migration notes for every tag between your old pin and the new one:
#    INTEGRATION.md §6 "Pins, tags and version policy" (- **Migration notes for `sg-v…`** entries)
# 2. run the gates and the app's own tests on the new pin:
nsh check && nsh test . && nsh build
node vendor/nsh-solid-glass/scripts/lint-solid-glass.mjs --root .
node vendor/nsh-solid-glass/scripts/check-test-practice.mjs --root .
# 3. commit the submodule pointer
git add vendor/nsh-solid-glass && git commit -m "vendor nsh-solid-glass at sg-v2.x.y"
```

Checklist when the migration notes mention:

- **a removed/renamed export or narrowed type union** (breaking): update every call site before
  committing the bump; the compiler reports them.
- **a theme token or material change**: re-check light and dark screenshots; a brand override lives
  in the app's own theme file and should keep working (tokens are semantic).
- **a new optional prop or component**: adopt it in a later change, not inside the bump.
- **a behaviour change** (e.g. `SmallWindow`'s material, Windows left sidebar, `NavPage`'s back
  contract, `LiquidButton`'s native tier): glance at the notes' "Limits" line — a headless-only
  verification is not a real-host run.

Also upgrade the agent docs in the same change: the skill (`skills/nsh-solid-glass/`) and
`llms.txt` live in the submodule at the tag, so checking out the new tag brings their new version;
re-read `SKILL.md` after a minor bump (a new component family or gate command may appear).

## Upgrading NSH itself

The library pins nsh 0.11.1; a newer nsh release is re-tested by the maintainers before moving the
pin (`scripts/check-nsh-release.mjs` reports newer releases). If your app upgrades nsh, run the
gates above and compare against `INTEGRATION.md` §5 "Platform matrix" — the known upstream
trackers are `longbridge/nsh#8715` (Android blur), `#9240` (one app per test),
`#9242` (0.12.0 back-listener regression), and `#9376` (Liquid Glass design guide).

## Reporting gaps

File issues on `jixoai/nsh-solid-glass` with a `owner/repo#` reference for reusable gaps; a
contribution is a new OpenSpec change, an independent review and a new tag. Never fork the kit
into the app — keep the public layer in the submodule.
