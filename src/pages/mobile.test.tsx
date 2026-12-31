// Phone and tablet layout gates for the demo pages this work owns.
//
// Each page is opened at a small phone (320 × 844), a phone (390 × 844) and a
// tablet/compact-desktop (768 × 1024) viewport. The layout tree is walked
// relative to the page column: no live visible page node may extend past it
// (true horizontal scroll regions, hidden nodes and zero-width nodes are the
// deliberate exceptions). The shell's compact version surface and the preview
// panel's container-query pickers are checked at the same widths.

import { expect, open, test } from "nsh/test";
import { SG_VERSION } from "../sg/version";

type App = Awaited<ReturnType<typeof open>>;
type Node = ReturnType<App["layoutTree"]>[number];

const VERSION = `Solid Glass v${SG_VERSION}`;

const PAGES = [
  "Components Preview",
  "Overview",
  "Controls",
  "Component Kit",
  "Forms",
  "Overlays",
  "Navigation",
  "Collections",
  "AI Elements",
  "Effects",
  "Motion",
  "Editors",
  "Layout",
  "Text & Type",
  "Media",
  "Progressive Blur",
  "Platform Matrix",
  "Coverage",
  "Showcase · Store",
  "Showcase · Detail",
  "Showcase · Settings",
  "Showcase · Downloads",
];

// The same pages in zh-CN: the long copy has its own wrapping at 320.
const PAGES_ZH = [
  "组件预览",
  "概览",
  "控件",
  "组件库",
  "表单",
  "浮层",
  "导航",
  "集合",
  "AI 元素",
  "特效",
  "动效",
  "编辑器",
  "布局",
  "文本与排版",
  "媒体",
  "渐进模糊",
  "平台矩阵",
  "覆盖",
  "示例 · 应用中心",
  "示例 · 详情",
  "示例 · 设置",
  "示例 · 下载",
];

function pageLimit(tree: Node[]): number {
  let right = 0;
  const find = (node: Node) => {
    if (node.testID === "sg-page") right = node.frame.x + node.frame.width;
    node.children.forEach(find);
  };
  tree.forEach(find);
  return right;
}

/** Every live page node whose right edge passes the page column. A subtree
 * under a horizontal scroll is skipped: that is the page's own scroll, not
 * leaked overflow. */
function pageOverflow(tree: Node[], limit: number): string[] {
  const hits: string[] = [];
  const walk = (node: Node, path: string, inHorizontal: boolean) => {
    // A horizontal scroller lays its children side by side past its own right
    // edge (the carousel slides); that is its own scroll region, not page
    // overflow. The shell's vertical page scroll clips horizontally too, so
    // `clipped` cannot be used to skip nodes here: a too-wide page child is
    // clipped by that scroll and still leaks past the page column.
    const horizontal =
      node.type === "scroll" &&
      node.children.some((child) => child.frame.x + child.frame.width > node.frame.x + node.frame.width + 1);
    const nextHorizontal = inHorizontal || horizontal;
    const next = `${path}/${node.testID ?? node.type}`;
    if (
      !nextHorizontal &&
      next.includes("sg-page") &&
      !next.includes("sg-page-outgoing") &&
      !node.hidden &&
      node.frame.width > 0 &&
      node.frame.x + node.frame.width > limit + 1
    ) {
      hits.push(`${next} right=${Math.round(node.frame.x + node.frame.width)} limit=${Math.round(limit)}`);
    }
    node.children.forEach((child) => walk(child, next, nextHorizontal));
  };
  tree.forEach((node) => walk(node, "", false));
  return [...new Set(hits)];
}

async function openPage(width: number, locale?: string): Promise<App> {
  return open("../../App.tsx", { width, height: width < 600 ? 844 : 1024, ...(locale ? { locale } : {}) });
}

async function go(app: App, width: number, label: string, menuLabel = "Open menu"): Promise<void> {
  if (width < 600) {
    await app.press(`label:${menuLabel} >> nth=0`);
    await app.wait(80);
  }
  await app.press(`label:${label} >> nth=0`);
  await app.wait(450);
}

// One app per test (longbridge/nsh#9240): the page matrix declares one test
// per (width, page) case, so the runner closes each app before the next test
// and a failure names the page.
function sweepCases(width: number, labels = PAGES, locale?: string, menuLabel = "Open menu"): void {
  const localeTag = locale ?? "en";
  for (const page of labels) {
    test(`every owned page stays inside its column at ${width} px (${localeTag}): ${page}`, async () => {
      const app = await openPage(width, locale);
      await go(app, width, page, menuLabel);
      const tree = app.layoutTree();
      const limit = pageLimit(tree);
      expect(limit).toBeGreaterThan(0);
      expect(pageOverflow(tree, limit)).toEqual([]);
    });
  }
}

sweepCases(320);
sweepCases(390);
sweepCases(768);
sweepCases(320, PAGES_ZH, "zh-CN", "打开菜单");

test("the overflow walk catches clipped wide page content and ignores carousel scroll regions", () => {
  const frame = (x: number, width: number, height = 20) => ({ x, y: 0, width, height });
  const node = (type: string, f: ReturnType<typeof frame>, children: any[] = [], testID?: string) =>
    ({ type, frame: f, hidden: false, clipped: true, children, ...(testID ? { testID } : {}) }) as any;
  const page = node("view", frame(16, 358, 400), [
    node("view", frame(16, 900), [], "deliberate-overflow"),
    node("scroll", frame(16, 322, 178), [
      node("view", frame(16, 322, 178)),
      node("view", frame(338, 322, 178)),
    ], "carousel"),
  ], "sg-page");
  const hits = pageOverflow([page], 374);
  expect(hits.length).toBe(1);
  expect(hits[0]).toContain("deliberate-overflow");
  expect(hits[0]).toContain("right=916");
});

test("the compact rail keeps the version chips one press away on a phone", async () => {
  const phone = await openPage(390);
  // The header meta is not in the bar at this width; the drawer footer holds it.
  expect(phone.shows(`text:${VERSION}`)).toBe(false);
  await phone.press("label:Open menu >> nth=0");
  await phone.wait(80);
  await phone.press("label:More toolbar actions >> nth=0");
  await phone.wait(120);
  expect(phone.shows(`text:${VERSION}`)).toBe(true);
});

test("the compact rail keeps the version chips one press away on a tablet", async () => {
  const tablet = await openPage(768);
  expect(tablet.shows(`text:${VERSION}`)).toBe(false);
  await tablet.press("label:More toolbar actions >> nth=0");
  await tablet.wait(120);
  expect(tablet.shows(`text:${VERSION}`)).toBe(true);
});

test("the shell's scheme chip and meta trigger follow the language on a desktop", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900, locale: "zh-CN" });
  expect(app.texts()).toContain("深色");
});

test("the shell's scheme chip and meta trigger follow the language on a phone", async () => {
  const phone = await open("../../App.tsx", { width: 390, height: 844, locale: "zh-CN" });
  await phone.press("label:打开菜单 >> nth=0");
  await phone.wait(100);
  expect(phone.shows("label:更多工具栏操作")).toBe(true);
  expect(phone.shows("label:More toolbar actions")).toBe(false);
});

test("the preview panel stacks its pickers by its own width", async () => {
  const app = await openPage(390);
  const limit = pageLimit(app.layoutTree());
  expect(pageOverflow(app.layoutTree(), limit)).toEqual([]);

  const component = app.layout("id:preview-component-picker");
  const variant = app.layout("id:preview-variant-picker");
  const state = app.layout("id:preview-state-picker");
  expect(component).not.toBeNull();
  expect(variant).not.toBeNull();
  expect(state).not.toBeNull();

  // The component picker is a row of one control, not a 150 pt flex-basis
  // block in a column (the old narrow-panel dead gap).
  expect(component!.height).toBeLessThan(80);
  expect(component!.width).toBeGreaterThan(250);

  // Variant and state stack at this width instead of splitting the row.
  expect(state!.x).toBe(variant!.x);
  expect(state!.y).toBeGreaterThan(variant!.y);
  expect(Math.abs(state!.width - variant!.width)).toBeLessThan(2);
});

test("the phone bar gives the page title the width of a mark-only brand at 320", async () => {
  const app = await openPage(320);
  const brand = app.layout("id:sg-bar-brand");
  const title = app.layout("id:sg-shell-title");
  expect(brand).not.toBeNull();
  expect(title).not.toBeNull();
  // The drawer names the app; the bar keeps the mark so the title is not cut.
  // The title column is content-sized (not a flex:1 block), so "Components
  // Preview" reads at its natural 129 pt width inside the 175 pt region.
  expect(brand!.width).toBeLessThan(40);
  expect(title!.width).toBeGreaterThanOrEqual(125);
  expect(app.layout("id:sg-shell-title-block")?.width).toBe(title!.width);
  expect(title!.x).toBeGreaterThanOrEqual((brand?.x ?? 0) + (brand?.width ?? 0) - 1);
});

test("the phone bar gives the page title the width of a mark-only brand at 390", async () => {
  const app = await openPage(390);
  const brand = app.layout("id:sg-bar-brand");
  const title = app.layout("id:sg-shell-title");
  expect(brand).not.toBeNull();
  expect(title).not.toBeNull();
  // The drawer names the app; the bar keeps the mark so the title is not cut.
  expect(brand!.width).toBeLessThan(40);
});

test("the longest showcase title still gets its full name at 320", async () => {
  const phone = await openPage(320);
  await go(phone, 320, "Showcase · Downloads");
  expect(phone.layout("id:sg-shell-title")!.width).toBeGreaterThan(130);
});

test("the install location keeps one readable line at 320", async () => {
  const app = await openPage(320);
  await go(app, 320, "Showcase · Detail");
  const path = app.layout("id:detail-install-location");
  expect(path).not.toBeNull();
  // One clamped line with a middle ellipsis, not a word broken over two.
  expect(path!.height).toBeLessThan(20);
  expect(path!.width).toBeGreaterThan(100);
});

test("the avatar team makes a 2 × 2 block at 320", async () => {
  const app = await openPage(320);
  await go(app, 320, "Forms");
  const items = [0, 1, 2, 3].map((index) => app.layout(`id:forms-team-${index}`));
  items.forEach((item) => expect(item).not.toBeNull());
  const [first, second, third, fourth] = items as NonNullable<(typeof items)[number]>[];
  expect(Math.abs(first.y - second.y)).toBeLessThan(2);
  expect(third.y).toBeGreaterThan(second.y);
  expect(Math.abs(third.y - fourth.y)).toBeLessThan(2);
  expect(second.x).toBeGreaterThan(first.x);
  expect(Math.abs(third.x - first.x)).toBeLessThan(2);
  expect(fourth.x).toBeGreaterThan(third.x);
});

test("fixed-width label rows stack at 320: coverage", async () => {
  const coverage = await openPage(320);
  await go(coverage, 320, "Coverage");
  const row = coverage.layout("id:coverage-shell-navLabel");
  const body = coverage.layout("id:coverage-shell-navLabel-body");
  expect(row).not.toBeNull();
  expect(body).not.toBeNull();
  expect(body!.x - row!.x).toBeLessThan(2);
  expect(body!.y).toBeGreaterThan(row!.y);
});

test("fixed-width label rows stack at 320: platform matrix", async () => {
  const platform = await openPage(320);
  await go(platform, 320, "Platform Matrix");
  const evidence = platform.layout("id:platform-evidence-linux-text");
  expect(evidence).not.toBeNull();
  expect(evidence!.width).toBeGreaterThan(200);
  expect(platform.layout("id:platform-evidence-linux")!.height).toBeLessThan(80);
});

test("fixed-width label rows stack at 320: navigation", async () => {
  const navigation = await openPage(320);
  await go(navigation, 320, "Navigation");
  const crumb = navigation.layout("id:navigation-crumb-path");
  expect(crumb).not.toBeNull();
  expect(crumb!.width).toBeGreaterThan(200);
});

test("fixed-width label rows stack at 320: editors", async () => {
  const editors = await openPage(320);
  await go(editors, 320, "Editors");
  const meta = editors.layout("id:editors-diff-meta");
  expect(meta).not.toBeNull();
  expect(meta!.width).toBeGreaterThan(100);
  expect(meta!.height).toBeLessThan(60);
  // A split diff has no room on a phone; the control is gone and it opens unified.
  expect(editors.shows("label:Split")).toBe(false);
});

test("side safe areas inset the rail and content", async () => {
  // iPhone landscape: the notch sits over both side edges.
  const landscape = await open("../../App.tsx", {
    width: 844,
    height: 390,
    platform: "ios",
    safeArea: { top: 0, left: 47, right: 47, bottom: 21 },
  });
  const canvas = landscape.layout("id:sg-shell-canvas");
  const page = landscape.layout("id:sg-page");
  expect(canvas).not.toBeNull();
  expect(page).not.toBeNull();
  // The preview shell has no bottom status dock; the content sits inside the
  // inset card and respects both side safe areas.
  expect(landscape.shows("id:sg-shell-dock")).toBe(false);
  expect(canvas!.x).toBeGreaterThanOrEqual(111);
  expect(page!.x + page!.width).toBeLessThanOrEqual(844 - 47);
  expect(pageOverflow(landscape.layoutTree(), pageLimit(landscape.layoutTree()))).toEqual([]);
});

test("the portrait safe area moves the bar and page down by the top inset", async () => {
  const app = await open("../../App.tsx", {
    width: 390,
    height: 844,
    platform: "ios",
    safeArea: { top: 47, bottom: 34 },
  });
  expect(app.layout("id:sg-shell-canvas")!.y).toBe(44 + 47 + 8);
  expect(app.layout("id:sg-page")!.y).toBe(44 + 47 + 8 + 22);
  expect(pageOverflow(app.layoutTree(), pageLimit(app.layoutTree()))).toEqual([]);
});

// The Overview page fits 420 and the desktop-stack band without clipped hero
// panes: 420 was reported broken (#24) — the page column is 388 pt and the hero
// must stack its panes in one column. 1020/1120 are the wider band where the
// hero's fixed 982 pt desktop scene used to clip the popover and field.
for (const width of [420, 768, 1020, 1120]) {
  test(`the Overview page fits ${width} without clipped hero panes`, async () => {
    const app = await open("../../App.tsx", { width, height: width === 420 ? 850 : 900 });
    await go(app, width, "Overview");
    const tree = app.layoutTree();
    const limit = pageLimit(tree);
    expect(limit).toBeGreaterThan(0);
    expect(pageOverflow(tree, limit)).toEqual([]);

    const page = app.layout("id:sg-page")!;
    for (const id of ["overview-hero-panel", "overview-hero-card", "overview-hero-popover", "overview-hero-field"]) {
      const pane = app.layout(`id:${id}`);
      expect(pane).not.toBeNull();
      expect(pane!.width).toBeGreaterThan(200);
      expect(pane!.x).toBeGreaterThanOrEqual(page.x);
      expect(pane!.x + pane!.width).toBeLessThanOrEqual(page.x + page.width + 0.5);
    }
    // The panes stack: each starts below the previous one in the same column.
    const panel = app.layout("id:overview-hero-panel")!;
    const card = app.layout("id:overview-hero-card")!;
    const popover = app.layout("id:overview-hero-popover")!;
    const field = app.layout("id:overview-hero-field")!;
    expect(card.y).toBeGreaterThan(panel.y + panel.height);
    expect(popover.y).toBeGreaterThan(card.y);
    expect(field.y).toBeGreaterThan(popover.y);
    expect(Math.abs(card.x - panel.x)).toBeLessThan(1);

    // The rig label sits inside the hero pill rather than running past the column.
    const rig = app.layout("id:overview-hero-rig");
    expect(rig).not.toBeNull();
    expect(rig!.x + rig!.width).toBeLessThanOrEqual(page.x + page.width + 0.5);
  });
}
