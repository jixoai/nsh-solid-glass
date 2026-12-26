// Shell item intent test: `onItemIntent` fires on rail hover (`onMouseEnter`)
// and keyboard focus (`onFocusIn`) in all three shells, on NativeShell's
// Windows nav strip, and on its phone bottom bar (the phone layout forced on a
// desktop engine, because a headless iOS/Android phone has neither a mouse to
// hover with nor Tab focus stops; on the phone idiom the same tabs are
// measured for press navigation only). The rail's look is unchanged when the
// prop is omitted (the existing layout tests cover the omitted case). Headless
// on `platform: "macos"` / `"windows"`: the desktop pointer and Tab focus stop
// are delivered there (verified in the fixture's intent log).

import { expect, open, test } from "nsh/test";

const VIEWPORT = { width: 1280, height: 900, platform: "macos" as const };

const nativeModules = (extra?: Record<string, string>) =>
  ({ process: { default: { env: { NSH_SG_INTENT_SHELL: "native", ...extra } } } } as any);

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

test("onItemIntent fires on hover and keyboard focus in the NativeShell Windows nav strip", async () => {
  const app = await open("./intent.fixture.tsx", {
    width: 1280,
    height: 900,
    platform: "windows",
    modules: nativeModules(),
  });
  const log = () => app.texts("id:intent-log").join("");
  expect(app.shows("id:native-nav-strip")).toBe(true);
  expect(app.shows("id:native-sidebar")).toBe(false);
  expect(log()).toBe("");

  // Hover: the pointer over a strip item reports its id.
  await app.hover("id:native-nav-strip >> label:Beta");
  await app.waitUntil(() => log() === "beta");
  await app.hover("id:native-nav-strip >> label:Gamma");
  await app.waitUntil(() => log() === "beta,gamma");

  // Tab reaches the strip's rows and fires the same callback; the first Tab
  // stop is the appearance toggle (no intent), then Alpha, Beta, Gamma. Space
  // only toggles the scheme if that stop really is the toggle (its label
  // flips), so the identity is measured, not just the stop count.
  await app.keyboard.press("tab");
  expect(app.accessibility("label:Switch to light appearance")?.role).toBe("button");
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("label:Switch to dark appearance"));
  expect(log()).toBe("beta,gamma");
  await app.keyboard.press("tab");
  await app.waitUntil(() => log() === "beta,gamma,alpha");
  await app.keyboard.press("tab");
  await app.waitUntil(() => log() === "beta,gamma,alpha,beta");

  // Pressing still navigates (the intent callback is report-only).
  await app.press("id:native-nav-strip >> label:Gamma");
  await app.waitUntil(() => app.texts().includes("Content of gamma"));
  expect(app.shows("text:Content of gamma")).toBe(true);
});

test("onItemIntent fires on hover and keyboard focus in the NativeShell phone bottom bar", async () => {
  // NativeShell mounts its phone bottom bar on a touch idiom. nsh 0.11.0's
  // headless iOS/Android phones deliver neither a mouse hover (app.hover
  // rejects with "a phone has no mouse to hover with") nor a Tab focus stop,
  // so the same bottom-bar rows are measured on the phone layout forced onto a
  // desktop engine (`forceMobile`). The phone idiom itself is measured for
  // press navigation in the sibling test.
  const app = await open("./intent.fixture.tsx", {
    width: 420,
    height: 850,
    platform: "macos",
    modules: nativeModules({ NSH_SG_INTENT_MOBILE: "1" }),
  });
  const log = () => app.texts("id:intent-log").join("");
  expect(app.shows("id:native-mobile-nav")).toBe(true);
  expect(app.shows("id:native-nav-strip")).toBe(false);
  expect(log()).toBe("");

  // Hover: the pointer over a bottom tab reports its id.
  await app.hover("id:native-mobile-nav >> label:Beta");
  await app.waitUntil(() => log() === "beta");
  await app.hover("id:native-mobile-nav >> label:Gamma");
  await app.waitUntil(() => log() === "beta,gamma");

  // Tab reaches the tabs and fires the same callback; the first Tab stop is
  // the appearance toggle (no intent), then Alpha, Beta, Gamma. Space toggles
  // the scheme only from that toggle (its label flips), pinning its identity.
  await app.keyboard.press("tab");
  expect(app.accessibility("label:Switch to light appearance")?.role).toBe("button");
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("label:Switch to dark appearance"));
  expect(log()).toBe("beta,gamma");
  await app.keyboard.press("tab");
  await app.waitUntil(() => log() === "beta,gamma,alpha");
  await app.keyboard.press("tab");
  await app.waitUntil(() => log() === "beta,gamma,alpha,beta");

  // Pressing still navigates (the intent callback is report-only).
  await app.press("id:native-mobile-nav >> label:Gamma");
  await app.waitUntil(() => app.texts().includes("Content of gamma"));
  expect(app.shows("text:Content of gamma")).toBe(true);
});

test("the NativeShell phone bottom bar navigates on press on the phone idiom", async () => {
  // `open`'s default engine is the iOS phone idiom (`platform` omitted, the
  // same setup as the NativeShell phone test). There is no mouse to hover with
  // and nsh 0.11.0 moves no keyboard focus on a touch idiom, so pressing a
  // bottom tab is the interaction the phone idiom supports: it navigates, and
  // reports no intent (onItemIntent is hover/focus-only). The hover/focus
  // wiring of the same rows is measured in the forced phone-layout test above.
  const app = await open("./intent.fixture.tsx", { width: 420, height: 850, modules: nativeModules() });
  expect(app.shows("id:native-mobile-nav")).toBe(true);
  expect(app.shows("id:native-nav-strip")).toBe(false);

  await app.press("id:native-mobile-nav >> label:Beta");
  await app.waitUntil(() => app.texts().includes("Content of beta"));
  expect(app.shows("text:Content of beta")).toBe(true);
  expect(app.texts("id:intent-log").join("")).toBe("");
});
