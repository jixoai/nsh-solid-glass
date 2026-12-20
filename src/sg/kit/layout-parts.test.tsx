import { expect, open, test } from "nsh/test";
import { Scrollbar } from "./layout-parts";

// SG layout companions: AspectRatio geometry, the Sheet-backed Drawer and
// the standalone Scrollbar over vertical and horizontal Scroll views.

test("AspectRatio derives height from width and falls back to a square", async () => {
  const app = await open("./layout-parts.fixture.tsx", { width: 1000, height: 900 });
  const box = app.layout("id:ratio-box");
  expect(box?.width).toBe(200);
  expect(box?.height).toBe(100);
  const fallback = app.layout("id:ratio-default");
  expect(fallback?.width).toBe(80);
  expect(fallback?.height).toBe(80);
  expect(app.shows("text:Ratio 2:1")).toBe(true);
});

test("Drawer opens at the right edge and closes through the sheet control", async () => {
  const app = await open("./layout-parts.fixture.tsx", { width: 1000, height: 900 });
  expect(app.shows("text:Drawer body")).toBe(false);
  expect(app.shows("text:closed")).toBe(true);

  await app.press("label:Open drawer");
  expect(app.shows("text:Drawer body")).toBe(true);
  expect(app.shows("text:open")).toBe(true);
  expect(app.shows("label:Close")).toBe(true);

  await app.press("label:Close");
  expect(app.shows("text:Drawer body")).toBe(false);
  expect(app.shows("text:closed")).toBe(true);
});

test("Scrollbar mounts for both axes with the SG track and thumb", async () => {
  const app = await open("./layout-parts.fixture.tsx", { width: 1000, height: 900 });
  expect(app.shows("id:v-scrollbar")).toBe(true);
  expect(app.shows("id:h-scrollbar")).toBe(true);
  expect(app.accessibility("id:v-scrollbar")?.name).toBe("Vertical scrollbar");
  expect(app.accessibility("id:h-scrollbar")?.name).toBe("Horizontal scrollbar");
  const vertical = app.layout("id:v-scrollbar");
  const horizontal = app.layout("id:h-scrollbar");
  expect(vertical?.width).toBe(10);
  expect((vertical?.height ?? 0) > 50).toBe(true);
  expect(horizontal?.height).toBe(10);
  expect((horizontal?.width ?? 0) > 100).toBe(true);
});

test("Scrollbar preserves the native static setTheme API", () => {
  expect(typeof Scrollbar.setTheme).toBe("function");
  Scrollbar.setTheme(null);
});
