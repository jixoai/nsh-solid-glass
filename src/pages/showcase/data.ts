import { t, type TranslationKey } from "nsh/i18n";
import type { IconName } from "../../sg/Icon";

export type Kind = "app" | "plugin" | "tool" | "library";

/** The category ids a component can carry. Labels are read through `t()` at
 * render time so a locale switch re-reads them; ids stay stable. */
export type CategoryId = "all" | "browser" | "plugin" | "demo" | "desktop" | "voice";

export type ComponentItem = {
  id: string;
  name: string;
  kind: Kind;
  icon: IconName;
  categories: string[];
  categoryIds: CategoryId[];
  description: string;
  version: string;
  latest: string;
  installed: boolean;
  online: boolean;
  size: string;
  publisher: string;
};

const KIND_KEYS: Record<Kind, TranslationKey> = {
  app: "showcase.kind.app",
  plugin: "showcase.kind.plugin",
  tool: "showcase.kind.tool",
  library: "showcase.kind.library",
};

const CATEGORY_KEYS: Record<CategoryId, TranslationKey> = {
  all: "showcase.category.all",
  browser: "showcase.category.browser",
  plugin: "showcase.category.plugin",
  demo: "showcase.category.demo",
  desktop: "showcase.category.desktop",
  voice: "showcase.category.voice",
};

/** The translated label of a kind. Call inside render/derived expressions. */
export function kindLabel(kind: Kind): string {
  return t(KIND_KEYS[kind]);
}

/** The translated label of a category. */
export function categoryLabel(id: CategoryId): string {
  return t(CATEGORY_KEYS[id]);
}

/** The category filter, in display order; `all` is the no-filter entry. */
export const categoryIds: CategoryId[] = ["all", "browser", "plugin", "demo", "desktop", "voice"];

type ComponentSeed = {
  id: string;
  nameKey: TranslationKey;
  kind: Kind;
  icon: IconName;
  categoryIds: CategoryId[];
  descriptionKey: TranslationKey;
  version: string;
  latest: string;
  installed: boolean;
  online: boolean;
  size: string;
  publisher: string;
};

const componentSeeds: ComponentSeed[] = [
  {
    id: "bu-bridge",
    nameKey: "showcase.component.bu-bridge.name",
    kind: "plugin",
    icon: "globe",
    categoryIds: ["browser", "plugin"],
    descriptionKey: "showcase.component.bu-bridge.description",
    version: "0.4.2",
    latest: "0.4.2",
    installed: true,
    online: true,
    size: "12.4 MB",
    publisher: "Glassworks",
  },
  {
    id: "omni",
    nameKey: "showcase.component.omni.name",
    kind: "app",
    icon: "sparkles",
    categoryIds: ["desktop", "voice"],
    descriptionKey: "showcase.component.omni.description",
    version: "1.9.0",
    latest: "2.0.0",
    installed: true,
    online: true,
    size: "184 MB",
    publisher: "Glassworks",
  },
  {
    id: "demo-tool",
    nameKey: "showcase.component.demo-tool.name",
    kind: "tool",
    icon: "blocks",
    categoryIds: ["demo"],
    descriptionKey: "showcase.component.demo-tool.description",
    version: "",
    latest: "0.1.0",
    installed: false,
    online: true,
    size: "3.1 MB",
    publisher: "Glassworks",
  },
  {
    id: "cua",
    nameKey: "showcase.component.cua.name",
    kind: "tool",
    icon: "user-plus",
    categoryIds: ["demo"],
    descriptionKey: "showcase.component.cua.description",
    version: "",
    latest: "—",
    installed: false,
    online: false,
    size: "—",
    publisher: "Glassworks",
  },
  {
    id: "failing-tool",
    nameKey: "showcase.component.failing-tool.name",
    kind: "tool",
    icon: "triangle-alert",
    categoryIds: ["demo"],
    descriptionKey: "showcase.component.failing-tool.description",
    version: "",
    latest: "0.1.0",
    installed: false,
    online: true,
    size: "2.8 MB",
    publisher: "Glassworks",
  },
  {
    id: "revive-tool",
    nameKey: "showcase.component.revive-tool.name",
    kind: "tool",
    icon: "refresh-cw",
    categoryIds: ["demo"],
    descriptionKey: "showcase.component.revive-tool.description",
    version: "0.3.0",
    latest: "0.3.1",
    installed: true,
    online: true,
    size: "4.6 MB",
    publisher: "Glassworks",
  },
];

/** The inventory with names, descriptions and category labels in the current
 * language. Read it inside JSX/derived expressions so `t()` follows a switch. */
export function componentList(): ComponentItem[] {
  return componentSeeds.map((seed) => ({
    id: seed.id,
    name: t(seed.nameKey),
    kind: seed.kind,
    icon: seed.icon,
    categories: seed.categoryIds.map((id) => categoryLabel(id)),
    categoryIds: seed.categoryIds,
    description: t(seed.descriptionKey),
    version: seed.version,
    latest: seed.latest,
    installed: seed.installed,
    online: seed.online,
    size: seed.size,
    publisher: seed.publisher,
  }));
}

/** The number of components, independent of the language. */
export const componentCount = componentSeeds.length;

export type DownloadItem = {
  id: string;
  name: string;
  version: string;
  progress: number;
  state: "downloading" | "verifying" | "installing" | "done" | "failed" | "paused";
  size: string;
  speed: string;
  error?: string;
};

type DownloadSeed = {
  id: string;
  nameKey: TranslationKey;
  version: string;
  progress: number;
  state: DownloadItem["state"];
  size: string;
  speed: string;
  errorKey?: TranslationKey;
};

const downloadSeeds: DownloadSeed[] = [
  { id: "omni", nameKey: "showcase.component.omni.name", version: "2.0.0", progress: 64, state: "downloading", size: "184 MB", speed: "6.2 MB/s" },
  { id: "bu", nameKey: "showcase.component.bu-bridge.name", version: "0.4.2", progress: 100, state: "verifying", size: "12.4 MB", speed: "—" },
  { id: "revive", nameKey: "showcase.component.revive-tool.name", version: "0.3.1", progress: 100, state: "done", size: "4.6 MB", speed: "—" },
  {
    id: "failing",
    nameKey: "showcase.component.failing-tool.name",
    version: "0.1.0",
    progress: 12,
    state: "failed",
    size: "2.8 MB",
    speed: "—",
    errorKey: "showcase.downloads.error.failing",
  },
];

/** The queue with its names and failure reasons in the current language. */
export function downloadList(): DownloadItem[] {
  return downloadSeeds.map((seed) => ({
    id: seed.id,
    name: t(seed.nameKey),
    version: seed.version,
    progress: seed.progress,
    state: seed.state,
    size: seed.size,
    speed: seed.speed,
    error: seed.errorKey ? t(seed.errorKey) : undefined,
  }));
}

/** The queue's identity, state and size without any translation: safe to read
 * once when a page builds its signals. */
export const downloadQueue = downloadSeeds.map((seed) => ({
  id: seed.id,
  version: seed.version,
  progress: seed.progress,
  state: seed.state,
  size: seed.size,
  speed: seed.speed,
}));
