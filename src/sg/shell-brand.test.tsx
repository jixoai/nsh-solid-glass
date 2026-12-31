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

const modulesFor = (shell: "app" | "native" | "unified", mode?: "none" | "logo" | "full", collapsed = false, opts: { slot?: boolean; wideSlot?: boolean; left?: number; long?: boolean } = {}) =>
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
        },
      },
    },
    ...(opts.left !== undefined ? { "nsh/desktop": { titleBar: { height: 44, left: opts.left, right: 0 } } } : {}),
  }) as any;

const centerOf = (frame: Frame | null) => (frame ? frame.x + frame.width / 2 : Number.NaN);
const overlaps = (a: Frame | null, b: Frame | null) =>
  Boolean(a && b && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height);

// The mark testID per shell; the header region that owns it in each mode; the
// sidebar body where it must never appear.
const facts = {
  app: { mark: "sg-brand-mark", region: "id:sg-shell-bar", body: "id:sg-shell-rail" },
  native: { mark: "native-brand-mark", region: "id:native-sidebar-bar", body: "id:native-sidebar" },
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

test("NativeShell brandMode full: brand in the sidebar TitleBar pane, not in the sidebar body", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("native", "full") });
  expect(app.shows("id:native-sidebar-bar >> id:native-brand-mark")).toBe(true);
  // No left inset, no slot: the 192 pt pane holds the full block (97 pt).
  expect(app.shows("id:native-sidebar-bar >> text:Northwind")).toBe(true);
  expect(app.shows("id:native-sidebar-bar >> text:Mail")).toBe(true);
  expect(app.shows("id:native-sidebar >> id:native-brand-mark")).toBe(false);
  expect(app.shows("id:native-sidebar >> text:Northwind")).toBe(false);
  expect(app.shows("id:native-toolbar-brand")).toBe(false);
  // The sidebar overlay keeps only the search row; the collapse control stays in
  // the sidebar TitleBar pane.
  expect(app.shows("id:native-sidebar-search")).toBe(true);
  expect(app.shows("id:native-sidebar-header >> label:Collapse sidebar")).toBe(true);
});

test("NativeShell sidebar pane shrinks the brand to the mark when a sidebarHeader slot shares it", async () => {
  // The slot's own control takes the pane's leftover room: the full block no
  // longer fits and its name/subtitle would ellipsis-clip, so the mark only.
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("native", "full", false, { slot: true }) });
  expect(app.shows("id:native-sidebar-header >> id:native-brand-mark")).toBe(true);
  expect(app.shows("id:brand-sidebar-header")).toBe(true);
  expect(app.shows("id:native-sidebar-header >> text:Northwind")).toBe(false);
  expect(app.shows("id:native-sidebar >> id:native-brand-mark")).toBe(false);
});

for (const slot of [false, true] as const) {
  test(`NativeShell sidebar pane shrinks the brand to the mark on a real-host left inset of 77 pt${slot ? " (with sidebarHeader slot)" : ""}`, async () => {
    // On macOS the native TitleBar adds titleBar().left (≈77 pt) as padding at
    // the window's left edge; the 192 pt sidebar pane cannot hold the full
    // brand block after it. Headless reports left 0, so the inset is driven
    // through the nsh/desktop stand-in. The mark stays non-shrinking at its
    // 24 pt width and the slot container takes the leftover room.
    const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("native", "full", false, { slot, left: 77 }) });
    expect(app.shows("id:native-sidebar-header >> id:native-brand-mark")).toBe(true);
    expect(app.shows("id:native-sidebar-header >> text:Northwind")).toBe(false);
    expect(app.shows("id:native-sidebar-header >> text:Mail")).toBe(false);
    expect(app.layout("id:native-sidebar-brand")?.width).toBe(24);
    // The toggle and the slot still render.
    expect(app.shows("id:native-sidebar-header >> label:Collapse sidebar")).toBe(true);
    if (slot) expect(app.shows("id:native-sidebar-slot >> id:brand-sidebar-header")).toBe(true);
  });
}

for (const shell of ["native", "unified"] as const) {
  for (const left of [0, 77] as const) {
    test(`${shell} sidebar pane: a wide sidebarHeader slot is clipped in its container and never overlaps the mark or the pane edge (left ${left})`, async () => {
      // A 75 pt+ slot is wider than the 48 pt nominal reserve. The mark must
      // keep its full width (`ShellBrandBlock` wraps the mark in a
      // non-shrinking `flexShrink: 0` holder — without it the brand wrapper
      // collapses to width 0 and the mark paints under the slot), while the
      // brand wrapper stays shrinkable so a long name ellipsizes; the slot
      // container takes the leftover room, shrinks and clips its single line
      // (minWidth: 0, flexShrink: 1, overflow: hidden). This test fails if the
      // slot container loses minWidth: 0 / flexShrink: 1 / overflow: hidden or
      // if the slot's own clipping wiring is dropped.
      const app = await open(FIXTURE, { ...WIDE, modules: modulesFor(shell, "full", false, { wideSlot: true, ...(left ? { left } : {}) }) });
      const prefix = shell === "native" ? "native" : "unified";
      const pane = app.layout(`id:${prefix}-sidebar-bar`);
      const header = app.layout(`id:${prefix}-sidebar-header`);
      const mark = app.layout(`id:${prefix}-brand-mark`);
      const brand = app.layout(`id:${prefix}-sidebar-brand`);
      const slotWrap = app.layout(`id:${prefix}-sidebar-slot`);
      const slot = app.layout("id:brand-wide-slot");
      const slotText = app.layout("id:brand-wide-slot-text");
      expect(mark).not.toBeNull();
      expect(brand).not.toBeNull();
      expect(slotWrap).not.toBeNull();
      expect(slot).not.toBeNull();
      expect(slotText).not.toBeNull();
      // The mark keeps its full width (24 Native / 20 Unified), never 0: a
      // shrunk brand wrapper (width 0) would let the mark paint under the slot.
      expect(mark!.width).toBe(shell === "native" ? 24 : 20);
      // The brand wrapper is the mark (logo) or the full block (wide room).
      expect(brand!.width).toBeGreaterThanOrEqual(mark!.width);
      expect(app.shows(`id:${prefix}-sidebar-bar >> text:Northwind`)).toBe(brand!.width > mark!.width);
      // The slot container starts after the brand and ends inside the pane.
      expect(slotWrap!.x).toBeGreaterThanOrEqual(mark!.x + mark!.width);
      expect(slotWrap!.x + slotWrap!.width).toBeLessThanOrEqual((header ?? pane)!.x + (header ?? pane)!.width + 0.5);
      // The wide slot content is clipped by the container instead of painting
      // over the mark or past the pane: clipped, and its own width exceeds the
      // container's.
      expect(slot!.width).toBeGreaterThan(slotWrap!.width);
      expect(slot!.clipped).toBe(true);
      expect(slotText!.clipped).toBe(true);
      // No overlap between the mark and the slot container.
      expect(overlaps(mark, slotWrap)).toBe(false);
    });
  }
}

for (const shell of ["native", "unified"] as const) {
  for (const left of [0, 77] as const) {
    for (const slot of [false, true] as const) {
      if (left === 77 && slot) continue;
      test(`${shell} sidebar pane: a long brand name ellipsizes inside the pane and the mark keeps its width (left ${left}${slot ? ", with sidebarHeader slot" : ""})`, async () => {
        // A long brand name must shrink/ellipsize inside the sidebar brand
        // wrapper while the mark keeps its full width: the wrapper's right edge
        // stays inside the pane (a non-shrinking wrapper overflows the pane and
        // there is no ellipsis). The fixture picks the long name per shell.
        const app = await open(FIXTURE, { ...WIDE, modules: modulesFor(shell, "full", false, { long: true, slot, ...(left ? { left } : {}) }) });
        const prefix = shell === "native" ? "native" : "unified";
        const pane = app.layout(`id:${prefix}-sidebar-bar`);
        const brand = app.layout(`id:${prefix}-sidebar-brand`);
        const mark = app.layout(`id:${prefix}-brand-mark`);
        expect(pane).not.toBeNull();
        expect(brand).not.toBeNull();
        expect(mark).not.toBeNull();
        // The mark keeps its full width (24 Native / 20 Unified), never 0.
        expect(mark!.width).toBe(shell === "native" ? 24 : 20);
        // The brand wrapper starts at the toggle side, holds the mark and ends
        // inside the pane (a non-shrinking wrapper with a long name overflows
        // the pane: it has no ellipsis).
        expect(brand!.width).toBeGreaterThanOrEqual(mark!.width);
        expect(brand!.x + brand!.width).toBeLessThanOrEqual(pane!.x + pane!.width + 0.5);
        expect(brand!.x).toBeGreaterThanOrEqual(pane!.x);
        // The sidebar fitting decides mark-only vs full per pane room: Native
        // with a slot or the 77 pt inset is mark-only; Unified keeps the full
        // block with a slot at left 0 but shrinks to the mark at left 77.
        const expectsFull = shell === "unified" ? !left : !slot && !left;
        const longName = shell === "native" ? "Northwind Mail Archive" : "Northwind International Freight and Logistics";
        expect(app.shows(`id:${prefix}-sidebar-bar >> text:${longName}`)).toBe(expectsFull);
        expect(app.shows(`id:${prefix}-sidebar-bar >> text:Northwind`)).toBe(false);
        if (expectsFull) expect(brand!.width).toBeGreaterThan(mark!.width);
        else expect(brand!.width).toBe(mark!.width);
        if (slot) {
          const slotWrap = app.layout(`id:${prefix}-sidebar-slot`);
          expect(slotWrap).not.toBeNull();
          // Both the brand and the slot fit: the slot starts after the brand
          // and ends inside the pane; no overlap.
          expect(slotWrap!.x).toBeGreaterThanOrEqual(brand!.x + brand!.width - 0.5);
          expect(slotWrap!.x + slotWrap!.width).toBeLessThanOrEqual(pane!.x + pane!.width + 0.5);
          expect(overlaps(brand, slotWrap)).toBe(false);
        }
      });
    }
  }
}

test("NativeShell brandMode logo: only the mark renders in the sidebar pane", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("native", "logo") });
  expect(app.shows("id:native-sidebar-bar >> id:native-brand-mark")).toBe(true);
  expect(app.shows("text:Northwind")).toBe(false);
  expect(app.shows("text:Mail")).toBe(false);
  expect(app.shows("id:native-sidebar >> id:native-brand-mark")).toBe(false);
});

test("NativeShell brandMode none: no brand, toggle and slots remain", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("native", "none", false, { slot: true }) });
  expect(app.shows("id:native-brand-mark")).toBe(false);
  expect(app.shows("text:Northwind")).toBe(false);
  expect(app.shows("id:native-sidebar-header >> label:Collapse sidebar")).toBe(true);
  expect(app.shows("id:native-sidebar-header >> id:brand-sidebar-header")).toBe(true);
  expect(app.shows("id:brand-actions")).toBe(true);
});

test("NativeShell collapsed wide moves the brand into the toolbar and centers the title", async () => {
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

test("NativeShell wide expanded window centers the toolbar title in its pane", async () => {
  const app = await open(FIXTURE, { ...WIDE, modules: modulesFor("native", "full") });
  const title = app.layout("id:native-shell-title");
  const region = app.layout("id:native-title-region");
  const brand = app.layout("id:native-sidebar-brand");
  const actions = app.layout("id:brand-actions");
  expect(title).not.toBeNull();
  expect(region).not.toBeNull();
  expect(brand).not.toBeNull();
  expect(actions).not.toBeNull();
  expect(Math.abs(centerOf(title) - centerOf(region))).toBeLessThanOrEqual(8);
  expect(overlaps(title, brand)).toBe(false);
  expect(overlaps(title, actions)).toBe(false);
});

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
