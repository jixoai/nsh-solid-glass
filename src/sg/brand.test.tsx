import { expect, open, test } from "nsh/test";
import { BRAND_ICON_BYTES, BRAND_ICON_SHA256, BRAND_ICON_SRC } from "./assets/icon";

// The brand icon is inlined so the public layer has no file-asset import
// (issue #46: an out-of-app-root submodule failed nsh build/test). These
// assertions keep the constant honest and prove GlassMark still renders it as
// an Image at the requested size.

const PREFIX = "data:image/svg+xml;base64,";

test("the brand icon is an inline data URI matching the canonical SVG digest", () => {
  expect(BRAND_ICON_SRC.startsWith(PREFIX)).toBe(true);
  expect(BRAND_ICON_SRC).not.toContain(".svg");

  const base64 = BRAND_ICON_SRC.slice(PREFIX.length);
  expect(base64.length % 4).toBe(0);

  const decoded = atob(base64);
  expect(decoded.length).toBe(BRAND_ICON_BYTES);

  const bytes = new Uint8Array(decoded.length);
  for (let i = 0; i < decoded.length; i += 1) bytes[i] = decoded.charCodeAt(i);
  expect(crypto.createHash("sha256").update(bytes).digest("hex")).toBe(BRAND_ICON_SHA256);

  expect(decoded.startsWith("<svg ")).toBe(true);
  expect(decoded).toContain('viewBox="0 0 1024 1024"');
  expect(decoded.endsWith("</svg>\n")).toBe(true);
});

test("GlassMark renders the inline icon at its requested size", async () => {
  const app = await open("./brand.fixture.tsx", { width: 320, height: 200 });

  // `shows` and `layout` work headless and on a target host; `layoutTree` is
  // headless-only, so it is not used here.
  expect(app.shows("id:brand-default")).toBe(true);
  expect(app.shows("id:brand-large")).toBe(true);

  const small = app.layout("id:brand-default");
  expect(small?.width).toBe(28);
  expect(small?.height).toBe(28);

  const large = app.layout("id:brand-large");
  expect(large?.width).toBe(48);
  expect(large?.height).toBe(48);
});
