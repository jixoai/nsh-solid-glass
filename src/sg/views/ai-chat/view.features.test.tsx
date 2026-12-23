// Review follow-up tests for the AI Chat View: a recycled list cell whose
// part id collides with another message's part renders the right branch,
// the first page auto-loads for an empty paged window (one request, no loop
// on an empty server page, opt-out), and slot props stay reactive after mount.

import { expect, open, test } from "nsh/test";

const VIEWPORT = { width: 960, height: 1000, platform: "macos" as const };

test("AIChatView: colliding part ids across alternating text/tool messages keep the right branch through recycling", async () => {
  const app = await open("./view.features.fixture.tsx", VIEWPORT);
  // All 30 messages share the part id "same": even rows are text, odd rows are
  // tool steps. The key is kind + id and the branch reads the current kind, so
  // no row may render as the other kind (and no stale kind survives recycling).
  // The list opens at the newest end (rows ~21..29), then scrolls to the start
  // and back, so every cell is recycled across different kinds and messages.
  expect(app.shows("text:Text row 28")).toBe(true);
  expect(app.shows("text:Tool row 29")).toBe(true);
  expect(app.shows("text:Text row 29")).toBe(false);
  expect(app.shows("text:Tool row 28")).toBe(false);
  expect(app.shows("id:recycle-chat-message-r28")).toBe(true);
  expect(app.shows("id:recycle-chat-message-r29")).toBe(true);
  expect(app.count("id:recycle-chat-tool-same")).toBeGreaterThan(0);
  expect(app.count("id:recycle-chat-message-r28")).toBe(1);

  await app.scroll("id:recycle-chat-list", -100000);
  await app.wait(160);
  // Start of the transcript: recycled cells now hold rows 0..; even rows stay
  // text bubbles and odd rows stay tool steps.
  for (const index of [0, 2, 4, 6]) {
    expect(app.shows(`text:Text row ${index}`)).toBe(true);
    expect(app.shows(`text:Tool row ${index}`)).toBe(false);
    expect(app.count(`id:recycle-chat-message-r${index}`)).toBe(1);
  }
  for (const index of [1, 3, 5, 7]) {
    expect(app.shows(`text:Tool row ${index}`)).toBe(true);
    expect(app.shows(`text:Text row ${index}`)).toBe(false);
    expect(app.count(`id:recycle-chat-message-r${index}`)).toBe(1);
  }
  expect(app.count("id:recycle-chat-tool-same")).toBeGreaterThan(0);

  await app.scroll("id:recycle-chat-list", 100000);
  await app.wait(160);
  expect(app.shows("text:Text row 28")).toBe(true);
  expect(app.shows("text:Tool row 29")).toBe(true);
  expect(app.shows("text:Tool row 28")).toBe(false);
  expect(app.shows("text:Text row 29")).toBe(false);
  expect(app.shows("id:recycle-chat-message-r28")).toBe(true);
  expect(app.shows("id:recycle-chat-message-r29")).toBe(true);
  expect(app.count("id:recycle-chat-message-r28")).toBe(1);
});

test("AIChatView: a paged controller with no initialMessages auto-loads the newest page once; older loading still works", async () => {
  const app = await open("./view.features.fixture.tsx", VIEWPORT);
  // No manual ensureLoaded: the view loaded the newest page (p10..p14) once.
  await app.waitUntil(() => app.shows("id:auto-chat-message-p14"));
  expect(app.texts("id:auto-calls").join("")).toBe("auto calls: 1");
  expect(app.shows("text:Auto 14")).toBe(true);
  expect(app.shows("id:auto-chat-empty")).toBe(false);
  // auto-calls stayed 1 across the first frames (no repeated auto-load).
  await app.wait(80);
  expect(app.texts("id:auto-calls").join("")).toBe("auto calls: 1");
  // Older history still loads through the load-earlier control.
  await app.press("id:auto-chat-load-earlier");
  await app.waitUntil(() => app.texts("id:auto-chat-status").join("") === "Ready · 10 messages");
  await app.wait(80);
  expect(app.texts("id:auto-calls").join("")).toBe("auto calls: 2");
  await app.scroll("id:auto-chat-list", -100000);
  await app.wait(120);
  expect(app.shows("id:auto-chat-message-p5")).toBe(true);

  // An empty server page is not retried in a loop: one request leaves the
  // window empty and hasOlder false.
  expect(app.texts("id:empty-page-calls").join("")).toBe("empty page calls: 1");
  expect(app.shows("id:empty-page-chat-empty")).toBe(true);
  await app.wait(60);
  expect(app.texts("id:empty-page-calls").join("")).toBe("empty page calls: 1");

  // autoLoadInitialPage: false keeps the window empty until the host loads.
  expect(app.texts("id:no-auto-calls").join("")).toBe("no auto calls: 0");
  expect(app.shows("id:no-auto-chat-empty")).toBe(true);
});

test("AIChatView: slot props stay reactive after mount (header and composer slots toggle live)", async () => {
  const app = await open("./view.features.fixture.tsx", VIEWPORT);
  expect(app.shows("id:reactive-header-slot")).toBe(true);
  expect(app.shows("id:reactive-chat-composer-input")).toBe(true);
  expect(app.shows("id:reactive-composer-slot")).toBe(false);
  await app.press("id:toggle-reactive-header");
  await app.waitUntil(() => !app.shows("id:reactive-header-slot"));
  expect(app.shows("id:reactive-header-slot")).toBe(false);
  await app.press("id:toggle-reactive-composer");
  await app.waitUntil(() => app.shows("id:reactive-composer-slot"));
  expect(app.shows("id:reactive-composer-slot")).toBe(true);
  expect(app.shows("id:reactive-chat-composer-input")).toBe(false);
  await app.press("id:toggle-reactive-header");
  await app.waitUntil(() => app.shows("id:reactive-header-slot"));
  expect(app.shows("id:reactive-header-slot")).toBe(true);
});
