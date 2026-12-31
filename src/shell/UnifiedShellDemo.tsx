// Demo-only harness for the unified-toolbar shell. The glass gallery keeps
// `src/shell/AppShell.tsx`; `App.tsx` mounts this component when the app
// launches with `NSH_SG_SHELL=unified` (or `?shell=unified` on the web).
// Consumers import `UnifiedShell` from `src/sg/index.ts`, not this file.

import { horizontalSizeClass, platform, windowSize } from "nsh";
import { t } from "nsh/i18n";
import { nav, pageDetail, pageTitle, pages, preloadPage, usePageWarmup } from "../pages/registry";
import type { ShellItem, ShellLabels } from "../sg/layout";
import { LanguageSwitcher } from "../sg/language";
import { SG_VERSION } from "../sg/version";
import { UnifiedShell } from "../sg/unified-shell";
import { Btn, Chip } from "../sg/ui";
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
  more: t("shell.more"),
  moreToolbarActions: t("shell.moreToolbarActions"),
  allPages: t("shell.allPages"),
  close: t("shell.close"),
  minimizeWindow: t("shell.minimizeWindow"),
  maximizeWindow: t("shell.maximizeWindow"),
  restoreWindow: t("shell.restoreWindow"),
  closeWindow: t("shell.closeWindow"),
});

/** The narrow main-bar breakpoint: same as the public shell's drawer width. */
const narrowToolbar = () => windowSize().width < RAIL_DRAWER_BREAKPOINT || horizontalSizeClass() === "compact";

export function UnifiedShellDemo() {
  usePageWarmup();
  return (
    <UnifiedShell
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
      languageControl={<LanguageSwitcher compact />}
      headerMeta={
        <>
          <Chip label={t("brand.version", { version: SG_VERSION })} tone="secondary" />
          <Chip label="NSH 0.11.1" tone="outline" />
        </>
      }
      headerActions={
        <>
          {/* Top-right when the main bar has room; on narrow widths the entry
              moves into the sidebar footer so the title keeps its width. */}
          <If when={!narrowToolbar()}>
            <GitHubLink />
          </If>
          <Btn kind="ghost" size="sm" icon="refresh-cw" accessibilityLabel={t("shell.refresh")} />
          <Btn kind="ghost" size="sm" icon="ellipsis" accessibilityLabel={t("shell.moreActions")} />
        </>
      }
      railFooter={
        <If when={narrowToolbar()}>
          <GitHubLink compact />
        </If>
      }
    />
  );
}
