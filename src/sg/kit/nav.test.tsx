import { expect, open, test, type LayoutTreeNode } from "nsh/test";
import { SCROLLBAR_GUTTER } from "../materials";

// The navigation kit is exercised through its real controls: the core's tab
// list, accordion and disclosure, and the kit's own breadcrumb and pager. Each
// press must move the caller's value and update the selected/expanded state.

test("the tab lists and segmented control report the new selection", async () => {
  const app = await open("./nav.fixture.tsx", { width: 1000, height: 900 });

  expect(app.shows("text:Tab: overview")).toBe(true);
  expect(app.shows("id:tab-overview")).toBe(true);
  expect(app.accessibility("role:tab[Overview]")?.selected).toBe(true);

  await app.press("label:Activity");
  expect(app.shows("text:Tab: activity")).toBe(true);
  expect(app.accessibility("role:tab[Activity]")?.selected).toBe(true);
  expect(app.accessibility("role:tab[Overview]")?.selected).toBe(false);

  await app.press("label:Files");
  expect(app.shows("text:Source: files")).toBe(true);
  expect(app.accessibility("role:tab[Files]")?.selected).toBe(true);

  await app.press("label:Week");
  expect(app.shows("text:Segment: week")).toBe(true);
  expect(app.accessibility("label:Range")?.role).toBe("radiogroup");
  expect(app.accessibility("role:radio[Day]")?.checked).toBe("false");
  expect(app.accessibility("role:radio[Week]")?.checked).toBe("true");
  expect(app.accessibility("role:radio[Month]")?.checked).toBe("false");
});

test("the accordion and collapsible open and close through their triggers", async () => {
  const app = await open("./nav.fixture.tsx", { width: 1000, height: 900 });

  expect(app.shows("text:Open: general")).toBe(true);
  expect(app.accessibility("role:button[Privacy]")?.expanded).toBe(false);

  await app.press("label:Privacy");
  expect(app.shows("text:Open: general,privacy")).toBe(true);
  expect(app.accessibility("role:button[Privacy]")?.expanded).toBe(true);

  await app.press("label:Privacy");
  expect(app.shows("text:Open: general")).toBe(true);
  expect(app.accessibility("role:button[Privacy]")?.expanded).toBe(false);

  expect(app.shows("text:Details: closed")).toBe(true);
  expect(app.accessibility("role:button[Details]")?.expanded).toBe(false);

  await app.press("label:Details");
  expect(app.shows("text:Details: open")).toBe(true);
  expect(app.accessibility("role:button[Details]")?.expanded).toBe(true);

  await app.press("label:Details");
  expect(app.shows("text:Details: closed")).toBe(true);
  expect(app.accessibility("role:button[Details]")?.expanded).toBe(false);
});

test("Collapsible framed is one face and bare adds none: panel/row radii concentric, bare row uses the control radius", async () => {
  const app = await open("./nav.fixture.tsx", { width: 1000, height: 900 });

  // Framed (default) root: one panel() face — 14 pt continuous corners and the
  // panel finish layers — with the row inset 6 pt at concentric(14, 6) = 8.
  const framedRoot = app.viewStyle("id:collapsible");
  expect(framedRoot?.cornerRadii).toEqual([14, 14, 14, 14]);
  expect((framedRoot?.boxShadow ?? []).length).toBe(3);
  const framedRow = app.viewStyle("id:collapsible >> role:button[Details]");
  expect(framedRow?.cornerRadii).toEqual([8, 8, 8, 8]);
  // The row itself paints no ring (no second border layer inside the panel).
  expect(framedRow?.boxShadow ?? []).toEqual([]);
  expect(framedRow?.borderWidths ?? []).toEqual([]);
  expect(framedRow?.backgroundColor).toBeUndefined();

  // Bare root: no panel face — no fill, no shadow, no rounded corners.
  const bareRoot = app.viewStyle("id:collapsible-bare");
  expect(bareRoot?.backgroundColor).toBeUndefined();
  expect(bareRoot?.boxShadow ?? []).toEqual([]);
  expect(bareRoot?.cornerRadii ?? null).toBeNull();
  // The host card provides the only outer face.
  const hostRoot = app.viewStyle("id:collapsible-bare-host");
  expect(hostRoot?.cornerRadii).toEqual([14, 14, 14, 14]);
  expect((hostRoot?.boxShadow ?? []).length).toBe(3);

  // The bare row takes the control radius (11) and paints no ring of its own.
  const bareRow = app.viewStyle("id:collapsible-bare >> role:button[Bare details]");
  expect(bareRow?.cornerRadii).toEqual([11, 11, 11, 11]);
  expect(bareRow?.boxShadow ?? []).toEqual([]);
  expect(bareRow?.borderWidths ?? []).toEqual([]);
  expect(bareRow?.backgroundColor).toBeUndefined();

  // Both variants toggle through their real triggers and stay expanded in AT.
  expect(app.accessibility("role:button[Bare details]")?.expanded).toBe(false);
  await app.press("label:Bare details");
  expect(app.accessibility("role:button[Bare details]")?.expanded).toBe(true);
  expect(app.shows("text:Bare collapsible body")).toBe(true);
  await app.press("label:Bare details");
  expect(app.accessibility("role:button[Bare details]")?.expanded).toBe(false);
});

test("the breadcrumb presses earlier steps and marks the last as current", async () => {
  const app = await open("./nav.fixture.tsx", { width: 1000, height: 900 });

  expect(app.shows("text:Crumb: none")).toBe(true);
  expect(app.accessibility("label:Current")?.current).toBe("location");

  await app.press("label:Library");
  expect(app.shows("text:Crumb: library")).toBe(true);

  await app.press("label:Home");
  expect(app.shows("text:Crumb: home")).toBe(true);
});

test("the pager moves by a page and keeps the current page announced", async () => {
  const app = await open("./nav.fixture.tsx", { width: 1000, height: 900 });

  expect(app.shows("text:Page now: 3")).toBe(true);
  expect(app.accessibility("label:Page 3")?.current).toBe("page");

  await app.press("label:Next page");
  expect(app.shows("text:Page now: 4")).toBe(true);
  expect(app.accessibility("label:Page 4")?.current).toBe("page");
  expect(app.accessibility("label:Page 3")?.current).toBeUndefined();

  await app.press("label:Previous page");
  expect(app.shows("text:Page now: 3")).toBe(true);

  await app.press("label:Page 10");
  expect(app.shows("text:Page now: 10")).toBe(true);
});


test("the tab list lays out vertically and reports the same selection", async () => {
  const app = await open("./tabs-extended.fixture.tsx", { width: 1000, height: 900 });

  const top = app.layout("label:Top");
  const bottom = app.layout("label:Bottom");
  expect(Boolean(top && bottom)).toBe(true);
  expect((bottom?.y ?? 0) > (top?.y ?? 0)).toBe(true);
  expect(app.shows("text:Vertical: top")).toBe(true);
  await app.press("label:Bottom");
  expect(app.shows("text:Vertical: bottom")).toBe(true);
});

test("a scrollable tab list scrolls when it overflows its width", async () => {
  const app = await open("./tabs-extended.fixture.tsx", { width: 1000, height: 900 });

  expect(app.shows("text:Long: s1")).toBe(true);
  const lastBefore = app.layout("label:Section 10");
  expect(lastBefore?.clipped).toBe(true);

  await app.scroll("id:tabs-scroll", 900);
  const lastAfter = app.layout("label:Section 10");
  expect(lastAfter?.clipped).toBe(false);
});

test("ScrollArea caps its height with maxHeight and fills a fixed-height parent", async () => {
  const app = await open("./nav.fixture.tsx", { width: 1000, height: 1400 });

  expect(app.layout("id:scroll-max-row-9")?.clipped).toBe(true);
  await app.scroll("id:scroll-max", 300);
  expect(app.layout("id:scroll-max-row-9")?.clipped).toBe(false);

  expect(app.layout("id:scroll-flex-row-9")?.clipped).toBe(true);
  await app.scroll("id:scroll-flex", 300);
  expect(app.layout("id:scroll-flex-row-9")?.clipped).toBe(false);
});

test("ScrollArea lays its bar in a trailing gutter beside the viewport", async () => {
  const app = await open("./nav.fixture.tsx", { width: 1000, height: 1400 });

  for (const [id, height] of [["scroll-max", 90], ["scroll-flex", 120]] as const) {
    const viewport = app.layout(`id:${id}-viewport`);
    const bar = app.layout(`id:${id}-bar`);
    expect(viewport && bar).toBeTruthy();
    expect(viewport?.height).toBe(height);
    expect(bar?.height).toBe(height);
    expect(bar?.width).toBe(SCROLLBAR_GUTTER);
    // The track starts where the viewport ends: it never covers the content.
    expect((bar?.x ?? 0) >= (viewport?.x ?? 0) + (viewport?.width ?? 0) - 0.5).toBe(true);
  }

  // The thumb (and its holder) stays inside the track.
  const find = (nodes: LayoutTreeNode[], testID: string): LayoutTreeNode | undefined => {
    for (const node of nodes) {
      if (node.testID === testID) return node;
      const inside = find(node.children, testID);
      if (inside) return inside;
    }
    return undefined;
  };
  const bar = find(app.layoutTree(), "scroll-max-bar");
  expect(bar).toBeTruthy();
  const insideTrack = (node: LayoutTreeNode): boolean => {
    const withinX = node.frame.x >= (bar?.frame.x ?? 0) - 0.5 && node.frame.x + node.frame.width <= (bar?.frame.x ?? 0) + (bar?.frame.width ?? 0) + 0.5;
    const withinY = node.frame.y >= (bar?.frame.y ?? 0) - 0.5 && node.frame.y + node.frame.height <= (bar?.frame.y ?? 0) + (bar?.frame.height ?? 0) + 0.5;
    return withinX && withinY && node.children.every(insideTrack);
  };
  expect(bar?.children.every(insideTrack)).toBe(true);
  // A shorter thumb is drawn on the long content, not the whole track.
  expect(bar?.children.some((child) => child.frame.height > 0 && child.frame.height < (bar?.frame.height ?? 0))).toBe(true);
});
