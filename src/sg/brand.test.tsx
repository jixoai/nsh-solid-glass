import { expect, open, test } from "nsh/test";
import { BRAND_ICON_BYTES, BRAND_ICON_SHA256, BRAND_ICON_SRC } from "./assets/icon";

// The brand icon is inlined so the public layer has no file-asset import
// (issue #46: an out-of-app-root submodule failed nsh build/test). These
// assertions keep the constant honest and prove GlassMark still renders it as
// an Image at the requested size.

const PREFIX = "data:image/svg+xml;base64,";

function find(nodes: any[], id: string): any {
  for (const node of nodes) {
    if (node.testID === id) return node;
    const hit = node.children ? find(node.children, id) : null;
    if (hit) return hit;
  }
  return null;
}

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
  const tree = app.layoutTree() as any[];

  const small = find(tree, "brand-default");
  expect(small?.type).toBe("image");
  expect(small?.frame.width).toBe(28);
  expect(small?.frame.height).toBe(28);

  const large = find(tree, "brand-large");
  expect(large?.type).toBe("image");
  expect(large?.frame.width).toBe(48);
  expect(large?.frame.height).toBe(48);
});
