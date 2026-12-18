import { mount, setColorScheme, UrlScheme } from "nsh";
import process from "process";
import { AppShell } from "./src/shell/AppShell";
import { NativeShellDemo } from "./src/shell/NativeShellDemo";

// The main entry keeps `nsh.json`'s hidden title bar for both shells. The
// native shell is selected at launch (`NSH_SG_SHELL=native` on a native host;
// `?shell=native` on the web) so the macOS demo is not a standalone entry that
// would open a system title bar above the app's own.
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

let shell = "";
try {
  shell = query("shell") || process.env?.NSH_SG_SHELL || "";
} catch {
  // no environment in an embedded build: the glass shell applies
}

mount(shell === "native" ? NativeShellDemo : AppShell);
