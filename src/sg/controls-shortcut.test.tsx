// The shortcut recorder's contract, driven through one live fixture: the
// wrapper's glass field, the placeholder and filled ink, the focus edge while
// it records, the disabled face and the alias. Recording needs the headless
// engine to deliver raw key presses to the focused view, which only the Linux
// platform does; display labels and focus movement are checked on macOS, where
// menus show ⌃⇧T/⌘K and Tab moves the keyboard focus.

import { expect, open, test } from "nsh/test";
import { GlassShortcutInput } from "./controls";
import { ShortcutInput } from "./kit/base";

const VIEWPORT = { width: 560, height: 600 };
const DIM = 0.55;

function close(actual: number | undefined, expected: number): boolean {
  return typeof actual === "number" && Math.abs(actual - expected) < 0.015;
}

/** The colours of the resolved shadow layers, in CSS order. */
function shadowColors(style: { boxShadow?: { color: string }[] | null } | null): string[] {
  return (style?.boxShadow ?? []).map((layer) => layer.color);
}

test("ShortcutInput and GlassShortcutInput are the same component", () => {
  expect(ShortcutInput).toBe(GlassShortcutInput);
});

test("a recorded shortcut shows its menu label, the placeholder is muted, and the field is the shared frame", async () => {
  const app = await open("./controls-shortcut.fixture.tsx", { ...VIEWPORT, platform: "macos" });

  // Full display label on Apple platforms (ctrl+shift+t → ⌃⇧T, mod+k → ⌘K).
  expect(app.shows("text:⌃⇧T")).toBe(true);
  expect(app.shows("text:⌘K")).toBe(true);
  expect(app.shows("text:Value: ctrl+shift+t")).toBe(true);

  // The accessible node is the base recorder itself: a button named by its
  // label when given one, else by its displayed text.
  expect(app.accessibility("id:shortcut-live")?.role).toBe("button");
  expect(app.accessibility("id:shortcut-live")?.label).toBe("Toggle theme shortcut");
  expect(app.accessibility("id:shortcut-plain")?.name).toBe("⌃⇧T");
  expect(app.accessibility("id:shortcut-live")?.disabled).toBe(false);

  // Empty state: the placeholder shows in muted ink, not the foreground ink of
  // a recorded value and not the default field colour.
  const filled = app.spanStyle("id:shortcut-live >> text:⌃⇧T");
  const placeholder = app.spanStyle("id:shortcut-empty >> text:Record shortcut");
  const muted = app.spanStyle("text:Muted ref");
  expect(placeholder.fontSize).toBe(14);
  expect(filled.fontSize).toBe(14);
  expect(placeholder.color).toBe(muted.color);
  expect(placeholder.color).not.toBe(filled.color);

  // A custom placeholder is shown as given.
  expect(app.shows("id:shortcut-placeholder >> text:Press keys")).toBe(true);

  // The wrapper draws the shared glass field: 36 pt tall, control radius with
  // the continuous curve, the field fill and the rim/edge/contact shadow.
  const layout = app.layout("id:shortcut-live");
  expect(layout?.height).toBe(36);
  const style = app.viewStyle("id:shortcut-live");
  expect(style?.cornerRadii).toEqual([11, 11, 11, 11]);
  expect(style?.backgroundColor).toBeDefined();
  expect(shadowColors(style).length).toBe(3);
  expect(style?.opacity).toBe(1);
});

test("focus starts recording and lights the focus-line edge; blur stops it; Tab moves on", async () => {
  const app = await open("./controls-shortcut.fixture.tsx", { ...VIEWPORT, platform: "macos" });

  const restEdge = shadowColors(app.viewStyle("id:shortcut-live"));
  const focusEdge = () => shadowColors(app.viewStyle("id:shortcut-live"));
  expect(app.texts().find((text) => text.startsWith("Events"))).toBe("Events: ");

  await app.keyboard.press("tab");
  await app.waitUntil(() => app.texts().some((text) => text.startsWith("Events: focus")));
  expect(app.texts().find((text) => text.startsWith("Events"))).toBe("Events: focus");
  // The outer ring swaps from field-edge to focus-line while recording.
  expect(focusEdge()[1]).not.toBe(restEdge[1]);
  expect(focusEdge()[0]).toBe(restEdge[0]);

  // Tab moves on to the next stop; the recorder reports blur and drops the ring.
  await app.keyboard.press("tab");
  await app.waitUntil(() => app.texts().some((text) => text.startsWith("Events: focus,blur")));
  expect(app.texts().find((text) => text.startsWith("Events"))).toBe("Events: focus,blur");
  expect(focusEdge()[1]).toBe(restEdge[1]);
});

test("a disabled recorder dims once at 55%, refuses presses and reports disabled", async () => {
  const app = await open("./controls-shortcut.fixture.tsx", { ...VIEWPORT, platform: "macos" });

  const style = app.viewStyle("id:shortcut-disabled");
  expect(close(style?.opacity, DIM)).toBe(true);
  expect(close(style?.effectiveOpacity, DIM)).toBe(true);
  expect(app.accessibility("id:shortcut-disabled")?.disabled).toBe(true);
  expect(app.accessibility("id:shortcut-disabled")?.label).toBe("Disabled shortcut");
  expect(app.enabled("id:shortcut-disabled")).toBe(false);
  await expect(app.press("id:shortcut-disabled")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });
  expect(app.texts().some((text) => text.includes("disabled-change") || text.includes("disabled-focus"))).toBe(false);
});

test("a controlled value shows the display label and an uncontrolled defaultValue works", async () => {
  const app = await open("./controls-shortcut.fixture.tsx", { ...VIEWPORT, platform: "macos" });

  // defaultValue="mod+k" renders without a controlled value/prop pair.
  expect(app.shows("id:shortcut-default >> text:⌘K")).toBe(true);
  const plain = app.accessibility("id:shortcut-plain");
  expect(plain?.name).toBe("⌃⇧T");
  expect(plain?.role).toBe("button");
  // The alias renders through the same glass field (same radius and height).
  expect(app.viewStyle("id:shortcut-plain")?.cornerRadii).toEqual([11, 11, 11, 11]);
  expect(app.layout("id:shortcut-plain")?.height).toBe(36);
});

test("recording: a keystroke becomes the value, Escape stops, Backspace clears and the placeholder returns", async () => {
  // Raw key delivery to the focused view is a Linux-engine behaviour; display
  // shows the non-Apple labels (Ctrl+K, Shift+A).
  const app = await open("./controls-shortcut.fixture.tsx", { ...VIEWPORT, platform: "linux" });

  await app.keyboard.press("tab");
  await app.waitUntil(() => app.texts().some((text) => text.startsWith("Events: focus")));

  // Modifier-only presses record nothing.
  await app.keyboard.down("ctrl");
  await app.keyboard.up("ctrl");
  await app.keyboard.down("shift");
  await app.keyboard.up("shift");
  expect(app.texts().find((text) => text.startsWith("Events"))).toBe("Events: focus");
  expect(app.shows("text:Value: ctrl+shift+t")).toBe(true);

  // Ctrl+K is recorded as the keystroke text and shown as Ctrl+K; onChange
  // receives the string (not the base's { value } event).
  await app.keyboard.press("ctrl+k");
  await app.waitUntil(() => app.shows("text:Value: ctrl+k"));
  expect(app.shows("text:Value: ctrl+k")).toBe(true);
  expect(app.shows("id:shortcut-live >> text:Ctrl+K")).toBe(true);
  expect(app.texts().find((text) => text.startsWith("Events"))).toBe("Events: focus,change:ctrl+k");

  // Shift+A keeps Shift and the lower-case key text.
  await app.keyboard.press("shift+a");
  await app.waitUntil(() => app.shows("text:Value: shift+a"));
  expect(app.shows("id:shortcut-live >> text:Shift+A")).toBe(true);

  // Escape ends recording and keeps the value.
  await app.keyboard.press("escape");
  await app.waitUntil(() => app.texts().some((text) => text.startsWith("Events: focus,change:ctrl+k,change:shift+a,blur")));
  expect(app.shows("text:Value: shift+a")).toBe(true);
  expect(app.texts().find((text) => text.startsWith("Events"))).toBe("Events: focus,change:ctrl+k,change:shift+a,blur");

  // Focus again (a click starts recording too) and Backspace clears the value.
  await app.press("id:shortcut-live");
  await app.keyboard.press("backspace");
  await app.waitUntil(() => app.shows("text:Value: "));
  expect(app.shows("text:Value: ")).toBe(true);
  expect(app.shows("id:shortcut-live >> text:Record shortcut")).toBe(true);
  expect(app.texts().find((text) => text.startsWith("Events"))).toBe("Events: focus,change:ctrl+k,change:shift+a,blur,focus,change:");
});

test("clicking an empty recorder focuses it and records a shortcut", async () => {
  const app = await open("./controls-shortcut.fixture.tsx", { ...VIEWPORT, platform: "linux" });

  await app.press("id:shortcut-empty");
  expect(app.shows("id:shortcut-empty >> text:Record shortcut")).toBe(true);
  await app.keyboard.press("mod+k");
  await app.waitUntil(() => app.shows("text:Empty: ctrl+k"));
  expect(app.shows("text:Empty: ctrl+k")).toBe(true);
  expect(app.shows("id:shortcut-empty >> text:Ctrl+K")).toBe(true);
  expect(app.texts().find((text) => text.startsWith("Events"))).toBe("Events: empty-change:ctrl+k");

  // Backspace clears it and the placeholder returns.
  await app.keyboard.press("backspace");
  await app.waitUntil(() => app.shows("text:Empty: none"));
  expect(app.shows("text:Empty: none")).toBe(true);
  expect(app.shows("id:shortcut-empty >> text:Record shortcut")).toBe(true);
  expect(app.texts().find((text) => text.startsWith("Events"))).toBe("Events: empty-change:ctrl+k,empty-change:");
});

test("blur fires when another control takes focus", async () => {
  const app = await open("./controls-shortcut.fixture.tsx", { ...VIEWPORT, platform: "linux" });

  await app.keyboard.press("tab");
  await app.waitUntil(() => app.texts().some((text) => text.startsWith("Events: focus")));
  // Pressing the next recorder takes focus from the first one: blur fires.
  await app.press("id:shortcut-empty");
  await app.waitUntil(() => app.texts().some((text) => text.startsWith("Events: focus,blur")));
  expect(app.texts().find((text) => text.startsWith("Events"))).toBe("Events: focus,blur");
  // The pressed empty recorder records; the first one keeps its value.
  await app.keyboard.press("ctrl+j");
  await app.waitUntil(() => app.shows("text:Empty: ctrl+j"));
  expect(app.shows("text:Empty: ctrl+j")).toBe(true);
  expect(app.shows("text:Value: ctrl+shift+t")).toBe(true);
});

test("Delete alone also clears the recorded shortcut", async () => {
  const app = await open("./controls-shortcut.fixture.tsx", { ...VIEWPORT, platform: "linux" });
  await app.press("id:shortcut-live");
  await app.waitUntil(() => app.texts().some((text) => text.startsWith("Events: focus")));
  await app.keyboard.press("delete");
  await app.waitUntil(() => app.shows("text:Value: "));
  expect(app.shows("text:Value: ")).toBe(true);
  expect(app.shows("id:shortcut-live >> text:Record shortcut")).toBe(true);
  expect(app.texts().find((text) => text.startsWith("Events"))).toBe("Events: focus,change:");
});
