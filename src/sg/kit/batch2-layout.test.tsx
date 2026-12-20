// The Batch 2 layout/navigation kit's contract: the native split view,
// dock area, navigation stack/pages, standalone title bar, accordion parts
// and the glass Menu. Every assertion reads the live app, never a style
// object; the fixture mounts each wrapper through the public kit.
// Covers: SplitView, DockArea, NavStack, NavPage, TitleBar, AccordionHeader,
// AccordionItem, AccordionTrigger, AccordionPanel, Menu, createNavStack.

import { expect, open, test } from "nsh/test";

const VIEWPORT = { width: 1100, height: 1800, platform: "macos" as const };

test("SplitView keeps its controlled columns and reflects visibility changes", async () => {
  const app = await open("./batch2-layout.fixture.tsx", VIEWPORT);
  expect(app.shows("text:Visibility: doubleColumn")).toBe(true);
  expect(app.shows("id:sv")).toBe(true);
  expect(app.shows("id:sv-detail")).toBe(true);

  await app.press("id:sv-cycle");
  expect(app.shows("text:Visibility: all")).toBe(true);
  expect(app.shows("id:sv-content")).toBe(true);

  await app.press("id:sv-cycle");
  expect(app.shows("text:Visibility: detailOnly")).toBe(true);
  expect(app.shows("id:sv-content")).toBe(false);
  expect(app.shows("id:sv-detail")).toBe(true);
});

test("DockArea preserves its controlled layout and ref actions", async () => {
  const app = await open("./batch2-layout.fixture.tsx", VIEWPORT);
  expect(app.shows("id:dock")).toBe(true);
  expect(app.shows("id:dock-tab-files")).toBe(true);
  expect(app.shows("id:dock-tab-editor")).toBe(true);
  expect(app.shows("id:dock-tab-terminal")).toBe(true);
  expect(app.shows("text:bottom open")).toBe(true);

  await app.press("id:dock-toggle");
  await app.waitUntil(() => app.shows("text:bottom closed"));
  expect(app.shows("text:bottom closed")).toBe(true);

  await app.press("id:dock-select");
  expect(app.shows("text:files body")).toBe(true);
});

test("NavStack pushes and pops pages with their headers", async () => {
  const app = await open("./batch2-layout.fixture.tsx", VIEWPORT);
  expect(app.shows("text:Routes: root")).toBe(true);
  expect(app.shows("text:Route: root")).toBe(true);
  expect(app.shows("text:Header: root")).toBe(true);

  await app.press("id:nav-push");
  await app.waitUntil(() => app.shows("text:Routes: root,page-2"));
  expect(app.shows("text:Route: page-2")).toBe(true);

  await app.press("id:nav-pop");
  await app.waitUntil(() => app.shows("text:Routes: root"));
  expect(app.shows("text:Route: root")).toBe(true);
});

test("TitleBar renders its children inside the SG bar and forwards style overrides", async () => {
  const app = await open("./batch2-layout.fixture.tsx", VIEWPORT);
  expect(app.shows("id:titlebar")).toBe(true);
  expect(app.shows("text:TitleBar child")).toBe(true);
  const bar = app.viewStyle("id:titlebar");
  expect(bar).not.toBeNull();
  // The fallback (nativeGlass={false}) paints the bar surface token fill.
  expect(bar?.backgroundColor).toBeDefined();
  const frame = app.layout("id:titlebar");
  expect(frame).not.toBeNull();
  expect(Math.round(frame?.height ?? 0)).toBe(44);
});

test("the accordion parts open and close sections through the native accordion", async () => {
  const app = await open("./batch2-layout.fixture.tsx", VIEWPORT);
  expect(app.shows("text:Acc: general")).toBe(true);
  expect(app.accessibility("role:button[Privacy]")?.expanded).toBe(false);

  await app.press("label:Privacy");
  await app.waitUntil(() => app.shows("text:Acc: privacy"));
  expect(app.shows("text:Acc: privacy")).toBe(true);
  expect(app.accessibility("role:button[Privacy]")?.expanded).toBe(true);
  expect(app.accessibility("role:button[General]")?.expanded).toBe(false);
  expect(app.accessibility("role:button[Legacy]")?.disabled).toBe(true);

  await app.press("label:Privacy");
  await app.waitUntil(() => app.shows("text:Acc: none"));
  expect(app.accessibility("role:button[Privacy]")?.expanded).toBe(false);
});

test("Menu opens in the SG popup, reports a choice and closes", async () => {
  const app = await open("./batch2-layout.fixture.tsx", VIEWPORT);
  expect(app.shows("text:Menu choice: none")).toBe(true);
  expect(app.shows("text:Alpha")).toBe(false);

  await app.press("id:menu-trigger");
  await app.waitUntil(() => app.shows("text:Alpha"));
  expect(app.shows("text:Alpha")).toBe(true);
  expect(app.shows("text:Beta")).toBe(true);

  await app.press("text:Beta");
  await app.waitUntil(() => app.shows("text:Menu choice: beta"));
  expect(app.shows("text:Menu choice: beta")).toBe(true);
  await app.waitUntil(() => !app.shows("text:Beta"));
  expect(app.shows("text:Beta")).toBe(false);
});
