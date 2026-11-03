# Design: Solid Glass on NSH

## The material is a recipe, not a stylesheet

`solid-glass.css` is one recipe expressed through CSS selectors. NSH has no CSS import, so the recipe moves into two layers:

1. **Tokens** (`theme/solid-glass.json`): all shadcn `cssVars` from `:root` / `.dark`, plus the `glass-*` tokens the theme introduces. NSH reads this format directly and parses `oklch()`, alpha, `color-mix()` and `var()`.
2. **Materials** (`src/sg/materials.ts`): plain functions returning native style objects. Each is the property set a shadcn component would have received from a selector.

| Solid Glass surface | Native material |
| --- | --- |
| `.bg-card` / `.glass-panel` | `pane()` / `panel()`: `backgroundColor: token("card"/"panel")`, `backdropFilter: blur(26px) saturate(180%)`, five-layer shadow |
| `.bg-popover` | `popover()`: 96% fill, deeper lift |
| `.glass-control` | `control()`: 14 px blur, rim + edge + contact |
| field | `field()`: clear glass + 1 px light rim |
| primary button | `primary()`: ink at 88% alpha, rim / under / inner / contact / lift |
| small ink tile | `ink()`: no shadow, top rim + bottom shade |
| track | `well()`: inset shade + bottom light line |
| knob | `knob()`: brightest pane |
| hover / selected | `hovered()` / `selected()`: one clear-glass state |

`solid-glass.css`'s component rules (`[data-slot="switch"]`, `:is(button…).bg-primary`, …) become page-level part styles because `nsh/base` is headless: `trackStyle`, `thumbStyle`, `indicatorStyle`, `cellStyle`, `rangeStyle`.

## What cannot be transcribed literally

- **Pseudo-elements** (`::before` / `::after`). The separators, marks and light patches become 1 pt Views.
- **Multi-layer `background-image`** (the three body radial gradients). NSH paints one gradient per View; the ambient light becomes three absolutely positioned Views.
- **`@apply` / `@theme inline`**. NSH classes resolve natively against the theme; there is no CSS compilation step. Utility names still work, token names are theme tokens.
- **Selector-driven states**. Hover, focus, selected and checked become explicit part styles / state props, not descendant selectors.

## Platform truth

| Target | Backdrop blur | Shadows / gradients / filters | Verdict |
| --- | --- | --- | --- |
| macOS 14+ | system blur material (radius approximated) | all | ship |
| Web | CSS `backdrop-filter`, closest to source | all | ship |
| Windows 10 1809+ | every filter incl. backdrop | all | ship, watch the filter/3D-transform exclusion |
| iOS 15+ | system material, Liquid Glass on 26 | all | ship |
| Android 12+ | blur from API 31 | all | ship from API 31 |
| Linux GTK 4.14+ | none | no blend mode | fall back to opaque pane |
| GPUI | none | colour filters only | not suitable for this material |

## Risks

- **Backdrop blur is per-platform.** The visual identity survives on macOS/web/Windows; a Linux build would need an opaque variant.
- **Headless components are more work than a CSS theme.** A shadcn component inherits the theme; an nsh component needs each part styled. The demo measures that cost per component.
- **The installed 0.3.0 runtime predates some components.** Newer `nsh/base` exports (Slider, NumberInput, Toggle, Toolbar, Accordion, Tree, …) are on main but not in the release. The demo covers what ships and records the gap.
