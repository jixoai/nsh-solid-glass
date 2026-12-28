# macOS masked-blur sampling spec

## Requirement: the sampling limit is recorded as nsh/AppKit-side
- **WHEN** a reader opens `research/liquid-glass.md` §2.2.1 or `research/platform-matrix-0.10.md`
- **THEN** the text states that nsh 0.11.1's masked `backdropFilter` is `PlainBlur` (an `NSVisualEffectView` whose `CABackdropLayer` keeps only `gaussianBlur` and receives the CSS radius), that AppKit's backdrop `scale` measured 0.125 while the host display was 2×, and that radius/layer/mask changes do not raise that sampling.
- **WHEN** a reader asks whether sg can control the sampling
- **THEN** the text says no public `ViewStyle` or sg component can reach the private backdrop layer's `scale`, and names the upstream `PlainBlur` fix (set it to the window's backing scale, re-apply on window/backing changes).

## Requirement: the alternatives are recorded with their limits
- **WHEN** a reader opens `research/liquid-glass.md` §4.3.1
- **THEN** the text explains that nsh exposes neither `CIMaskedVariableBlur` nor the private `CAFilter.variableBlur`, that `CALayer.backgroundFilters` do nothing in AppKit windows, and why the archived masks/filters patches failed.
- **WHEN** the text discusses `ShaderEffect` + `sample_backdrop`
- **THEN** it records the window-root-only picture and its backing-scale/4096 cap, the absence of desktop/native-material/video/web content, the per-frame/scroll retake and 1–2 display-frame latency, the single mip level/LOD-0 sampling, and the conclusion that a shader tier is not a drop-in without a real-host quality and cost probe.

## Requirement: no product change
- **WHEN** the change lands
- **THEN** the diff touches only `research/**` and this OpenSpec change; `src/**`, `locales/**`, `theme/**`, `nsh.json`, `scripts/**`, `SG_VERSION` and the runtime pin are unchanged, and `nsh check`, `nsh test .` (715 tests / 77 files), `nsh build`, all `scripts/check-*.mjs` (+ `--self-test`), `lint-solid-glass --root .` and `git diff --check` are clean.
