import { mount, platform, setColorScheme, UrlScheme } from "nsh";
import { Window } from "nsh/desktop";
import process from "process";
import { AppShell } from "./src/shell/AppShell";
import { NativeShellDemo } from "./src/shell/NativeShellDemo";
import { UnifiedShellDemo } from "./src/shell/UnifiedShellDemo";
import { applyLocalePreference, type LocalePreference } from "./src/sg/language";

// The app's own main window. Both shells keep `nsh.json`'s hidden title bar
// and transparent launch defaults on macOS, Linux, iOS, Android and the web
// (`transparent`/`backdrop` stay undefined so nsh.json `window` applies).
// On a Windows desktop the window overrides the launch defaults: opaque
// (`transparent={false}`) with the window-level Mica material
// (`backdrop="window"`), framed with the hidden title bar, so nsh draws its
// native caption strip (`titleBar().right` 138) and Windows 11 paints Mica
// behind the whole client area; the shells then pass `windowBackdrop="window"`
// and paint only the 40% wash over it (no per-view host blur). The native and
// unified shells are selected at launch (`NSH_SG_SHELL=native|unified` on a
// native host; `?shell=native|unified` on the web) so the macOS demo is not a
// standalone entry that would open a system title bar above the app's own.
function query(name: string): string {
  try {
    const url = UrlScheme.url();
    return (url ? new URL(url, "http://local").searchParams.get(name) : null) ?? "";
  } catch {
    return "";
  }
}

try {
  const appearance = query("appearance") || process.env?.NSH_SG_APPEARANCE;
  if (appearance === "light" || appearance === "dark") setColorScheme(appearance);
} catch {
  // no environment in an embedded build: the system appearance applies
}

// A launch can pick a language for previews and screenshots (`?lang=zh-CN`,
// `NSH_SG_LOCALE=zh-CN`); otherwise the device language applies.
try {
  const requested = (query("lang") || process.env?.NSH_SG_LOCALE || "").toLowerCase();
  if (requested.startsWith("zh")) applyLocalePreference("zh-CN" satisfies LocalePreference);
  else if (requested.startsWith("en")) applyLocalePreference("en" satisfies LocalePreference);
} catch {
  // no environment in an embedded build: follow the device
}

let shell = "";
try {
  shell = query("shell") || process.env?.NSH_SG_SHELL || "";
} catch {
  // no environment in an embedded build: the glass shell applies
}

// The Windows desktop window is the opaque, framed Mica path; everywhere else
// the nsh.json launch defaults (transparent window, hidden title bar) apply.
const windowsMica = platform.desktop && platform.os === "windows" && platform.idiom !== "terminal";
const Shell = shell === "native" ? NativeShellDemo : shell === "unified" ? UnifiedShellDemo : AppShell;

mount(() => (
  <Window
    id="main"
    transparent={windowsMica ? false : undefined}
    backdrop={windowsMica ? "window" : undefined}
  >
    <Shell />
  </Window>
));
