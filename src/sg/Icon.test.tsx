import { expect, open, test } from "nsh/test";
import type { IconName } from "./Icon";
import { lucide } from "./lucide";

// The consumer-facing short names added for issue #43. Keeping them in a
// `satisfies IconName[]` list makes a dropped name fail at type-check time;
// the runtime assertions below catch a table that is empty or mis-wired.

const CONSUMER_ICONS = [
  "alert",
  "bot",
  "brain",
  "chevron-down",
  "chevron-up",
  "command",
  "dots",
  "external",
  "file",
  "key",
  "keyboard",
  "message",
  "panel",
  "paperclip",
  "refresh",
  "shield",
  "spark",
  "square",
  "stop",
  "terminal",
  "tool",
  "users",
  "volume",
  "volume-off",
  "wifi",
  "wifi-off",
] as const satisfies readonly IconName[];

// Names requested for the v1.5.1 patch (issue #62): all three are distinct
// Lucide glyphs read from the same pinned package.
const PATCH_ICONS = ["eye", "eye-off", "filter"] as const satisfies readonly IconName[];

// Names requested for the v1.7.1 reliability patch (issues #76/#79): distinct
// Lucide 1.61.0 glyphs.
const NEXT_ICONS = ["monitor", "arrow-up-right", "log-out"] as const satisfies readonly IconName[];

// Short names that Lucide spells differently. Five sources are already in the
// public table; the rest are materialized from lucide-static 1.61.0 by
// scripts/gen-lucide.mjs, so this checks their element shapes.
const ALIASES = {
  alert: { source: "circle-alert", tags: ["circle", "line", "line"] },
  dots: { source: "ellipsis" },
  external: { source: "external-link" },
  message: { source: "message-square", tags: ["path"] },
  panel: { source: "panel-left" },
  refresh: { source: "rotate-cw", tags: ["path", "path"] },
  spark: { source: "sparkles" },
  stop: { source: "square" },
  tool: { source: "wrench", tags: ["path"] },
} as const;

const table = lucide as Record<string, readonly { tag: string }[]>;

test("the 26 consumer icon names exist in the generated table", () => {
  expect(CONSUMER_ICONS.length).toBe(26);
  for (const name of CONSUMER_ICONS) {
    const elements = table[name];
    expect(elements).toBeDefined();
    expect(elements!.length).toBeGreaterThan(0);
    for (const element of elements!) {
      expect(["path", "circle", "ellipse", "rect", "line", "polyline", "polygon"]).toContain(element.tag);
    }
  }
  // The github brand glyph (lucide-static 1.0.0, two paths) is in the table.
  expect(table.github?.map((element) => element.tag)).toEqual(["path", "path"]);
});

test("the v1.5.1 icon names exist in the generated table", () => {
  expect(PATCH_ICONS.length).toBe(3);
  for (const name of PATCH_ICONS) {
    const elements = table[name];
    expect(elements).toBeDefined();
    expect(elements!.length).toBeGreaterThan(0);
    for (const element of elements!) {
      expect(["path", "circle", "ellipse", "rect", "line", "polyline", "polygon"]).toContain(element.tag);
    }
  }
});

test("the v1.7.1 icon names exist in the generated table", () => {
  expect(NEXT_ICONS.length).toBe(3);
  for (const name of NEXT_ICONS) {
    const elements = table[name];
    expect(elements).toBeDefined();
    expect(elements!.length).toBeGreaterThan(0);
    for (const element of elements!) {
      expect(["path", "circle", "ellipse", "rect", "line", "polyline", "polygon"]).toContain(element.tag);
    }
  }
});

test("short names resolve to their Lucide source drawing", () => {
  for (const [alias, entry] of Object.entries(ALIASES)) {
    expect(table[alias]).toBeDefined();
    if ("tags" in entry) {
      expect(table[alias]!.map((element) => element.tag)).toEqual(entry.tags);
    } else {
      // The source is already in the table: the materialized copy must match.
      expect(table[alias]).toEqual(table[entry.source]);
    }
  }
});

test("Icon renders every listed consumer name", async () => {
  const app = await open("./icon.fixture.tsx", { width: 360, height: 240 });
  for (const name of [...CONSUMER_ICONS, ...PATCH_ICONS, ...NEXT_ICONS, "github" as const]) {
    expect(app.shows(`id:icon-${name}`)).toBe(true);
    const box = app.layout(`id:icon-${name}`);
    expect(box?.width).toBe(20);
    expect(box?.height).toBe(20);
  }
});
