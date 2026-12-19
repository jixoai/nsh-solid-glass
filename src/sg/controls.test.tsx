import { expect, open, test } from "nsh/test";
import { progressIndicatorStyle } from "./controls";

// The progress bar animates steps with a transform while the runtime keeps
// the accessible value. The indicator stays full-track width and scales from
// the left, so nsh animates a transform instead of an untransitionable width.

function find(nodes: any[], id: string): any {
  for (const node of nodes) {
    if (node.testID === id) return node;
    const hit = node.children ? find(node.children, id) : null;
    if (hit) return hit;
  }
  return null;
}

test("GlassProgress keeps a full-width indicator and scales by value", async () => {
  const app = await open("./controls.fixture.tsx", { width: 400, height: 200 });
  const outer = find(app.layoutTree() as any[], "probe-progress");
  expect(outer).not.toBeNull();
  expect(outer.frame.width).toBe(260);
  expect(outer.frame.height).toBe(8);
  // Outer progress → track → indicator; the indicator keeps full track width
  // so transform scaleX is what animates (25% at mount).
  const track = outer.children?.[0];
  const indicator = track?.children?.[0];
  expect(track?.frame.width).toBe(260);
  expect(indicator?.frame.width).toBe(260);
  // The style contract: full-width indicator scaled from the left; the
  // runtime value carries the step and indeterminate bars keep their own width.
  const before = progressIndicatorStyle(25, false) as any;
  const after = progressIndicatorStyle(75, false) as any;
  expect(before.width).toBe("100%");
  expect(before.transformOrigin).toBe("left center");
  expect(before.scale).toEqual([0.25, 1]);
  expect(after.scale).toEqual([0.75, 1]);
  expect((progressIndicatorStyle(42, true) as any).scale).toBeUndefined();

  await app.press("label:Advance");
  const updated = find(app.layoutTree() as any[], "probe-progress");
  expect(updated.children?.[0]?.children?.[0]?.frame.width).toBe(260);
});
