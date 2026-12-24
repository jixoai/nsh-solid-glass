// The virtualized MessageScroller body contract, driven through one live
// fixture: a 240-row transcript on the nsh recycling List (`items` +
// `renderItem`), bounded mounted rows, open-at-end, the jump control over
// `ListRef.scrollToEnd`, at-end/scroll/viewable/load-more facts, header and
// footer slots, an empty-items scroller and content growth. Assertions read
// the live tree or plain-text readouts, never a style object.

import { expect, open, test, type LayoutTreeNode } from "nsh/test";

const VIEWPORT = { width: 900, height: 900, platform: "macos" as const, reducedMotion: true };

function collectIDs(nodes: LayoutTreeNode[], out: string[] = []): string[] {
  for (const node of nodes) {
    if (node.testID) out.push(node.testID);
    if (node.children) collectIDs(node.children, out);
  }
  return out;
}

function findNode(nodes: LayoutTreeNode[], id: string): LayoutTreeNode | null {
  for (const node of nodes) {
    if (node.testID === id) return node;
    const hit = node.children ? findNode(node.children, id) : null;
    if (hit) return hit;
  }
  return null;
}

function mountedRows(app: Awaited<ReturnType<typeof open>>): string[] {
  return collectIDs(app.layoutTree()).filter((id) => id.startsWith("virtual-row-"));
}

test("virtual scroller: only rows near the viewport mount, and the list opens at the end", async () => {
  const app = await open("./scroller-list.fixture.tsx", VIEWPORT);

  const rows = mountedRows(app);
  // 240 rows exist, but only a bounded window mounts (far below the total).
  expect(rows.length).toBeGreaterThan(0);
  expect(rows.length).toBeLessThanOrEqual(30);
  expect(rows.length).toBeLessThan(60);
  // Opens at the end: the newest row is visible; the first row is offscreen.
  expect(app.shows("text:Virtual row 240")).toBe(true);
  expect(app.shows("text:Virtual row 1")).toBe(false);
  // The jump control stays hidden while following the end.
  expect(app.count("label:Jump to latest")).toBe(0);
  // The List is the single region landmark with its configured live label.
  expect(app.accessibility("id:virtual-scroller-list")?.role).toBe("region");
  expect(app.accessibility("id:virtual-scroller-list")?.name).toBe("Virtual transcript");
  // Header and footer slots scroll with the rows and mount.
  expect(app.shows("id:virtual-header")).toBe(true);
  expect(app.shows("id:virtual-footer")).toBe(true);
  // Mount reports the initial follow state once.
  expect(app.texts("id:virtual-at-end").join("")).toBe("atEnd=true");
  // Viewability tokens come from the List.
  expect(app.texts("id:virtual-viewable").join("")).toContain("viewable=");
});

test("virtual scroller: scrolling up pauses follow, jump button returns via scrollToEnd, onAtEndChange reports", async () => {
  const app = await open("./scroller-list.fixture.tsx", VIEWPORT);

  expect(app.texts("id:virtual-at-end").join("")).toBe("atEnd=true");
  await app.scroll("id:virtual-scroller-list", -400);
  await app.waitUntil(() => app.shows("label:Jump to latest"));
  expect(app.shows("label:Jump to latest")).toBe(true);
  expect(app.texts("id:virtual-at-end").join("")).toBe("atEnd=true,false");
  // The mounted window moved: an earlier row is visible and the newest is gone.
  expect(app.shows("text:Virtual row 240")).toBe(false);
  expect(app.shows("text:Virtual row 1")).toBe(false);

  await app.press("label:Jump to latest");
  await app.waitUntil(() => !app.shows("label:Jump to latest"));
  expect(app.shows("label:Jump to latest")).toBe(false);
  expect(app.shows("text:Virtual row 240")).toBe(true);
  expect(app.texts("id:virtual-at-end").join("")).toBe("atEnd=true,false,true");
});

test("virtual scroller: scroll facts report offset/viewport/content after scrolling", async () => {
  const app = await open("./scroller-list.fixture.tsx", VIEWPORT);

  // The initial content-size report fills the facts even before a scroll.
  await app.waitUntil(() => app.texts("id:virtual-scroll").join("").startsWith("scroll=") && app.texts("id:virtual-scroll").join("") !== "scroll=none");
  const initial = app.texts("id:virtual-scroll").join("");
  const initialParts = initial.replace("scroll=", "").split("/").map(Number);
  expect(initialParts.length).toBe(3);
  expect(initialParts[0]).toBeGreaterThan(0);
  expect(initialParts[1]).toBe(180);
  expect(initialParts[2]).toBeGreaterThan(initialParts[1] * 10);

  await app.scroll("id:virtual-scroller-list", -400);
  await app.waitUntil(() => app.shows("label:Jump to latest"));
  const after = app.texts("id:virtual-scroll").join("");
  const afterParts = after.replace("scroll=", "").split("/").map(Number);
  // Scrolling up lowers the offset; the viewport stays 180 pt and the content
  // stays far taller than the viewport (a laid-out height can settle by a
  // measured row, so it is compared as a large height, not an exact value).
  expect(afterParts[0]).toBeLessThan(initialParts[0]);
  expect(afterParts[1]).toBe(180);
  expect(afterParts[2]).toBeGreaterThan(afterParts[1] * 10);
});

test("virtual scroller: header, footer, viewability and load-more hooks fire; empty items show the empty slot", async () => {
  const app = await open("./scroller-list.fixture.tsx", VIEWPORT);

  expect(app.shows("id:virtual-header")).toBe(true);
  expect(app.shows("text:Virtual header")).toBe(true);
  // Viewability tokens arrive from the List (keys of the mounted rows).
  await app.waitUntil(() => app.shows("text:Virtual row 240"));
  expect(app.texts("id:virtual-viewable").join("")).toMatch(/^viewable=\d+:v\d+$/);
  // loadMoreAtStart fires once the scroll approaches the start edge.
  await app.scroll("id:virtual-scroller-list", -100000);
  await app.waitUntil(() => app.texts("id:virtual-load-more").join("").includes("loadStart=yes"));
  expect(app.texts("id:virtual-load-more").join("")).toContain("loadStart=yes");

  // Empty items render the empty slot and no row cell inside that scroller.
  expect(app.shows("id:virtual-empty")).toBe(true);
  expect(app.shows("text:No virtual rows")).toBe(true);
  const emptyScroller = findNode(app.layoutTree(), "virtual-empty-scroller");
  expect(emptyScroller).not.toBeNull();
  expect(collectIDs(emptyScroller?.children ?? []).filter((id) => id.startsWith("virtual-row-")).length).toBe(0);
});

test("virtual scroller: content growth keeps the at-end follow, and the mounted count stays bounded", async () => {
  const app = await open("./scroller-list.fixture.tsx", VIEWPORT);

  // At the end, appending a row keeps following the end (maintainVisibleContentPosition).
  await app.waitUntil(() => app.shows("text:Virtual row 240"));
  await app.press("id:virtual-append");
  await app.waitUntil(() => app.shows("text:Virtual row 241"));
  expect(app.shows("text:Virtual row 241")).toBe(true);
  expect(app.count("label:Jump to latest")).toBe(0);
  expect(app.texts("id:virtual-at-end").join("")).toBe("atEnd=true");

  // Still bounded after growth: the window stays near the viewport.
  const rows = mountedRows(app);
  expect(rows.length).toBeGreaterThan(0);
  expect(rows.length).toBeLessThanOrEqual(30);
});
