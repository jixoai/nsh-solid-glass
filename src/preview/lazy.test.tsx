// Preview lazy loading tests: the deferred specimen group shows the Solid
// Glass loading pane then the real specimen; the registry keeps a stable
// renderer identity per entry; preloadSpecimen resolves the real group once
// and `specimenReady` reports it. The manifest/group table inventory check
// lives in manifest.test.ts.

import { expect, open, test } from "nsh/test";
import { preloadSpecimen, previewRenderers, rendererFor, PREVIEW_RENDERER_GROUPS, specimenReady } from "./registry";
import { PREVIEW_ENTRIES } from "./manifest";

test("preview registry: the group table equals each module's renderer keys and the manifest ids", async () => {
  // Every group's ids are exactly the keys of the module its loader resolves.
  for (const group of PREVIEW_RENDERER_GROUPS) {
    const loaded = await group.load();
    expect(Object.keys(loaded).sort().join(",")).toBe([...group.ids].sort().join(","));
  }
  // The union covers every manifest entry exactly once.
  const ids = PREVIEW_RENDERER_GROUPS.flatMap((group) => [...group.ids]);
  expect(new Set(ids).size).toBe(ids.length);
  expect([...ids].sort().join(",")).toBe(PREVIEW_ENTRIES.map((entry) => entry.id).sort().join(","));
  // One stable renderer function per entry, identical through rendererFor.
  expect(previewRenderers.Button).toBe(rendererFor("Button"));
  expect(previewRenderers.Button).toBe(previewRenderers.Button);
  expect(typeof previewRenderers.Button).toBe("function");
});

test("preview registry: preloadSpecimen resolves a group once and specimenReady reports it", async () => {
  // Preloading the same entry twice shares the resolved group; the state is
  // ready afterwards and an unknown id resolves to undefined without throwing.
  await preloadSpecimen("Dialog");
  await preloadSpecimen("Dialog");
  expect(specimenReady("Dialog")).toBe(true);
  expect(await preloadSpecimen("NoSuchEntry")).toBe(undefined);
  expect(specimenReady("NoSuchEntry")).toBe(false);
});

test("preview fixture: the loading pane shows while the group is pending and the specimen mounts once resolved", async () => {
  const app = await open("../../PreviewLazy.fixture.tsx", { width: 900, height: 600, platform: "macos", reducedMotion: true });
  // Stable identity is reported at mount; the registry group is pending until
  // preloaded (the fixture starts no registry preload at mount).
  expect(app.shows("text:identity:stable")).toBe(true);
  expect(app.shows("text:registry-ready:false")).toBe(true);

  // Pending specimen: the Solid Glass loading pane (kit Spinner + label) sits
  // in the specimen slot; the real specimen is absent.
  expect(app.shows("id:preview-loading-Button")).toBe(true);
  expect(app.shows("id:preview-loading-Button-spinner")).toBe(true);
  expect(app.texts()).toContain("Loading specimen");
  expect(app.accessibility("id:preview-loading-Button")?.role).toBe("status");
  expect(app.texts()).not.toContain("Presses: 0");

  // Resolve the deferred group: the pane leaves and the real Button specimen
  // mounts (its live press readout is the whole specimen).
  await app.press("Resolve group");
  await app.waitUntil(() => app.texts().includes("Presses: 0"));
  expect(app.shows("id:preview-loading-Button")).toBe(false);
  expect(app.shows("id:probe-lazy-specimen >> id:preview-button")).toBe(true);
  // Pressing the mounted specimen still works (the lazy wrapper only swaps the
  // child; the real component keeps its own state).
  await app.press("id:probe-lazy-specimen >> label:Install component");
  expect(app.texts()).toContain("Presses: 1");

  // Preload the real registry group: `specimenReady` becomes true and the
  // deferred fixture's own resource was not resolved by it (separate).
  await app.press("Preload registry group");
  await app.waitUntil(() => app.texts().some((text) => text.startsWith("preload:true:")));
});
