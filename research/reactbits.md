# ReactBits-inspired effects — attribution and platform notes

This note covers `src/sg/kit/effects.tsx`: six cross-platform effects inspired
by [ReactBits](https://www.reactbits.dev/). It records where the ideas came
from, what was reimplemented, and how each effect behaves on the backends nsh
0.11.1 supports.

## Source and licence

- **Inspiration:** [ReactBits](https://www.reactbits.dev/), a collection of
  React UI animations, backgrounds and text effects.
- **Licence:** MIT + Commons Clause (v1.0). The upstream licence lives in
  [`LICENSE.md`](https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md)
  in the [ReactBits repository](https://github.com/DavidHDev/react-bits).
- **No source copied.** ReactBits ships React, CSS, GSAP, Motion and Three.js
  variants. This kit contains none of that code and takes no dependency on
  those packages. The effects are independent nsh TSX implementations: native
  views, Canvas 2D recordings and one WGSL shader. Names such as “Aurora” and
  “Spotlight Card” identify the visual idea, not a copied component.
- The Solid Glass palette, radii, materials and timings are this repository's
  own: colours come from `token()` through `theme/solid-glass.json`, surfaces
  from `src/sg/materials.ts`, and motion from `src/sg/motion.ts`.

## Component → inspiration

| Kit component | ReactBits inspiration | What was kept | What changed |
| --- | --- | --- | --- |
| `Aurora` | [Aurora](https://www.reactbits.dev/backgrounds/aurora), [Soft Aurora](https://www.reactbits.dev/backgrounds/soft-aurora) | Slow coloured lights drifting across a dark-neutral field | WGSL `Shader` where the backend draws one; a Canvas 2D radial-gradient recording underneath on every other backend. Theme tokens instead of a fixed palette. |
| `Particles` | [Particles](https://www.reactbits.dev/backgrounds/particles) | A drifting dot field with optional constellation links, twinkle and cursor repel | Canvas 2D, seeded layout, analytic drift (no per-particle state), pointer repel on mouse-capable backends. No 3D or WebGL. |
| `BorderBeam` | [Star Border](https://www.reactbits.dev/animations/star-border) | One light travelling the exact rounded outline and trailing afterglow | Canvas 2D dashed `roundRect` path, token colour, static frame under reduced motion. |
| `CountUp` | [Count Up](https://www.reactbits.dev/text-animations/count-up) | A formatted number that tweens to a new value | Native `Text` whose signal is driven by `requestAnimationFrame`; separator/decimals/prefix/suffix; reduced motion lands at once. |
| `BlurText` | [Blur Text](https://www.reactbits.dev/text-animations/blur-text) | Copy resolving unit by unit from blur, fade and travel | Native `View` + `Text` segments; Latin words and CJK characters are separate units; `replayKey` re-runs it; reduced motion shows all at once. |
| `SpotlightCard` | [Spotlight Card](https://www.reactbits.dev/components/spotlight-card) | A glass card lit by a pointer-following radial light | Solid Glass `pane()` surface, token colour, concentric inner overlay; static centre light with no pointer or under reduced motion. |

## Design choices

- **Shader first, Canvas always.** `Aurora` mounts a `Shader` only while
  `shadersAvailable()` is true. A Canvas 2D recording is always underneath, so
  the first shader frame on Windows, a backend without shaders, a build without
  the `shader` feature, or a GPU that refuses the pipeline still shows a full
  aurora rather than an empty box. `Shader.onError` drops the shader and leaves
  the Canvas visible.
- **Determinism.** `Particles` derives every dot from a small seeded generator
  (`seed`, default 11). The same seed and count draw the same field on every
  run; positions are analytic functions of the phase signal, so there is no
  hidden simulation state to drift.
- **Reduced motion is a still picture.** Each effect reads `reduceMotion()`:
  the Aurora shader is `paused` and the Canvas stays on frame 0; Particles and
  BorderBeam stop their loop; CountUp jumps to the final value; BlurText shows
  every unit; SpotlightCard rests its light at the centre.
- **Cleanup.** Canvas loops use one `requestAnimationFrame` handle owned by an
  `effect` cleanup; CountUp cancels its current frame and ignores a late one;
  BlurText clears every stagger timer. Unmounting mid-animation leaves no
  pending work.
- **Motion vocabulary.** Transitions use `motion()` / `MOTION`; there are no raw
  transition literals. Canvas timing constants are the loop periods documented
  on each prop (Aurora drift, Particle drift, BorderBeam `duration`).
- **Corners.** `BorderBeam` and `SpotlightCard` spread `corners()` on their own
  surfaces; the card's inner light uses `concentric()`. Canvas paths use
  `roundRect`, so the drawn outline follows the same radius.

## Platform matrix (nsh 0.11.1)

The runtime facts below come from the generated 0.11.1 type stubs and the nsh
docs (`canvas.md`, `elements/shader.md`, `tui.md`, `gpui.md`, `styling.md`).
“Measured” means run on this host; “documented” means read from those sources.

| Platform | Aurora | Particles | BorderBeam | CountUp | BlurText | SpotlightCard |
| --- | --- | --- | --- | --- | --- | --- |
| **macOS** | Shader (wgpu/Metal) over Canvas; reduced motion static | Canvas 2D, pointer repel | Canvas 2D path | Native text + rAF | Native segments; `filter: blur()` drawn | Glass pane + gradient; pointer light |
| **Web (Chromium)** | Shader via WebGL 2 over Canvas; without WebGL 2 `shadersAvailable()` turns false and Canvas remains | Canvas 2D, pointer repel | Canvas 2D path | Native text + rAF | Native segments; CSS filter blur | Glass pane + gradient; pointer light |
| **Windows** | Shader (wgpu/D3D12); first shader may open the GPU in the background, Canvas shows meanwhile | Canvas 2D, pointer repel | Canvas 2D path; circular corners of the same radius | Native text + rAF | Native segments; filter blur drawn | Glass pane; circular corners; pointer light |
| **Linux/GTK** | Shader (wgpu/Vulkan or GL) over Canvas | Canvas 2D, pointer repel | Canvas 2D path | Native text + rAF | Native segments; filter blur drawn | Glass pane via token fill (no backdrop blur); pointer light |
| **iOS** | Shader (wgpu/Metal) over Canvas | Canvas 2D; no hover, so no repel | Canvas 2D path | Native text + rAF | Segments resolve by fade/travel; blur is best-effort where the backend draws the filter | Glass pane; static centre light (no pointer) |
| **Android 8+** | Shader (wgpu) over Canvas | Canvas 2D; no hover, so no repel | Canvas 2D path | Native text + rAF | Segments resolve by fade/travel; no backdrop/filter blur drawn in nsh 0.11.1 (longbridge/nsh#8715; opaque fallback) | Glass pane via opaque token fill (no backdrop blur); static centre light |
| **Terminal (TUI embed)** | `shadersAvailable()` is false; Canvas draws the aurora in braille dots | Canvas in braille dots | Canvas in braille dots | Text | Views/Text; blur may not draw, fade/travel still lands | Gradient fill and text; no pointer, static light |
| **GPUI embed** | Shader via wgpu over Canvas | Canvas 2D; pointer events available from the host | Canvas 2D path; circular corners | Text | Filter blur not drawn; fade/travel lands | Gradient fill; pointer light; circular clip corners |

### Boundaries

- **Verified on this host:** the headless `nsh test` suite for this kit
  (`src/sg/kit/effects.test.tsx`) mounts all six, drives CountUp and BlurText,
  exercises the SpotlightCard pointer path on a web platform, and unmounts the
  set. The suite runs on this machine only.
- **Documented only:** Linux/GTK, iOS, Android, GPUI and TUI. This host can
  build and run neither, so nothing in those rows is marked verified. macOS,
  Windows 11 and web have since been measured on real hosts
  (`research/platform-matrix-0.10.md`).
- **Visual verification (Slice 3.3).** The live Effects page was captured on
  web (dark and light, en and zh) and macOS after the theme-aware shader and
  light-particle contrast fix. Captures live under
  `.agents/reports/2026-12-19-ai-elements-preview-effects/` (local evidence,
  not part of the public layer).
- **Canvas caveats.** TUI canvases are braille; text on a canvas is
  approximated on GPUI; `clearRect` is a no-op for GPUI canvas text. These
  affect polish, not whether an effect renders.
- **Shader caveats.** A shader is drawn at most once per display frame and only
  while what it shows changes; a paused shader still redraws on uniforms or
  size changes. A shader over 4096 pixels a side is drawn at a lower scale. The
  Aurora source stays far inside the 64 KiB source limit.
- **Blur is a filter, not a contract.** `filter: blur()` is drawn on the web,
  Windows, Linux and macOS. On backends that do not draw it, `BlurText` still
  reveals through opacity and travel, so the copy never stays hidden.
