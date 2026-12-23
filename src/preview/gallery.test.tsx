// Headless mount of every catalog entry. The manifest test proves the two
// inventories agree; this test proves every renderer the catalog points at
// actually mounts in the runtime, not just that the function exists.
import { expect, open, test } from "nsh/test";
import { PREVIEW_ENTRIES } from "./manifest";

test("gallery: every catalog entry renders a live specimen", async () => {
  // One tall viewport: every entry's testID stays on screen, so `shows` reads
  // the same tree a reviewer scrolls in the panel.
  const app = await open("../../PreviewGallery.fixture.tsx", { width: 1000, height: 40000 });
  const missing: string[] = [];
  for (const entry of PREVIEW_ENTRIES) {
    if (!app.shows(`id:preview-spec-${entry.id}`)) missing.push(entry.id);
  }
  expect(missing.join(",")).toBe("");
});

test("gallery: every declared state of a multi-state entry mounts a live specimen", async () => {
  // The declared matrix (129 pairs over 49 entries): each state is rendered for
  // real, not only the entry's first state. A throwing or missing cell fails
  // the mount or its own testID check.
  const app = await open("../../PreviewStates.fixture.tsx", { width: 1000, height: 40000 });
  const missing: string[] = [];
  for (const entry of PREVIEW_ENTRIES) {
    if (entry.states.length <= 1) continue;
    for (const state of entry.states) {
      if (!app.shows(`id:preview-state-${entry.id}-${state}`)) missing.push(`${entry.id}:${state}`);
    }
  }
  expect(missing.join(",")).toBe("");
});
