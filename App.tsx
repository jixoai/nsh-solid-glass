import { mount, setColorScheme, UrlScheme } from "nsh";
import process from "process";
import { AppShell } from "./src/shell/AppShell";
import { NativeShellDemo } from "./src/shell/NativeShellDemo";
import { UnifiedShellDemo } from "./src/shell/UnifiedShellDemo";
import { applyLocalePreference, type LocalePreference } from "./src/sg/language";

// The main entry keeps `nsh.json`'s hidden title bar for both shells. The
// native and unified shells are selected at launch (`NSH_SG_SHELL=native|unified`
// on a native host; `?shell=native|unified` on the web) so the macOS demo is not
// a standalone entry that would open a system title bar above the app's own.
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

mount(shell === "native" ? NativeShellDemo : shell === "unified" ? UnifiedShellDemo : AppShell);
