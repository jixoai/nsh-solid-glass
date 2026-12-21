import { expect, open, test } from "nsh/test";
import { Scrollbar } from "./layout-parts";
import { SCROLLBAR_GUTTER } from "../materials";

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
  expect(vertical?.width).toBe(SCROLLBAR_GUTTER - 2);
  expect((vertical?.height ?? 0) > 50).toBe(true);
  expect(horizontal?.height).toBe(SCROLLBAR_GUTTER - 2);
  expect((horizontal?.width ?? 0) > 100).toBe(true);
});

test("Scrollbar sits in the gutter its content reserves", async () => {
  const app = await open("./layout-parts.fixture.tsx", { width: 1000, height: 900 });

  const vScroll = app.layout("id:vscroll");
  const vTrack = app.layout("id:v-scrollbar");
  const vRow = app.layout("id:vscroll-row-0");
  expect(vScroll && vTrack && vRow).toBeTruthy();
  // The track lives in the target's trailing gutter, not over the viewport.
  expect((vTrack?.x ?? 0) >= (vScroll?.x ?? 0) + (vScroll?.width ?? 0) - SCROLLBAR_GUTTER - 0.5).toBe(true);
  expect((vTrack?.x ?? 0) + (vTrack?.width ?? 0) <= (vScroll?.x ?? 0) + (vScroll?.width ?? 0) + 0.5).toBe(true);
  // Rows end before the track starts.
  expect((vRow?.x ?? 0) + (vRow?.width ?? 0) <= (vTrack?.x ?? 0) - 0.5).toBe(true);

  const hScroll = app.layout("id:hscroll");
  const hTrack = app.layout("id:h-scrollbar");
  const hCell = app.layout("id:hscroll-cell-0");
  expect(hScroll && hTrack && hCell).toBeTruthy();
  expect((hTrack?.y ?? 0) >= (hScroll?.y ?? 0) + (hScroll?.height ?? 0) - SCROLLBAR_GUTTER - 0.5).toBe(true);
  expect((hTrack?.y ?? 0) + (hTrack?.height ?? 0) <= (hScroll?.y ?? 0) + (hScroll?.height ?? 0) + 0.5).toBe(true);
  expect((hCell?.y ?? 0) + (hCell?.height ?? 0) <= (hTrack?.y ?? 0) - 0.5).toBe(true);
});

test("Scrollbar preserves the native static setTheme API", () => {
  expect(typeof Scrollbar.setTheme).toBe("function");
  Scrollbar.setTheme(null);
});
