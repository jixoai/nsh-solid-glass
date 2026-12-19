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
  expect(app.shows("id:imm-strip-status-craft")).toBe(true);
  expect(app.shows("id:imm-strip-status-logs")).toBe(true);

  // Accessible description carries the localized status label and tooltip
  // summary, separate from the tab's own label.
  const browser = app.accessibility("id:imm-strip-tab-browser") as any;
  expect(browser?.label).toBe("Browser");
  expect(browser?.description).toContain("Online");
  expect(browser?.description).toContain("Browser connected at example.test");
  const craft = app.accessibility("id:imm-strip-tab-craft") as any;
  expect(craft?.label).toBe("Craft, modified");
  expect(craft?.description).toContain("Rendering");
  expect(craft?.description).toContain("Rendering frame 12");

  await app.press("id:imm-strip-orientation");
  expect(app.shows("id:imm-strip-status-browser")).toBe(true);
  const first = app.layout("id:imm-strip-tab-browser");
  const second = app.layout("id:imm-strip-tab-craft");
  expect((second?.y ?? 0) > (first?.y ?? 0)).toBe(true);
});

test("rich and string tooltips open on hover with a delay", async () => {
  const app = await open(fixture, { width: 900, height: 900, platform: "web" });
  expect(app.shows("id:imm-tip-browser")).toBe(false);

  await app.hover("id:imm-strip-tab-browser");
  await app.waitUntil(() => app.shows("id:imm-tip-browser"), { timeout: 2000 });
  expect(app.shows("text:60 fps · lease: studio")).toBe(true);

  await app.hover("id:imm-strip-tab-craft");
  await app.waitUntil(() => app.shows("text:Rendering frame 12"), { timeout: 2000 });
  expect(app.shows("text:Rendering frame 12")).toBe(true);

  // Vertical tooltips still open (placed to the right of the rail).
  await app.press("id:imm-strip-orientation");
  await app.hover("id:imm-strip-tab-browser");
  await app.waitUntil(() => app.shows("id:imm-tip-browser"), { timeout: 2000 });
  expect(app.shows("id:imm-tip-browser")).toBe(true);
});
