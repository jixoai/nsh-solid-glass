import { expect, open, test } from "nsh/test";

// Real assertions on the demo shell: the brand, the nav, the runtime chip and
// the overview page all come from AppShell + the page registry. Removing a nav
// item, the chip or the page render fails these tests.

test("renders the shell and the overview page", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  const texts = app.texts();

  // The rail: brand and nav groups/items.
  expect(texts).toContain("Solid Glass");
  expect(texts).toContain("NSH · Theme demo");
  expect(texts).toContain("START");
  expect(texts).toContain("Overview");
  expect(texts).toContain("COMPONENTS");
  expect(texts).toContain("Controls");
  expect(texts).toContain("Platform Matrix");
  expect(texts).toContain("SHOWCASE");
  expect(texts).toContain("Showcase · Store");

  // The header: runtime pin and appearance toggle.
  expect(texts).toContain("NSH 0.10.0");
  expect(texts).toContain("What ports, what changes, what to decide");

  // The page body: the overview headline and the material demo.
  expect(texts).toContain("Solid Glass on NSH");
  expect(texts).toContain("The material, live");
});

test("navigates to another page from the rail", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  await app.press("label:Controls >> nth=0");

  const texts = app.texts();
  expect(texts).toContain("Button, link, toggle, switch, checkbox, radio, slider, progress, number, OTP");
  expect(texts).toContain("Buttons");
  expect(texts).toContain("nsh/base controls are headless: each specimen below is the same behaviour with Solid Glass applied to its parts.");
});

test("navigates to the showcase store from the rail", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  await app.press("label:Showcase · Store >> nth=0");

  const texts = app.texts();
  expect(texts).toContain("A store screen: grid, filters, cards, install status");
  expect(texts).toContain("6 个组件");
});

test("the Layout page reads the live window and shows the platform truth", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  await app.press("label:Layout >> nth=0");

  const texts = app.texts();
  // The live readout from windowSize() / safeAreaInsets() / titleBar().
  expect(texts).toContain("WINDOW");
  expect(texts).toContain("SAFE AREA T/R/B/L");
  expect(texts).toContain("TITLE BAR");
  expect(texts).toContain("SHELL RAIL");
  // The three responsive regimes are reachable and named.
  expect(texts).toContain("Drawer");
  expect(texts).toContain("Icons");
  expect(texts).toContain("Full");
  // The layout primitives and the glass-over-content demos are live.
  expect(texts).toContain("Resizable workspace");
  expect(texts).toContain("Dock workspace");
  expect(texts).toContain("Glass over scrolling content");
  expect(texts).toContain("Build log");
  expect(texts).toContain("dock · materials");
  // The platform matrix names measured and documented targets.
  expect(texts).toContain("Platform capability");
  expect(texts).toContain("macOS 14+ (AppKit)");
  expect(texts).toContain("TUI (terminal)");
  expect(texts).toContain("Measured: macOS, Web.");
});

test("the Platform page states every target and the verification boundary", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  await app.press("label:Platform Matrix >> nth=0");

  const texts = app.texts();
  expect(texts).toContain("Capability matrix");
  expect(texts).toContain("Windows 10 1809+ / 11");
  expect(texts).toContain("Linux GTK 4.14+");
  expect(texts).toContain("iOS 15+ (UIKit)");
  expect(texts).toContain("Android 12+ (API 31+)");
  expect(texts).toContain("GPUI embed");
  expect(texts).toContain("TUI (terminal)");
  expect(texts).toContain("Verification boundary");
  expect(texts.join(" ")).toContain("documented, not verified");
});

test("the active page is marked in the rail and names the header", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });

  expect(app.accessibility("id:sg-shell-rail >> label:Overview")?.selected).toBe(true);
  expect(app.accessibility("id:sg-shell-rail >> label:Controls")?.selected).toBe(false);
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("Overview");

  await app.press("id:sg-shell-rail >> label:Controls");

  expect(app.accessibility("id:sg-shell-rail >> label:Controls")?.selected).toBe(true);
  expect(app.accessibility("id:sg-shell-rail >> label:Overview")?.selected).toBe(false);
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("Controls");
  expect(app.texts()).toContain("Button, link, toggle, switch, checkbox, radio, slider, progress, number, OTP");
});

test("the rail collapses to icons and the drawer opens when the window narrows", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  expect(app.shows("text:NSH · Theme demo")).toBe(true);
  expect(app.texts()).toContain("full");

  await app.setViewport(900, 800);

  // Compact: the rail keeps icons; labels and the rail brand subtitle go.
  expect(app.shows("text:NSH · Theme demo")).toBe(false);
  expect(app.shows("text:COMPONENTS")).toBe(false);
  expect(app.texts()).toContain("compact");

  await app.setViewport(420, 850);

  // Drawer: the rail leaves the layout behind a menu button.
  expect(app.shows("label:Open menu")).toBe(true);
  expect(app.shows("text:COMPONENTS")).toBe(false);
  await app.press("label:Open menu");
  expect(app.shows("label:Close menu")).toBe(true);
  expect(app.shows("text:NSH · Theme demo")).toBe(true);
  expect(app.shows("text:COMPONENTS")).toBe(true);
  await app.press("id:sg-shell-drawer >> label:Controls");
  expect(app.shows("label:Close menu")).toBe(false);
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("Controls");
});

test("a new page starts at the top of the content scroll", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  const headline = () => app.layout("text:Solid Glass on NSH")?.y ?? -1;
  const atTop = headline();

  await app.scroll("id:sg-shell-scroll", 600);
  expect(headline()).toBeLessThan(atTop);

  await app.press("id:sg-shell-rail >> label:Controls");
  await app.press("id:sg-shell-rail >> label:Overview");
  expect(Math.abs(headline() - atTop)).toBeLessThan(2);
});
