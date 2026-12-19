import { expect, open, test } from "nsh/test";

const fixture = "./panel-tabs-immersive.fixture.tsx";

test("split PanelTabs renders the strip and panels from shared state", async () => {
  const app = await open(fixture, { width: 900, height: 900 });

  expect(app.shows("id:imm-strip")).toBe(true);
  expect(app.shows("id:imm-panels")).toBe(true);
  expect(app.shows("id:imm-strip-tab-browser")).toBe(true);
  expect(app.shows("id:imm-panels-tab-browser")).toBe(false);
  expect(app.shows("id:imm-panel-browser")).toBe(true);
  expect(app.shows("id:imm-action")).toBe(true);
  expect(app.texts()).toContain("Active: browser · horizontal · added 0");

  await app.press("id:imm-strip-tab-logs");
  expect(app.shows("text:Logs panel")).toBe(true);
  expect(app.texts()).toContain("Active: logs · horizontal · added 0");

  await app.press("id:imm-strip-add");
  expect(app.texts()).toContain("Active: logs · horizontal · added 1");

  await app.press("id:imm-strip-orientation");
  expect(app.texts()).toContain("Active: logs · vertical · added 1");
});

test("status signals render in both orientations and carry accessible labels", async () => {
  const app = await open(fixture, { width: 900, height: 900 });

  expect(app.shows("id:imm-strip-status-browser")).toBe(true);
  expect(app.shows("id:imm-strip-status-canvas")).toBe(true);
  expect(app.shows("id:imm-strip-status-logs")).toBe(true);

  // Accessible description carries the localized status label and tooltip
  // summary, separate from the tab's own label.
  const browser = app.accessibility("id:imm-strip-tab-browser") as any;
  expect(browser?.label).toBe("Browser");
  expect(browser?.description).toContain("Online");
  expect(browser?.description).toContain("Browser connected at example.test");
  const canvas = app.accessibility("id:imm-strip-tab-canvas") as any;
  expect(canvas?.label).toBe("Canvas, modified");
  expect(canvas?.description).toContain("Rendering");
  expect(canvas?.description).toContain("Rendering frame 12");

  await app.press("id:imm-strip-orientation");
  expect(app.shows("id:imm-strip-status-browser")).toBe(true);
  const first = app.layout("id:imm-strip-tab-browser");
  const second = app.layout("id:imm-strip-tab-canvas");
  expect((second?.y ?? 0) > (first?.y ?? 0)).toBe(true);
});

test("rich and string tooltips open on hover with a delay", async () => {
  const app = await open(fixture, { width: 900, height: 900, platform: "web" });
  expect(app.shows("id:imm-tip-browser")).toBe(false);

  await app.hover("id:imm-strip-tab-browser");
  await app.waitUntil(() => app.shows("id:imm-tip-browser"), { timeout: 2000 });
  expect(app.shows("text:60 fps · lease: studio")).toBe(true);

  await app.hover("id:imm-strip-tab-canvas");
  await app.waitUntil(() => app.shows("text:Rendering frame 12"), { timeout: 2000 });
  expect(app.shows("text:Rendering frame 12")).toBe(true);

  // Vertical tooltips still open (placed to the right of the rail).
  await app.press("id:imm-strip-orientation");
  await app.hover("id:imm-strip-tab-browser");
  await app.waitUntil(() => app.shows("id:imm-tip-browser"), { timeout: 2000 });
  expect(app.shows("id:imm-tip-browser")).toBe(true);
});

function centerInside(inner: { x: number; y: number; width: number; height: number } | null, outer: { x: number; y: number; width: number; height: number } | null): boolean {
  if (!inner || !outer) return false;
  const cx = inner.x + inner.width / 2;
  const cy = inner.y + inner.height / 2;
  return cx >= outer.x && cx <= outer.x + outer.width && cy >= outer.y && cy <= outer.y + outer.height;
}

test("tooltip tabs keep their close button on their own tab in both orientations", async () => {
  const app = await open(fixture, { width: 900, height: 900, platform: "web" });
  // The HoverCard host is mounted while closed, so this exercises the
  // tooltip-wrapped path (not the direct-tab fallback).
  expect(app.shows("id:imm-strip-tooltip-browser")).toBe(true);
  expect(app.shows("id:imm-strip-tooltip-canvas")).toBe(true);

  for (const orientation of ["horizontal", "vertical"] as const) {
    if (orientation === "vertical") await app.press("id:imm-strip-orientation");
    for (const id of ["browser", "canvas", "logs"]) {
      const tab = app.layout(`id:imm-strip-tab-${id}`);
      const close = app.layout(`id:imm-strip-close-${id}`);
      expect(tab).not.toBeNull();
      expect(close).not.toBeNull();
      expect(centerInside(close, tab)).toBe(true);
    }
  }

  // A press aimed at one tab's close reaches that close, not another tab's
  // close that a misplaced overlay could cover.
  await app.press("id:imm-strip-close-browser");
  expect(app.shows("text:Closed: browser")).toBe(true);
  await app.press("id:imm-strip-close-canvas");
  expect(app.shows("text:Closed: canvas")).toBe(true);
});

test("touch platforms switch tabs without opening hover tooltips", async () => {
  const app = await open(fixture, { width: 390, height: 844, platform: "ios" });
  expect(app.shows("id:imm-tip-browser")).toBe(false);
  await app.press("id:imm-strip-tab-canvas");
  expect(app.shows("text:Canvas panel")).toBe(true);
  expect(app.shows("text:Rendering frame 12")).toBe(false);
  expect(app.shows("id:imm-strip-tooltip-canvas")).toBe(false);
});

test("a split strip in a column keeps its content height", async () => {
  const app = await open(fixture, { width: 900, height: 900 });
  const strip = app.layout("id:imm-strip");
  const panels = app.layout("id:imm-panels");
  expect(strip).not.toBeNull();
  expect(strip?.height ?? 0).toBeLessThan(80);
  expect((panels?.height ?? 0) > 200).toBe(true);
});
