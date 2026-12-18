// The public entry of the Solid Glass layer.
//
// Consumers import the whole layer from this one module. `src/pages/**`,
// `src/shell/**`, `src/preview/**` and `App.tsx` are the demo gallery: useful
// as specimens, not part of the versioned surface. INTEGRATION.md is the
// consumption contract (submodule, theme wiring, platform limits, tag policy).

// UI primitives. `selected` and `pressed` are materials, not primitives: they
// are re-exported once below, through `./materials`.
export {
  Btn,
  Chip,
  Demo,
  Divider,
  Dot,
  Field,
  Kbd,
  Pane,
  Panel,
  PopoverPane,
  Row,
  Section,
  Swatch,
} from "./ui";

// Materials: radii, blur strengths, surface recipes, state styles, text roles.
export * from "./materials";

// Lucide icons, drawn on a Canvas (`IconName` is the generated name union).
export { Icon, type IconName } from "./Icon";

// Progressive blur: layer builder, opaque fallback, component and types.
export * from "./progressive-blur";

// Window and width decisions for a responsive shell, as pure functions.
export * from "./window";
