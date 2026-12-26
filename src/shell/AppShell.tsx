import { colorScheme, platform, setColorScheme } from "nsh";
import { t } from "nsh/i18n";
import { AppShell as SgAppShell, type ShellItem, type ShellLabels } from "../sg/layout";
import { Btn, Chip, Kbd } from "../sg/ui";
import { LanguageSwitcher } from "../sg/language";
import { SG_VERSION } from "../sg/version";
import { nav, pageDetail, pageTitle, pages, preloadPage, usePageWarmup } from "../pages/registry";
import { shellCollapsed } from "./state";

// The demo's gallery, projected onto the public layout's nav contract. Groups
// and active state are the layout's job; this file only says what the demo has.
// These are functions reading `t()`: the layout reads its props where it draws
// them, so a language switch re-groups and re-labels the rail in place.
const items = (): ShellItem[] =>
  pages.map((page) => ({
    id: page.id,
    title: t(page.titleKey),
    icon: page.icon,
    group: t(page.groupKey),
    detail: t(page.detailKey),
  }));

const brand = () => ({ name: t("brand.name"), subtitle: t("brand.demoSubtitle") });

const labels = (): Partial<ShellLabels> => ({
  collapseSidebar: t("shell.collapseSidebar"),
  expandSidebar: t("shell.expandSidebar"),
  openMenu: t("shell.openMenu"),
  closeMenu: t("shell.closeMenu"),
  light: t("shell.light"),
  dark: t("shell.dark"),
  switchToLight: t("shell.switchToLight"),
  switchToDark: t("shell.switchToDark"),
  moreToolbarActions: t("shell.moreToolbarActions"),
  minimizeWindow: t("shell.minimizeWindow"),
  maximizeWindow: t("shell.maximizeWindow"),
  restoreWindow: t("shell.restoreWindow"),
  closeWindow: t("shell.closeWindow"),
});

/**
 * The demo shell: the public `AppShell` plus this gallery's nav, copy, chips
 * and status. It opts into the Glass Shell + Floating Canvas so the app's own
 * window uses the finished design (full-window chrome, one floating content
 * card, no top/left divider lines). Everything visual and responsive lives in
 * `src/sg/layout.tsx`, which is the code consumer apps import.
 */
export function AppShell() {
  usePageWarmup();
  return (
    <SgAppShell
      floatingCanvas
      windowBackdrop={platform.os === "windows" ? "window" : undefined}
      items={items()}
      activeId={nav.route()}
      onNavigate={(id) => nav.go(id)}
      onItemIntent={(id) => void preloadPage(id)}
      brand={brand()}
      renderPage={(id) => (pages.find((page) => page.id === id) ?? pages[0]).render()}
      title={pageTitle(nav.page())}
      subtitle={pageDetail(nav.page())}
      labels={labels()}
      languageControl={<LanguageSwitcher />}
      headerMeta={
        <>
          <Chip label={t("brand.version", { version: SG_VERSION })} tone="secondary" />
          <Chip label="NSH 0.11.1" tone="outline" />
          <Chip label={colorScheme() === "dark" ? t("shell.dark") : t("shell.light")} tone="secondary" />
          <Kbd label="⌘K" />
        </>
      }
      headerActions={
        <Btn
          kind="ghost"
          size="sm"
          icon={colorScheme() === "dark" ? "sun" : "moon"}
          accessibilityLabel={colorScheme() === "dark" ? t("shell.switchToLight") : t("shell.switchToDark")}
          onPress={() => setColorScheme(colorScheme() === "dark" ? "light" : "dark")}
        />
      }
      showStatusBar={false}
      defaultCollapsed={shellCollapsed()}
      onCollapsedChange={(collapsed) => shellCollapsed.set(collapsed)}
    >
      {nav.page().render()}
    </SgAppShell>
  );
}
