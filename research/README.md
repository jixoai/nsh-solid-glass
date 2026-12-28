# Research archive

These are pre-nsh-0.10 probes and fork patches, kept only as a record of what
was tried and measured. **No fork patch is required any more**: nsh 0.10 ships
the features natively. Nothing here is a build or test entry — the probe's
`App.test.tsx` was removed so `nsh test` does not discover it.

| Archived | What it did | Superseded by nsh 0.10 |
| --- | --- | --- |
| `macos-mask-image/0001-…-maskImage-port-the-iOS-CAGradientLayer-vi.patch` | Ported `maskImage` to macOS with a `CAGradientLayer` view mask, so a mask could ramp a backdrop blur. | `maskImage` and `backdropFilter` are native. A masked `backdropFilter` draws the blur alone, at its exact radius, on iOS and macOS. |
| `macos-ci-backdrop/0001-macos-draw-backdropFilter-with-Core-Image-not-a-syst.patch` | Replaced the system material with a Core Image backdrop blur so the radius would be honoured. | The masked `backdropFilter` path (`PlainBlur` on macOS) draws the exact radius without the material's tint. |
| `macos-ci-backdrop/0002-macos-draw-a-masked-backdropFilter-with-CIMaskedVari.patch` | Prototyped `CIMaskedVariableBlur` for a masked backdrop; measured that a layer mask kills the backdrop capture. | The native masked `backdropFilter` (the progressive-blur stack in `src/sg/progressive-blur.tsx`). |
| `macos-ci-backdrop/0003-macos-keep-the-system-material-for-backdrop-blur-at-.patch` | Kept the system material at alpha 0.62 as a compromise for the tint. | Not needed: masked blurs have no system-material tint; `macos={{ backdrop }}` covers an explicit window material when one is wanted. |
| `corner-shape/0001-core-web-macos-Add-the-cornerShape-style-key-CSS-cor.patch` | Added a `cornerShape` style key on core/web/macOS. | `borderCurve: "continuous"` (exported as `cornerCurve` in `src/sg/materials.ts`) draws superellipse corners on iOS, Android, macOS, Linux and Chromium web. |
| `corner-shape/probe/` | A standalone probe app (`nsh.json`, `App.tsx`, capture script) that compared circular, continuous and true-squircle corners. | The live specimen on the Layout page; the probe is not an app entry and its test is gone. |

Platform notes that survive: Windows and GPUI still draw circular corners of the
same radius, and GPUI drops `maskImage` too. Linux/GTK and GPUI draw no backdrop
at all, so the progressive blur uses its explicit opaque fallback there
(`mode: "fallback"` / `fallbackRows`).

Current measured limit (2026-12-28): on macOS, nsh 0.11.1's masked
`backdropFilter` (`PlainBlur`) leaves AppKit's `CABackdropLayer.scale` at 0.125
on a 2× display, so a progressive blur is sampled below device resolution and
upscaled. It is nsh/AppKit-side, not a style sg controls; the layer-tree
measurements, the shader alternative's limits and the upstream fix path are in
`liquid-glass.md` §2.2.1 and §4.3.1.
