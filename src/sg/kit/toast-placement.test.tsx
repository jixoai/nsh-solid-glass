import { expect, open, test } from "nsh/test";

// Every toast placement lands on its named corner/edge of its container.

test("ToastViewport supports top/bottom x left/right/center placements", async () => {
  const app = await open("./toast-placements.fixture.tsx", { width: 1000, height: 600 });
  const placements = ["topLeft", "topCenter", "topRight", "bottomLeft", "bottomCenter", "bottomRight", "leftCenter", "rightCenter"] as const;
  const pad = 16;
  const tolerance = 3;
  for (const placement of placements) {
    const box = app.layout(`id:box-${placement}`);
    const toast = app.layout(`id:toast-${placement}`);
    expect(box).not.toBeNull();
    expect(toast).not.toBeNull();
    if (!box || !toast) continue;
    const left = toast.x - box.x;
    const right = box.x + box.width - (toast.x + toast.width);
    const top = toast.y - box.y;
    const bottom = box.y + box.height - (toast.y + toast.height);
    const centeredX = Math.abs((toast.x + toast.width / 2) - (box.x + box.width / 2));
    const centeredY = Math.abs((toast.y + toast.height / 2) - (box.y + box.height / 2));
    if (placement.startsWith("top")) expect(Math.abs(top - pad)).toBeLessThanOrEqual(tolerance);
    if (placement.startsWith("bottom")) expect(Math.abs(bottom - pad)).toBeLessThanOrEqual(tolerance);
    if (placement === "topLeft" || placement === "bottomLeft" || placement === "leftCenter") expect(Math.abs(left - pad)).toBeLessThanOrEqual(tolerance);
    if (placement === "topRight" || placement === "bottomRight" || placement === "rightCenter") expect(Math.abs(right - pad)).toBeLessThanOrEqual(tolerance);
    if (placement === "topCenter" || placement === "bottomCenter") expect(centeredX).toBeLessThanOrEqual(tolerance);
    if (placement === "leftCenter" || placement === "rightCenter") expect(centeredY).toBeLessThanOrEqual(tolerance);
  }
});
