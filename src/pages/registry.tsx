// The demo's page inventory: 22 page modules, each reached only through a
// dynamic `import()` so `nsh package --target web` splits them into chunks
// (the main bundle carries the shell only; every page, home included, is its
// own chunk). Every page
// renderer is a stable lazy component: the first render starts its import and
// shows the Solid Glass loading pane until the module resolves; the loaded
// component is cached, so a second visit (including PageStack's outgoing
// clone) renders at once. `preloadPage(id)` starts an import on intent
// (hover/focus in the shell rail, `nav.go`), sharing the in-flight promise;
// a failed import resets so the next render/intent retries.
//
// This module is demo-only: `src/pages/**` is not part of the versioned
// public layer. `src/lazy.tsx` holds the shared resource/loading pane.

import { type JSX, effect, signal, UrlScheme } from "nsh";
import { t, type TranslationKey } from "nsh/i18n";
import process from "process";
import type { IconName } from "../sg/Icon";
import { createLazyResource, lazyView, type LazyResource } from "../lazy";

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

type PageComponent = () => JSX.Element;

/** One page's lazy resource. The module is reached only by the literal
 * relative `import()` in its loader, evaluated when `preload` starts (first
 * render or intent) — never at module top level, so the web bundler keeps the
 * page in its own chunk. */
function pageResource(loader: () => Promise<PageComponent>): LazyResource<PageComponent> {
  return createLazyResource(loader);
}

const loadingLabel = () => t("shell.loadingPage");
const loadingErrorLabel = () => t("shell.loadingFailed");
const retryLabel = () => t("shell.retry");

const page = (id: string, titleKey: TranslationKey, detailKey: TranslationKey, groupKey: TranslationKey, icon: IconName, resource: LazyResource<PageComponent>): PageDef => ({
  id,
  titleKey,
  detailKey,
  groupKey,
  icon,
  render: lazyView(resource, (Component) => <Component />, { label: loadingLabel, errorLabel: loadingErrorLabel, retryLabel, testID: "sg-page-loading" }),
});

// The page resources, one per id: the dynamic imports are literal relative
// paths (the web bundler resolves each into a chunk; native targets resolve
// `import()` at once from the single bundle mock). `preloadPage` starts one.
const resources: Record<string, LazyResource<PageComponent>> = {
  preview: pageResource(() => import("./ComponentsPreview").then((m) => m.ComponentsPreviewPage)),
  overview: pageResource(() => import("./Overview").then((m) => m.Overview)),
  controls: pageResource(() => import("./Controls").then((m) => m.ControlsPage)),
  kit: pageResource(() => import("./Kit").then((m) => m.KitPage)),
  ai: pageResource(() => import("./AI").then((m) => m.AIPage)),
  effects: pageResource(() => import("./Effects").then((m) => m.EffectsPage)),
  forms: pageResource(() => import("./Forms").then((m) => m.FormsPage)),
  overlays: pageResource(() => import("./Overlays").then((m) => m.OverlaysPage)),
  navigation: pageResource(() => import("./Navigation").then((m) => m.NavigationPage)),
  collections: pageResource(() => import("./Collections").then((m) => m.CollectionsPage)),
  editors: pageResource(() => import("./Editors").then((m) => m.EditorsPage)),
  layout: pageResource(() => import("./Layout").then((m) => m.LayoutPage)),
  text: pageResource(() => import("./Text").then((m) => m.TextPage)),
  media: pageResource(() => import("./Media").then((m) => m.MediaPage)),
  "progressive-blur": pageResource(() => import("./ProgressiveBlur").then((m) => m.ProgressiveBlurPage)),
  motion: pageResource(() => import("./Motion").then((m) => m.MotionPage)),
  platform: pageResource(() => import("./Platform").then((m) => m.PlatformPage)),
  coverage: pageResource(() => import("./Coverage").then((m) => m.CoveragePage)),
  "showcase-store": pageResource(() => import("./showcase/Store").then((m) => m.StorePage)),
  "showcase-detail": pageResource(() => import("./showcase/Detail").then((m) => m.DetailPage)),
  "showcase-settings": pageResource(() => import("./showcase/Settings").then((m) => m.SettingsPage)),
  "showcase-downloads": pageResource(() => import("./showcase/Downloads").then((m) => m.DownloadsPage)),
};

export const pages: PageDef[] = [
  page("preview", "pages.preview.title", "pages.preview.detail", "groups.start", "blocks", resources.preview),
  page("overview", "pages.overview.title", "pages.overview.detail", "groups.start", "sparkles", resources.overview),
  page("controls", "pages.controls.title", "pages.controls.detail", "groups.components", "sliders-horizontal", resources.controls),
  page("kit", "pages.kit.title", "pages.kit.detail", "groups.components", "blocks", resources.kit),
  page("ai", "pages.ai.title", "pages.ai.detail", "groups.ai", "message-circle", resources.ai),
  page("effects", "pages.effects.title", "pages.effects.detail", "groups.ai", "sparkles", resources.effects),
  page("forms", "pages.forms.title", "pages.forms.detail", "groups.components", "text-cursor-input", resources.forms),
  page("overlays", "pages.overlays.title", "pages.overlays.detail", "groups.components", "layers", resources.overlays),
  page("navigation", "pages.navigation.title", "pages.navigation.detail", "groups.components", "panel-left", resources.navigation),
  page("collections", "pages.collections.title", "pages.collections.detail", "groups.components", "table", resources.collections),
  page("editors", "pages.editors.title", "pages.editors.detail", "groups.components", "square-code", resources.editors),
  page("layout", "pages.layout.title", "pages.layout.detail", "groups.components", "panel-bottom", resources.layout),
  page("text", "pages.text.title", "pages.text.detail", "groups.primitives", "type", resources.text),
  page("media", "pages.media.title", "pages.media.detail", "groups.primitives", "image", resources.media),
  page("progressive-blur", "pages.progressive-blur.title", "pages.progressive-blur.detail", "groups.primitives", "wind", resources["progressive-blur"]),
  page("motion", "pages.motion.title", "pages.motion.detail", "groups.primitives", "activity", resources.motion),
  page("platform", "pages.platform.title", "pages.platform.detail", "groups.reference", "globe", resources.platform),
  page("coverage", "pages.coverage.title", "pages.coverage.detail", "groups.reference", "list-todo", resources.coverage),
  page("showcase-store", "pages.showcase-store.title", "pages.showcase-store.detail", "groups.showcase", "blocks", resources["showcase-store"]),
  page("showcase-detail", "pages.showcase-detail.title", "pages.showcase-detail.detail", "groups.showcase", "inbox", resources["showcase-detail"]),
  page("showcase-settings", "pages.showcase-settings.title", "pages.showcase-settings.detail", "groups.showcase", "settings", resources["showcase-settings"]),
  page("showcase-downloads", "pages.showcase-downloads.title", "pages.showcase-downloads.detail", "groups.showcase", "download", resources["showcase-downloads"]),
];

/** Start a page's import now (hover/focus intent, `nav.go`). Repeated calls
 * share one in-flight promise; a known id resolves to its promise, an unknown
 * id resolves to undefined. A previously loaded page resolves synchronously
 * cached. */
function pageResourceOf(id: string): LazyResource<PageComponent> | undefined {
  // Own-property lookup only: a prototype name such as "toString" or
  // "__proto__" resolves to undefined instead of an object on Object.prototype.
  return Object.prototype.hasOwnProperty.call(resources, id) ? resources[id] : undefined;
}

export function preloadPage(id: string): Promise<unknown> {
  const resource = pageResourceOf(id);
  if (!resource) return Promise.resolve(undefined);
  return resource.preload();
}

/** Whether a page's module has resolved (tests and the gate read this). */
export function pageReady(id: string): boolean {
  return Boolean(pageResourceOf(id)?.ready());
}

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
    if (route() === bootRoute && requested !== bootRoute && pages.some((p) => p.id === requested)) {
      preloadPage(requested);
      route.set(requested);
    }
  }, 0);
} catch {
  // no timers in this realm; the module-time read stands
}

// After the active page's import starts, warm the other pages of its group one
// per idle slot, so the common neighbouring routes resolve without a visible
// loading pane. `requestIdleCallback` when the host has it, else a short
// `setTimeout` chain; both are cleared when the warm-up is cancelled by a
// route change or unmount. Demo-only: the warm-up never blocks the first paint
// and is harmless in a headless realm without idle callbacks.
let warmTimer: ReturnType<typeof setTimeout> | undefined;
let warmHandle: number | undefined;
let warmToken = 0;
const idleHost = globalThis as { requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number; cancelIdleCallback?: (handle: number) => void };

/** Cancel any pending warm-up (a route change or unmount calls this). */
export function cancelPageWarmup(): void {
  warmToken += 1;
  if (warmTimer !== undefined) {
    clearTimeout(warmTimer);
    warmTimer = undefined;
  }
  if (warmHandle !== undefined && idleHost.cancelIdleCallback) {
    idleHost.cancelIdleCallback(warmHandle);
    warmHandle = undefined;
  }
}

const nextIdle = (fn: () => void) => {
  if (idleHost.requestIdleCallback) {
    warmHandle = idleHost.requestIdleCallback(() => {
      warmHandle = undefined;
      fn();
    }, { timeout: 2000 });
    return;
  }
  try {
    warmTimer = setTimeout(() => {
      warmTimer = undefined;
      fn();
    }, 40);
  } catch {
    // no timers in this realm: the warm-up is skipped
    warmTimer = undefined;
  }
};

/** Preload, one per idle slot, the remaining pages in the active page's
 * group. Cancels at the first route change or unmount. */
export function warmPageGroup(activeId: string): void {
  cancelPageWarmup();
  const token = warmToken;
  const active = pages.find((p) => p.id === activeId);
  if (!active) return;
  const queue = pages.filter((p) => p.groupKey === active.groupKey && p.id !== activeId).map((p) => p.id);
  const step = () => {
    if (token !== warmToken) return;
    const next = queue.shift();
    if (!next) return;
    void preloadPage(next);
    if (queue.length > 0) nextIdle(step);
  };
  nextIdle(step);
}

/** Demo shell hook: preload the active page on a route change and warm the
 * rest of its group one per idle slot after the active page's import starts; a
 * route change cancels a pending warm-up and the shell's unmount cancels it
 * too. */
export function usePageWarmup(): void {
  effect(() => {
    const id = route();
    void preloadPage(id);
    warmPageGroup(id);
    return cancelPageWarmup;
  });
}

export const nav = {
  route,
  go: (id: string) => {
    // Start the chunk before the route swap so a fast load lands without a
    // pane; the lazy renderer still handles the pending state either way.
    void preloadPage(id);
    cancelPageWarmup();
    route.set(id);
  },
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
