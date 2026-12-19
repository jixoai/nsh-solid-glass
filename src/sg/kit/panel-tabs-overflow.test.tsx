import { expect, open, test } from "nsh/test";

test("selecting a far tooltip tab reveals it inside the strip", async () => {
  const app = await open("./panel-tabs-tooltip-overflow.fixture.tsx", { width: 700, height: 400, platform: "web" });
  expect(app.shows("id:ov-strip-tooltip-doc-10")).toBe(true);
  const strip = app.layout("id:ov-strip-strip");
  const last = app.layout("id:ov-strip-tab-doc-10");
  expect(strip).not.toBeNull();
  expect(last).not.toBeNull();
  // The last tab starts beyond the 320 pt viewport.
  expect((last?.x ?? 0) > (strip?.x ?? 0) + (strip?.width ?? 0)).toBe(true);

  await app.press("label:Select last");
  expect(app.shows("text:Active: doc-10")).toBe(true);
  await app.waitUntil(() => {
    const next = app.layout("id:ov-strip-tab-doc-10");
    const view = app.layout("id:ov-strip-strip");
    if (!next || !view) return false;
    return next.x >= view.x && next.x + next.width <= view.x + view.width + 1;
  }, { timeout: 2000 });
});
