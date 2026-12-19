import { type JSX, signal, UrlScheme } from "nsh";
import { t, type TranslationKey } from "nsh/i18n";
import process from "process";
import type { IconName } from "../sg/Icon";
import { Overview } from "./Overview";
import { ControlsPage } from "./Controls";
import { KitPage } from "./Kit";
import { AIPage } from "./AI";
import { EffectsPage } from "./Effects";
import { MotionPage } from "./Motion";
import { FormsPage } from "./Forms";
import { OverlaysPage } from "./Overlays";
import { NavigationPage } from "./Navigation";
import { CollectionsPage } from "./Collections";
import { EditorsPage } from "./Editors";
import { LayoutPage } from "./Layout";
import { TextPage } from "./Text";
import { MediaPage } from "./Media";
import { ProgressiveBlurPage } from "./ProgressiveBlur";
import { PlatformPage } from "./Platform";
import { CoveragePage } from "./Coverage";
import { ComponentsPreviewPage } from "./ComponentsPreview";
import { StorePage } from "./showcase/Store";
import { DetailPage } from "./showcase/Detail";
import { SettingsPage } from "./showcase/Settings";
import { DownloadsPage } from "./showcase/Downloads";

export type PageDef = {
  id: string;
  titleKey: TranslationKey;
  detailKey: TranslationKey;
  groupKey: TranslationKey;
  icon: IconName;
  render: () => JSX.Element;
};

/** The active page's translated title, detail and group: call inside JSX so
 * a language switch re-reads them. */
export const pageTitle = (page: PageDef) => t(page.titleKey);
export const pageDetail = (page: PageDef) => t(page.detailKey);
export const pageGroup = (page: PageDef) => t(page.groupKey);

export const pages: PageDef[] = [
  { id: "preview", titleKey: "pages.preview.title", detailKey: "pages.preview.detail", groupKey: "groups.start", icon: "blocks", render: ComponentsPreviewPage },
  { id: "overview", titleKey: "pages.overview.title", detailKey: "pages.overview.detail", groupKey: "groups.start", icon: "sparkles", render: Overview },
  { id: "controls", titleKey: "pages.controls.title", detailKey: "pages.controls.detail", groupKey: "groups.components", icon: "sliders-horizontal", render: ControlsPage },
  { id: "kit", titleKey: "pages.kit.title", detailKey: "pages.kit.detail", groupKey: "groups.components", icon: "blocks", render: KitPage },
  { id: "ai", titleKey: "pages.ai.title", detailKey: "pages.ai.detail", groupKey: "groups.ai", icon: "message-circle", render: AIPage },
  { id: "effects", titleKey: "pages.effects.title", detailKey: "pages.effects.detail", groupKey: "groups.ai", icon: "sparkles", render: EffectsPage },
  { id: "forms", titleKey: "pages.forms.title", detailKey: "pages.forms.detail", groupKey: "groups.components", icon: "text-cursor-input", render: FormsPage },
  { id: "overlays", titleKey: "pages.overlays.title", detailKey: "pages.overlays.detail", groupKey: "groups.components", icon: "layers", render: OverlaysPage },
  { id: "navigation", titleKey: "pages.navigation.title", detailKey: "pages.navigation.detail", groupKey: "groups.components", icon: "panel-left", render: NavigationPage },
  { id: "collections", titleKey: "pages.collections.title", detailKey: "pages.collections.detail", groupKey: "groups.components", icon: "table", render: CollectionsPage },
  { id: "editors", titleKey: "pages.editors.title", detailKey: "pages.editors.detail", groupKey: "groups.components", icon: "square-code", render: EditorsPage },
  { id: "layout", titleKey: "pages.layout.title", detailKey: "pages.layout.detail", groupKey: "groups.components", icon: "panel-bottom", render: LayoutPage },
  { id: "text", titleKey: "pages.text.title", detailKey: "pages.text.detail", groupKey: "groups.primitives", icon: "type", render: TextPage },
  { id: "media", titleKey: "pages.media.title", detailKey: "pages.media.detail", groupKey: "groups.primitives", icon: "image", render: MediaPage },
  { id: "progressive-blur", titleKey: "pages.progressive-blur.title", detailKey: "pages.progressive-blur.detail", groupKey: "groups.primitives", icon: "wind", render: ProgressiveBlurPage },
  { id: "motion", titleKey: "pages.motion.title", detailKey: "pages.motion.detail", groupKey: "groups.primitives", icon: "activity", render: MotionPage },
  { id: "platform", titleKey: "pages.platform.title", detailKey: "pages.platform.detail", groupKey: "groups.reference", icon: "globe", render: PlatformPage },
  { id: "coverage", titleKey: "pages.coverage.title", detailKey: "pages.coverage.detail", groupKey: "groups.reference", icon: "list-todo", render: CoveragePage },
  { id: "showcase-store", titleKey: "pages.showcase-store.title", detailKey: "pages.showcase-store.detail", groupKey: "groups.showcase", icon: "blocks", render: StorePage },
  { id: "showcase-detail", titleKey: "pages.showcase-detail.title", detailKey: "pages.showcase-detail.detail", groupKey: "groups.showcase", icon: "inbox", render: DetailPage },
  { id: "showcase-settings", titleKey: "pages.showcase-settings.title", detailKey: "pages.showcase-settings.detail", groupKey: "groups.showcase", icon: "settings", render: SettingsPage },
  { id: "showcase-downloads", titleKey: "pages.showcase-downloads.title", detailKey: "pages.showcase-downloads.detail", groupKey: "groups.showcase", icon: "download", render: DownloadsPage },
];

/** The page a launch asks for: the environment first, then the address the
 * runtime reports (`UrlScheme.url()`, which exists on web and native), then
 * the browser's own location for hosts that expose one. */
function requestedPage(): string {
  try {
    const fromEnv = process.env?.NSH_SG_PAGE;
    if (fromEnv) return fromEnv;
  } catch {
    // no environment in an embedded build
  }
  try {
    const url = UrlScheme.url();
    if (url) {
      const parsed = new URL(url, "http://local");
      const query = parsed.searchParams.get("page");
      if (query) return query;
      const hash = parsed.hash.replace(/^#/, "");
      if (hash) return hash;
    }
  } catch {
    // a platform without an address
  }
  try {
    const loc = (globalThis as { location?: { hash?: string; search?: string } }).location;
    const hash = loc?.hash?.replace(/^#/, "") ?? "";
    const header = loc?.search ?? "";
    const match = /[?&]page=([^&]+)/.exec(header);
    const query = match ? decodeURIComponent(match[1]) : "";
    if (query || hash) return query || hash;
  } catch {
    // no browser location in this realm
  }
  return "preview";
}

/** The home route: Components Preview. `?page=overview` and every other page
 * stay deep-linkable; a launch with no route opens the catalog. */
const HOME_PAGE = "preview";
const initial = requestedPage();
const bootRoute = pages.some((p) => p.id === initial) ? initial : HOME_PAGE;
const route = signal(bootRoute);

// The web host can install the address a moment after the module first runs.
// Re-read once, and only while the app still shows its initial page, so a deep
// link such as `?page=overview` is not lost to that ordering.
try {
  setTimeout(() => {
    const requested = requestedPage();
    if (route() === bootRoute && requested !== bootRoute && pages.some((p) => p.id === requested)) route.set(requested);
  }, 0);
} catch {
  // no timers in this realm; the module-time read stands
}

export const nav = {
  route,
  go: (id: string) => route.set(id),
  page: () => pages.find((p) => p.id === route()) ?? pages[0],
  groupList: () => {
    const seen: string[] = [];
    for (const p of pages) {
      const group = t(p.groupKey);
      if (!seen.includes(group)) seen.push(group);
    }
    return seen;
  },
  itemsOf: (group: string) => pages.filter((p) => t(p.groupKey) === group).map((p) => ({ id: p.id, title: t(p.titleKey), icon: p.icon })),
};
