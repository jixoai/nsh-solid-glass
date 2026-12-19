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
  Pane,
  Panel,
  PopoverPane,
  Row,
  Section,
  Swatch,
} from "./ui";

// The Solid Glass release version shown beside the runtime version.
export * from "./version";

// Materials: radii, blur strengths, surface recipes, state styles, text roles.
export * from "./materials";

// Motion: the shared timings and curves, the concentric-radius helper, popup
// and blur-reveal styles.
export * from "./motion";

// The component kit: actions, display, forms, navigation, overlays and the
// SmoothUI-inspired motion components, all on the shared materials and motion.
export * from "./kit/base";
export * from "./kit/navigation";
export * from "./kit/grid";
export * from "./kit/overlays";
// Liquid Glass controls: the native material where nsh draws it, the Solid
// Glass controls everywhere else, and an explicit web opt-in.
export * from "./kit/liquid";
export * from "./kit/motion-extras";
export * from "./kit/ai";
export * from "./kit/solid-ai";
export * from "./kit/effects";

// The brand mark: the Solid Glass icon SVG rendered through Image.
export { GlassMark } from "./brand";

// The language switch: follow the system, English or Simplified Chinese.
export { applyLocalePreference, LanguageSwitcher, localePreference, type LocalePreference } from "./language";

// The normalized controls: a switch row, checkbox row, radio/group, field,
// number input, OTP input, progress and slider built from nsh/base's parts.
export {
  GlassCheckbox,
  GlassField,
  GlassNumberInput,
  GlassOtpInput,
  GlassProgress,
  GlassRadio,
  GlassRadioGroup,
  GlassSlider,
  GlassSwitch,
  glassFieldStyle,
} from "./controls";

// The page transition: shared-element pairing plus BlurIn/BlurOut, used by
// both public layouts and available to a consumer with its own chrome.
export * from "./page-transition";

// Lucide icons, drawn on a Canvas (`IconName` is the generated name union).
export { Icon, type IconName } from "./Icon";

// Progressive blur: layer builder, opaque fallback, component and types.
export * from "./progressive-blur";

// The window shell: a native TitleBar, responsive rail/drawer, content region
// and status dock built from caller slots.
export { AppShell, DEFAULT_SHELL_LABELS, groupItems, type AppShellProps, type FloatingPanels, type ShellBrand, type ShellGroup, type ShellItem, type ShellLabels, type ShellStatus } from "./layout";

// The native-app shell: unified vibrancy chrome, grouped sidebar with counts,
// a collapsing icon rail, an optional second nav column and a phone bottom bar
// with a More sheet.
export { NativeShell, type NativeShellProps, type NativeShellSecondaryNav, type SecondaryNavItem } from "./native-shell";

// The unified-toolbar shell: no top bar, a full-height sidebar beside main and
// native window controls floating over whichever pane owns the window edge.
export { UnifiedShell, type UnifiedShellProps } from "./unified-shell";

// Window and width decisions for a responsive shell, as pure functions.
export * from "./window";
