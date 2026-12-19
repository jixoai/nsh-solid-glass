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

async function openPage(width: number): Promise<App> {
  return open("../../App.tsx", { width, height: width < 600 ? 844 : 1024 });
}

async function go(app: App, width: number, label: string): Promise<void> {
  if (width < 600) {
    await app.press("label:Open menu >> nth=0");
    await app.wait(80);
  }
  await app.press(`label:${label} >> nth=0`);
  await app.wait(450);
}

async function sweep(width: number): Promise<void> {
  for (const page of PAGES) {
    const app = await openPage(width);
    await go(app, width, page);
    const tree = app.layoutTree();
    const limit = pageLimit(tree);
    expect(limit).toBeGreaterThan(0);
    expect(pageOverflow(tree, limit)).toEqual([]);
  }
}

test("every owned page stays inside its column at 320 px", async () => {
  await sweep(320);
});

test("every owned page stays inside its column at 390 px", async () => {
  await sweep(390);
});

test("every owned page stays inside its column at 768 px", async () => {
  await sweep(768);
});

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

test("the compact rail keeps the version chips one press away", async () => {
  const phone = await openPage(390);
  // The header meta is not in the bar at this width; the drawer footer holds it.
  expect(phone.shows(`text:${VERSION}`)).toBe(false);
  await phone.press("label:Open menu >> nth=0");
  await phone.wait(80);
  await phone.press("label:More toolbar actions >> nth=0");
  await phone.wait(120);
  expect(phone.shows(`text:${VERSION}`)).toBe(true);

  const tablet = await openPage(768);
  expect(tablet.shows(`text:${VERSION}`)).toBe(false);
  await tablet.press("label:More toolbar actions >> nth=0");
  await tablet.wait(120);
  expect(tablet.shows(`text:${VERSION}`)).toBe(true);
});

test("the shell's scheme chip and meta trigger follow the language", async () => {
  const app = await open("../../App.tsx", { width: 1280, height: 900, locale: "zh-CN" });
  expect(app.texts()).toContain("深色");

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
