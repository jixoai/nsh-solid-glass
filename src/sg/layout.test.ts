import { expect, open, test } from "nsh/test";
import { groupItems, type ShellItem } from "./layout";

// The rail is built from a flat item list: groups appear in first-seen order
// and keep their items in input order, whatever interleaving the caller used.

const item = (id: string, group: string): ShellItem => ({ id, title: id, icon: "check", group });

test("groupItems keeps first-seen group order and input item order", () => {
  const items = [item("a", "Start"), item("b", "Components"), item("c", "Start"), item("d", "Reference"), item("e", "Components")];
  const groups = groupItems(items);

  expect(groups.map((group) => group.group)).toEqual(["Start", "Components", "Reference"]);
  expect(groups.map((group) => group.items.map((entry) => entry.id))).toEqual([["a", "c"], ["b", "e"], ["d"]]);
  // The helper reads the input without changing it.
  expect(items.map((entry) => entry.id)).toEqual(["a", "b", "c", "d", "e"]);
  expect(groups[0].items[1]).toBe(items[2]);
});

test("groupItems returns no groups for no items", () => {
  expect(groupItems([])).toEqual([]);
  expect(groupItems([item("solo", "Showcase")]).map((group) => group.group)).toEqual(["Showcase"]);
});

test("the layout defaults the header to the active item and navigates", async () => {
  const app = await open("./layout.fixture.tsx", { width: 1280, height: 900 });

  // No title/subtitle/brand/handlers passed: the active item names the header
  // and the default brand, status dock and rail-mode readout are drawn.
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("Alpha");
  expect(app.shows("text:Alpha detail")).toBe(true);
  expect(app.shows("text:Solid Glass")).toBe(true);
  // With no logo or glyph the layout renders the icon asset in the sidebar;
  // the content bar does not repeat the brand beside a visible rail.
  expect(app.shows("id:sg-brand-mark")).toBe(true);
  expect(app.shows("id:sg-bar-brand")).toBe(false);
  expect(app.texts()).toContain("full");

  await app.press("id:sg-shell-rail >> label:Beta");

  expect(app.accessibility("id:sg-shell-rail >> label:Beta")?.selected).toBe(true);
  expect(app.accessibility("id:sg-shell-rail >> label:Alpha")?.selected).toBe(false);
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("Beta");
  expect(app.shows("text:Alpha detail")).toBe(false);
  expect(app.shows("text:Content of beta")).toBe(true);
});

test("nativeGlass={false} keeps the root and rail fallback fills on native platforms", async () => {
  // An embedding host such as GPUI reports a native OS but draws no material;
  // it passes nativeGlass={false} and gets the opaque fallback instead of a
  // transparent root over nothing.
  const mac = await open("./layout-fallback.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  const root = mac.viewStyle("id:sg-shell");
  expect(root?.backgroundColor).toBeDefined();
  const rail = mac.viewStyle("id:sg-shell-rail");
  expect(rail?.backgroundColor).toBeDefined();
  const content = mac.viewStyle("id:sg-shell-content");
  expect(content?.backgroundColor).toBeDefined();
});

test("the rail keeps its own fill only where no system material exists", async () => {
  // The style branch itself, not just the helper: on web the rail paints the
  // token fill; on macOS and Windows the platform owns the material and the
  // app sets no background. `viewStyle` cannot read `backdropFilter`, so the
  // screenshot evidence covers that half.
  const web = await open("./layout.fixture.tsx", { width: 1280, height: 900, platform: "web" });
  const webRail = web.viewStyle("id:sg-shell-rail");
  expect(webRail).not.toBeNull();
  expect(webRail?.backgroundColor).toBeDefined();
  const mac = await open("./layout.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  const macRail = mac.viewStyle("id:sg-shell-rail");
  expect(macRail).not.toBeNull();
  expect(macRail?.backgroundColor).toBeUndefined();
  // The root is transparent so the native material can show what is behind
  // the window; the content column carries the app background instead.
  const macRoot = mac.viewStyle("id:sg-shell");
  expect(macRoot?.backgroundColor).toBeUndefined();
  const macContent = mac.viewStyle("id:sg-shell-content");
  expect(macContent?.backgroundColor).toBeDefined();
  const webRoot = web.viewStyle("id:sg-shell");
  expect(webRoot?.backgroundColor).toBeDefined();
  const webContent = web.viewStyle("id:sg-shell-content");
  expect(webContent?.backgroundColor).toBeDefined();
  const windows = await open("./layout.fixture.tsx", { width: 1280, height: 900, platform: "windows" });
  const windowsRail = windows.viewStyle("id:sg-shell-rail");
  expect(windowsRail).not.toBeNull();
  expect(windowsRail?.backgroundColor).toBeUndefined();
});

test("the bar carries the brand only when no rail or open drawer shows it", async () => {
  // Full rail: the sidebar's brand row is the only brand.
  const full = await open("./layout.fixture.tsx", { width: 1280, height: 900 });
  expect(full.shows("id:sg-bar-brand")).toBe(false);
  expect(full.shows("id:sg-shell-rail")).toBe(true);

  // Compact rail: the icon rail still owns the mark, so the bar stays clear.
  const compact = await open("./layout.fixture.tsx", { width: 800, height: 900 });
  expect(compact.shows("id:sg-shell-rail")).toBe(true);
  expect(compact.shows("id:sg-brand-mark")).toBe(true);
  expect(compact.shows("id:sg-bar-brand")).toBe(false);

  // Drawer mode with the drawer closed: the bar shows the brand.
  const narrow = await open("./layout.fixture.tsx", { width: 520, height: 800 });
  expect(narrow.shows("id:sg-bar-brand")).toBe(true);
  // Opening the drawer transfers the brand to the drawer; the bar drops it.
  await narrow.press("label:Open menu");
  expect(narrow.shows("id:sg-shell-drawer")).toBe(true);
  expect(narrow.shows("id:sg-bar-brand")).toBe(false);
});

test("the built-in appearance toggle reports the new scheme", async () => {
  const app = await open("./layout-appearance.fixture.tsx", { width: 1280, height: 900 });

  expect(app.shows("text:Appearance: dark")).toBe(true);
  expect(app.shows("label:Switch to light appearance")).toBe(true);

  await app.press("label:Switch to light appearance");

  expect(app.shows("text:Appearance: light")).toBe(true);
  expect(app.shows("label:Switch to dark appearance")).toBe(true);
});
