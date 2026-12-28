# Change: record why the macOS masked blur looks low-resolution (and why the shader alternative is not a drop-in)

Research/docs-only on top of `sg-v2.9.13` (Owner question 2026-12-28: the
progressive blur on macOS "效果很差，采样很低，模糊的效果是低分辨率的"; can sg
control it, is it fixed in nsh/AppKit, and why not a native progressive blur or
a shader?). No public API, component, theme, motion, runtime, version or test
count changes.

## Why

The recent progressive-blur work (`fix-sg-progressive-blur-ramps`) made the
ramp layers crisp on web (CSS at device resolution) but the Owner still sees a
low-sampled, blocky blur on macOS. Source and host-layer inspection shows the
cause is below sg's style surface: nsh 0.11.1 draws a masked `backdropFilter`
as `PlainBlur` (an `NSVisualEffectView` whose private `CABackdropLayer` keeps
only `gaussianBlur` and gets the CSS radius), and that layer's AppKit backdrop
is sampled at `scale = 0.125` while a 2× display needs 2.0. The radius, layer
count and MagicUI masks only shape a blur computed from that low-resolution
backdrop, so they cannot fix it.

The same investigation covers the two alternatives the Owner asked about: a
native progressive blur (`CIMaskedVariableBlur` / the private
`CAFilter.variableBlur`) and a WGSL `ShaderEffect` with `sample_backdrop`.
Both exist in the platform/runtime but neither is a safe drop-in for sg today;
the reasons (AppKit `backgroundFilters` behaviour, the shader picture's
contents/latency/mip limits) must be recorded so the next session does not
re-litigate them.

## What changes

- `research/liquid-glass.md`
  - New §2.2.1: the nsh 0.11.1 `PlainBlur` implementation, the measured
    `CABackdropLayer` numbers on macOS 27.2.1 at 2× (scale 0.125 vs backing
    2.0, `contentsScale` 1.0, default popover material/filters, the same
    scale after the nsh strip, KVC `scale = 2` accepted), the conclusion that
    sg cannot control it, and the upstream fix path (`VariableBlur`'s retina
    `scale` fix).
  - New §4.3.1: why the native progressive-blur APIs are not exposed / do not
    work in AppKit windows, and the `ShaderEffect`+`sample_backdrop` facts
    (window-root picture at backing scale, 4096-px cap, no desktop or native
    material, retaken per frame / scroll lag, one mip level / LOD 0, cost).
  - A new row in §7's risk table.
- `research/platform-matrix-0.10.md`: a qualifier in the macOS blur cell and a
  fallback-rule bullet pointing at the two sections.
- `research/README.md`: one current-limit note at the end.
- This OpenSpec change (proposal, tasks, spec).

## Non-goals

- No `src/**`, `locales/**`, `theme/**`, `nsh.json`, script or version change.
- No shader mode or new `ProgressiveBlur` prop: no real-host pixel/quality and
  frame-cost measurement was taken (the Owner may be using the screen), and
  the small correct fix belongs in nsh's `PlainBlur` (`CABackdropLayer.scale`),
  not in a consumer-side workaround.
- No upstream longbridge/nsh PR or issue filed from this change; the issue
  draft lives in the change report for MainAgent/Owner approval.

## Limits

- The measurement is an in-process AppKit layer-tree probe that reproduces
  `PlainBlur`'s configuration, not a live `nsh run` capture and not
  a pixel comparison. The 0.125 figure is AppKit-private; the external
  `VariableBlur` retina fix corroborates that the `scale` key controls the
  visible pixelization.
- The shader cost/latency figures are source-derived limits, not GPU timings.
