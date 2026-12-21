import { expect, open, test, type LayoutTreeNode } from "nsh/test";

const APP = "../../App.tsx";
const VIEWPORT = { width: 1280, height: 900 };

test("the Collections page shows the manifest, filters and state specimens", async () => {
  const app = await open(APP, VIEWPORT);
  await app.press("id:sg-shell-rail >> label:Collections");
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("Collections");
  expect(app.shows("id:collections-page")).toBe(true);

  const texts = app.texts();
  for (const heading of ["Release manifest", "Component versions", "Install queue", "No components match", "Manifest size", "Components", "Signed", "Downloads"]) {
    expect(texts).toContain(heading);
  }
  expect(texts).toContain("7 components · 3 channels");
  expect(texts).toContain("3 of 7 signed");
  expect(texts).toContain("7 of 7 components · sorted by Component · ascending");
  expect(app.shows("id:collections-manifest")).toBe(true);
  expect(app.shows("id:collections-data-table")).toBe(true);

  // The name filter narrows the rows and reports the count.
  await app.type("label:Filter components by name", "codec");
  expect(app.texts()).toContain("1 of 7 components · sorted by Component · ascending");
  await app.clear("label:Filter components by name");
  expect(app.texts()).toContain("7 of 7 components · sorted by Component · ascending");

  // The channel filter and its All reset are live.
  await app.press("label:Filter: stable");
  expect(app.texts()).toContain("3 of 7 components · sorted by Component · ascending");
  await app.press("label:Filter: All");
  expect(app.texts()).toContain("7 of 7 components · sorted by Component · ascending");

  // Clearing the sort drops the sorted readout but keeps the count.
  await app.press("label:Clear sort");
  expect(app.texts()).toContain("7 of 7 components");

  // Selecting a row offers its bulk action, and adding it grows the queue.
  await app.press("id:collections-row-docs-bundle");
  expect(app.texts()).toContain("selected: Docs Bundle");
  await app.press("label:Add to queue");
  expect(app.texts()).not.toContain("selected: Docs Bundle");
  expect(app.texts().some((text) => text.includes("of 5 verified"))).toBe(true);

  // The loading specimen settles into its loaded list.
  expect(app.texts()).toContain("Loading manifest");
  await app.press("label:Simulate finish");
  expect(app.texts()).toContain("Manifest loaded");
  expect(app.texts()).toContain("7 components · 479.8 MB");
});

test("the Collections custom scroll bar keeps its rows clear", async () => {
  const app = await open(APP, VIEWPORT);
  await app.press("id:sg-shell-rail >> label:Collections");

  const pane = app.layout("id:collections-scroll-pane");
  const bar = app.layout("id:collections-scroll-bar");
  const size = app.layout("id:collections-scroll-size-0");
  expect(pane && bar && size).toBeTruthy();
  // The 14 pt track sits at the pane's trailing edge, inside its 24 pt reserve.
  expect((bar?.x ?? 0) >= (pane?.x ?? 0) + (pane?.width ?? 0) - 14 - 0.5).toBe(true);
  expect((bar?.x ?? 0) + (bar?.width ?? 0) <= (pane?.x ?? 0) + (pane?.width ?? 0) + 0.5).toBe(true);
  // The row's trailing text ends before the track starts.
  expect((size?.x ?? 0) + (size?.width ?? 0) <= (bar?.x ?? 0) - 0.5).toBe(true);
});

test("the Collections page follows zh-CN", async () => {
  const app = await open(APP, { ...VIEWPORT, locale: "zh-CN" });
  await app.press("id:sg-shell-rail >> label:集合");
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("集合");

  const texts = app.texts();
  for (const heading of ["发布清单", "组件版本", "安装队列", "没有匹配的组件", "清单大小", "组件", "已签名", "下载量"]) {
    expect(texts).toContain(heading);
  }
  expect(texts).toContain("7 个组件 · 3 个渠道");
  expect(texts).toContain("7 个中 3 个已签名");
  expect(texts).toContain("7 个中显示 7 个组件 · 按 组件 排序 · 升序");

  await app.type("label:按名称筛选组件", "codec");
  expect(app.texts()).toContain("7 个中显示 1 个组件 · 按 组件 排序 · 升序");
  await app.clear("label:按名称筛选组件");

  await app.press("label:筛选：稳定");
  expect(app.texts()).toContain("7 个中显示 3 个组件 · 按 组件 排序 · 升序");
});

test("the Collections page fits its own narrow container", async () => {
  const app = await open(APP, { width: 390, height: 844 });
  await app.press("label:Open menu >> nth=0");
  await app.wait(100);
  await app.press("label:Collections >> nth=0");
  await app.wait(400);

  expect(app.shows("id:collections-page")).toBe(true);
  expect(app.texts()).toContain("Release manifest");
  expect(app.texts()).toContain("Manifest size");

  let page: LayoutTreeNode | null = null;
  const walk = (node: LayoutTreeNode) => {
    if (node.testID === "collections-page" && !node.hidden) page = node;
    node.children.forEach(walk);
  };
  app.layoutTree().forEach(walk);
  expect(page).not.toBeNull();
  const frame = (page as LayoutTreeNode | null)?.frame;
  expect(frame).toBeDefined();
  expect((frame?.x ?? 0) + (frame?.width ?? 0)).toBeLessThanOrEqual(391);
  expect((frame?.width ?? 0)).toBeGreaterThan(200);

  // The DataTable's controls still wrap and filter in the page's own width.
  await app.press("label:Filter: beta");
  expect(app.texts().some((text) => text.startsWith("3 of 7 components"))).toBe(true);
});
