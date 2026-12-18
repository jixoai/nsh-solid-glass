// The platform truth this demo states, once.
//
// Every page that shows a platform matrix reads this list, so the Platform
// page, the Layout page and the docs cannot drift. A row is either measured
// on this host or documented from the installed nsh 0.10 types and the nsh
// docs; nothing is marked verified without a run. Keep `research/platform-matrix-0.10.md`
// in step when a row changes.

export type PlatformStatus = "measured" | "documented";
export type PlatformScope = "app" | "embed";

export type PlatformFact = {
  id: string;
  /** The target's name and runtime, as the Platform page shows it. */
  name: string;
  /** A short name for a compact row or chip. */
  short: string;
  scope: PlatformScope;
  /** Backdrop blur / system material: the chip label and its tone. */
  blur: string;
  blurTone: "default" | "secondary" | "outline" | "destructive";
  blurDetail: string;
  corners: string;
  chrome: string;
  safe: string;
  fallback: string;
  verdict: string;
  status: PlatformStatus;
  evidence: string;
};

export const PLATFORM_FACTS: PlatformFact[] = [
  {
    id: "macos",
    name: "macOS 14+ (AppKit)",
    short: "macOS",
    scope: "app",
    blur: "Masked exact",
    blurTone: "default",
    blurDetail:
      "A masked backdropFilter draws the blur alone, at its exact radius, without the system material's tint; macos={{ backdrop }} adds an NSVisualEffectView (titlebar, sidebar, popover, hudWindow). Liquid Glass on macOS 26+.",
    corners: "Continuous",
    chrome:
      "Hidden title bar; nsh/base TitleBar handles drag, double-click, traffic lights and full-screen reflow (titleBar().left / height).",
    safe: "0 in a normal window; display cutouts are reported for notched screens.",
    fallback: "System material, or the app's opaque Solid Glass surfaces.",
    verdict: "Ship; measured on this host.",
    status: "measured",
    evidence: "nsh run --target macos; screenshots at 1440×900 and 900×700, dark/light.",
  },
  {
    id: "windows",
    name: "Windows 10 1809+ / 11",
    short: "Windows",
    scope: "app",
    blur: "CSS + Win11 blur",
    blurTone: "secondary",
    blurDetail:
      "Every filter including backdropFilter; windows={{ backdrop: { material: \"blur\" } }} draws Windows 11's system blur behind a transparent window (nothing in an opaque one).",
    corners: "Circular",
    chrome:
      "Hidden title bar; caption buttons at the right; titleBar().right reserves them; desktop={{ windowControl }} gives Windows 11 snap layouts.",
    safe: "0 on a normal window.",
    fallback: "CSS backdropFilter over the app's own background; opaque tint under reduced transparency.",
    verdict: "Ship; documented only here.",
    status: "documented",
    evidence: "nsh 0.10 website/docs/windows.md + styling.md; not runnable on this host.",
  },
  {
    id: "linux",
    name: "Linux GTK 4.14+",
    short: "Linux",
    scope: "app",
    blur: "None",
    blurTone: "destructive",
    blurDetail:
      "No backdropFilter and no window backdrop. maskImage and continuous corners are still drawn.",
    corners: "Continuous",
    chrome:
      "Hidden title bar; GTK places its window buttons by the desktop's decoration layout, so controlsOffset has no effect and titleBar().right follows it.",
    safe: "0 on a normal window.",
    fallback: "Opaque progressive ramp (fallbackRows) and Solid Glass surfaces.",
    verdict: "Opaque fallback; documented only here.",
    status: "documented",
    evidence: "nsh 0.10 website/docs/linux.md; not runnable on this host.",
  },
  {
    id: "ios",
    name: "iOS 15+ (UIKit)",
    short: "iOS",
    scope: "app",
    blur: "Masked exact",
    blurTone: "default",
    blurDetail:
      "A masked backdropFilter draws the blur alone at its exact radius; ios={{ backdropMaterial }} picks the system material (ultraThin…chrome); Liquid Glass on iOS 26+.",
    corners: "Continuous",
    chrome:
      "No in-app system title bar: the app bar is the app's own height plus safeAreaInsets().top; titleBar() is 0 off the desktops.",
    safe: "Notch, status bar and home indicator via safeAreaInsets() / env(safe-area-inset-*).",
    fallback: "System material for the blur, or an opaque Solid Glass surface.",
    verdict: "Ship; documented only here.",
    status: "documented",
    evidence: "nsh 0.10 types (BackdropMaterial) + styling.md/ios.md; not runnable on this host.",
  },
  {
    id: "android",
    name: "Android 12+ (API 31+)",
    short: "Android",
    scope: "app",
    blur: "System material",
    blurTone: "secondary",
    blurDetail:
      "backdropFilter from API 31 is a system blur material (the radius is approximated, full strength at 30 pt); colour filters only below 31.",
    corners: "Continuous",
    chrome:
      "No system title bar in the app: the app bar adds the status-bar inset; system bars are edge-to-edge from API 35.",
    safe: "Status bar, navigation bar, display cutout and keyboard via safeAreaInsets(); hosts may add more.",
    fallback: "Opaque Solid Glass surface below API 31.",
    verdict: "Ship from API 31; documented only here.",
    status: "documented",
    evidence: "nsh 0.10 website/docs/android.md + styling.md; not runnable on this host.",
  },
  {
    id: "web",
    name: "Web (WASM in a browser)",
    short: "Web",
    scope: "app",
    blur: "CSS exact",
    blurTone: "default",
    blurDetail:
      "CSS backdrop-filter and mask-image: the closest to the source theme. No system window material.",
    corners: "Continuous*",
    chrome:
      "No window chrome; TitleBar/titleBar() are inert and report 0, so the app bar is its own height plus safeAreaInsets().top.",
    safe: "Container insets via env(safe-area-inset-*); 0 in a normal page.",
    fallback: "CSS blur stack and Solid Glass surfaces.",
    verdict: "Ship; measured on this host.",
    status: "measured",
    evidence: "nsh run --target web at 1440×900, 900×800 and 420×850, dark/light.",
  },
  {
    id: "gpui",
    name: "GPUI embed",
    short: "GPUI",
    scope: "embed",
    blur: "None",
    blurTone: "destructive",
    blurDetail:
      "No filter: blur(), no backdropFilter and no mixBlendMode; maskImage is dropped too, so a masked ramp has a hard edge.",
    corners: "Circular",
    chrome: "The hosting GPUI app owns the window, chrome and menus; NSH draws the view.",
    safe: "0; the host view decides.",
    fallback: "Opaque progressive tint (mode=\"fallback\"); text labels carry state.",
    verdict: "Embed target only; not suitable for the blur.",
    status: "documented",
    evidence: "nsh 0.10 website/docs/gpui.md; not runnable on this host.",
  },
  {
    id: "tui",
    name: "TUI (terminal)",
    short: "TUI",
    scope: "embed",
    blur: "None",
    blurTone: "destructive",
    blurDetail: "Cells only: no blur, shadows or radii; boxes use line characters.",
    corners: "Cells",
    chrome: "No window chrome; app-drawn title bars are left out for platform.idiom === \"terminal\".",
    safe: "Safe area and keyboard height are 0.",
    fallback: "Opaque tint; state in characters and attributes.",
    verdict: "Embed target only; keyboard-first.",
    status: "documented",
    evidence: "nsh 0.10 website/docs/tui.md; not runnable on this host.",
  },
];

export const measuredPlatforms = PLATFORM_FACTS.filter((p) => p.status === "measured").map((p) => p.short);
export const documentedPlatforms = PLATFORM_FACTS.filter((p) => p.status === "documented").map((p) => p.short);
