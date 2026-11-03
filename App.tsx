import { mount, setColorScheme } from "nsh";
import process from "process";
import { AppShell } from "./src/shell/AppShell";

try {
  const appearance = process.env?.NSH_SG_APPEARANCE;
  if (appearance === "light" || appearance === "dark") setColorScheme(appearance);
} catch {
  // no environment in an embedded build: the system appearance applies
}

mount(AppShell);
