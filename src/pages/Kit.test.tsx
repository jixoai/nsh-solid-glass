import { expect, open, test } from "nsh/test";

// The kit page is the public barrel made visible: every specimen is a real
// component from `src/sg`, and the readouts follow real presses. A deep import
// or a static specimen would fail the interactions below.

const APP = "../../App.tsx";
const VIEWPORT = { width: 1280, height: 900 };

test("the kit page renders its six sections and key specimens in English", async () => {
  const app = await open(APP, VIEWPORT);
  await app.press("id:sg-shell-rail >> label:Component Kit");

  expect(app.accessibility("id:sg-shell-title")?.name).toBe("Component Kit");

  const texts = app.texts();
  for (const heading of ["Actions", "Display", "Forms", "Navigation", "Overlays"]) {
    expect(texts).toContain(heading);
  }
  expect(texts).toContain("Component Kit");
  expect(texts).toContain("Composed card");
  expect(texts).toContain("Published components");
  expect(texts).toContain("Catalog refresh available");
  expect(texts).toContain("Selected region: United States");
  expect(texts).toContain("Showing: Overview");
  expect(texts).toContain("Toast dismissed");
  expect(app.shows("label:Save")).toBe(true);
  expect(app.shows("label:Open dialog")).toBe(true);
});

test("the kit page follows the app language", async () => {
  const app = await open(APP, { ...VIEWPORT, locale: "zh-CN" });
  await app.press("id:sg-shell-rail >> label:组件库");

  expect(app.accessibility("id:sg-shell-title")?.name).toBe("组件库");

  const texts = app.texts();
  for (const heading of ["操作", "展示", "表单", "导航", "浮层"]) {
    expect(texts).toContain(heading);
  }
  expect(texts).toContain("组合卡片");
  expect(texts).toContain("已选区域：美国");
  expect(texts).toContain("通知已关闭");
});

test("the kit page re-reads its copy on a live language switch", async () => {
  const app = await open(APP, VIEWPORT);
  await app.press("id:sg-shell-rail >> label:Component Kit");
  expect(app.texts()).toContain("Actions");
  expect(app.texts()).toContain("Composed card");

  await app.press("label:Language");
  await app.press("id:sg-lang-zh-CN");
  await app.waitUntil(() => app.texts().includes("操作"));

  expect(app.accessibility("id:sg-shell-title")?.name).toBe("组件库");
  expect(app.texts()).toContain("组合卡片");
  expect(app.texts()).toContain("已选区域：美国");
});

test("the kit specimens are live: select, overlay and dialog", async () => {
  const app = await open(APP, VIEWPORT);
  await app.press("id:sg-shell-rail >> label:Component Kit");

  // Select chooses a value and the page readout follows it.
  await app.press("id:kit-select-trigger");
  await app.press("text:Europe");
  expect(app.texts()).toContain("Selected region: Europe");

  // The dialog opens on its trigger and closes from its own action.
  await app.press("label:Open dialog");
  expect(app.shows("text:About the kit")).toBe(true);
  await app.press("label:Acknowledge");
  await app.waitUntil(() => !app.shows("text:About the kit"));
  expect(app.shows("text:About the kit")).toBe(false);
});

test("toast placement buttons move the visible toast", async () => {
  const app = await open(APP, VIEWPORT);
  await app.press("id:sg-shell-rail >> label:Component Kit");
  await app.press("label:Show toast");
  const bottomRight = app.layout("id:kit-toast");
  expect(bottomRight).not.toBeNull();

  await app.press("label:Top left");
  await app.wait(100);
  const topLeft = app.layout("id:kit-toast");
  expect(topLeft).not.toBeNull();
  expect((topLeft?.x ?? 0) < (bottomRight?.x ?? 0)).toBe(true);
  expect((topLeft?.y ?? 0) < (bottomRight?.y ?? 0)).toBe(true);

  await app.press("label:Top center");
  await app.wait(100);
  const topCenter = app.layout("id:kit-toast");
  expect((topCenter?.x ?? 0) > (topLeft?.x ?? 0)).toBe(true);

  await app.press("label:Left center");
  await app.wait(100);
  const leftCenter = app.layout("id:kit-toast");
  expect((leftCenter?.y ?? 0) > (topLeft?.y ?? 0)).toBe(true);
  expect((leftCenter?.y ?? 0) < (bottomRight?.y ?? 0)).toBe(true);

  await app.press("label:Bottom right");
  await app.wait(100);
  const again = app.layout("id:kit-toast");
  expect(again?.x).toBe(bottomRight?.x);
  expect(again?.y).toBe(bottomRight?.y);
});
