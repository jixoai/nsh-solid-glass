// The shell header brand: one header block per shell owns the brand (never the
// sidebar body), `brandMode` selects none / logo / full, and the page title is
// centered in the middle region on wide desktops. The fixture is the same
// three shells with `NSH_SG_BRAND_SHELL` / `NSH_SG_BRAND_MODE` /
// `NSH_SG_BRAND_COLLAPSED` switches; every test opens its own app (nsh#9240).

import { expect, open, test } from "nsh/test";

type App = Awaited<ReturnType<typeof open>>;
type Frame = { x: number; y: number; width: number; height: number };

const FIXTURE = "./shell-brand.fixture.tsx";
const WIDE = { width: 1280, height: 900, platform: "macos" as const };
const NARROW = { width: 700, height: 800, platform: "macos" as const };
const PHONE = { width: 420, height: 850 };

const modulesFor = (shell: "app" | "native" | "unified", mode?: "none" | "logo" | "full", collapsed = false, opts: { slot?: boolean; wideSlot?: boolean; left?: number; right?: number; long?: boolean; slots?: boolean } = {}) =>
  ({
    process: {
      default: {
        env: {
          ...(shell === "app" ? {} : { NSH_SG_BRAND_SHELL: shell }),
          ...(mode ? { NSH_SG_BRAND_MODE: mode } : {}),
          ...(collapsed ? { NSH_SG_BRAND_COLLAPSED: "1" } : {}),
          ...(opts.slot ? { NSH_SG_BRAND_SLOT: "1" } : {}),
          ...(opts.wideSlot ? { NSH_SG_BRAND_WIDE_SLOT: "1" } : {}),
          ...(opts.long ? { NSH_SG_BRAND_LONG: "1" } : {}),
          ...(opts.slots ? { NSH_SG_BRAND_SLOTS: "1" } : {}),
        },
      },
    },
    ...(opts.left !== undefined || opts.right !== undefined ? { "nsh/desktop": { titleBar: { height: 44, left: opts.left ?? 0, right: opts.right ?? 0 } } } : {}),
  }) as any;

const centerOf = (frame: Frame | null) => (frame ? frame.x + frame.width / 2 : Number.NaN);
const overlaps = (a: Frame | null, b: Frame | null) =>
  Boolean(a && b && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height);

// The mark testID per shell; the header region that owns it in each mode; the
// sidebar body where it must never appear.
const facts = {
  app: { mark: "sg-brand-mark", region: "id:sg-shell-bar", body: "id:sg-shell-rail" },
  // Since feat-sg-native-topbar-brand the brand lives in the main toolbar row
  // on every mode (expanded `full` included); the sidebar TitleBar pane keeps
  // only the collapse toggle + sidebarHeader slot.
  native: { mark: "native-brand-mark", region: "id:native-toolbar-brand", body: "id:native-sidebar" },
  unified: { mark: "unified-brand-mark", region: "id:unified-sidebar-bar", body: "id:unified-sidebar" },
} as const;

for (const shell of ["app", "native", "unified"] as const) {
  for (const mode of ["none", "logo", "full"] as const) {
    test(`brandMode ${mode} in ${shell} at 1280x900: mark, name and subtitle follow the mode`, async () => {
      const app = await open(FIXTURE, { ...WIDE, modules: modulesFor(shell, mode) });
      const { mark, region, body } = facts[shell];
      // The mark is present for logo/full and absent for none.
      expect(app.shows(`id:${mark}`)).toBe(mode !== "none");
      // The mark lives inside the header region, never in the sidebar body.
      if (mode !== "none") expect(app.shows(`${region} >> id:${mark}`)).toBe(true);
      expect(app.shows(`${body} >> id:${mark}`)).toBe(false);
      // The brand name/subtitle show only in full mode on a wide bar.
      expect(app.shows("text:Northwind")).toBe(mode === "full");
      expect(app.shows("text:Mail")).toBe(mode === "full");
      // The functional actions and the sidebar search stay in every mode.
      expect(app.shows("id:brand-actions")).toBe(true);
      expect(app.shows("id:brand-search")).toBe(true);
      // The collapse/expand toggle stays reachable in every mode.
      expect(app.shows("label:Collapse sidebar")).toBe(true);
    });
  }
}

test("AppShell brandMode logo: mark renders, name and subtitle do not", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("app", "logo") });
  expect(app.shows("id:sg-bar-left >> id:sg-bar-brand")).toBe(true);
  expect(app.shows("id:sg-bar-brand >> id:sg-brand-mark")).toBe(true);
  expect(app.shows("text:Northwind")).toBe(false);
  expect(app.shows("text:Mail")).toBe(false);
  expect(app.shows("id:sg-shell-rail >> id:sg-brand-mark")).toBe(false);
});

test("AppShell brandMode none: no brand at all, toggle and actions remain", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("app", "none") });
  expect(app.shows("id:sg-brand-mark")).toBe(false);
  expect(app.shows("id:sg-bar-brand")).toBe(false);
  expect(app.shows("text:Northwind")).toBe(false);
  expect(app.shows("text:Mail")).toBe(false);
  expect(app.shows("id:sg-shell-bar >> label:Collapse sidebar")).toBe(true);
  expect(app.shows("id:brand-actions")).toBe(true);
});

test("AppShell brandMode omitted defaults to full: mark, name and subtitle in the bar", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("app") });
  expect(app.shows("id:sg-bar-left >> id:sg-bar-brand")).toBe(true);
  expect(app.shows("id:sg-shell-bar >> id:sg-brand-mark")).toBe(true);
  expect(app.shows("id:sg-shell-bar >> text:Northwind")).toBe(true);
  expect(app.shows("id:sg-shell-bar >> text:Mail")).toBe(true);
  expect(app.shows("id:sg-shell-rail >> id:sg-brand-mark")).toBe(false);
  expect(app.shows("id:sg-shell-rail >> text:Northwind")).toBe(false);
});

test("AppShell narrow compact bar shrinks the full brand to the mark only and left-aligns the title", async () => {
  const app = await open(FIXTURE, { ...NARROW, modules: modulesFor("app", "full") });
  expect(app.shows("id:sg-brand-mark")).toBe(true);
  expect(app.shows("id:sg-bar-brand")).toBe(true);
  expect(app.shows("text:Northwind")).toBe(false);
  // Compact (not drawer) keeps the subtitle as before.
  expect(app.shows("id:sg-shell-subtitle")).toBe(true);
  const title = app.layout("id:sg-shell-title");
  const brand = app.layout("id:sg-bar-brand");
  const region = app.layout("id:sg-shell-title-region");
  expect(title).not.toBeNull();
  expect(brand).not.toBeNull();
  expect(region).not.toBeNull();
  // The title sits right after the brand (a small gap, not the region's center)
  // and never overflows the bar. Mutating titleCentered to always-center moves
  // the title's center to the region's center, so this fails.
  const brandEnd = (brand?.x ?? 0) + (brand?.width ?? 0);
  expect((title?.x ?? 0) - brandEnd).toBeGreaterThanOrEqual(0);
  expect((title?.x ?? 0) - brandEnd).toBeLessThanOrEqual(30);
  expect(Math.abs(centerOf(title) - centerOf(region))).toBeGreaterThan(100);
  expect((title?.x ?? 0) + (title?.width ?? 0)).toBeLessThanOrEqual(NARROW.width);
});

test("AppShell drawer bar keeps the mark only and hides the subtitle as today", async () => {
  const app = await open(FIXTURE, { width: 520, height: 800, platform: "macos", modules: modulesFor("app", "full") });
  expect(app.shows("id:sg-brand-mark")).toBe(true);
  expect(app.shows("text:Northwind")).toBe(false);
  expect(app.shows("id:sg-shell-subtitle")).toBe(false);
  const title = app.layout("id:sg-shell-title");
  const brand = app.layout("id:sg-bar-brand");
  const region = app.layout("id:sg-shell-title-region");
  expect(title).not.toBeNull();
  expect(brand).not.toBeNull();
  expect(region).not.toBeNull();
  // Left-aligned right after the brand (drawer width): the title is not centered.
  const brandEnd = (brand?.x ?? 0) + (brand?.width ?? 0);
  expect((title?.x ?? 0) - brandEnd).toBeGreaterThanOrEqual(0);
  expect((title?.x ?? 0) - brandEnd).toBeLessThanOrEqual(30);
  expect(Math.abs(centerOf(title) - centerOf(region))).toBeGreaterThan(100);
  expect((title?.x ?? 0) + (title?.width ?? 0)).toBeLessThanOrEqual(520);
});

test("AppShell wide collapsed rail keeps the full brand block (compact keyed on width, not the pinned rail state)", async () => {
  // Wide window with a deliberately collapsed rail is still a wide bar: the
  // brand keeps mark + name + subtitle like NativeShell/UnifiedShell at the
  // same state (P2-3: compact={narrowBar}, never the pinned rail state).
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("app", "full", true) });
  expect(app.shows("id:sg-shell-bar >> id:sg-brand-mark")).toBe(true);
  expect(app.shows("id:sg-shell-bar >> text:Northwind")).toBe(true);
  expect(app.shows("id:sg-shell-bar >> text:Mail")).toBe(true);
  // The rail is still the compact icon rail (64 pt), and no brand is in it.
  expect(app.layout("id:sg-shell-rail")?.width).toBe(64);
  expect(app.shows("id:sg-shell-rail >> id:sg-brand-mark")).toBe(false);
});

test("AppShell wide bar centers the title between the brand cluster and the actions", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("app", "full") });
  const title = app.layout("id:sg-shell-title");
  const subtitle = app.layout("id:sg-shell-subtitle");
  const block = app.layout("id:sg-shell-title-block");
  const brand = app.layout("id:sg-bar-brand");
  const actions = app.layout("id:brand-actions");
  const region = app.layout("id:sg-shell-title-region");
  expect(title).not.toBeNull();
  expect(subtitle).not.toBeNull();
  expect(block).not.toBeNull();
  expect(brand).not.toBeNull();
  expect(actions).not.toBeNull();
  expect(region).not.toBeNull();
  // The title column is content-sized (not a full-width flex:1 block), so its
  // frame center really is the content's center: the wide block is centered
  // within ±8 pt of the middle region, well right of the brand's left edge, and
  // narrower than half the region. Mutating titleCentered to false moves it to
  // the region's left edge (offset ~0) and fails the offset check.
  expect(block!.width).toBeLessThan(region!.width / 2);
  expect(title!.width).toBeLessThan(region!.width / 2);
  expect(Math.abs(centerOf(title) - centerOf(region))).toBeLessThanOrEqual(8);
  expect(Math.abs(centerOf(block) - centerOf(region))).toBeLessThanOrEqual(8);
  expect((block?.x ?? 0) - (region?.x ?? 0)).toBeGreaterThan(50);
  expect(overlaps(title, brand)).toBe(false);
  expect(overlaps(title, actions)).toBe(false);
  expect(overlaps(subtitle, brand)).toBe(false);
  expect(overlaps(subtitle, actions)).toBe(false);
  expect((title?.x ?? 0)).toBeGreaterThan((brand?.x ?? 0) + (brand?.width ?? 0) - 1);
  expect((title?.x ?? 0) + (title?.width ?? 0)).toBeLessThanOrEqual((actions?.x ?? 9999) + 1);
});

test("NativeShell brandMode full: brand in the top toolbar on the expanded sidebar, not in the sidebar or its TitleBar pane", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("native", "full") });
  // The brand block lives in the main toolbar row even with the sidebar expanded.
  expect(app.shows("id:native-toolbar-brand >> id:native-brand-mark")).toBe(true);
  expect(app.shows("id:native-toolbar-brand >> text:Northwind")).toBe(true);
  expect(app.shows("id:native-toolbar-brand >> text:Mail")).toBe(true);
  // Never in the sidebar body or the sidebar TitleBar pane.
  expect(app.shows("id:native-sidebar >> id:native-brand-mark")).toBe(false);
  expect(app.shows("id:native-sidebar >> text:Northwind")).toBe(false);
  expect(app.shows("id:native-sidebar-header >> id:native-brand-mark")).toBe(false);
  expect(app.shows("id:native-sidebar-brand")).toBe(false);
  // The sidebar overlay keeps only the search row; the collapse control stays in
  // the sidebar TitleBar pane beside the optional slot.
  expect(app.shows("id:native-sidebar-search")).toBe(true);
  expect(app.shows("id:native-sidebar-header >> label:Collapse sidebar")).toBe(true);
});

test("NativeShell sidebar pane keeps only the toggle and sidebarHeader slot while the brand stays in the toolbar", async () => {
  // The slot shares the 192 pt sidebar pane with the toggle only; the brand is
  // in the toolbar, so the slot never competes with it.
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("native", "full", false, { slot: true }) });
  expect(app.shows("id:native-sidebar-header >> id:native-brand-mark")).toBe(false);
  expect(app.shows("id:brand-sidebar-header")).toBe(true);
  expect(app.shows("id:native-sidebar-slot >> id:brand-sidebar-header")).toBe(true);
  expect(app.shows("id:native-sidebar >> id:native-brand-mark")).toBe(false);
  expect(app.shows("id:native-toolbar-brand >> id:native-brand-mark")).toBe(true);
  expect(app.shows("id:native-toolbar-brand >> text:Northwind")).toBe(true);
});

test("NativeShell toolbar brand stays full on a real-host macOS titleBar().left 77 (the sidebar pane owns the inset, not the brand)", async () => {
  // On macOS the native TitleBar adds titleBar().left (≈77 pt) as padding to the
  // sidebar pane; the brand is in the toolbar now, so the 192 pt sidebar pane
  // room no longer shrinks it. The toggle and the slot still render; the brand
  // stays mark + name + subtitle in the toolbar.
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("native", "full", false, { left: 77 }) });
  expect(app.shows("id:native-toolbar-brand >> id:native-brand-mark")).toBe(true);
  expect(app.shows("id:native-toolbar-brand >> text:Northwind")).toBe(true);
  expect(app.shows("id:native-toolbar-brand >> text:Mail")).toBe(true);
  expect(app.shows("id:native-sidebar-header >> label:Collapse sidebar")).toBe(true);
  expect(app.shows("id:native-sidebar-header >> id:native-brand-mark")).toBe(false);
});

for (const left of [0, 77] as const) {
  test(`native sidebar pane: a wide sidebarHeader slot is clipped in its container and never overlaps the toggle or the pane edge (left ${left})`, async () => {
    // A 75 pt+ slot is wider than the old 48 pt residue. The toggle keeps its
    // 31 pt width (flexShrink: 0) and the slot container takes the leftover room,
    // shrinks and clips its single line (minWidth: 0, flexShrink: 1, overflow:
    // hidden). This test fails if the slot container loses those or if the
    // slot's own clipping wiring is dropped.
    const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("native", "full", false, { wideSlot: true, ...(left ? { left } : {}) }) });
    const pane = app.layout("id:native-sidebar-bar");
    const header = app.layout("id:native-sidebar-header");
    const toggle = app.layout("id:native-sidebar-header >> label:Collapse sidebar");
    const slotWrap = app.layout("id:native-sidebar-slot");
    const slot = app.layout("id:brand-wide-slot");
    const slotText = app.layout("id:brand-wide-slot-text");
    expect(pane).not.toBeNull();
    expect(header).not.toBeNull();
    expect(toggle).not.toBeNull();
    expect(slotWrap).not.toBeNull();
    expect(slot).not.toBeNull();
    expect(slotText).not.toBeNull();
    // The toggle keeps its full 31 pt width; the slot starts after it.
    expect(toggle!.width).toBe(31);
    expect(slotWrap!.x).toBeGreaterThanOrEqual(toggle!.x + toggle!.width);
    expect(slotWrap!.x + slotWrap!.width).toBeLessThanOrEqual((header ?? pane)!.x + (header ?? pane)!.width + 0.5);
    // The wide slot content is clipped by the container instead of painting
    // past the pane: clipped, and its own width exceeds the container's.
    expect(slot!.width).toBeGreaterThan(slotWrap!.width);
    expect(slot!.clipped).toBe(true);
    expect(slotText!.clipped).toBe(true);
    // No sidebar brand alongside it; the brand is in the toolbar.
    expect(app.shows("id:native-sidebar-brand")).toBe(false);
    expect(overlaps(toggle, slotWrap)).toBe(false);
  });
}

for (const left of [0, 77] as const) {
  test(`unified sidebar pane: a wide sidebarHeader slot is clipped in its container and never overlaps the brand or the pane edge (left ${left})`, async () => {
    // A 75 pt+ slot is wider than the 48 pt nominal reserve. The mark keeps its
    // full width (ShellBrandBlock wraps the mark in a non-shrinking flexShrink:
    // 0 holder), the brand wrapper stays shrinkable so a long name ellipsizes,
    // and the slot container takes the leftover room, shrinks and clips its
    // single line (minWidth: 0, flexShrink: 1, overflow: hidden).
    const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("unified", "full", false, { wideSlot: true, ...(left ? { left } : {}) }) });
    const pane = app.layout("id:unified-sidebar-bar");
    const header = app.layout("id:unified-sidebar-header");
    const mark = app.layout("id:unified-brand-mark");
    const brand = app.layout("id:unified-sidebar-brand");
    const slotWrap = app.layout("id:unified-sidebar-slot");
    const slot = app.layout("id:brand-wide-slot");
    const slotText = app.layout("id:brand-wide-slot-text");
    expect(mark).not.toBeNull();
    expect(brand).not.toBeNull();
    expect(slotWrap).not.toBeNull();
    expect(slot).not.toBeNull();
    expect(slotText).not.toBeNull();
    expect(mark!.width).toBe(20);
    expect(brand!.width).toBeGreaterThanOrEqual(mark!.width);
    expect(app.shows(`id:unified-sidebar-bar >> text:Northwind`)).toBe(brand!.width > mark!.width);
    expect(slotWrap!.x).toBeGreaterThanOrEqual(mark!.x + mark!.width);
    expect(slotWrap!.x + slotWrap!.width).toBeLessThanOrEqual((header ?? pane)!.x + (header ?? pane)!.width + 0.5);
    expect(slot!.width).toBeGreaterThan(slotWrap!.width);
    expect(slot!.clipped).toBe(true);
    expect(slotText!.clipped).toBe(true);
    expect(overlaps(mark, slotWrap)).toBe(false);
  });
}

for (const left of [0, 77] as const) {
  for (const slot of [false, true] as const) {
    if (left === 77 && slot) continue;
    test(`unified sidebar pane: a long brand name ellipsizes inside the pane and the mark keeps its width (left ${left}${slot ? ", with sidebarHeader slot" : ""})`, async () => {
      const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("unified", "full", false, { long: true, slot, ...(left ? { left } : {}) }) });
      const pane = app.layout("id:unified-sidebar-bar");
      const brand = app.layout("id:unified-sidebar-brand");
      const mark = app.layout("id:unified-brand-mark");
      expect(pane).not.toBeNull();
      expect(brand).not.toBeNull();
      expect(mark).not.toBeNull();
      expect(mark!.width).toBe(20);
      expect(brand!.width).toBeGreaterThanOrEqual(mark!.width);
      expect(brand!.x + brand!.width).toBeLessThanOrEqual(pane!.x + pane!.width + 0.5);
      expect(brand!.x).toBeGreaterThanOrEqual(pane!.x);
      // Unified keeps the full block with a slot at left 0 but shrinks to the
      // mark at left 77.
      const expectsFull = !left;
      expect(app.shows(`id:unified-sidebar-bar >> text:Northwind International Freight and Logistics`)).toBe(expectsFull);
      expect(app.shows(`id:unified-sidebar-bar >> text:Northwind`)).toBe(false);
      if (expectsFull) expect(brand!.width).toBeGreaterThan(mark!.width);
      else expect(brand!.width).toBe(mark!.width);
      if (slot) {
        const slotWrap = app.layout("id:unified-sidebar-slot");
        expect(slotWrap).not.toBeNull();
        expect(slotWrap!.x).toBeGreaterThanOrEqual(brand!.x + brand!.width - 0.5);
        expect(slotWrap!.x + slotWrap!.width).toBeLessThanOrEqual(pane!.x + pane!.width + 0.5);
        expect(overlaps(brand, slotWrap)).toBe(false);
      }
    });
  }
}

test("NativeShell brandMode logo: only the mark renders in the toolbar", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("native", "logo") });
  expect(app.shows("id:native-toolbar-brand >> id:native-brand-mark")).toBe(true);
  expect(app.shows("text:Northwind")).toBe(false);
  expect(app.shows("text:Mail")).toBe(false);
  expect(app.shows("id:native-sidebar-header >> id:native-brand-mark")).toBe(false);
  expect(app.shows("id:native-sidebar-brand")).toBe(false);
});

test("NativeShell brandMode none: no brand, toggle and slots remain", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("native", "none", false, { slot: true }) });
  expect(app.shows("id:native-brand-mark")).toBe(false);
  expect(app.shows("id:native-toolbar-brand")).toBe(false);
  expect(app.shows("text:Northwind")).toBe(false);
  expect(app.shows("id:native-sidebar-header >> label:Collapse sidebar")).toBe(true);
  expect(app.shows("id:native-sidebar-header >> id:brand-sidebar-header")).toBe(true);
  expect(app.shows("id:brand-actions")).toBe(true);
});

test("NativeShell collapsed wide keeps the full brand in the toolbar and centers the title", async () => {
  // A wide collapsed bar is not narrow: the toolbar carries the full brand
  // block beside the centered title.
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("native", "full", true) });
  expect(app.shows("id:native-sidebar")).toBe(false);
  expect(app.shows("id:native-toolbar-brand >> id:native-brand-mark")).toBe(true);
  expect(app.shows("id:native-toolbar-brand >> text:Northwind")).toBe(true);
  expect(app.shows("id:native-toolbar >> label:Expand sidebar")).toBe(true);
  expect(app.shows("id:brand-actions")).toBe(true);
  const title = app.layout("id:native-shell-title");
  const region = app.layout("id:native-title-region");
  const brand = app.layout("id:native-toolbar-brand");
  expect(Math.abs(centerOf(title) - centerOf(region))).toBeLessThanOrEqual(8);
  expect(overlaps(title, brand)).toBe(false);
});

test("NativeShell drawer keeps the mark only in the compact toolbar and no brand in the drawer", async () => {
  const drawer = await open(FIXTURE, { ...NARROW, modules: modulesFor("native", "full") });
  expect(drawer.shows("id:native-sidebar")).toBe(false);
  expect(drawer.shows("id:native-toolbar-brand >> id:native-brand-mark")).toBe(true);
  expect(drawer.shows("text:Northwind")).toBe(false);
  await drawer.press("label:Open menu");
  expect(drawer.shows("id:native-drawer >> id:native-brand-mark")).toBe(false);
  expect(drawer.shows("id:native-drawer-sidebar-header >> id:native-brand-mark")).toBe(false);
  // Left-aligned right after the mark-only brand (not centered in the toolbar).
  const title = drawer.layout("id:native-shell-title");
  const brand = drawer.layout("id:native-toolbar-brand");
  const region = drawer.layout("id:native-title-region");
  expect(title).not.toBeNull();
  expect(brand).not.toBeNull();
  expect(region).not.toBeNull();
  const brandEnd = (brand?.x ?? 0) + (brand?.width ?? 0);
  expect((title?.x ?? 0) - brandEnd).toBeGreaterThanOrEqual(0);
  expect((title?.x ?? 0) - brandEnd).toBeLessThanOrEqual(30);
  expect(Math.abs(centerOf(title) - centerOf(region))).toBeGreaterThan(100);
});

test("NativeShell phone bar keeps the mark only and the title left-aligned", async () => {
  const app = await open(FIXTURE, { ...PHONE, modules: modulesFor("native", "full") });
  expect(app.shows("id:native-mobile-nav")).toBe(true);
  expect(app.shows("id:native-toolbar-brand >> id:native-brand-mark")).toBe(true);
  expect(app.shows("text:Northwind")).toBe(false);
  const title = app.layout("id:native-shell-title");
  const brand = app.layout("id:native-toolbar-brand");
  const region = app.layout("id:native-title-region");
  expect(title).not.toBeNull();
  expect(brand).not.toBeNull();
  expect(region).not.toBeNull();
  // Left-aligned right after the mark-only brand (not centered in the bar):
  // the same gap/center-offset check as the drawer test, so an always-center
  // mutation fails here too.
  const brandEnd = (brand?.x ?? 0) + (brand?.width ?? 0);
  expect((title?.x ?? 0) - brandEnd).toBeGreaterThanOrEqual(0);
  expect((title?.x ?? 0) - brandEnd).toBeLessThanOrEqual(30);
  expect(Math.abs(centerOf(title) - centerOf(region))).toBeGreaterThan(100);
});

test("NativeShell wide toolbar centers the title within its pane and clears brand/actions", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("native", "full") });
  await app.press("label:Collapse sidebar");
  await app.waitUntil(() => app.shows("id:native-toolbar-brand"));
  const title = app.layout("id:native-shell-title");
  const subtitle = app.layout("id:native-shell-subtitle");
  const region = app.layout("id:native-title-region");
  const brand = app.layout("id:native-toolbar-brand");
  const actions = app.layout("id:brand-actions");
  expect(title).not.toBeNull();
  expect(region).not.toBeNull();
  expect(brand).not.toBeNull();
  expect(actions).not.toBeNull();
  expect(Math.abs(centerOf(title) - centerOf(region))).toBeLessThanOrEqual(8);
  expect(overlaps(title, brand)).toBe(false);
  expect(overlaps(title, actions)).toBe(false);
  expect(overlaps(subtitle, brand)).toBe(false);
  expect(overlaps(subtitle, actions)).toBe(false);
});

test("NativeShell wide expanded window centers the toolbar title in its pane with the brand in the toolbar", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("native", "full") });
  const title = app.layout("id:native-shell-title");
  const region = app.layout("id:native-title-region");
  const brand = app.layout("id:native-toolbar-brand");
  const actions = app.layout("id:brand-actions");
  expect(title).not.toBeNull();
  expect(region).not.toBeNull();
  expect(brand).not.toBeNull();
  expect(actions).not.toBeNull();
  expect(Math.abs(centerOf(title) - centerOf(region))).toBeLessThanOrEqual(8);
  expect(overlaps(title, brand)).toBe(false);
  expect(overlaps(title, actions)).toBe(false);
  expect(app.shows("id:native-sidebar-brand")).toBe(false);
});

// The P1 regression from PR #217's review: with a long brand name and the
// realistic toolbar slots (`headerMeta`, `headerActions`, `toolbarActions`,
// `toolbarSearch`, `toolbarLeading`), the toolbar's brand wrapper and the title
// region both used to shrink; nsh collapsed the title region first (region 24
// at 800, absent at 760 with the app's minSize.width 760). The title region
// now has a 72 pt floor (`minWidth: 72`), so the brand yields/ellipsizes and
// the title stays laid out and non-empty at 760/800 on Windows (caption 138)
// and macOS, while wide centering still holds at 1280.
for (const platform of ["windows", "macos"] as const) {
  for (const width of [760, 800, 1280] as const) {
    test(`NativeShell long brand + realistic toolbar slots at ${width} on ${platform}: the brand yields, the title region stays laid out and the title non-empty, no overlap`, async () => {
      const app = await open(FIXTURE, {
        width,
        height: 800,
        platform,
        modules: modulesFor("native", "full", false, { long: true, slots: true, left: 0, right: platform === "windows" ? 138 : 0 }),
      });
      const bar = app.layout("id:native-toolbar");
      const brand = app.layout("id:native-toolbar-brand");
      const region = app.layout("id:native-title-region");
      const title = app.layout("id:native-shell-title");
      expect(bar).not.toBeNull();
      expect(brand).not.toBeNull();
      // The title region stays laid out (never null/0) and the title text is
      // present and non-empty.
      expect(region).not.toBeNull();
      expect(title).not.toBeNull();
      expect(title!.width).toBeGreaterThan(0);
      expect(app.shows("id:native-shell-title")).toBe(true);
      expect(app.accessibility("id:native-shell-title")?.name).toBe("Alpha");
      expect(region!.width).toBeGreaterThanOrEqual(72);
      // No overlap between the brand and the title region (or the title): the
      // brand ends at or before the region starts.
      expect(brand!.x + brand!.width).toBeLessThanOrEqual(region!.x + 0.5);
      expect(overlaps(brand, region)).toBe(false);
      expect(overlaps(brand, title)).toBe(false);
      expect(title!.x).toBeGreaterThanOrEqual(region!.x - 0.5);
      // With the heavy Chip/Btn/Kbd slots (mirroring NativeShellDemo plus a
      // toolbarLeading Back Btn) the brand wrapper really shrinks at the tight
      // widths (probed: 24 pt at 760, 50 pt at 800, 150 pt at 900) while its
      // 24 pt minWidth keeps the non-shrinking mark inside: the wrapper never
      // goes below the mark, so the mark can never paint over the leading
      // capsule. At 1280 the brand keeps the full 191 pt block and the title is
      // centered. Mutating minWidth 72 → 0 collapses the region (null at
      // 760/800, 31 pt at 900) and fails the region/title assertions; mutating
      // the wrapper minWidth 24 → 0 shrinks the wrapper to 10 pt and the mark
      // overflows it (fails the mark-inside-wrapper / overlap assertions).
      expect(brand!.width).toBeGreaterThanOrEqual(24);
      expect(brand!.width).toBeLessThanOrEqual(191);
      const mark = app.layout("id:native-toolbar-brand >> id:native-brand-mark");
      expect(mark).not.toBeNull();
      expect(mark!.width).toBe(24);
      // The mark stays inside its wrapper (a wrapper narrower than 24 would let
      // the non-shrinking mark paint past it over the sibling).
      expect(mark!.x).toBeGreaterThanOrEqual(brand!.x - 0.5);
      expect(mark!.x + mark!.width).toBeLessThanOrEqual(brand!.x + brand!.width + 0.5);
      // No overlap with the leading capsule or its Back button (or any other
      // toolbar sibling): the wrapper ends at or before the leading capsule.
      const leading = app.layout("id:native-capsule-leading");
      const back = app.layout("label:Back");
      expect(leading).not.toBeNull();
      expect(back).not.toBeNull();
      expect(brand!.x + brand!.width).toBeLessThanOrEqual(leading!.x + 0.5);
      expect(overlaps(brand, leading)).toBe(false);
      expect(overlaps(mark, leading)).toBe(false);
      expect(overlaps(mark, back)).toBe(false);
      if (width < 1280) expect(brand!.width).toBeLessThan(191);
      if (width === 1280) {
        expect(brand!.width).toBe(191);
        expect(Math.abs(centerOf(title) - centerOf(region))).toBeLessThanOrEqual(8);
      }
      // The realistic slots render: the heavy Chip meta, both toolbar action
      // Btns, the Kbd search and the headerActions GitHub button (label).
      expect(app.shows("text:Solid Glass 2.15.0")).toBe(true);
      expect(app.shows("label:Refresh")).toBe(true);
      expect(app.shows("label:More actions")).toBe(true);
      expect(app.shows("text:⌘K")).toBe(true);
      expect(app.shows("label:GitHub")).toBe(true);
    });
  }
}

for (const width of [760, 800] as const) {
  test(`NativeShell short brand + heavy slots at ${width} on windows: the 24 pt wrapper holds the mark (no overflow over the leading capsule or Back), title region stays at its floor`, async () => {
    // The P2 regression from the PR #217 final delta check: with a short brand
    // and heavy slots at 760, the wrapper used to shrink to 10 pt while the
    // 24 pt mark painted past it over the leading capsule (6×24 overlap) and
    // the Back button (3×24); the wrapper's minWidth: 24 now keeps the mark
    // inside and the leading capsule after the wrapper.
    const app = await open(FIXTURE, {
      width,
      height: 800,
      platform: "windows",
      modules: modulesFor("native", "full", false, { slots: true, left: 0, right: 138 }),
    });
    const brand = app.layout("id:native-toolbar-brand");
    const mark = app.layout("id:native-toolbar-brand >> id:native-brand-mark");
    const region = app.layout("id:native-title-region");
    const title = app.layout("id:native-shell-title");
    const leading = app.layout("id:native-capsule-leading");
    const back = app.layout("label:Back");
    expect(brand).not.toBeNull();
    expect(mark).not.toBeNull();
    expect(region).not.toBeNull();
    expect(title).not.toBeNull();
    expect(leading).not.toBeNull();
    expect(back).not.toBeNull();
    expect(brand!.width).toBeGreaterThanOrEqual(24);
    expect(mark!.width).toBe(24);
    expect(mark!.x).toBeGreaterThanOrEqual(brand!.x - 0.5);
    expect(mark!.x + mark!.width).toBeLessThanOrEqual(brand!.x + brand!.width + 0.5);
    expect(overlaps(mark, leading)).toBe(false);
    expect(overlaps(mark, back)).toBe(false);
    expect(overlaps(brand, leading)).toBe(false);
    expect(brand!.x + brand!.width).toBeLessThanOrEqual(leading!.x + 0.5);
    // P1 floor keeps holding: the region stays at 72 with a non-empty title.
    expect(region!.width).toBeGreaterThanOrEqual(72);
    expect(title!.width).toBeGreaterThan(0);
    expect(overlaps(brand, region)).toBe(false);
  });
}

for (const width of [762, 764] as const) {
  test(`NativeShell long brand with heavy slots at ${width} (the old 4×24/2×24 overlap range) keeps the mark inside its wrapper`, async () => {
    // 762 and 764 were the other overlap widths (mark∩capsule 4×24 / 2×24); the
    // wrapper floor holds across the range.
    const app = await open(FIXTURE, {
      width,
      height: 800,
      platform: "windows",
      modules: modulesFor("native", "full", false, { long: true, slots: true, left: 0, right: 138 }),
    });
    const brand = app.layout("id:native-toolbar-brand");
    const mark = app.layout("id:native-toolbar-brand >> id:native-brand-mark");
    const leading = app.layout("id:native-capsule-leading");
    const region = app.layout("id:native-title-region");
    const title = app.layout("id:native-shell-title");
    expect(brand).not.toBeNull();
    expect(mark).not.toBeNull();
    expect(leading).not.toBeNull();
    expect(region).not.toBeNull();
    expect(title).not.toBeNull();
    expect(brand!.width).toBeGreaterThanOrEqual(24);
    expect(mark!.x).toBeGreaterThanOrEqual(brand!.x - 0.5);
    expect(mark!.x + mark!.width).toBeLessThanOrEqual(brand!.x + brand!.width + 0.5);
    expect(overlaps(mark, leading)).toBe(false);
    expect(overlaps(brand, leading)).toBe(false);
    expect(region!.width).toBeGreaterThanOrEqual(72);
    expect(title!.width).toBeGreaterThan(0);
  });
}

test("NativeShell long brand name inside the toolbar ellipsizes in its wrapper and never overflows the toolbar (constrained width)", async () => {
  // The NativeShell long-name/ellipsis case the review flagged as dropped: at a
  // constrained toolbar width the brand wrapper shrinks (minWidth: 24,
  // flexShrink: 1 — the mark's floor) with the mark kept at 24 (ShellBrandBlock's
  // non-shrinking holder) and its right edge stays inside the toolbar, while the
  // title region and title remain laid out.
  const app = await open(FIXTURE, { width: 900, height: 800, platform: "macos", modules: modulesFor("native", "full", false, { long: true, slots: true, left: 0 }) });
  const bar = app.layout("id:native-toolbar");
  const brand = app.layout("id:native-toolbar-brand");
  const mark = app.layout("id:native-toolbar-brand >> id:native-brand-mark");
  const title = app.layout("id:native-shell-title");
  const region = app.layout("id:native-title-region");
  expect(bar).not.toBeNull();
  expect(brand).not.toBeNull();
  expect(mark).not.toBeNull();
  expect(title).not.toBeNull();
  expect(region).not.toBeNull();
  // The mark keeps its full 24 pt (non-shrinking holder); the brand wrapper
  // shrinks below its 191 pt full block at 900 with the heavy slots (probed:
  // 150 pt) and ends inside the toolbar (no overflow).
  expect(mark!.width).toBe(24);
  expect(brand!.width).toBeGreaterThan(0);
  expect(brand!.width).toBeLessThan(191);
  expect(brand!.width).toBeLessThanOrEqual(191);
  expect(brand!.x).toBeGreaterThanOrEqual(bar!.x);
  expect(brand!.x + brand!.width).toBeLessThanOrEqual(bar!.x + bar!.width + 0.5);
  // The long name is drawn inside the wrapper (full block) and the title
  // region is still laid out; the wrapper stays inside the toolbar.
  expect(app.shows("id:native-toolbar-brand >> text:Northwind Mail Archive")).toBe(true);
  expect(app.shows("id:native-sidebar-brand")).toBe(false);
  expect(overlaps(brand, title)).toBe(false);
  expect(title!.width).toBeGreaterThan(0);
});

test("NativeShell at the 760 pt minimum width with a long brand keeps the title region and shrinks the brand (no collapse)", async () => {
  // The review's exact failure: w=760 (nsh.json minSize.width), long brand
  // (`NSH_SG_BRAND_LONG=1`) and realistic slots on Windows with the caption
  // strip (right 138) — on main dba9b18 the title region stayed (183–447 pt);
  // after the brand moved to the toolbar it collapsed to null. Pinned here.
  const app = await open(FIXTURE, {
    width: 760,
    height: 800,
    platform: "windows",
    modules: modulesFor("native", "full", false, { long: true, slots: true, left: 0, right: 138 }),
  });
  const brand = app.layout("id:native-toolbar-brand");
  const region = app.layout("id:native-title-region");
  const title = app.layout("id:native-shell-title");
  const bar = app.layout("id:native-toolbar");
  expect(bar).not.toBeNull();
  expect(brand).not.toBeNull();
  expect(region).not.toBeNull();
  expect(title).not.toBeNull();
  expect(title!.width).toBeGreaterThan(0);
  expect(region!.width).toBeGreaterThanOrEqual(72);
  // The title keeps its 72 pt floor; the brand yields (wrapper < 191, probed
  // 10 pt at 760 with the heavy slots; the mark holder stays 24) and never
  // overlaps the region.
  expect(brand!.width).toBeGreaterThan(0);
  expect(brand!.width).toBeLessThan(191);
  expect(brand!.width).toBeLessThanOrEqual(191);
  expect(app.layout("id:native-toolbar-brand >> id:native-brand-mark")?.width).toBe(24);
  expect(brand!.x + brand!.width).toBeLessThanOrEqual(region!.x + 0.5);
  expect(overlaps(brand, region)).toBe(false);
  // The title text is present (not ellipsized to nothing/absent).
  expect(app.shows("id:native-shell-title")).toBe(true);
});

for (const width of [320, 375, 420] as const) {
  test(`NativeShell phone at ${width}: heavy slots + long brand keep the mark-only brand and a laid-out title (mobile nav present)`, async () => {
    // Phone widths are unaffected by the 72 pt title floor: the toolbar is
    // compact (`brandCompact`), the brand shrinks to the mark only (24 pt) and
    // the title region keeps the leftover width.
    const app = await open(FIXTURE, { width, height: 800, platform: "ios", modules: modulesFor("native", "full", false, { long: true, slots: true }) });
    expect(app.shows("id:native-mobile-nav")).toBe(true);
    const brand = app.layout("id:native-toolbar-brand");
    const region = app.layout("id:native-title-region");
    const title = app.layout("id:native-shell-title");
    expect(brand).not.toBeNull();
    expect(region).not.toBeNull();
    expect(title).not.toBeNull();
    expect(brand!.width).toBe(24);
    expect(title!.width).toBeGreaterThan(0);
    expect(region!.width).toBeGreaterThan(72);
    expect(overlaps(brand, region)).toBe(false);
  });
}

for (const width of [600, 700] as const) {
  test(`NativeShell drawer at ${width}: heavy slots + long brand keep the mark-only brand in the compact toolbar and a laid-out title`, async () => {
    // Below the 760 pt drawer threshold the toolbar is compact: the brand is
    // the mark only (24 pt), the title region stays laid out, and the drawer
    // toggle is the open-menu control.
    const app = await open(FIXTURE, { width, height: 800, platform: "macos", modules: modulesFor("native", "full", false, { long: true, slots: true }) });
    expect(app.shows("id:native-sidebar")).toBe(false);
    expect(app.shows("label:Open menu")).toBe(true);
    const brand = app.layout("id:native-toolbar-brand");
    const region = app.layout("id:native-title-region");
    const title = app.layout("id:native-shell-title");
    expect(brand).not.toBeNull();
    expect(region).not.toBeNull();
    expect(title).not.toBeNull();
    expect(brand!.width).toBe(24);
    expect(title!.width).toBeGreaterThan(0);
    expect(region!.width).toBeGreaterThan(72);
    expect(overlaps(brand, region)).toBe(false);
  });
}

test("UnifiedShell wide expanded window centers the title and keeps the brand in the sidebar control row", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("unified", "full") });
  const title = app.layout("id:unified-title");
  const subtitle = app.layout("id:unified-subtitle");
  const region = app.layout("id:unified-title-region");
  const brand = app.layout("id:unified-sidebar-brand");
  const actions = app.layout("id:brand-actions");
  expect(title).not.toBeNull();
  expect(subtitle).not.toBeNull();
  expect(region).not.toBeNull();
  expect(brand).not.toBeNull();
  expect(actions).not.toBeNull();
  expect(Math.abs(centerOf(title) - centerOf(region))).toBeLessThanOrEqual(8);
  expect(overlaps(title, brand)).toBe(false);
  expect(overlaps(title, actions)).toBe(false);
  expect(overlaps(subtitle, brand)).toBe(false);
  expect(overlaps(subtitle, actions)).toBe(false);
  // The sidebar body starts with search + nav list.
  expect(app.shows("id:unified-sidebar >> id:brand-search")).toBe(true);
  expect(app.shows("id:unified-sidebar-toggle >> label:Collapse sidebar")).toBe(true);
  // No left inset and no slot: the 240 pt control row holds the full block.
  expect(app.shows("id:unified-sidebar-bar >> text:Northwind")).toBe(true);
  expect(app.shows("id:unified-sidebar-bar >> text:Mail")).toBe(true);
});

test("UnifiedShell sidebar control row shrinks the brand to the mark on a real-host left inset of 77 pt", async () => {
  // macOS traffic lights take titleBar().left (≈77 pt): the 240 pt pane loses
  // that room and the full block (≈117 pt) no longer fits; mark only.
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("unified", "full", false, { left: 77 }) });
  expect(app.shows("id:unified-sidebar-bar >> id:unified-brand-mark")).toBe(true);
  expect(app.shows("id:unified-sidebar-bar >> text:Northwind")).toBe(false);
  expect(app.shows("id:unified-sidebar-bar >> text:Mail")).toBe(false);
  expect(app.shows("id:unified-sidebar-toggle >> label:Collapse sidebar")).toBe(true);
});

test("UnifiedShell sidebar control row keeps the full brand with a sidebarHeader slot on a non-native host", async () => {
  // No runtime inset (web/Windows/Linux or `titleBar().left` 0): the slot still
  // leaves room for the 117 pt full block in the 240 pt pane.
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("unified", "full", false, { slot: true }) });
  expect(app.shows("id:unified-sidebar-bar >> id:unified-brand-mark")).toBe(true);
  expect(app.shows("id:unified-sidebar-bar >> text:Northwind")).toBe(true);
  expect(app.shows("id:unified-sidebar-bar >> id:brand-sidebar-header")).toBe(true);
});

test("UnifiedShell sidebar control row shrinks the brand when the slot and the 77 pt inset share the pane", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("unified", "full", false, { slot: true, left: 77 }) });
  expect(app.shows("id:unified-sidebar-bar >> id:unified-brand-mark")).toBe(true);
  expect(app.shows("id:unified-sidebar-bar >> text:Northwind")).toBe(false);
  expect(app.shows("id:unified-sidebar-bar >> id:brand-sidebar-header")).toBe(true);
});

test("UnifiedShell collapsed wide main bar shows the full brand beside the centered title", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("unified", "full", true) });
  expect(app.shows("id:unified-sidebar")).toBe(false);
  // A wide collapsed bar is not narrow: the brand block shows mark + name + subtitle.
  expect(app.shows("id:unified-main-bar >> id:unified-main-brand >> id:unified-brand-mark")).toBe(true);
  expect(app.shows("id:unified-main-bar >> text:Northwind")).toBe(true);
  expect(app.shows("id:unified-main-bar >> text:Mail")).toBe(true);
  const title = app.layout("id:unified-title");
  const region = app.layout("id:unified-title-region");
  const brand = app.layout("id:unified-main-brand");
  const actions = app.layout("id:brand-actions");
  expect(title).not.toBeNull();
  expect(region).not.toBeNull();
  expect(brand).not.toBeNull();
  expect(actions).not.toBeNull();
  expect(Math.abs(centerOf(title) - centerOf(region))).toBeLessThanOrEqual(8);
  expect(overlaps(title, brand)).toBe(false);
  expect(overlaps(title, actions)).toBe(false);
  expect(app.shows("id:unified-main-toggle >> label:Expand sidebar")).toBe(true);
});

test("UnifiedShell narrow falls back to a left-aligned title and the mark-only brand in the main bar", async () => {
  const app = await open(FIXTURE, { ...NARROW, modules: modulesFor("unified", "full") });
  expect(app.shows("id:unified-sidebar")).toBe(false);
  expect(app.shows("id:unified-main-brand >> id:unified-brand-mark")).toBe(true);
  expect(app.shows("text:Northwind")).toBe(false);
  expect(app.shows("id:unified-subtitle")).toBe(false);
  const title = app.layout("id:unified-title");
  const brand = app.layout("id:unified-main-brand");
  const region = app.layout("id:unified-title-region");
  expect(title).not.toBeNull();
  expect(brand).not.toBeNull();
  expect(region).not.toBeNull();
  // Left-aligned right after the mark-only brand, not centered in the main bar;
  // mutating the narrow alignment to always-center fails the center offset.
  const brandEnd = (brand?.x ?? 0) + (brand?.width ?? 0);
  expect((title?.x ?? 0) - brandEnd).toBeGreaterThanOrEqual(0);
  expect((title?.x ?? 0) - brandEnd).toBeLessThanOrEqual(30);
  expect(Math.abs(centerOf(title) - centerOf(region))).toBeGreaterThan(100);
});

test("UnifiedShell brandMode none: no mark anywhere, toggle and actions remain", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("unified", "none") });
  expect(app.shows("id:unified-brand-mark")).toBe(false);
  expect(app.shows("text:Northwind")).toBe(false);
  expect(app.shows("id:unified-sidebar-toggle >> label:Collapse sidebar")).toBe(true);
  expect(app.shows("id:brand-actions")).toBe(true);
});
