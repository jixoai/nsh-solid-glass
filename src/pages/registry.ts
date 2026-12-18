import { type JSX, signal, UrlScheme } from "nsh";
import process from "process";
import type { IconName } from "../sg/Icon";
import { Overview } from "./Overview";
import { ControlsPage } from "./Controls";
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
  title: string;
  detail: string;
  icon: IconName;
  group: string;
  render: () => JSX.Element;
};

export const pages: PageDef[] = [
  { id: "overview", title: "Overview", detail: "What ports, what changes, what to decide", icon: "sparkles", group: "Start", render: Overview },
  { id: "controls", title: "Controls", detail: "Button, link, toggle, switch, checkbox, radio, slider, progress, number, OTP", icon: "sliders-horizontal", group: "Components", render: ControlsPage },
  { id: "forms", title: "Forms", detail: "Input, select, combobox, date, time, calendar, color, avatar", icon: "text-cursor-input", group: "Components", render: FormsPage },
  { id: "overlays", title: "Overlays", detail: "Popover, hover card, tooltip, menu, sheet, dialog, command, toast", icon: "layers", group: "Components", render: OverlaysPage },
  { id: "navigation", title: "Navigation", detail: "Tabs, accordion, collapsible, sidebar, breadcrumb", icon: "panel-left", group: "Components", render: NavigationPage },
  { id: "collections", title: "Collections", detail: "Table, data table, carousel, tree, pagination, scrollbar, rich text", icon: "table", group: "Components", render: CollectionsPage },
  { id: "editors", title: "Editors", detail: "Code editor, rich text, diff view, markdown", icon: "square-code", group: "Components", render: EditorsPage },
  { id: "layout", title: "Layout", detail: "Resizable panels, dock area, scroll and safe areas", icon: "panel-bottom", group: "Components", render: LayoutPage },
  { id: "text", title: "Text & Type", detail: "Typography, inline spans, truncation, CJK, markdown", icon: "type", group: "Primitives", render: TextPage },
  { id: "media", title: "Media", detail: "Image, canvas, shader, video, web view", icon: "image", group: "Primitives", render: MediaPage },
  { id: "progressive-blur", title: "Progressive Blur", detail: "Multi-layer backdrop blur with gradient masks — headers, docks and edge ramps", icon: "wind", group: "Primitives", render: ProgressiveBlurPage },
  { id: "platform", title: "Platform Matrix", detail: "Where the material is real, approximated or missing", icon: "globe", group: "Reference", render: PlatformPage },
  { id: "preview", title: "Components Preview", detail: "Live entries across variants, states and themes", icon: "blocks", group: "Reference", render: ComponentsPreviewPage },
  { id: "coverage", title: "Coverage", detail: "Every nsh/base component and where it is shown", icon: "list-todo", group: "Reference", render: CoveragePage },
  { id: "showcase-store", title: "Showcase · Store", detail: "A store screen: grid, filters, cards, install status", icon: "blocks", group: "Showcase", render: StorePage },
  { id: "showcase-detail", title: "Showcase · Detail", detail: "Component detail dialog and install state machine", icon: "inbox", group: "Showcase", render: DetailPage },
  { id: "showcase-settings", title: "Showcase · Settings", detail: "Settings panel, data root, autostart, updates", icon: "settings", group: "Showcase", render: SettingsPage },
  { id: "showcase-downloads", title: "Showcase · Downloads", detail: "Download manager, progress, failures, retries", icon: "download", group: "Showcase", render: DownloadsPage },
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
  return "overview";
}

const initial = requestedPage();
const route = signal(pages.some((p) => p.id === initial) ? initial : "overview");

// The web host can install the address a moment after the module first runs.
// Re-read once, and only while the app still shows its initial page, so a deep
// link such as `?page=preview` is not lost to that ordering.
try {
  setTimeout(() => {
    const requested = requestedPage();
    if (route() === "overview" && requested !== "overview" && pages.some((p) => p.id === requested)) route.set(requested);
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
    for (const p of pages) if (!seen.includes(p.group)) seen.push(p.group);
    return seen;
  },
  itemsOf: (group: string) => pages.filter((p) => p.group === group).map((p) => ({ id: p.id, title: p.title, icon: p.icon })),
};
