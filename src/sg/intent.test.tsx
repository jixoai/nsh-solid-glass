// Shell item intent test: `onItemIntent` fires on rail hover (`onMouseEnter`)
// and keyboard focus (`onFocusIn`) in all three shells, and the rail's look is
// unchanged when the prop is omitted (the existing layout tests cover the
// omitted case). Headless on `platform: "macos"`: the desktop pointer and Tab
// focus stop are delivered there (verified in the fixture's intent log).

import { expect, open, test } from "nsh/test";

const VIEWPORT = { width: 1280, height: 900, platform: "macos" as const };

for (const [name, rail] of [
  ["AppShell", "id:sg-shell-rail"],
  ["NativeShell", "id:native-sidebar"],
  ["UnifiedShell", "id:unified-sidebar"],
] as const) {
  test(`onItemIntent fires on hover and keyboard focus in ${name}`, async () => {
    const app = await open("./intent.fixture.tsx", {
      ...VIEWPORT,
      modules: name === "AppShell" ? undefined : ({ process: { default: { env: { NSH_SG_INTENT_SHELL: name === "NativeShell" ? "native" : "unified" } } } } as any),
    });
    expect(app.shows("id:intent-log")).toBe(true);
    expect(app.accessibility("id:intent-log")?.name ?? "").toBe("");
    expect(app.texts().some((text) => text.startsWith("alpha,beta"))).toBe(false);

    // Hover: the pointer enters the row and the shell reports the item id.
    await app.hover(`${rail} >> label:Beta`);
    await app.waitUntil(() => app.texts().some((text) => text === "beta" || text.startsWith("beta,")));
    await app.hover(`${rail} >> label:Gamma`);
    await app.waitUntil(() => app.texts().some((text) => text.includes("beta,gamma")));

    // Keyboard focus: Tab reaches the rail rows and fires the same callback.
    await app.keyboard.press("tab");
    await app.keyboard.press("tab");
    await app.keyboard.press("tab");
    await app.waitUntil(() => app.texts().some((text) => text.includes("beta,gamma,alpha")));

    // Pressing still navigates (look/behaviour unchanged: the intent callback
    // is report-only and does not swap the page by itself).
    await app.press(`${rail} >> label:Beta`);
    await app.waitUntil(() => app.texts().includes("Content of beta"));
    expect(app.shows("text:Content of beta")).toBe(true);
  });
}
