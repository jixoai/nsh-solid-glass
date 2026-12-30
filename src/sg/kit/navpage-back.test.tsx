// NavPage official back contract (`https://nsh.dev/docs/navigation/`): the
// kit NavPage passes `popOnBack` / `onBackPress` / `onDismiss` straight to
// nsh/base. Live headless on macOS (desktop header is app-drawn) and android
// (system header, no app header): default `popOnBack` pops and reports
// `onBackPress` + `onDismiss`; the desktop header back control pops through
// `state.pop()` (a programmatic pop: no back-press/dismiss report); a guarded
// page (`popOnBack={false}`) keeps its route and reports the press without a
// dismiss; once unguarded, back pops and fires `onDismiss`.

import { expect, open, test } from "nsh/test";

const VIEWPORT = { width: 640, height: 480, platform: "macos" as const };

for (const platform of ["macos", "android"] as const) {
  test(`NavPage back contract: default pop, guard, unguard and header back on ${platform}`, async () => {
    const app = await open("./navpage-back.fixture.tsx", { ...VIEWPORT, platform });
    const routes = () => app.texts("id:navpage-routes").join("");
    const presses = () => Number(app.texts("id:navpage-presses").join(""));
    const blocked = () => Number(app.texts("id:navpage-blocked").join(""));
    const dismisses = () => Number(app.texts("id:navpage-dismisses").join(""));

    expect(routes()).toBe("home,detail");
    expect(presses()).toBe(0);
    expect(blocked()).toBe(0);
    expect(dismisses()).toBe(0);

    // Default popOnBack (true): native back pops the top page, reports the
    // back press and the dismiss.
    await app.back();
    await app.waitUntil(() => routes() === "home");
    expect(presses()).toBe(1);
    expect(blocked()).toBe(0);
    expect(dismisses()).toBe(1);
    expect(app.shows("text:Page home")).toBe(true);

    // Desktop/web: the page's app-drawn header carries the back control while
    // a page stands below, calling state.pop() (a programmatic pop, so neither
    // onBackPress nor onDismiss fires). iOS/Android draw the system header
    // instead and ignore the app `header` slot.
    await app.press("id:navpage-push");
    await app.waitUntil(() => routes() === "home,p2");
    if (platform === "macos") {
      expect(app.shows("id:navpage-back")).toBe(true);
      await app.press("id:navpage-back");
      await app.waitUntil(() => routes() === "home");
      expect(presses()).toBe(1);
      expect(dismisses()).toBe(1);
      expect(app.shows("id:navpage-back")).toBe(false);
      await app.press("id:navpage-push");
      await app.waitUntil(() => routes() === "home,p2");
    } else {
      expect(app.shows("id:navpage-back")).toBe(false);
    }

    // Guarded: popOnBack={false} keeps the route on back, reports the press as
    // blocked and fires no dismiss.
    await app.press("id:navpage-guard");
    await app.back();
    await app.wait(120);
    expect(routes()).toBe("home,p2");
    expect(presses()).toBe(2);
    expect(blocked()).toBe(1);
    expect(dismisses()).toBe(1);

    // Unguarded: popOnBack turns true, the next back pops the route and fires
    // onDismiss.
    await app.press("id:navpage-guard");
    await app.back();
    await app.waitUntil(() => routes() === "home");
    expect(presses()).toBe(3);
    expect(blocked()).toBe(1);
    expect(dismisses()).toBe(2);
    expect(app.shows("text:Page home")).toBe(true);
  });
}
