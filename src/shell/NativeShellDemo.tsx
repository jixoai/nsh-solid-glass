// Demo-only harness for the second public layout. The glass gallery keeps
// `src/shell/AppShell.tsx`; `App.tsx` mounts this component when the app
// launches with `NSH_SG_SHELL=native` (or `?shell=native` on the web), so it
// shares the main entry's `nsh.json` hidden title bar. Consumers import
// `NativeShell` from `src/sg/index.ts`, not this file.

import { setColorScheme, token, UrlScheme, View } from "nsh";
import process from "process";
import { nav, pages } from "../pages/registry";
import type { ShellItem } from "../sg/layout";
import { NativeShell } from "../sg/native-shell";
import { Btn, Chip, Kbd } from "../sg/ui";

const items: ShellItem[] = pages.map((page) => ({
  id: page.id,
  title: page.title,
  icon: page.icon,
  group: page.group,
  detail: page.detail,
}));

const brand = { name: "Solid Glass", subtitle: "Native shell" };

// The web host does not hand the build environment over at run time, so the
// preview reads its switches from the address as well (`?appearance=light`,
// `?rail=compact`, `?mobile=1`). Native hosts use the environment.
function query(): URLSearchParams | null {
  try {
    const url = UrlScheme.url();
    return url ? new URL(url, "http://local").searchParams : null;
  } catch {
    return null;
  }
}

const params = query();
let appearance = "";
let collapsed = false;
let mobile = false;
try {
  appearance = params?.get("appearance") ?? process.env?.NSH_SG_APPEARANCE ?? "";
  collapsed = (params?.get("rail") ?? process.env?.NSH_SG_RAIL) === "compact";
  mobile = (params?.get("mobile") ?? process.env?.NSH_SG_MOBILE) === "1";
} catch {
  // no environment in an embedded build: the sidebar starts expanded
}

if (appearance === "light" || appearance === "dark") setColorScheme(appearance);

export function NativeShellDemo() {
  return (
    <NativeShell
      items={items}
      activeId={nav.route()}
      onNavigate={(id) => nav.go(id)}
      brand={brand}
      renderPage={(id) => (pages.find((page) => page.id === id) ?? pages[0]).render()}
      defaultCollapsed={collapsed}
      forceMobile={mobile}
      headerMeta={<Chip label="NSH 0.10.0" tone="outline" />}
      toolbarActions={
        <>
          <Btn kind="ghost" size="sm" icon="refresh-cw" accessibilityLabel="Refresh" />
          <View style={{ width: 1, height: 16, backgroundColor: token("border") }} />
          <Btn kind="ghost" size="sm" icon="ellipsis" accessibilityLabel="More actions" />
        </>
      }
      toolbarSearch={<Kbd label="⌘K" />}
      sidebarSearch={<Chip label="Search" tone="outline" />}
      statusBar={<Chip label="nsh 0.10.0 · live" tone="secondary" />}
    >
      {nav.page().render()}
    </NativeShell>
  );
}
