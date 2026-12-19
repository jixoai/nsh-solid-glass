import { expect, open, test } from "nsh/test";

// The native shell is a public component with its own contract: grouped nav
// with counts, one selected row, a collapsing sidebar, and a phone bottom bar
// whose More sheet holds the full long list. The fixture imports only nsh and
// `src/sg`, never the demo registry.

test("groups the sidebar, shows counts and follows navigation", async () => {
  const app = await open("./native-shell.fixture.tsx", { width: 1280, height: 900 });

  // The header defaults to the active item; the sidebar groups both sections.
  expect(app.accessibility("id:native-shell-title")?.name).toBe("Inbox");
  expect(app.shows("text:Northwind")).toBe(true);
  expect(app.shows("text:Mailbox")).toBe(true);
  expect(app.shows("text:Other")).toBe(true);
  expect(app.shows("text:12")).toBe(true);
  expect(app.shows("label:Refresh")).toBe(true);
  expect(app.shows("label:Back")).toBe(true);
  expect(app.shows("text:⌘K")).toBe(true);
  expect(app.accessibility("id:native-sidebar >> label:Inbox")?.selected).toBe(true);
  expect(app.accessibility("id:native-sidebar >> label:Sent")?.selected).toBe(false);

  await app.press("id:native-sidebar >> label:Sent");

  expect(app.accessibility("id:native-sidebar >> label:Sent")?.selected).toBe(true);
  expect(app.accessibility("id:native-sidebar >> label:Inbox")?.selected).toBe(false);
  expect(app.accessibility("id:native-shell-title")?.name).toBe("Sent");
  expect(app.shows("text:Content of sent")).toBe(true);
});

test("the sidebar keeps its own fill only where no system material exists", async () => {
  // The component style branch: web paints `sidebarFill()`, macOS lets the
  // system material through with no app background. Windows has no sidebar in
  // this layout (horizontal nav), so macOS is the native case here.
  const web = await open("./native-shell.fixture.tsx", { width: 1280, height: 900, platform: "web" });
  const webSidebar = web.viewStyle("id:native-sidebar");
  expect(webSidebar).not.toBeNull();
  expect(webSidebar?.backgroundColor).toBeDefined();
  const mac = await open("./native-shell.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  const macSidebar = mac.viewStyle("id:native-sidebar");
  expect(macSidebar).not.toBeNull();
  expect(macSidebar?.backgroundColor).toBeUndefined();
  // The shell root is transparent; the content column carries the background
  // so the native sidebar material can show the desktop behind the window.
  const macRoot = mac.viewStyle("id:native-shell");
  expect(macRoot?.backgroundColor).toBeUndefined();
  const macContent = mac.viewStyle("id:native-content");
  expect(macContent?.backgroundColor).toBeDefined();
  const webRoot = web.viewStyle("id:native-shell");
  expect(webRoot?.backgroundColor).toBeDefined();
});

test("collapses the sidebar away and moves its toggle into the toolbar", async () => {
  const app = await open("./native-shell.fixture.tsx", { width: 1280, height: 900 });

  // Expanded: labels, counts, the search slot and the sidebar header are shown.
  expect(app.shows("text:Mailbox")).toBe(true);
  expect(app.shows("text:12")).toBe(true);
  expect(app.shows("text:Quick search")).toBe(true);
  expect(app.shows("text:Beta")).toBe(true);
  expect(app.shows("label:Inbox")).toBe(true);

  await app.press("label:Collapse sidebar");

  // Collapsed: the sidebar is gone; the toolbar keeps the title and a toggle.
  expect(app.shows("text:Mailbox")).toBe(false);
  expect(app.shows("text:12")).toBe(false);
  expect(app.shows("text:Quick search")).toBe(false);
  expect(app.shows("label:Inbox")).toBe(false);
  expect(app.shows("label:Expand sidebar")).toBe(true);
  expect(app.accessibility("id:native-shell-title")?.name).toBe("Inbox");

  await app.press("label:Expand sidebar");

  expect(app.shows("text:Mailbox")).toBe(true);
  expect(app.shows("text:Quick search")).toBe(true);
  expect(app.shows("label:Inbox")).toBe(true);
});

test("a narrow desktop keeps a drawer and a compact toolbar", async () => {
  const app = await open("./native-shell.fixture.tsx", { width: 700, height: 800, platform: "macos" });

  // Compact toolbar: toggle + title + primary action; the rest is hidden.
  expect(app.shows("id:native-sidebar")).toBe(false);
  expect(app.shows("label:Open menu")).toBe(true);
  expect(app.shows("label:Back")).toBe(false);
  expect(app.shows("label:Refresh")).toBe(false);
  expect(app.shows("text:⌘K")).toBe(false);
  expect(app.shows("label:More toolbar actions")).toBe(true);

  await app.press("label:More toolbar actions");
  expect(app.shows("label:Refresh")).toBe(true);
  expect(app.shows("text:⌘K")).toBe(true);
  await app.press("label:More toolbar actions");

  await app.press("label:Open menu");

  expect(app.shows("id:native-drawer")).toBe(true);
  expect(app.shows("text:Mailbox")).toBe(true);
  // Drawer mode owns the single brand mark: the toolbar never repeats it and
  // the drawer's brand row carries it instead of the mark vanishing.
  expect(app.shows("id:native-toolbar-brand")).toBe(false);
  expect(app.shows("id:native-drawer >> text:Northwind")).toBe(true);
  expect(app.shows("id:native-drawer >> text:Mail")).toBe(true);
  await app.press("id:native-drawer >> label:Archive");
  expect(app.shows("id:native-drawer")).toBe(false);
  expect(app.accessibility("id:native-shell-title")?.name).toBe("Archive");
  expect(app.shows("text:Content of archive")).toBe(true);
});

test("a Windows window moves the first-level nav to a horizontal strip", async () => {
  const app = await open("./native-shell.fixture.tsx", { width: 1280, height: 900, platform: "windows" });

  expect(app.shows("id:native-nav-strip")).toBe(true);
  expect(app.shows("id:native-sidebar")).toBe(false);
  expect(app.shows("label:Open menu")).toBe(false);
  expect(app.accessibility("id:native-nav-strip >> label:Inbox")?.selected).toBe(true);

  await app.press("id:native-nav-strip >> label:Sent");

  expect(app.accessibility("id:native-nav-strip >> label:Sent")?.selected).toBe(true);
  expect(app.accessibility("id:native-shell-title")?.name).toBe("Sent");
  expect(app.shows("text:Content of sent")).toBe(true);
});

test("moves the first-level nav to a phone bottom bar with a More sheet", async () => {
  const app = await open("./native-shell.fixture.tsx", { width: 420, height: 850 });
  // Four tabs plus More; items past the fourth are only in the sheet.
  expect(app.shows("id:native-mobile-nav")).toBe(true);
  expect(app.shows("label:Inbox")).toBe(true);
  expect(app.shows("label:Junk")).toBe(true);
  expect(app.shows("label:Archive")).toBe(false);
  expect(app.shows("label:More")).toBe(true);
  expect(app.accessibility("label:More")?.selected).toBe(false);
  expect(app.shows("label:Refresh")).toBe(false);
  expect(app.shows("text:⌘K")).toBe(false);
  expect(app.accessibility("id:native-shell-title")?.name).toBe("Inbox");

  await app.press("label:More");

  expect(app.shows("text:All pages")).toBe(true);
  expect(app.shows("text:Northwind 2.0")).toBe(true);
  expect(app.shows("text:Mailbox")).toBe(true);
  expect(app.shows("text:Other")).toBe(true);
  expect(app.shows("label:Archive")).toBe(true);

  await app.press("label:Archive");

  expect(app.shows("text:All pages")).toBe(false);
  expect(app.accessibility("id:native-shell-title")?.name).toBe("Archive");
  expect(app.accessibility("label:More")?.selected).toBe(true);
  expect(app.shows("text:Content of archive")).toBe(true);
});

test("landscape side safe areas keep the sidebar and content off the notch", async () => {
  const app = await open("./native-shell.fixture.tsx", {
    width: 844,
    height: 390,
    platform: "ios",
    safeArea: { top: 0, left: 47, right: 47, bottom: 21 },
  });
  // The full sidebar is 192 pt; the left inset widens it instead of hiding it.
  expect(app.layout("id:native-content")?.x).toBe(192 + 47);
  expect(app.layout("id:native-content-text")?.x).toBeGreaterThanOrEqual(192 + 47 + 24);
  expect(app.layout("id:native-shell-title")?.x).toBeGreaterThanOrEqual(192 + 47 + 10);
});
