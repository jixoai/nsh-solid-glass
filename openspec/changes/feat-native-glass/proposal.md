# Proposal: adopt nsh 0.10 native glass — masked progressive blur + continuous corners

Refs #2. Tracking #5.

## Why

The progressive-blur and corner-shape work was built when nsh lacked native support and needed a fork patch:
`src/sg/progressive-blur.tsx` still carries `mask` / `band` / `steps` modes and copy claiming AppKit drops `maskImage`.
nsh 0.10 documents that a masked `backdropFilter` draws the blur alone at its exact radius on iOS and macOS too, and
`borderCurve: "continuous"` draws superellipse corners natively on iOS, Android, macOS, Linux and Chromium web. The old
fork patches and research probes are now dead weight (and their probe test breaks `nsh test`).

## What changes

- Replace `src/sg/progressive-blur.tsx` with the native nsh 0.10 approach: stacked full-region `backdropFilter` layers
  with `maskImage` ramps (official 5-layer doubling recipe), configurable layers / max blur / direction / edge depth,
  no band/steps fork fallbacks. Platforms without backdrop blur (Linux/GTK, GPUI) use an explicit fading
  `backgroundImage` opaque fallback, labelled on the page rather than simulated as blur.
- Add `borderCurve: "continuous"` to the Solid Glass materials that carry a radius (`pane`, `panel`, `popover`, `control`,
  `field`, `primary`, `badge`) in `src/sg/materials.ts`; pills stay pills. Expose it through `R` / a shared material
  helper so pages do not hard-code it. Windows and GPUI keep circular corners (documented, not "fixed").
- Update `src/pages/ProgressiveBlur.tsx` and `src/pages/Layout.tsx` to use the new component and describe the native
  behaviour truthfully; update `Platform.tsx` / README / AGENTS platform truth (macOS masked blur native, no fork).
- Archive obsolete research: move `research/macos-mask-image`, `research/macos-ci-backdrop`, `research/corner-shape`
  into `research/archive/` with a `research/README.md` explaining they are superseded by nsh 0.10 native features; keep
  `research/corner-shape/probe` out of `nsh build`/`nsh test` discovery.

## Non-goals

- Implementing a fork of nsh or re-testing the old Core Image backdrop prototype.
- Designing new components beyond the specimens already on the ProgressiveBlur/Layout pages.

## Success criteria

- `nsh check`, `nsh test`, `nsh build` exit 0.
- Progressive Blur page renders a seamless ramp on web and macOS (screenshots, web + native), with the layer count /
  max blur / direction controls live; no claims of band fallback.
- Materials use `borderCurve: "continuous"`; visual evidence on web (Chromium `corner-shape`) and macOS.
- `research/` contains no executable fork-probe test picked up by `nsh test`; archive README documents what is superseded.
