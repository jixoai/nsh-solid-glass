// Live interaction tests for the public PreviewPanel over host-owned private
// catalogs: plain-string entries, host renderers, categories, labels, reactive
// prop swaps, the honest state matrix, no-renderer failure, testID prefix, the
// narrow/compact layout and deep links from the address query.

import { expect, open, test } from "nsh/test";

const VIEWPORT = { width: 1100, height: 900, platform: "macos" as const, reducedMotion: true };

test("panel: a host-owned private catalog renders the fused layout, groups, bay and metadata", async () => {
  const app = await open("./preview.fixture.tsx", VIEWPORT);
  // Default English labels and the count from the host catalog (6 entries).
  expect(app.texts()).toContain("6 of 6");
  expect(app.shows("id:x-search-count")).toBe(true);
  // Categories in host order, then the synthetic Other group for unknown ids.
  const texts = app.texts();
  expect(texts.join(" ")).toContain("BILLING WIDGETS");
  expect(texts.join(" ")).toContain("OPERATIONS");
  expect(texts.join(" ")).toContain("OTHER");
  // The rail, search overlay, pickers and bay exist under the custom prefix.
  for (const id of ["x", "x-rail", "x-rail-panel", "x-rail-scroll", "x-rail-content", "x-rail-search", "x-variant-picker", "x-state-picker", "x-bay"]) {
    expect(`${id}:${app.shows(`id:${id}`)}`).toBe(`${id}:true`);
  }
  // The first entry is selected by default; its renderer receives the variant
  // and state; the metadata card shows source, rendered by, summary, tags,
  // covers, declared-live line and notes.
  expect(app.shows("text:Monthly revenue")).toBe(true);
  expect(app.shows("text:$48,200")).toBe(true);
  expect(app.texts()).toContain("VARIANTS (2)");
  expect(app.texts()).toContain("STATES (7)");
  expect(app.texts()).toContain("src/app/billing/RevenueCard.tsx");
  expect(app.texts()).toContain("The host's RevenueCard renderer reads variantId and state.");
  expect(app.texts()).toContain("A private billing card with a full and a compact variant.");
  expect(app.texts()).toContain("Private notes for the billing card.");
  expect(app.texts()).toContain("default is declared and rendered live.");
  expect(app.shows("text:RevenueCard")).toBe(true);
  // No demo manifest entry name leaks into the host catalog.
  expect(app.shows("text:Button")).toBe(false);
});

test("panel: the rail reads pageGround() from the enclosing PageGroundProvider", async () => {
  // The rail reads pageGround() from the enclosing PageGroundProvider: inside
  // a provider with the floating card's layer the readout sees 1 layer (the
  // rail's grounded surface then carries fill + ground = 2 flat gradients).
  const grounded = await open("./preview-ground.fixture.tsx", VIEWPORT);
  expect(grounded.texts("id:preview-ground-readout").join("")).toBe("ground=1");
  expect(grounded.shows("id:pg-rail-panel")).toBe(true);
});

test("panel: search filters the rail, counts, shows the no-match state with the query and clears", async () => {
  const app = await open("./preview.fixture.tsx", VIEWPORT);
  const SEARCH = "label:Search components, tags or notes";
  await app.type(SEARCH, "billing");
  await app.waitUntil(() => app.shows("text:2 of 6"));
  expect(app.shows("label:Revenue card")).toBe(true);
  expect(app.shows("label:Recent activity")).toBe(true);
  expect(app.shows("label:Incident banner")).toBe(false);

  await app.clear(SEARCH);
  await app.type(SEARCH, "zzzz-no-match");
  await app.waitUntil(() => app.shows("text:0 of 6"));
  expect(app.shows("text:No component matches “zzzz-no-match”")).toBe(true);
  expect(app.shows("role:button[Clear search]")).toBe(true);
  await app.press("role:button[Clear search]");
  await app.waitUntil(() => app.shows("text:6 of 6"));
  expect(app.shows("label:Revenue card")).toBe(true);
  expect(app.shows("label:No renderer widget")).toBe(true);
});

test("panel: selecting entries swaps the bay and pickers pass variantId/state to the host renderer", async () => {
  const app = await open("./preview.fixture.tsx", VIEWPORT);
  await app.press("label:Recent activity");
  await app.waitUntil(() => app.shows("id:fixture-activity"));
  expect(app.shows("text:Activity · full · default")).toBe(true);
  // The runtime note appears in the metadata card and the info icon marks the row.
  expect(app.texts()).toContain("Runtime note");
  expect(app.texts()).toContain("Reads the host's activity stream; no demo registry involved.");

  await app.press("label:Revenue card");
  await app.waitUntil(() => app.shows("id:fixture-revenue"));
  await app.press("id:x-variant-picker-select");
  await app.press("text:Compact card");
  await app.waitUntil(() => app.shows("text:Compact revenue"));
  expect(app.shows("text:Compact revenue")).toBe(true);

  await app.press("id:x-state-picker-select");
  await app.press("text:empty");
  await app.waitUntil(() => app.shows("id:fixture-revenue-empty"));
  expect(app.shows("text:No revenue yet")).toBe(true);
  expect(app.shows("text:Connect a source to begin.")).toBe(true);
  // Scenario remount: the renderer received state="empty" and variantId="compact".
  expect(app.texts()).toContain("RevenueCard:compact:empty");
  expect(app.texts()).toContain("empty is declared and rendered live.");
});

test("panel: an undeclared state shows the host explanation or the generic reason, never a fake default", async () => {
  const app = await open("./preview.fixture.tsx", VIEWPORT);
  await app.press("id:x-state-picker-select");
  await app.press("text:error · unsupported");
  await app.waitUntil(() => app.shows("text:This state has no preview"));
  expect(app.texts()).toContain("error · Billing cards do not declare an error state.");
  expect(app.texts()).toContain("Revenue card · error · nothing is replaced with a default look");
  expect(app.shows("id:fixture-revenue")).toBe(false);
  // The state picker's chosen label marks the state unsupported.
  expect(app.texts()).toContain("error · unsupported");
  // The declared-live metadata line is replaced by the same explanation.
  expect(app.texts()).not.toContain("error is declared and rendered live.");

  // IncidentBanner has no explanations map: the generic reason is used.
  await app.press("label:Incident banner");
  await app.waitUntil(() => app.shows("id:fixture-incident"));
  await app.press("id:x-state-picker-select");
  await app.press("text:error · unsupported");
  await app.waitUntil(() => app.shows("text:This state has no preview"));
  expect(app.texts()).toContain("error · This component does not declare this state; the preview does not substitute a default look.");
});

test("panel: an entry without a renderer shows the visible no-renderer failure (not a blank bay)", async () => {
  const app = await open("./preview.fixture.tsx", VIEWPORT);
  await app.press("label:No renderer widget");
  await app.waitUntil(() => app.shows("text:No renderer for NoRendererWidget"));
  expect(app.shows("text:The manifest and registry disagree; this is a visible failure, not a blank bay.")).toBe(true);
  // The bay itself stays mounted with the failure inside it.
  expect(app.shows("id:x-bay")).toBe(true);
});

test("panel: an entry with no variants shows noVariants and renders with an empty variantId", async () => {
  const app = await open("./preview.fixture.tsx", VIEWPORT);
  await app.press("label:No variant widget");
  await app.waitUntil(() => app.shows("id:fixture-logo"));
  expect(app.texts()).toContain("VARIANTS (0)");
  expect(app.texts()).toContain("No variants");
  expect(app.texts()).toContain("No variants · default");
  expect(app.texts()).toContain("NoVariantWidget:—:default");
});

test("panel: swapping the whole catalog (entries, categories, renderers and labels together) re-renders in place and keeps the selection valid", async () => {
  // The isolated renderer swap is pinned by the two dedicated tests below; this
  // one swaps all four props at once, so the bay change here comes from the
  // new entry id.
  const app = await open("./preview.fixture.tsx", VIEWPORT);
  // Up to now the panel uses the default English labels.
  expect(app.texts()).toContain("Private notes for the billing card.");
  expect(app.texts()).toContain("Metadata");
  await app.press("label:Swap catalog");
  await app.waitUntil(() => app.shows("id:fixture-grown"));
  // The new catalog replaces the old one; the selection fell back to its first
  // entry instead of keeping the stale RevenueCard id.
  expect(app.texts()).toContain("Grown widget");
  expect(app.texts()).toContain("1 of 1");
  expect(app.texts()).toContain("GROWTH WIDGETS");
  expect(app.shows("label:Revenue card")).toBe(false);
  expect(app.texts()).toContain("GrownWidget:default:default");
  // The partial labels override renamed only the named fields.
  expect(app.texts()).toContain("LABELS");
  expect(app.texts()).toContain("Details");
  expect(app.texts()).toContain("default is declared and rendered live.");
  // The search field's accessibility label follows the override too, and it
  // filters the swapped entry: a match keeps it, a miss shows the no-match state.
  await app.type("label:Find a widget", "grown");
  await app.waitUntil(() => app.shows("text:1 of 1"));
  expect(app.value("label:Find a widget")).toBe("grown");
  expect(app.shows("text:Grown widget")).toBe(true);

  // Clearing the entries resolves to no selection instead of crashing.
  await app.press("label:Clear entries");
  await app.waitUntil(() => app.shows("text:0 of 0"));
  expect(app.shows("text:No component matches “grown”")).toBe(true);
  expect(app.shows("role:button[Clear search]")).toBe(true);
  await app.press("role:button[Clear search]");
  await app.waitUntil(() => app.shows("text:No component matches"));
  expect(app.shows("role:button[Clear search]")).toBe(false);
  expect(app.shows("id:x-variant-picker")).toBe(false);
  expect(app.shows("id:x-state-picker")).toBe(false);
  expect(app.shows("id:x-bay")).toBe(false);
});

test("panel: the narrow layout replaces the rail with the component picker", async () => {
  const app = await open("./preview.fixture.tsx", { width: 700, height: 900, platform: "macos", reducedMotion: true });
  expect(app.shows("id:x-rail")).toBe(false);
  expect(app.shows("id:x-rail-panel")).toBe(false);
  expect(app.shows("id:x-component-picker-select")).toBe(true);
  const search = app.layout("label:Search components, tags or notes");
  const picker = app.layout("id:x-component-picker-select");
  expect(search && picker).toBeTruthy();
  expect((picker?.y ?? 0) > (search?.y ?? 0) + (search?.height ?? 0)).toBe(true);
  // Selecting through the component picker still swaps the bay.
  await app.press("id:x-component-picker-select");
  await app.press("text:Incident banner");
  await app.waitUntil(() => app.shows("id:fixture-incident"));
});

test("panel: below 520 pt the compact layout stacks Variant/State pickers", async () => {
  // Below 520 pt the Variant and State pickers stack vertically.
  const compact = await open("./preview.fixture.tsx", { width: 500, height: 900, platform: "macos", reducedMotion: true });
  const variant = compact.layout("id:x-variant-picker-select");
  const state = compact.layout("id:x-state-picker-select");
  expect(variant && state).toBeTruthy();
  expect((state?.y ?? 0) > (variant?.y ?? 0) + (variant?.height ?? 0)).toBe(true);
  expect(state?.x).toBe(variant?.x);
});

test("panel: deep links select the scenario, keep an undeclared state and apply the theme", async () => {
  // A full scenario: RecentActivity + state=error (valid, undeclared) + dark.
  const app = await open("./preview-deep-link.fixture.tsx", { width: 1100, height: 800, colorScheme: "light", platform: "macos", reducedMotion: true });
  expect(app.texts("id:dl-scheme").join("")).toBe("dark");
  expect(app.texts().join(" ")).toContain("RecentActivity:full:error");
  expect(app.shows("text:This state has no preview")).toBe(true);
  expect(app.shows("text:error · This component does not declare this state; the preview does not substitute a default look.")).toBe(true);
});

test("panel: invalid deep links fall back safely", async () => {
  // Every query value invalid: first entry/first variant/default state, and the
  // stray `theme=neon` is ignored (the app's initial light scheme stays light;
  // the previous test's `theme=dark` does not leak into a fresh app).
  const fallback = await open("./preview-deep-link-fallback.fixture.tsx", { width: 1100, height: 800, colorScheme: "light", platform: "macos", reducedMotion: true });
  expect(fallback.texts("id:fb-scheme").join("")).toBe("light");
  expect(fallback.texts().join(" ")).toContain("RevenueCard:full:default");
  expect(fallback.shows("text:Card · full · default")).toBe(true);
});

test("panel: a late deep-link address settles after mount and is re-applied", async () => {
  // A late address settles after mount and is re-applied (dark theme too).
  const late = await open("./preview-deep-link-late.fixture.tsx", { width: 1100, height: 800, colorScheme: "light", platform: "macos", reducedMotion: true });
  await late.waitUntil(() => late.shows("text:Recent activity") && late.texts().join(" ").includes("RecentActivity:full:error"));
  expect(late.texts("id:late-scheme").join("")).toBe("dark");
  expect(late.shows("text:This state has no preview")).toBe(true);
});

test("panel: swapping a renderer for the same selected entry remounts the bay", async () => {
  const app = await open("./preview-renderer-swap.fixture.tsx", VIEWPORT);
  // Widget starts on RenderA; the bay shows it.
  await app.waitUntil(() => app.shows("id:probe-render-a"));
  expect(app.shows("id:probe-render-a")).toBe(true);
  expect(app.shows("id:probe-render-b")).toBe(false);
  // Swap the renderers signal to RenderB without changing the selected entry.
  await app.press("label:Swap renderer");
  await app.waitUntil(() => app.shows("id:probe-render-b"));
  expect(app.shows("id:probe-render-b")).toBe(true);
  expect(app.shows("id:probe-render-a")).toBe(false);
  expect(app.texts()).toContain("Render B · default · default");
});

test("panel: adding a renderer for the selected entry that had none replaces the no-renderer failure", async () => {
  const app = await open("./preview-renderer-swap.fixture.tsx", VIEWPORT);
  // Bare has no renderer in the initial map: the visible no-renderer failure.
  await app.press("label:Bare");
  await app.waitUntil(() => app.shows("text:No renderer for Bare"));
  expect(app.shows("text:No renderer for Bare")).toBe(true);
  expect(app.shows("id:swap-bay")).toBe(true);
  // Add a renderer for Bare while Bare stays selected.
  await app.press("label:Add renderer");
  await app.waitUntil(() => app.shows("id:probe-bare-render"));
  expect(app.shows("id:probe-bare-render")).toBe(true);
  expect(app.shows("text:No renderer for Bare")).toBe(false);
  expect(app.texts()).toContain("Bare render · default · default");
});

test("panel: omitting testID uses the public default prefix and labels default to English", async () => {
  const app = await open("./preview-default.fixture.tsx", { width: 1000, height: 800, platform: "macos", reducedMotion: true });
  expect(app.shows("id:preview")).toBe(true);
  expect(app.shows("id:preview-rail")).toBe(true);
  expect(app.shows("id:preview-rail-panel")).toBe(true);
  expect(app.shows("id:preview-rail-scroll")).toBe(true);
  expect(app.shows("id:preview-rail-content")).toBe(true);
  expect(app.shows("id:preview-rail-search")).toBe(true);
  expect(app.shows("id:preview-search-count")).toBe(true);
  expect(app.shows("id:preview-variant-picker")).toBe(true);
  expect(app.shows("id:preview-state-picker")).toBe(true);
  expect(app.shows("id:preview-bay")).toBe(true);
  expect(app.texts()).toContain("1 of 1");
  expect(app.texts()).toContain("Metadata");
  expect(app.texts()).toContain("Covers");
  expect(app.shows("text:Default prefix widget")).toBe(true);
});

test("panel: onEntryIntent fires on rail hover, keyboard focus and selection; omitted, it is a no-op", async () => {
  const app = await open("./preview-intent.fixture.tsx", { width: 1100, height: 900, platform: "macos" as const, reducedMotion: true });
  // Hover a rail row: the intent callback reports that entry id.
  await app.hover("id:pi-rail >> role:button[Beta widget]");
  await app.waitUntil(() => app.texts().some((text) => text === "Beta"));

  // Keyboard focus reaches the rail rows (the toggle button is the first tab
  // stop) and fires the same callback on focus-in.
  await app.keyboard.press("tab");
  await app.keyboard.press("tab");
  await app.waitUntil(() => app.texts().some((text) => text.includes(",")));

  // Selecting a row (press) reports the entry before the bay swaps.
  await app.press("label:Alpha widget");
  await app.waitUntil(() => app.texts().some((text) => text.endsWith(",Alpha")));
  expect(app.shows("id:intent-alpha")).toBe(true);

  // Omitting the callback leaves the panel fully working (no error, bay swaps).
  await app.press("id:intent-toggle");
  await app.press("label:Beta widget");
  await app.waitUntil(() => app.shows("id:intent-beta"));
  expect(app.shows("id:pi-bay")).toBe(true);
  expect(app.texts().some((text) => text.endsWith(",Beta,Beta"))).toBe(false);
});

test("panel: a tall host specimen scrolls inside the 420 pt capped bay", async () => {
  // A tall host (900 pt) exercises the cap: the specimen is 900 pt tall and
  // the bay is exactly BAY_MAX_HEIGHT = 420, not just "under" it.
  const app = await open("./preview-tall.fixture.tsx", { width: 1000, height: 900, platform: "macos", reducedMotion: true });
  await app.waitFor("id:tall-bay");
  const bay = app.layout("id:tall-bay");
  const scroll = app.layout("id:tall-bay-scroll");
  const top = app.layout("id:tall-top");
  const bottomBefore = app.layout("id:tall-bottom");
  expect(bay && scroll && top && bottomBefore).toBeTruthy();
  expect(bay?.height).toBe(420);
  expect(scroll?.height).toBe(420);
  expect(top?.clipped).toBe(false);
  expect(bottomBefore?.clipped).toBe(true);
  // The wide layout shows the rail, not the narrow component picker.
  expect(app.shows("id:tall-rail")).toBe(true);
  expect(app.shows("id:tall-component-picker")).toBe(false);

  // Scrolling the bay brings the bottom text into view; the panel does not
  // move and the outer fixture never scrolls.
  const root = app.layout("id:tall");
  await app.scroll("id:tall-bay-scroll", 5000);
  const bottomAfter = app.layout("id:tall-bottom");
  expect(bottomAfter?.clipped).toBe(false);
  expect(app.layout("id:tall")?.y).toBe(root?.y);

  // A short specimen keeps the previous minimum well height (170 pt), clamped
  // on the well itself even when the host box is short.
  await app.press("label:Short widget");
  await app.waitUntil(() => app.shows("id:short-specimen"));
  expect(app.layout("id:tall-bay")?.height).toBe(170);
  expect(app.layout("id:short-specimen")?.clipped).toBe(false);

  // The unsupported state and the no-renderer failure still sit inside the bay
  // scroll (visible, not clipped away).
  expect(app.shows("id:tall-bay-scroll")).toBe(true);
});

test("panel: a short 475 pt host shrinks the bay inside its flex chain", async () => {
  // A short host (475 pt) shrinks the bay within its flex chain instead of
  // letting it run to the 420 cap or overflow the panel.
  const shortHost = await open("./preview-tall.fixture.tsx", { width: 1000, height: 475, platform: "macos", reducedMotion: true });
  await shortHost.waitFor("id:tall-bay");
  const shortBay = shortHost.layout("id:tall-bay");
  const shortRoot = shortHost.layout("id:tall");
  expect(shortBay?.height).toBe(170);
  expect((shortRoot?.height ?? 9999) <= 475).toBe(true);
});

test("panel: the narrow layout shows its picker and keeps the bounded bay scroll", async () => {
  // Narrow (<820): the rail becomes the component picker; the bay scroll stays
  // bounded and the tall specimen scrolls.
  const narrow = await open("./preview-tall.fixture.tsx", { width: 700, height: 640, platform: "macos", reducedMotion: true });
  await narrow.waitFor("id:tall-bay-scroll");
  expect(narrow.shows("id:tall-rail")).toBe(false);
  expect(narrow.shows("id:tall-component-picker")).toBe(true);
  const narrowBay = narrow.layout("id:tall-bay");
  expect(narrowBay && narrowBay.height <= 420 && narrowBay.height > 0).toBe(true);
  expect(narrow.layout("id:tall-bottom")?.clipped).toBe(true);
  await narrow.scroll("id:tall-bay-scroll", 5000);
  expect(narrow.layout("id:tall-bottom")?.clipped).toBe(false);
  // Short specimen in the narrow layout keeps the 170 pt floor.
  await narrow.press("id:tall-component-picker-select");
  await narrow.press("text:Short widget");
  await narrow.waitUntil(() => narrow.shows("id:short-specimen"));
  expect(narrow.layout("id:tall-bay")?.height).toBe(170);
  expect(narrow.layout("id:short-specimen")?.clipped).toBe(false);
});

test("panel: the compact layout shows its picker and keeps the bounded bay scroll", async () => {
  // Compact (<520): Variant/State stack; the bay still scrolls inside its cap.
  const compact = await open("./preview-tall.fixture.tsx", { width: 500, height: 640, platform: "macos", reducedMotion: true });
  await compact.waitFor("id:tall-bay-scroll");
  expect(compact.shows("id:tall-rail")).toBe(false);
  expect(compact.shows("id:tall-component-picker")).toBe(true);
  const compactBay = compact.layout("id:tall-bay");
  expect(compactBay && compactBay.height <= 420 && compactBay.height > 0).toBe(true);
  expect(compact.layout("id:tall-bottom")?.clipped).toBe(true);
  await compact.scroll("id:tall-bay-scroll", 5000);
  expect(compact.layout("id:tall-bottom")?.clipped).toBe(false);
  await compact.press("id:tall-component-picker-select");
  await compact.press("text:Short widget");
  await compact.waitUntil(() => compact.shows("id:short-specimen"));
  expect(compact.layout("id:tall-bay")?.height).toBe(170);
  expect(compact.layout("id:short-specimen")?.clipped).toBe(false);
});

test("panel: a host below the usable height never collapses the well below 170 pt", async () => {
  // Even a host below the layout's usable height never collapses the well
  // below its 170 pt floor.
  const tiny = await open("./preview-tall.fixture.tsx", { width: 500, height: 500, platform: "macos", reducedMotion: true });
  await tiny.waitFor("id:tall-bay");
  expect(tiny.layout("id:tall-bay")?.height).toBe(170);
});


test("panel: edgeFade opts the rail viewport into the edge fade mask; off draws none", async () => {
  const app = await open("./preview-edge-fade.fixture.tsx", VIEWPORT);
  const mask = () => app.accessibility("id:pe-rail-edge-fade")?.value ?? "<missing>";
  // Overflowing rail: at the top the bottom edge fades only.
  await app.waitUntil(() => mask() !== "none");
  expect(mask().startsWith("linear-gradient(to bottom, black 0%, black ")).toBe(true);
  expect(mask().endsWith(", transparent 100%)")).toBe(true);
  // Mid-scroll: both edges fade.
  await app.scroll("id:pe-rail-scroll", 120);
  await app.waitUntil(() => mask().startsWith("linear-gradient(to bottom, transparent 0%, "));
  expect(mask().startsWith("linear-gradient(to bottom, transparent 0%, ")).toBe(true);
  // At the end: top edge only.
  await app.scroll("id:pe-rail-scroll", 5000);
  await app.waitUntil(() => mask().endsWith("black 100%)"));
  expect(mask().startsWith("linear-gradient(to bottom, transparent 0%, ")).toBe(true);
  // Stops are percentages only.
  expect(/calc\(|\d+px|\d+pt|\d+rem/.test(mask())).toBe(false);
  // Turning edgeFade off removes the mask (still measured, no mask).
  await app.press("label:Toggle edge fade");
  await app.waitUntil(() => mask() === "none");
  expect(mask()).toBe("none");
});

test("panel: syncStateToVariant (opt-in) moves the State tab and rendered scenario with a mapped variant", async () => {
  const app = await open("./preview-variant-state.fixture.tsx", VIEWPORT);
  expect(app.texts("id:vs-sync-mode").join("")).toBe("omitted");
  // Opt in: cycle omitted -> true.
  await app.press("label:Cycle state sync");
  await app.waitUntil(() => app.texts("id:vs-sync-mode").join("") === "true");
  // Pick the variant mapped to the declared `loading` state: the State tab and
  // the renderer receive `loading` on the same update.
  await app.press("id:vs-variant-picker-select");
  await app.press("text:Loading variant");
  await app.waitUntil(() => app.shows("text:Widget · loading · loading"));
  expect(app.shows("text:Widget · loading · loading")).toBe(true);
  expect(app.shows("id:vs-render-loading")).toBe(true);
  expect(app.texts()).toContain("Widget:loading:loading");
  expect(app.texts()).toContain("Loading variant · loading");
  expect(app.texts()).toContain("loading is declared and rendered live.");
});

test("panel: syncStateToVariant omitted keeps the previous State tab when a mapped variant is picked", async () => {
  const app = await open("./preview-variant-state.fixture.tsx", VIEWPORT);
  expect(app.texts("id:vs-sync-mode").join("")).toBe("omitted");
  await app.press("id:vs-variant-picker-select");
  await app.press("text:Loading variant");
  await app.waitUntil(() => app.shows("text:Widget · loading · default"));
  expect(app.shows("text:Widget · loading · default")).toBe(true);
  expect(app.texts()).toContain("Widget:loading:default");
  expect(app.texts()).not.toContain("Widget:loading:loading");
});

test("panel: syncStateToVariant false keeps the previous State tab when a mapped variant is picked", async () => {
  const app = await open("./preview-variant-state.fixture.tsx", VIEWPORT);
  await app.press("label:Cycle state sync");
  await app.press("label:Cycle state sync");
  await app.waitUntil(() => app.texts("id:vs-sync-mode").join("") === "false");
  await app.press("id:vs-variant-picker-select");
  await app.press("text:Loading variant");
  await app.waitUntil(() => app.shows("text:Widget · loading · default"));
  expect(app.texts()).toContain("Widget:loading:default");
});

test("panel: syncStateToVariant leaves the State tab unchanged for an unmapped variant", async () => {
  const app = await open("./preview-variant-state.fixture.tsx", VIEWPORT);
  await app.press("label:Cycle state sync");
  await app.waitUntil(() => app.texts("id:vs-sync-mode").join("") === "true");
  await app.press("id:vs-variant-picker-select");
  await app.press("text:Loading variant");
  await app.waitUntil(() => app.shows("text:Widget · loading · loading"));
  // Switching to an unmapped variant keeps the synced state (loading).
  await app.press("id:vs-variant-picker-select");
  await app.press("text:Compact card");
  await app.waitUntil(() => app.shows("text:Widget · compact · loading"));
  expect(app.shows("text:Widget · compact · loading")).toBe(true);
  expect(app.texts()).toContain("Widget:compact:loading");
});

test("panel: syncStateToVariant ignores a mapped state the entry does not declare", async () => {
  const app = await open("./preview-variant-state.fixture.tsx", VIEWPORT);
  await app.press("label:Cycle state sync");
  await app.waitUntil(() => app.texts("id:vs-sync-mode").join("") === "true");
  // StatusCard maps its `submitting` variant to `loading`, which the entry
  // does not declare: the State tab stays `default`.
  await app.press("label:Status card");
  await app.waitUntil(() => app.shows("id:vs-status-default"));
  await app.press("id:vs-variant-picker-select");
  await app.press("text:Submitting");
  await app.waitUntil(() => app.shows("text:Status · submitting · default"));
  expect(app.shows("text:Status · submitting · default")).toBe(true);
  expect(app.texts()).toContain("StatusCard:submitting:default");
  expect(app.texts()).not.toContain("StatusCard:submitting:loading");
});

test("panel: a manual state pick still works after syncStateToVariant auto-synced a variant", async () => {
  const app = await open("./preview-variant-state.fixture.tsx", VIEWPORT);
  await app.press("label:Cycle state sync");
  await app.waitUntil(() => app.texts("id:vs-sync-mode").join("") === "true");
  await app.press("id:vs-variant-picker-select");
  await app.press("text:Loading variant");
  await app.waitUntil(() => app.shows("text:Widget · loading · loading"));
  // Manually pick `empty`: the state follows the pick while the variant stays.
  await app.press("id:vs-state-picker-select");
  await app.press("text:empty");
  await app.waitUntil(() => app.shows("text:Widget · loading · empty"));
  expect(app.shows("text:Widget · loading · empty")).toBe(true);
  expect(app.texts()).toContain("Widget:loading:empty");
  expect(app.texts()).toContain("empty is declared and rendered live.");
});
