import { expect, open, test } from "nsh/test";

function alphaOf(color: string | null | undefined): number {
  if (!color) return Number.NaN;
  const hex8 = /^#([0-9a-f]{6})([0-9a-f]{2})$/i.exec(color);
  if (hex8) return parseInt(hex8[2], 16) / 255;
  if (/^#[0-9a-f]{6}$/i.test(color)) return 1;
  const rgba = /^rgba?\([^)]*,\s*([0-9.]+)\)$/i.exec(color);
  return rgba ? Number(rgba[1]) : Number.NaN;
}

// The native shell is a public component with its own contract: grouped nav
// with counts, one selected row, a collapsing sidebar, and a phone bottom bar
// whose More sheet holds the full long list. The fixture imports only nsh and
// `src/sg`, never the demo registry.

type TreeNode = { testID?: string | null; frame: { x: number; y: number; width: number; height: number }; children?: TreeNode[] };

function findNode(nodes: TreeNode[], id: string): TreeNode | null {
  for (const node of nodes) {
    if (node.testID === id) return node;
    const hit = node.children ? findNode(node.children, id) : null;
    if (hit) return hit;
  }
  return null;
}

test("groups the sidebar, shows counts and follows navigation", async () => {
  const app = await open("./native-shell.fixture.tsx", { width: 1280, height: 900 });

  // The header defaults to the active item; the sidebar groups both sections.
  // The brand lives in the main toolbar row on every mode — expanded included
  // (feat-sg-native-topbar-brand): the glyph tile ("N") and the brand block
  // render in `native-toolbar-brand`, and the brand leaves the sidebar body
  // and its TitleBar pane (which keeps only the collapse toggle + slot).
  expect(app.accessibility("id:native-shell-title")?.name).toBe("Inbox");
  expect(app.layout("id:native-toolbar-brand")).not.toBeNull();
  expect(app.shows("id:native-sidebar-brand")).toBe(false);
  expect(app.shows("text:N")).toBe(true);
  expect(app.shows("id:native-toolbar-brand >> text:Northwind")).toBe(true);
  expect(app.shows("id:native-toolbar-brand >> text:Mail")).toBe(true);
  expect(app.shows("id:native-sidebar >> text:Northwind")).toBe(false);
  expect(app.shows("id:native-sidebar-header >> id:native-brand-mark")).toBe(false);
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

test("the sidebar keeps its own fill only where no system material exists: web", async () => {
  // The component style branch: web paints `sidebarFill()`, macOS lets the
  // system material through with no app background. Windows keeps the same
  // left sidebar and system material (no app fill on native glass).
  const web = await open("./native-shell.fixture.tsx", { width: 1280, height: 900, platform: "web" });
  const webSidebar = web.viewStyle("id:native-sidebar");
  expect(webSidebar).not.toBeNull();
  expect(webSidebar?.backgroundColor).toBeDefined();
  const webRoot = web.viewStyle("id:native-shell");
  expect(webRoot?.backgroundColor).toBeDefined();
});

test("the sidebar keeps its own fill only where no system material exists: macOS", async () => {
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
});

test("the sidebar keeps its own fill only where no system material exists: windows", async () => {
  // Windows keeps the same left sidebar and system material (no app fill on
  // native glass).
  const win = await open("./native-shell.fixture.tsx", { width: 1280, height: 900, platform: "windows" });
  const winSidebar = win.viewStyle("id:native-sidebar");
  expect(winSidebar).not.toBeNull();
  expect(winSidebar?.backgroundColor).toBeUndefined();
});

test("the search-only sidebar overlay header sits over a full-height nav scroll (the brand moved to the top bar)", async () => {
  const app = await open("./native-shell.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  const sidebar = app.layout("id:native-sidebar");
  const scroll = app.layout("id:native-sidebar-nav");
  const header = app.layout("id:native-sidebar-overlay-header");
  const search = app.layout("id:native-sidebar-search");
  const firstRow = app.layout("label:Inbox");
  expect(sidebar).not.toBeNull();
  expect(scroll).not.toBeNull();
  expect(header).not.toBeNull();
  expect(search).not.toBeNull();
  expect(firstRow).not.toBeNull();
  // The nav Scroll starts at the panel top, and the search-only overlay header
  // sits on the same top edge over it (the brand moved to the top bar).
  expect(scroll?.y).toBe(sidebar?.y);
  expect(header?.y).toBe(sidebar?.y);
  expect((search?.y ?? 0)).toBeGreaterThanOrEqual(header?.y ?? 0);
  expect((search?.y ?? 0) + (search?.height ?? 0)).toBeLessThanOrEqual((header?.y ?? 0) + (header?.height ?? 0));
  expect(firstRow?.y).toBeGreaterThanOrEqual((header?.y ?? 0) + (header?.height ?? 0));
  // The overlay header exists in the accessibility tree (paint above the nav
  // via zIndex; DOM order can differ on web).
  expect(app.accessibility("id:native-sidebar-overlay-header")).not.toBeNull();

  // Collapsing removes the whole sidebar, including the overlay header/search.
  await app.press("label:Collapse sidebar");
  expect(app.shows("id:native-sidebar-overlay-header")).toBe(false);
  expect(app.shows("id:native-sidebar-search")).toBe(false);
  expect(app.shows("id:native-sidebar-nav")).toBe(false);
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
  // The bar owns the brand in every mode: the compact drawer toolbar keeps the
  // mark only (no name/subtitle), and the drawer's overlay is search-only.
  expect(app.shows("id:native-toolbar-brand")).toBe(true);
  expect(app.shows("id:native-toolbar-brand >> text:Northwind")).toBe(false);
  expect(app.shows("id:native-drawer >> id:native-toolbar-brand")).toBe(false);
  expect(app.shows("id:native-drawer >> text:Northwind")).toBe(false);
  expect(app.shows("id:native-drawer >> text:Mail")).toBe(false);
  await app.press("id:native-drawer >> label:Archive");
  expect(app.shows("id:native-drawer")).toBe(false);
  expect(app.accessibility("id:native-shell-title")?.name).toBe("Archive");
  expect(app.shows("text:Content of archive")).toBe(true);
});

test("a Windows window keeps the first-level nav in a left sidebar (no top strip)", async () => {
  const app = await open("./native-shell.fixture.tsx", { width: 1280, height: 900, platform: "windows" });

  // The Owner 2026-12-29 rule: first-level nav sits in the left sidebar on
  // Windows too; no horizontal top strip anywhere.
  expect(app.shows("id:native-sidebar")).toBe(true);
  expect(app.shows("id:native-nav-strip")).toBe(false);
  expect(app.layout("id:native-sidebar")?.x).toBe(0);
  expect(app.layout("id:native-sidebar")?.width).toBe(192);
  expect(app.layout("id:native-toolbar")?.x).toBe(192);
  expect(app.layout("id:native-toolbar")?.width).toBe(1088);
  expect(app.accessibility("id:native-sidebar >> label:Inbox")?.selected).toBe(true);
  expect(app.accessibility("id:native-sidebar >> label:Sent")?.selected).toBe(false);

  await app.press("id:native-sidebar >> label:Sent");

  expect(app.accessibility("id:native-sidebar >> label:Sent")?.selected).toBe(true);
  expect(app.accessibility("id:native-sidebar >> label:Inbox")?.selected).toBe(false);
  expect(app.accessibility("id:native-shell-title")?.name).toBe("Sent");
  expect(app.shows("text:Content of sent")).toBe(true);

  // Collapsing removes the left rail and moves the toggle into the toolbar.
  await app.press("label:Collapse sidebar");
  expect(app.shows("id:native-sidebar")).toBe(false);
  expect(app.shows("label:Expand sidebar")).toBe(true);
  expect(app.layout("id:native-toolbar")?.width).toBe(1280);
  await app.press("label:Expand sidebar");
  expect(app.shows("id:native-sidebar")).toBe(true);
  expect(app.accessibility("id:native-sidebar >> label:Sent")?.selected).toBe(true);
  expect(app.shows("label:Collapse sidebar")).toBe(true);
});

test("a narrow Windows window keeps the drawer mode", async () => {
  const app = await open("./native-shell.fixture.tsx", { width: 700, height: 800, platform: "windows" });
  expect(app.shows("id:native-sidebar")).toBe(false);
  expect(app.shows("id:native-nav-strip")).toBe(false);
  expect(app.shows("label:Open menu")).toBe(true);

  await app.press("label:Open menu");
  expect(app.shows("id:native-drawer")).toBe(true);
  expect(app.shows("id:native-drawer >> label:Sent")).toBe(true);
  await app.press("id:native-drawer >> label:Sent");
  expect(app.shows("id:native-drawer")).toBe(false);
  expect(app.accessibility("id:native-shell-title")?.name).toBe("Sent");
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

test("contentMode fill drops the outer scroll and fills the content height", async () => {
  const app = await open("./native-shell-workspace.fixture.tsx", { width: 1280, height: 900, platform: "macos" });

  // No layout-owned scroll; the consumer's three columns fill the column.
  expect(app.shows("id:native-shell-scroll")).toBe(false);
  expect(app.shows("id:native-shell-fill")).toBe(true);
  expect(app.shows("id:workspace-columns")).toBe(true);

  const content = findNode(app.layoutTree() as TreeNode[], "native-content");
  const fill = findNode(app.layoutTree() as TreeNode[], "native-shell-fill");
  const status = findNode(app.layoutTree() as TreeNode[], "native-status-bar");
  const columns = findNode(app.layoutTree() as TreeNode[], "workspace-columns");
  expect(content).not.toBeNull();
  expect(fill).not.toBeNull();
  expect(status).not.toBeNull();
  expect(columns).not.toBeNull();
  // The status bar still reserves its own row below the filling page.
  expect(Math.abs((fill?.frame.height ?? 0) + (status?.frame.height ?? 0) - (content?.frame.height ?? 0))).toBeLessThan(1);
  // The page, the stack and the consumer's column row all fill that height.
  expect(Math.abs((columns?.frame.height ?? 0) - (fill?.frame.height ?? 0))).toBeLessThan(1);
  expect(Math.abs((columns?.frame.width ?? 0) - (fill?.frame.width ?? 0))).toBeLessThan(1);
  expect(Math.abs((columns?.frame.y ?? 0) - (fill?.frame.y ?? 0))).toBeLessThan(1);

  // Each column is its own scroll view inside the row.
  const list = findNode(app.layoutTree() as TreeNode[], "workspace-column-list");
  const main = findNode(app.layoutTree() as TreeNode[], "workspace-column-main");
  const detail = findNode(app.layoutTree() as TreeNode[], "workspace-column-detail");
  expect(list).not.toBeNull();
  expect(main).not.toBeNull();
  expect(detail).not.toBeNull();
  expect((list?.frame.width ?? 0) > 0).toBe(true);
});

test("the scroll-mode layout is unchanged: the shell owns the Scroll", async () => {
  // The scroll-mode layout is unchanged: the shell owns the Scroll.
  const scroll = await open("./native-shell.fixture.tsx", { width: 1280, height: 900 });
  expect(scroll.shows("id:native-shell-scroll")).toBe(true);
  expect(scroll.shows("id:native-shell-fill")).toBe(false);
});

test("fill mode keeps page transitions and statusLeft placement", async () => {
  const app = await open("./native-shell-workspace.fixture.tsx", { width: 1280, height: 900, platform: "macos" });

  // A primary navigation still runs through PageStack/renderPage...
  await app.press("id:native-sidebar >> label:Settings");
  expect(app.accessibility("id:native-shell-title")?.name).toBe("Settings");
  expect(app.shows("text:List settings")).toBe(true);
  // ...and the entering page fills exactly as the first one did.
  const fill = findNode(app.layoutTree() as TreeNode[], "native-shell-fill");
  const columns = findNode(app.layoutTree() as TreeNode[], "workspace-columns");
  expect(Math.abs((columns?.frame.height ?? 0) - (fill?.frame.height ?? 0))).toBeLessThan(1);
});

test("secondaryNav renders a selected, scrollable column and navigates", async () => {
  const app = await open("./native-shell-workspace.fixture.tsx", { width: 1280, height: 900, platform: "macos" });

  expect(app.shows("id:native-secondary-nav")).toBe(true);
  expect(app.shows("id:native-secondary-nav-scroll")).toBe(true);
  expect(app.accessibility("id:native-secondary-nav")?.role).toBe("navigation");
  expect(app.accessibility("id:native-secondary-nav >> label:General")?.selected).toBe(true);
  expect(app.accessibility("id:native-secondary-nav >> label:Appearance")?.selected).toBe(false);
  expect(app.shows("text:Chat general")).toBe(true);

  await app.press("id:native-secondary-nav >> label:Appearance");

  expect(app.accessibility("id:native-secondary-nav >> label:Appearance")?.selected).toBe(true);
  expect(app.accessibility("id:native-secondary-nav >> label:General")?.selected).toBe(false);
  expect(app.shows("text:Chat appearance")).toBe(true);

  // A disabled row is inert.
  expect(app.accessibility("id:native-secondary-nav >> label:Advanced")?.disabled).toBe(true);
  expect(app.enabled("id:native-secondary-nav >> label:Advanced")).toBe(false);
});

test("the secondary column survives a collapsed rail", async () => {
  const app = await open("./native-shell-workspace.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  await app.press("label:Collapse sidebar");
  expect(app.shows("id:native-sidebar")).toBe(false);
  expect(app.shows("id:native-secondary-nav")).toBe(true);
  expect(app.shows("id:native-secondary-nav >> label:General")).toBe(true);
});

test("the secondary column survives on Windows (left sidebar)", async () => {
  // Windows keeps the left sidebar and still shows the column.
  const windows = await open("./native-shell-workspace.fixture.tsx", { width: 1280, height: 900, platform: "windows" });
  expect(windows.shows("id:native-sidebar")).toBe(true);
  expect(windows.shows("id:native-nav-strip")).toBe(false);
  expect(windows.shows("id:native-secondary-nav")).toBe(true);
  await windows.press("label:Collapse sidebar");
  expect(windows.shows("id:native-sidebar")).toBe(false);
  expect(windows.shows("id:native-secondary-nav")).toBe(true);
});

test("the secondary column hides on phones and keeps the bottom bar", async () => {
  // The phone layout drops the column and keeps the bottom bar.
  const phone = await open("./native-shell-workspace.fixture.tsx", { width: 420, height: 850 });
  expect(phone.shows("id:native-secondary-nav")).toBe(false);
  expect(phone.shows("id:native-mobile-nav")).toBe(true);
  const columns = findNode(phone.layoutTree() as TreeNode[], "workspace-columns");
  const nav = findNode(phone.layoutTree() as TreeNode[], "native-mobile-nav");
  expect(columns).not.toBeNull();
  expect(nav).not.toBeNull();
  // The filling content stops above the phone nav, not under it.
  expect((columns?.frame.y ?? 0) + (columns?.frame.height ?? 0) <= (nav?.frame.y ?? 0) + 1).toBe(true);
});

test("the built-in appearance toggle reports light and dark and still switches", async () => {
  const app = await open("./native-shell-workspace.fixture.tsx", { width: 1280, height: 900, platform: "macos" });

  expect(app.shows("text:Appearance: dark")).toBe(true);
  expect(app.shows("label:Switch to light appearance")).toBe(true);

  await app.press("label:Switch to light appearance");

  expect(app.shows("text:Appearance: light")).toBe(true);
  expect(app.shows("label:Switch to dark appearance")).toBe(true);

  await app.press("label:Switch to dark appearance");

  expect(app.shows("text:Appearance: dark")).toBe(true);
  expect(app.shows("label:Switch to light appearance")).toBe(true);
});

test("the status bar keeps its 30 pt slim row on macOS with no bottom safe area", async () => {
  // macOS baseline: no bottom inset, so the row is exactly the measured 30 pt
  // slim bar (padding 6 + row 7 + border 1 + padding 6 + text 10 → 30).
  const mac = await open("./native-shell-workspace.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  const macStatus = findNode(mac.layoutTree() as TreeNode[], "native-status-bar");
  expect(macStatus).not.toBeNull();
  expect(macStatus?.frame.height).toBe(30);
});

test("the status bar owns the bottom safe-area inset instead of the filling content", async () => {
  // Measured: the 30 pt slim row on macOS vs 51 pt on iOS with a 21 pt bottom
  // safe area — the status bar owns the inset, not the filling content.
  const ios = await open("./native-shell-workspace.fixture.tsx", {
    width: 1280,
    height: 900,
    platform: "ios",
    safeArea: { top: 0, left: 0, right: 0, bottom: 21 },
  });
  const insetStatus = findNode(ios.layoutTree() as TreeNode[], "native-status-bar");
  const fill = findNode(ios.layoutTree() as TreeNode[], "native-shell-fill");
  const content = findNode(ios.layoutTree() as TreeNode[], "native-content");
  expect(insetStatus).not.toBeNull();
  expect(fill).not.toBeNull();
  expect(content).not.toBeNull();
  expect(insetStatus?.frame.height).toBe(30 + 21);
  expect(Math.abs((fill?.frame.height ?? 0) + (insetStatus?.frame.height ?? 0) - (content?.frame.height ?? 0))).toBeLessThan(1);
});

test("floatingCanvas draws one chrome layer, one card and keeps navigation", async () => {
  const app = await open("./native-shell-floating.fixture.tsx", { width: 1280, height: 900, platform: "macos" });

  expect(app.shows("id:native-chrome")).toBe(true);
  expect(app.shows("id:native-canvas")).toBe(true);
  expect(app.shows("id:native-content")).toBe(true);
  expect(app.shows("text:Page of inbox")).toBe(true);
  // The floating canvas passes its card fill as the page ground (ground=1);
  // the classic shell passes contentFillFor() as its column ground (ground=1)
  // on the renderPage path too.
  expect(app.texts("id:ground-readout").join("")).toBe("ground=1");
  // The status bar lives inside the card, not in a separate opaque container.
  expect(app.shows("id:native-status-bar")).toBe(true);
  expect(app.shows("text:Ready")).toBe(true);
  // The full-window chrome owns the material: the inner toolbar paints no fill.
  expect(app.viewStyle("id:native-toolbar")?.backgroundColor).toBeUndefined();

  const card = app.viewStyle("id:native-canvas");
  expect(card).not.toBeNull();
  expect(card?.cornerRadii).toEqual([18, 18, 18, 18]);
  // Desktop inset 12 after the 192 pt sidebar.
  expect(app.layout("id:native-canvas")?.x).toBe(204);

  await app.press("id:native-sidebar >> label:Sent");
  expect(app.accessibility("id:native-shell-title")?.name).toBe("Sent");
  expect(app.shows("text:Page of sent")).toBe(true);
});

test("the classic layout is unchanged: no chrome/card", async () => {
  // The classic layout is unchanged: no chrome/card.
  const classic = await open("./native-shell.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  expect(classic.shows("id:native-chrome")).toBe(false);
  expect(classic.shows("id:native-canvas")).toBe(false);
  expect(classic.shows("id:native-content")).toBe(true);
  expect(classic.texts("id:ground-readout").join("")).toBe("ground=1");
  expect(classic.viewStyle("id:native-toolbar")?.backgroundColor).toBeDefined();
});

test("native floating panels mount on a wide desktop", async () => {
  const wide = await open("./native-shell-floating.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  expect(wide.shows("id:native-panel-bottom")).toBe(true);
  expect(wide.shows("id:native-panel-right")).toBe(true);
  expect(wide.shows("text:Bottom timeline")).toBe(true);
  expect(wide.shows("text:Right inspector")).toBe(true);
});

test("native floating panels unmount below the collapse threshold", async () => {
  const narrow = await open("./native-shell-floating.fixture.tsx", { width: 1000, height: 800, platform: "macos" });
  expect(narrow.shows("id:native-panel-bottom")).toBe(false);
  expect(narrow.shows("id:native-panel-right")).toBe(false);
  expect(narrow.shows("id:native-canvas")).toBe(true);
});

test("native floating panels stay out on a non-desktop host", async () => {
  // Non-desktop hosts never mount them.
  const ios = await open("./native-shell-floating.fixture.tsx", { width: 1280, height: 900, platform: "ios" });
  expect(ios.shows("id:native-panel-bottom")).toBe(false);
  expect(ios.shows("id:native-panel-right")).toBe(false);
});

test("the native floating card uses the 8 pt phone inset and floats the bottom nav", async () => {
  const phone = await open("./native-shell-floating.fixture.tsx", { width: 420, height: 850 });

  expect(phone.shows("id:native-canvas")).toBe(true);
  expect(phone.layout("id:native-canvas")?.x).toBe(8);
  expect(phone.layout("id:native-canvas")?.width).toBe(404);
  expect(phone.shows("id:native-mobile-nav")).toBe(true);
  expect(phone.shows("id:native-panel-bottom")).toBe(false);
  expect(phone.shows("id:native-panel-right")).toBe(false);
});

test("nativeGlass={false} paints the native floating chrome opaquely", async () => {
  const fallback = await open("./native-shell-floating-fallback.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  const chrome = fallback.viewStyle("id:native-chrome");
  expect(chrome).not.toBeNull();
  expect(chrome?.backgroundColor).toBeDefined();
  const card = fallback.viewStyle("id:native-canvas");
  expect(card?.cornerRadii).toEqual([18, 18, 18, 18]);
  const sidebar = fallback.viewStyle("id:native-sidebar");
  expect(sidebar?.backgroundColor).toBeUndefined();
});

test("windowBackdrop='window' lets Windows Mica show through the chrome wash", async () => {
  // Windows 11 Mica is the window's own system backdrop; the floating chrome
  // paints the token wash (`floatingWindowChrome`) over it instead of mounting
  // a per-view host blur, and the card keeps its opaque readable fill.
  const mica = await open("./native-shell-floating-mica.fixture.tsx", { width: 1280, height: 900, platform: "windows" });
  const chrome = mica.viewStyle("id:native-chrome");
  expect(chrome).not.toBeNull();
  expect(chrome?.backgroundColor).toBeDefined();
  const card = mica.viewStyle("id:native-canvas");
  expect(card?.backgroundColor).toBeDefined();
  expect(card?.cornerRadii).toEqual([18, 18, 18, 18]);
  expect(mica.viewStyle("id:native-toolbar")?.backgroundColor).toBeUndefined();
  expect(mica.shows("id:native-sidebar")).toBe(true);
  expect(mica.shows("id:native-nav-strip")).toBe(false);
  expect(mica.shows("id:mica-page")).toBe(true);
});

test("Windows floating NativeShell without the prop keeps the per-view blur path", async () => {
  // The default remains the per-view blur path: on Windows without the prop
  // the chrome sets no app background (the host blur sits behind it).
  const blur = await open("./native-shell-floating.fixture.tsx", { width: 1280, height: 900, platform: "windows" });
  expect(blur.viewStyle("id:native-chrome")?.backgroundColor).toBeUndefined();
});

test("macOS keeps its existing sidebar material and paints no Windows wash on the floating NativeShell", async () => {
  // macOS keeps its existing sidebar material and paints no Windows wash.
  const mac = await open("./native-shell-floating-mica.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  expect(mac.viewStyle("id:native-chrome")?.backgroundColor).toBeUndefined();
});

test("a fallback host (nativeGlass={false}) is unaffected even on Windows", async () => {
  // A fallback host (`nativeGlass={false}`) is unaffected even on Windows.
  const fallback = await open("./native-shell-floating-fallback.fixture.tsx", { width: 1280, height: 900, platform: "windows" });
  expect(fallback.viewStyle("id:native-chrome")?.backgroundColor).toBeDefined();
});

test("the native floating canvas follows light and dark", async () => {
  const app = await open("./native-shell-floating.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  const darkCard = app.viewStyle("id:native-canvas");

  await app.press("label:Switch to light appearance");
  await app.wait(400);

  const lightCard = app.viewStyle("id:native-canvas");
  expect(lightCard?.backgroundColor).toBeDefined();
  expect(lightCard?.backgroundColor).not.toBe(darkCard?.backgroundColor);
  expect(app.shows("id:native-canvas")).toBe(true);
});

test("the sidebar collapse control reads labels.collapseSidebar", async () => {
  const app = await open("./native-shell-labels.fixture.tsx", { width: 1280, height: 900 });
  expect(app.shows("label:收起侧边栏")).toBe(true);
  expect(app.shows("label:Collapse sidebar")).toBe(false);
});

test("the NativeShell drawer keeps side safe areas clear", async () => {
  const drawer = await open("./native-shell.fixture.tsx", {
    width: 700,
    height: 390,
    platform: "ios",
    safeArea: { top: 0, left: 47, right: 47, bottom: 21 },
  });
  await drawer.press("label:Open menu");
  expect(drawer.layout("id:native-drawer")?.width).toBe(280 + 47);
  expect((drawer.layout("id:native-drawer-sidebar")?.x ?? 0)).toBeGreaterThanOrEqual(47);
});

test("the NativeShell More sheet keeps side safe areas clear and centres its grabber", async () => {
  const phone = await open("./native-shell.fixture.tsx", {
    width: 420,
    height: 390,
    platform: "ios",
    safeArea: { top: 0, left: 47, right: 47, bottom: 21 },
  });
  await phone.press("label:More");
  const panel = phone.layout("id:native-more-panel");
  const heading = phone.layout("id:native-more-panel >> text:All pages");
  expect(panel).not.toBeNull();
  expect(heading).not.toBeNull();
  // The sheet spans the window; its padded content starts past the left notch.
  expect(heading!.x).toBeGreaterThanOrEqual(18 + 47);

  // The grabber is centred in the sheet, not shifted by the side safe-area
  // padding. Read the layout tree: the sheet is still sliding in, so the
  // grabber's frame sits above the window and layout() skips it.
  const tree = phone.layoutTree() as unknown as TreeNode[];
  const grabber = findNode(tree, "native-more-grabber");
  const sheet = findNode(tree, "native-more-panel");
  expect(grabber).not.toBeNull();
  expect(sheet).not.toBeNull();
  const grabberCenter = grabber!.frame.x + grabber!.frame.width / 2;
  const sheetCenter = sheet!.frame.x + sheet!.frame.width / 2;
  expect(Math.abs(grabberCenter - sheetCenter)).toBeLessThanOrEqual(1);
});

test("a frameless Windows window reserves the caption strip and keeps its toolbar clear", async () => {
  const app = await open("./native-shell.fixture.tsx", { width: 1280, height: 900, platform: "windows" });
  const controls = app.layout("id:window-controls");
  expect(controls).toEqual({ x: 1142, y: 0, width: 138, height: 44, hidden: false, clipped: false });
  // The sidebar band owns the left edge; the toolbar pane starts after it and
  // ends at the window's right edge, under the caption reserve.
  expect(app.layout("id:native-sidebar-bar")?.x).toBe(0);
  expect(app.layout("id:native-sidebar-bar")?.width).toBe(192);
  expect(app.layout("id:native-toolbar")?.x).toBe(192);
  expect(app.layout("id:native-toolbar")?.width).toBe(1088);
  expect(app.shows("id:native-nav-strip")).toBe(false);
  // The last toolbar action ends before the caption strip starts.
  const refresh = app.layout("id:native-toolbar >> label:Refresh");
  expect((refresh?.x ?? 0) + (refresh?.width ?? 0)).toBeLessThanOrEqual(controls!.x);
  expect(app.layout("id:window-close")?.x).toBe(1234);
  expect(app.accessibility("id:window-close")?.label).toBe("Close window");

  // Collapsed, the sidebar band unmounts and the single toolbar pane spans the
  // window, still ending before the caption buttons.
  await app.press("label:Collapse sidebar");
  expect(app.shows("id:native-sidebar-bar")).toBe(false);
  expect(app.layout("id:native-toolbar")?.x).toBe(0);
  expect(app.layout("id:native-toolbar")?.width).toBe(1280);
  expect(app.layout("id:window-close")?.x).toBe(1234);
});

test("caption buttons read the localized ShellLabels on Windows", async () => {
  const app = await open("./native-shell-labels.fixture.tsx", { width: 1280, height: 900, platform: "windows" });
  expect(app.accessibility("id:window-minimize")?.label).toBe("最小化窗口");
  expect(app.accessibility("id:window-maximize")?.label).toBe("最大化窗口");
  expect(app.accessibility("id:window-close")?.label).toBe("关闭窗口");
});

test("caption buttons read the localized ShellLabels: macOS draws no caption buttons", async () => {
  // Other platforms keep the existing chrome and draw no caption buttons.
  const mac = await open("./native-shell-labels.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  expect(mac.shows("id:window-controls")).toBe(false);
});

test("the sidebar top band paints the fallback fill only where no system material exists: macOS", async () => {
  // `sidebarBarStyle()` branches, observed through the frame's `viewStyle`.
  // `viewStyle` does not expose `backdropFilter` or host backdrop props, so the
  // native-material branches (no app fill, system material behind) and the iOS
  // blur radius are checked only through what they do not paint; the fallback
  // branch paints `sidebarFill()` (the same value as the sidebar panel below it)
  // plus the sidebar-border hairline.
  const mac = await open("./native-shell.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  const macBar = mac.viewStyle("id:native-sidebar-bar");
  expect(macBar).not.toBeNull();
  expect(macBar?.backgroundColor).toBeUndefined();
  expect(macBar?.boxShadow).toHaveLength(1);
  expect(macBar?.boxShadow?.[0]?.inset).toBe(true);
  expect(macBar?.boxShadow?.[0]?.x).toBe(-1);
  expect(macBar?.boxShadow?.[0]?.y).toBe(0);
  expect(macBar?.boxShadow?.[0]?.blur).toBe(0);
  expect(macBar?.boxShadow?.[0]?.spread).toBe(0);

  // Collapsing removes the band with the sidebar.
  await mac.press("label:Collapse sidebar");
  expect(mac.shows("id:native-sidebar-bar")).toBe(false);
  expect(mac.viewStyle("id:native-sidebar-bar")).toBeNull();
});

test("the sidebar top band paints the fallback fill only where no system material exists: web", async () => {
  const web = await open("./native-shell.fixture.tsx", { width: 1280, height: 900, platform: "web" });
  const webBar = web.viewStyle("id:native-sidebar-bar");
  const webSidebar = web.viewStyle("id:native-sidebar");
  expect(webBar?.backgroundColor).toBeDefined();
  expect(webBar?.backgroundColor).toBe(webSidebar?.backgroundColor);
  // Web grounds the sidebar fill over the opaque background (the fill rides as
  // a backgroundImage layer), so the reported color is the opaque ground.
  expect(alphaOf(webBar?.backgroundColor)).toBe(1);
  expect((webBar?.boxShadow ?? []).some((layer) => layer.inset && layer.x === -1 && layer.y === 0 && layer.blur === 0)).toBe(true);
});

test("the sidebar top band paints the fallback fill only where no system material exists: Linux", async () => {
  const linux = await open("./native-shell.fixture.tsx", { width: 1280, height: 900, platform: "linux" });
  expect(linux.viewStyle("id:native-sidebar-bar")?.backgroundColor).toBeDefined();
  expect(alphaOf(linux.viewStyle("id:native-sidebar-bar")?.backgroundColor)).toBeGreaterThan(0);
});

test("the sidebar top band paints the fallback fill only where no system material exists: nativeGlass=false", async () => {
  // An explicit nativeGlass={false} on a native OS (the GPUI embed case) is the
  // same fallback branch as web/Linux.
  const fallback = await open("./native-shell-fallback.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  const fallbackBar = fallback.viewStyle("id:native-sidebar-bar");
  expect(fallbackBar?.backgroundColor).toBeDefined();
  expect(fallbackBar?.backgroundColor).toBe(fallback.viewStyle("id:native-sidebar")?.backgroundColor);
});

test("the sidebar top band paints the fallback fill only where no system material exists: iOS", async () => {
  // iOS is native glass: no app fill (it pairs backdropMaterial with a positive
  // blur radius, which viewStyle does not expose).
  const ios = await open("./native-shell.fixture.tsx", { width: 1280, height: 900, platform: "ios" });
  expect(ios.viewStyle("id:native-sidebar-bar")?.backgroundColor).toBeUndefined();
});

test("the sidebar top band on floating canvas paints neither a fill nor a hairline (macOS)", async () => {
  // Floating canvas: the full-window chrome owns the material; the band paints
  // neither a fill nor a hairline, on native glass and on the fallback.
  const floatMac = await open("./native-shell-floating.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  expect(floatMac.viewStyle("id:native-sidebar-bar")?.backgroundColor).toBeUndefined();
  expect((floatMac.viewStyle("id:native-sidebar-bar")?.boxShadow ?? []).length).toBe(0);
});

test("the sidebar top band on floating canvas paints neither a fill nor a hairline (fallback)", async () => {
  const floatFallback = await open("./native-shell-floating-fallback.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  expect(floatFallback.viewStyle("id:native-sidebar-bar")?.backgroundColor).toBeUndefined();
  expect((floatFallback.viewStyle("id:native-sidebar-bar")?.boxShadow ?? []).length).toBe(0);
});

test("the sidebar top band paints the fallback fill only where no system material exists: Windows", async () => {
  // Windows keeps the same left sidebar and system material (Mac-style split
  // bar): the sidebar band paints no app fill on native glass.
  const windows = await open("./native-shell.fixture.tsx", { width: 1280, height: 900, platform: "windows" });
  expect(windows.shows("id:native-sidebar")).toBe(true);
  expect(windows.shows("id:native-sidebar-bar")).toBe(true);
  expect(windows.viewStyle("id:native-sidebar-bar")?.backgroundColor).toBeUndefined();
});

test("the sidebar top band on Windows lays the collapse toggle out from the pane padding (no macOS inset, frameless Acrylic)", async () => {
  // feat-sg-native-topbar-brand / issue #214: on Windows the runtime reports
  // titleBar().left 0 (the window controls are the caption buttons on the
  // right), so the sidebar TitleBar pane has no left inset. The shell bakes no
  // macOS room of its own: the toggle sits at the pane's 8 pt padding (and the
  // slot after it), never shifted by a fixed ~77 pt traffic-light reserve.
  const app = await open("./native-shell.fixture.tsx", { width: 1280, height: 900, platform: "windows" });
  const bar = app.layout("id:native-sidebar-bar");
  const header = app.layout("id:native-sidebar-header");
  const toggle = app.layout("id:native-sidebar-header >> label:Collapse sidebar");
  const slot = app.layout("id:native-sidebar-slot");
  expect(bar).not.toBeNull();
  expect(header).not.toBeNull();
  expect(toggle).not.toBeNull();
  expect(slot).not.toBeNull();
  expect(bar!.x).toBe(0);
  expect(header!.x).toBe(bar!.x);
  // Pane left padding 8 (nativePanelPadding(true)); no 77/80 macOS room.
  expect(toggle!.x - bar!.x).toBe(8);
  expect(toggle!.x).toBeLessThanOrEqual(20);
  expect(slot!.x).toBeGreaterThanOrEqual(toggle!.x + toggle!.width);
  // The brand is in the toolbar (and only there; the fixture's brand uses the
  // legacy glyph tile, so assert the brand wrapper + name/subtitle text).
  expect(app.shows("id:native-toolbar-brand >> text:Northwind")).toBe(true);
  expect(app.shows("id:native-sidebar-brand")).toBe(false);
  // The Windows caption strip owns the right edge; toolbar starts after the pane.
  expect(app.layout("id:native-toolbar")?.x).toBe(192);
});

test("the sidebar top band on Windows lays the collapse toggle out from the pane padding (no macOS inset, framed Mica)", async () => {
  const app = await open("./native-shell-mica.fixture.tsx", {
    width: 1280,
    height: 900,
    platform: "windows",
    modules: { "nsh/desktop": { titleBar: { height: 44, left: 0, right: 138 } } } as any,
  });
  const bar = app.layout("id:native-sidebar-bar");
  const toggle = app.layout("id:native-sidebar-header >> label:Collapse sidebar");
  expect(bar).not.toBeNull();
  expect(toggle).not.toBeNull();
  expect(bar!.x).toBe(0);
  expect(toggle!.x - bar!.x).toBe(8);
  expect(toggle!.x).toBeLessThanOrEqual(20);
  // No brand in the sidebar pane; the toolbar brand carries it.
  expect(app.shows("id:native-sidebar-brand")).toBe(false);
  expect(app.shows("id:native-sidebar-header >> id:native-brand-mark")).toBe(false);
  expect(app.shows("id:native-sidebar-header >> text:Northwind")).toBe(false);
  expect(app.shows("id:native-toolbar-brand >> text:Northwind")).toBe(true);
});

test("a stubbed macOS titleBar().left 77 does not shift the shell's own sidebar pane layout (the runtime TitleBar owns the inset)", async () => {
  // On macOS the native nsh/base TitleBar adds titleBar().left (≈77 pt) as
  // automatic left padding when the pane overlaps the traffic lights
  // (title_bar_insets: max(area.left - left, 0)). That inset is the runtime's:
  // the shell adds none itself, so the same pane geometry (toggle at the 8 pt
  // padding) is what the shell lays out on every platform, and a stub left 77
  // must not double-shift it.
  const app = await open("./native-shell.fixture.tsx", {
    width: 1280,
    height: 900,
    platform: "macos",
    modules: { "nsh/desktop": { titleBar: { height: 44, left: 77, right: 0 } } } as any,
  });
  const bar = app.layout("id:native-sidebar-bar");
  const toggle = app.layout("id:native-sidebar-header >> label:Collapse sidebar");
  expect(bar).not.toBeNull();
  expect(toggle).not.toBeNull();
  expect(bar!.x).toBe(0);
  expect(toggle!.x - bar!.x).toBe(8);
  // The brand is in the toolbar now; the 77 pt pane shrinkage no longer
  // applies to it (it stays full: mark + name + subtitle).
  expect(app.shows("id:native-toolbar-brand >> text:Northwind")).toBe(true);
  expect(app.shows("id:native-toolbar-brand >> text:Mail")).toBe(true);
  expect(app.shows("id:native-sidebar-brand")).toBe(false);
});

test("the Mica NativeShell on Windows draws the sidebar band with the 40% wash", async () => {
  // Windows keeps the same left sidebar and system material (Mac-style split
  // bar): the Mica wash sits on the sidebar band too.
  const mica = await open("./native-shell-mica.fixture.tsx", { width: 1280, height: 900, platform: "windows" });
  expect(mica.shows("id:native-sidebar-bar")).toBe(true);
  expect(alphaOf(mica.viewStyle("id:native-sidebar-bar")?.backgroundColor)).toBeGreaterThan(0.3);
  expect(alphaOf(mica.viewStyle("id:native-sidebar-bar")?.backgroundColor)).toBeLessThan(0.5);
});

test("macOS ignores the Windows-only Mica prop: the band keeps native glass alone", async () => {
  // macOS ignores the Windows-only Mica prop: the band keeps native glass alone.
  const micaMac = await open("./native-shell-mica.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  expect(micaMac.viewStyle("id:native-sidebar-bar")?.backgroundColor).toBeUndefined();
  expect((micaMac.viewStyle("id:native-sidebar-bar")?.boxShadow ?? []).some((layer) => layer.inset && layer.x === -1)).toBe(true);
});

// NativeShell's drawer: the outer wrapper (`id:native-drawer`) carries the
// fallback fill only when `nativeGlass` is false, and the inner panel
// (`id:native-drawer-sidebar`) follows the sidebar material rules. The
// backdrop filter and the macOS `withinWindow` / Windows blur host props are
// not exposed by viewStyle; only fills and shadows are asserted.

test("the native drawer wrapper paints the fallback fill only without native glass: macOS", async () => {
  const mac = await open("./native-shell.fixture.tsx", { width: 700, height: 800, platform: "macos" });
  await mac.press("label:Open menu");
  const macOuter = mac.viewStyle("id:native-drawer");
  expect(macOuter).not.toBeNull();
  expect(macOuter?.backgroundColor).toBeUndefined();
  expect(macOuter?.boxShadow).toHaveLength(2);
  expect((macOuter?.boxShadow ?? []).some((layer) => layer.inset && layer.x === -1 && layer.y === 0 && layer.blur === 0)).toBe(true);
  expect((macOuter?.boxShadow ?? []).some((layer) => !layer.inset && layer.x === 8 && layer.blur === 30 && layer.spread === -16)).toBe(true);
  expect(mac.viewStyle("id:native-drawer-sidebar")?.backgroundColor).toBeUndefined();
  expect((mac.viewStyle("id:native-drawer-sidebar")?.boxShadow ?? []).some((layer) => layer.inset && layer.x === -1)).toBe(true);
});

test("the native drawer wrapper paints the fallback fill only without native glass: web", async () => {
  // A non-native drawer floats over the page: one opaque readable surface on
  // the inner panel, and the wrapper paints the same opaque fill so the
  // safe-area strips (paddingLeft/paddingBottom) are not raw page content.
  const web = await open("./native-shell.fixture.tsx", { width: 700, height: 800, platform: "web" });
  await web.press("label:Open menu");
  const webOuter = web.viewStyle("id:native-drawer");
  const webInner = web.viewStyle("id:native-drawer-sidebar");
  expect(webOuter?.backgroundColor).toBeDefined();
  expect(alphaOf(webOuter?.backgroundColor)).toBe(1);
  expect(webInner?.backgroundColor).toBeDefined();
  expect(alphaOf(webInner?.backgroundColor)).toBe(1);
});

test("the native drawer wrapper paints the fallback fill only without native glass: web notch", async () => {
  // Web with a landscape notch: the wrapper's left/bottom safe-area strips
  // carry the same opaque fill as the inner panel (not page content).
  const notch = await open("./native-shell.fixture.tsx", {
    width: 700,
    height: 390,
    platform: "web",
    safeArea: { top: 0, left: 47, right: 47, bottom: 21 },
  });
  await notch.press("label:Open menu");
  const notchOuter = notch.viewStyle("id:native-drawer");
  const notchInner = notch.viewStyle("id:native-drawer-sidebar");
  expect(notchOuter?.backgroundColor).toBeDefined();
  expect(alphaOf(notchOuter?.backgroundColor)).toBe(1);
  expect(alphaOf(notchInner?.backgroundColor)).toBe(1);
  expect(notchOuter?.backgroundColor).toBe(notchInner?.backgroundColor);
});

test("the native drawer wrapper paints the fallback fill only without native glass: Android notch", async () => {
  // Android with a landscape notch: the wrapper's left/bottom safe-area strips
  // carry the same opaque fill as the inner panel (not page content).
  const notch = await open("./native-shell.fixture.tsx", {
    width: 700,
    height: 390,
    platform: "android",
    safeArea: { top: 0, left: 47, right: 47, bottom: 21 },
  });
  await notch.press("label:Open menu");
  const notchOuter = notch.viewStyle("id:native-drawer");
  const notchInner = notch.viewStyle("id:native-drawer-sidebar");
  expect(notchOuter?.backgroundColor).toBeDefined();
  expect(alphaOf(notchOuter?.backgroundColor)).toBe(1);
  expect(alphaOf(notchInner?.backgroundColor)).toBe(1);
  expect(notchOuter?.backgroundColor).toBe(notchInner?.backgroundColor);
});

test("the native drawer wrapper paints the fallback fill only without native glass: nativeGlass=false", async () => {
  // explicit nativeGlass={false} on macOS: the same opaque fill on wrapper and panel.
  const fallback = await open("./native-shell-fallback.fixture.tsx", { width: 700, height: 800, platform: "macos" });
  await fallback.press("label:Open menu");
  expect(fallback.viewStyle("id:native-drawer")?.backgroundColor).toBeDefined();
  expect(alphaOf(fallback.viewStyle("id:native-drawer")?.backgroundColor)).toBe(1);
  expect(fallback.viewStyle("id:native-drawer-sidebar")?.backgroundColor).toBeDefined();
  expect(alphaOf(fallback.viewStyle("id:native-drawer-sidebar")?.backgroundColor)).toBe(1);
});

test("the native drawer wrapper paints the fallback fill only without native glass: Android overflow", async () => {
  // Android (nativeGlass=false) with an overflowing nav: the drawer stays an
  // opaque fill and mounts no edge ramps or ramp base.
  const android = await open("./native-shell-sidebar-blur.fixture.tsx", { width: 700, height: 800, platform: "android" });
  await android.press("label:Long nav");
  await android.press("label:Open menu");
  const androidInner = android.viewStyle("id:native-drawer-sidebar");
  expect(androidInner?.backgroundColor).toBeDefined();
  expect(alphaOf(androidInner?.backgroundColor)).toBe(1);
  expect(android.shows("id:native-sidebar-blur-top")).toBe(false);
  expect(android.shows("id:native-sidebar-blur-bottom")).toBe(false);
  expect(android.shows("id:native-sidebar-blur-base-top")).toBe(false);
  expect(android.shows("id:native-sidebar-blur-base-bottom")).toBe(false);
});

test("the native drawer wrapper paints the fallback fill only without native glass: iOS", async () => {
  // The iOS drawer keeps the material only (no app fill; blur not observable).
  const ios = await open("./native-shell.fixture.tsx", { width: 700, height: 800, platform: "ios" });
  await ios.press("label:Open menu");
  expect(ios.viewStyle("id:native-drawer")?.backgroundColor).toBeUndefined();
  expect(ios.viewStyle("id:native-drawer-sidebar")?.backgroundColor).toBeUndefined();
});

test("the native drawer wrapper paints the fallback fill only without native glass: floating macOS", async () => {
  // Floating canvas: the outer wrapper is clear on native glass and paints the
  // fallback fill when nativeGlass={false}; the inner panel follows it.
  const floatMac = await open("./native-shell-floating.fixture.tsx", { width: 700, height: 800, platform: "macos" });
  await floatMac.press("label:Open menu");
  expect(floatMac.viewStyle("id:native-drawer")?.backgroundColor).toBeUndefined();
  expect(floatMac.viewStyle("id:native-drawer-sidebar")?.backgroundColor).toBeUndefined();
});

test("the native drawer wrapper paints the fallback fill only without native glass: floating fallback", async () => {
  const floatFallback = await open("./native-shell-floating-fallback.fixture.tsx", { width: 700, height: 800, platform: "macos" });
  await floatFallback.press("label:Open menu");
  expect(floatFallback.viewStyle("id:native-drawer")?.backgroundColor).toBeDefined();
  expect(alphaOf(floatFallback.viewStyle("id:native-drawer")?.backgroundColor)).toBe(1);
  expect(floatFallback.viewStyle("id:native-drawer-sidebar")?.backgroundColor).toBeDefined();
  expect(alphaOf(floatFallback.viewStyle("id:native-drawer-sidebar")?.backgroundColor)).toBe(1);
});

test("Windows narrow windows use the same drawer mode and its Mica opaque fill", async () => {
  const windows = await open("./native-shell-mica.fixture.tsx", { width: 700, height: 800, platform: "windows" });
  expect(windows.shows("id:native-nav-strip")).toBe(false);
  expect(windows.shows("label:Open menu")).toBe(true);
  expect(windows.shows("id:native-drawer")).toBe(false);
  await windows.press("label:Open menu");
  expect(windows.shows("id:native-drawer")).toBe(true);
  expect(alphaOf(windows.viewStyle("id:native-drawer-sidebar")?.backgroundColor)).toBeGreaterThan(0.95);
});

test("reduced motion places a shell route at once without an outgoing clone", async () => {
  // PageStack's reduced-motion branch in a public layout: launch with
  // `reducedMotion: true` (nsh 0.11.0 exposes reduced motion only at open();
  // see the App API types — no runtime setter exists). A route change settles
  // the new page in the same update with no outgoing clone and no entering look.
  const app = await open("./native-shell-mica.fixture.tsx", { width: 1280, height: 900, platform: "macos", reducedMotion: true });
  expect(app.shows("text:Page of inbox")).toBe(true);
  await app.press("id:native-sidebar >> label:Sent");
  expect(app.accessibility("id:native-shell-title")?.name).toBe("Sent");
  expect(app.shows("text:Page of sent")).toBe(true);
  expect(app.shows("text:Page of inbox")).toBe(false);
  expect(app.shows("id:sg-page-outgoing")).toBe(false);
  expect(app.viewStyle("id:sg-page")?.opacity).toBe(1);
});

test("windowBackdrop='window' washes the classic NativeShell sidebar, sidebar band and toolbar", async () => {
  // Over the window's own Mica material the sidebar, its band and the toolbar
  // band wear the 40% wash with no per-view host blur; the content column
  // keeps its opaque readable fill. The wash and the bottom hairline live on
  // the TitleBar frame (`native-toolbar-bar`) so both span the
  // caption-button reserve too, while the inner toolbar paints neither.
  const mica = await open("./native-shell-mica.fixture.tsx", { width: 1280, height: 900, platform: "windows" });
  expect(mica.shows("id:native-sidebar")).toBe(true);
  expect(mica.shows("id:native-sidebar-bar")).toBe(true);
  const frame = mica.viewStyle("id:native-toolbar-bar");
  expect(alphaOf(frame?.backgroundColor)).toBeGreaterThan(0.3);
  expect(alphaOf(frame?.backgroundColor)).toBeLessThan(0.5);
  expect((frame?.boxShadow ?? []).some((layer) => layer.inset && layer.y === -1 && layer.blur === 0 && layer.spread === 0)).toBe(true);
  expect(mica.viewStyle("id:native-toolbar")?.backgroundColor).toBeUndefined();
  expect((mica.viewStyle("id:native-toolbar")?.boxShadow ?? []).length).toBe(0);
  expect(alphaOf(mica.viewStyle("id:native-sidebar")?.backgroundColor)).toBeGreaterThan(0.3);
  expect(alphaOf(mica.viewStyle("id:native-sidebar")?.backgroundColor)).toBeLessThan(0.5);
  expect(alphaOf(mica.viewStyle("id:native-sidebar-bar")?.backgroundColor)).toBeGreaterThan(0.3);
  expect(alphaOf(mica.viewStyle("id:native-sidebar-bar")?.backgroundColor)).toBeLessThan(0.5);
  expect(mica.shows("id:native-nav-strip")).toBe(false);
  expect(alphaOf(mica.viewStyle("id:native-content")?.backgroundColor)).toBeGreaterThan(0.95);
  expect(mica.shows("text:Page of inbox")).toBe(true);
});

test("the Mica NativeShell toolbar frame keeps the wash on a framed hidden-title-bar window", async () => {
  // Framed hidden-title-bar Mica window: the runtime's native captions report
  // titleBar().right 138, so the shell draws no app caption buttons; the bar
  // frame still carries the wash and the bottom hairline across the reserve.
  const framed = await open("./native-shell-mica.fixture.tsx", {
    width: 1280,
    height: 900,
    platform: "windows",
    modules: { "nsh/desktop": { titleBar: { height: 44, left: 0, right: 138 } } } as any,
  });
  expect(framed.shows("id:window-controls")).toBe(false);
  const framedFrame = framed.viewStyle("id:native-toolbar-bar");
  expect(alphaOf(framedFrame?.backgroundColor)).toBeGreaterThan(0.3);
  expect(alphaOf(framedFrame?.backgroundColor)).toBeLessThan(0.5);
  expect((framedFrame?.boxShadow ?? []).some((layer) => layer.inset && layer.y === -1 && layer.blur === 0 && layer.spread === 0)).toBe(true);
});

test("the classic NativeShell on Windows without the prop keeps the per-view blur fills", async () => {
  // The default stays the per-view blur path: on Windows without the prop the
  // sidebar, sidebar band and toolbar band keep their own fills, and the left
  // sidebar is mounted (no top strip).
  const blur = await open("./native-shell.fixture.tsx", { width: 1280, height: 900, platform: "windows" });
  expect(alphaOf(blur.viewStyle("id:native-toolbar")?.backgroundColor)).toBeGreaterThan(0.7);
  expect(alphaOf(blur.viewStyle("id:native-toolbar-bar")?.backgroundColor)).toBeGreaterThan(0.7);
});

test("macOS ignores the Windows-only Mica prop on the classic NativeShell toolbar", async () => {
  // macOS ignores the Windows-only prop: the toolbar paints no Windows wash.
  const mac = await open("./native-shell-mica.fixture.tsx", { width: 1280, height: 900, platform: "macos" });
  expect(alphaOf(mac.viewStyle("id:native-toolbar")?.backgroundColor)).toBeGreaterThan(0.7);
  expect(alphaOf(mac.viewStyle("id:native-toolbar-bar")?.backgroundColor)).toBeGreaterThan(0.7);
  expect(mac.viewStyle("id:native-sidebar")?.backgroundColor).toBeUndefined();
});
