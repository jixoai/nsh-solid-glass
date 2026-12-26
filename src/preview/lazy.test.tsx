// Preview lazy loading tests: the deferred specimen group shows the Solid
// Glass loading pane then the real specimen; the registry keeps a stable
// renderer identity per entry; preloadSpecimen resolves the real group once
// and `specimenReady` reports it. The manifest/group table inventory check
// lives in manifest.test.ts.

import { expect, open, test } from "nsh/test";
import { preloadSpecimen, preloadSpecimenGroup, previewRenderers, rendererFor, PREVIEW_RENDERER_GROUPS, specimenReady } from "./registry";
import { PREVIEW_ENTRIES } from "./manifest";

// Captured at module load, before any test/mount runs: the functions must be
// the same objects afterwards.
const firstButton = rendererFor("Button");
const firstRegistry = previewRenderers.Button;
const firstDialog = rendererFor("Dialog");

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
  // One stable renderer function per entry: the function read at load time is
  // still the function rendererFor returns now and after every group loader
  // has run above.
  expect(typeof firstButton).toBe("function");
  expect(rendererFor("Button")).toBe(firstButton);
  expect(previewRenderers.Button).toBe(firstButton);
  expect(rendererFor("Dialog")).toBe(firstDialog);
  for (const entry of PREVIEW_ENTRIES) {
    expect(typeof previewRenderers[entry.id]).toBe("function");
    expect(rendererFor(entry.id)).toBe(previewRenderers[entry.id]);
  }
});

test("preview registry: preloadSpecimen resolves a group once, specimenReady reports it, prototype names resolve safely, and prevention keeps renderer identity", async () => {
  // Prototype names never resolve to an inherited member or throw.
  expect(await preloadSpecimen("toString")).toBe(undefined);
  expect(await preloadSpecimen("__proto__")).toBe(undefined);
  expect(await preloadSpecimenGroup("constructor")).toBe(undefined);
  expect(await preloadSpecimenGroup("hasOwnProperty")).toBe(undefined);
  expect(specimenReady("toString")).toBe(false);
  expect(rendererFor("toString")).toBe(undefined);

  // Preloading the same entry twice shares the resolved group; the state is
  // ready afterwards and an unknown id resolves to undefined without throwing.
  await preloadSpecimen("Dialog");
  await preloadSpecimen("Dialog");
  expect(specimenReady("Dialog")).toBe(true);
  expect(await preloadSpecimen("NoSuchEntry")).toBe(undefined);
  expect(specimenReady("NoSuchEntry")).toBe(false);

  // Preload changed no renderer's identity: the function for Button and Dialog
  // is still the one captured before any preload or mount.
  expect(rendererFor("Button")).toBe(firstButton);
  expect(previewRenderers.Button).toBe(firstRegistry);
  expect(rendererFor("Dialog")).toBe(firstDialog);
});

test("preview fixture: the loading pane shows while the group is pending and the specimen mounts once resolved", async () => {
  const app = await open("../../PreviewLazy.fixture.tsx", { width: 900, height: 600, platform: "macos", reducedMotion: true });
  // The render-time identity readout compares against the module-load baseline;
  // the registry group is pending until preloaded (the fixture starts no
  // registry preload at mount).
  expect(app.shows("id:probe-identity")).toBe(true);
  expect(app.texts()).toContain("identity:stable");
  expect(app.texts()).toContain("rerenders:0");
  expect(app.accessibility("id:probe-registry-ready")?.name).toBe("registry-ready:false");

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

  // Re-render the fixture: the render-time identity readout still reports the
  // same function (no churn across a re-render).
  await app.press("Rerender");
  await app.waitUntil(() => app.texts().includes("rerenders:1"));
  expect(app.texts()).toContain("identity:stable");

  // Preload the real registry group: `specimenReady` becomes true, identity
  // stays stable after the group resolved, and the deferred fixture's own
  // resource was not resolved by it (separate).
  await app.press("Preload registry group");
  await app.waitUntil(() => app.texts().some((text) => text.startsWith("preload:true:")));
  expect(app.texts()).toContain("identity:stable");
  expect(app.accessibility("id:probe-registry-ready")?.name).toBe("registry-ready:true");
});
