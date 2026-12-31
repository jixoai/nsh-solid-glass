// Demo-only harness for the second public layout. The glass gallery keeps
// `src/shell/AppShell.tsx`; `App.tsx` mounts this component when the app
// launches with `NSH_SG_SHELL=native` (or `?shell=native` on the web), so it
// shares the main entry's `nsh.json` hidden title bar. Consumers import
// `NativeShell` from `src/sg/index.ts`, not this file.

import { horizontalSizeClass, platform, setColorScheme, token, UrlScheme, View, windowSize } from "nsh";
import { t } from "nsh/i18n";
import process from "process";
import { nav, pageDetail, pageTitle, pages, preloadPage, usePageWarmup } from "../pages/registry";
import type { ShellItem, ShellLabels } from "../sg/layout";
import { LanguageSwitcher } from "../sg/language";
import { SG_VERSION } from "../sg/version";
import { NativeShell } from "../sg/native-shell";
import { Btn, Chip, Kbd } from "../sg/ui";
import { RAIL_DRAWER_BREAKPOINT } from "../sg/window";
import { GitHubLink } from "./GitHubLink";

const items = (): ShellItem[] =>
  pages.map((page) => ({
    id: page.id,
    title: t(page.titleKey),
    icon: page.icon,
    group: t(page.groupKey),
    detail: t(page.detailKey),
  }));

const brand = () => ({ name: t("brand.name"), subtitle: t("brand.nativeSubtitle") });

const labels = (): Partial<ShellLabels> => ({
  collapseSidebar: t("shell.collapseSidebar"),
  expandSidebar: t("shell.expandSidebar"),
  openMenu: t("shell.openMenu"),
  closeMenu: t("shell.closeMenu"),
  light: t("shell.light"),
  dark: t("shell.dark"),
  switchToLight: t("shell.switchToLight"),
  switchToDark: t("shell.switchToDark"),
  more: t("shell.more"),
  moreToolbarActions: t("shell.moreToolbarActions"),
  allPages: t("shell.allPages"),
  close: t("shell.close"),
  minimizeWindow: t("shell.minimizeWindow"),
  maximizeWindow: t("shell.maximizeWindow"),
  restoreWindow: t("shell.restoreWindow"),
  closeWindow: t("shell.closeWindow"),
});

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

/** The narrow toolbar breakpoint: same as the public shell's drawer width. */
const narrowToolbar = () => windowSize().width < RAIL_DRAWER_BREAKPOINT || horizontalSizeClass() === "compact";

export function NativeShellDemo() {
  usePageWarmup();
  return (
    <NativeShell
      floatingCanvas
      windowBackdrop={platform.os === "windows" ? "window" : undefined}
      items={items()}
      activeId={nav.route()}
      onNavigate={(id) => nav.go(id)}
      onItemIntent={(id) => void preloadPage(id)}
      edgeFade
      brand={brand()}
      renderPage={(id) => (pages.find((page) => page.id === id) ?? pages[0]).render()}
      title={pageTitle(nav.page())}
      subtitle={pageDetail(nav.page())}
      labels={labels()}
      languageControl={<LanguageSwitcher />}
      defaultCollapsed={collapsed}
      forceMobile={mobile}
      headerMeta={
        <>
          <Chip label={t("brand.version", { version: SG_VERSION })} tone="secondary" />
          <Chip label="NSH 0.11.1" tone="outline" />
          {/* On a phone the toolbar drops meta; the More sheet keeps the
              GitHub entry reachable instead of crowding the page title. */}
          <If when={narrowToolbar()}>
            <GitHubLink compact />
          </If>
        </>
      }
      headerActions={
        <If when={!narrowToolbar()}>
          <GitHubLink />
        </If>
      }
      toolbarActions={
        <>
          <Btn kind="ghost" size="sm" icon="refresh-cw" accessibilityLabel={t("shell.refresh")} />
          <View style={{ width: 1, height: 16, backgroundColor: token("border") }} />
          <Btn kind="ghost" size="sm" icon="ellipsis" accessibilityLabel={t("shell.moreActions")} />
        </>
      }
      toolbarSearch={<Kbd label="⌘K" />}
      sidebarSearch={<Chip label={t("shell.search")} tone="outline" />}
      statusLeft={<Chip label={t("brand.status")} tone="secondary" />}
    >
      {nav.page().render()}
    </NativeShell>
  );
}
