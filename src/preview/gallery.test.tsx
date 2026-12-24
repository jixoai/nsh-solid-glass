// Headless mount of every catalog entry. The manifest test proves the two
// inventories agree; this test proves every renderer the catalog points at
// actually mounts in the runtime, not just that the function exists.
import { expect, open, test } from "nsh/test";
import { PREVIEW_ENTRIES } from "./manifest";

/** One row of the camera's accessibility tree, flattened in tree order. */
type AccRow = {
  role: string | null;
  label: string | null;
  name: string;
  disabled: boolean;
  selected: boolean;
  busy: boolean;
  checked: string | null;
  pressed: string | null;
  expanded: boolean | null;
  value: string | null;
  current: string | null;
  level: number | null;
  description: string | null;
};
type LayoutNode = {
  type: string;
  testID?: string | null;
  frame: { x: number; y: number; width: number; height: number };
  children?: LayoutNode[];
};

function flattenAccess(node: any, out: AccRow[] = []): AccRow[] {
  out.push({
    role: node.role ?? null,
    label: node.label ?? null,
    name: node.name ?? "",
    disabled: node.disabled,
    selected: node.selected,
    busy: node.busy,
    checked: node.checked ?? null,
    pressed: node.pressed ?? null,
    expanded: node.expanded ?? null,
    value: node.value ?? null,
    current: node.current ?? null,
    level: node.level ?? null,
    description: node.description ?? null,
  });
  for (const child of node.children ?? []) flattenAccess(child, out);
  return out;
}

function findNode(nodes: LayoutNode[], id: string): LayoutNode | null {
  for (const node of nodes) {
    if (node.testID === id) return node;
    const hit = node.children ? findNode(node.children, id) : null;
    if (hit) return hit;
  }
  return null;
}

function collectIDs(nodes: LayoutNode[], out: string[] = []): string[] {
  for (const node of nodes) {
    if (node.testID) out.push(node.testID);
    if (node.children) collectIDs(node.children, out);
  }
  return out;
}

function collectTypes(nodes: LayoutNode[], out: string[] = []): string[] {
  for (const node of nodes) {
    out.push(node.type);
    if (node.children) collectTypes(node.children, out);
  }
  return out;
}

function collectShape(nodes: LayoutNode[]): unknown[] {
  return nodes.map((node) => [node.type, Math.round(node.frame.width), Math.round(node.frame.height), node.children ? collectShape(node.children) : []]);
}

/** The comparable semantic projection of an accessibility tree. */
function semanticProjection(rows: AccRow[]): string {
  return JSON.stringify(rows.map((row) => [row.role, row.label, row.disabled, row.selected, row.busy, row.checked, row.pressed, row.expanded, row.value, row.current, row.level, row.description]));
}

function namesProjection(rows: AccRow[]): string {
  return JSON.stringify(rows.map((row) => row.name));
}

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
  // The declared matrix (142 pairs over 55 entries): each state is rendered for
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

// ---------------------------------------------------------------------------
// Preview state honesty (issue #33 Batch 3): every declared non-default state
// must visibly or measurably change the specimen versus `state=default`.
//
// The audit (87 pairs over 55 multi-state entries) compares each state cell
// against its `default` cell through the same camera points a reviewer sees:
// text/accessibility names, accessibility semantics (role, disabled, busy,
// checked, expanded, value, current), presence of views (keyed testIDs, node
// types), layout geometry, and resolved view styles (backgroundColor, opacity,
// cornerRadii, borders, boxShadow). A state whose specimen ignores `props.state`
// fails on every axis and is reported by name. This is the regression guard:
// adding `state` without changing the specimen fails here even if the cell
// mounts. Pairs whose visible change is style/accessibility-only (focus rings,
// disabled semantics, canvas-drawn states) are proven through those signals,
// not forced to fake visible text.
// ---------------------------------------------------------------------------

test("gallery: every declared non-default state measurably changes its specimen (honesty audit)", async () => {
  // The manual clock holds the InlineConfirm countdown at its start so the
  // two state cells compare equal progress values (a live clock would tick
  // between reads and create a false geometry difference).
  const app = await open("../../PreviewStates.fixture.tsx", { width: 1000, height: 40000, clock: {} });
  await app.wait(50);
  const tree = app.layoutTree();
  const report: string[] = [];
  let checked = 0;
  for (const entry of PREVIEW_ENTRIES) {
    if (entry.states.length <= 1) continue;
    const cell = (state: string) => `id:preview-state-spec-${entry.id}-${state}`;
    const defaultNode = findNode(tree, `preview-state-spec-${entry.id}-default`);
    if (!defaultNode) {
      report.push(`${entry.id}: missing default cell`);
      continue;
    }
    const defaultAcc = flattenAccess(app.accessibility(cell("default")));
    const defaultIDs = [...new Set(collectIDs(defaultNode.children ?? []))];
    const defaultTypes = collectTypes(defaultNode.children ?? []);
    const defaultShape = collectShape(defaultNode.children ?? []);
    const defaultNames = namesProjection(defaultAcc);
    const defaultSem = semanticProjection(defaultAcc);
    const defaultStyle = new Map<string, string>();
    for (const id of defaultIDs) {
      try {
        defaultStyle.set(id, JSON.stringify(app.viewStyle(`${cell("default")} >> id:${id}`)));
      } catch {
        defaultStyle.set(id, "unreadable");
      }
    }
    for (const state of entry.states) {
      if (state === "default") continue;
      checked += 1;
      const node = findNode(tree, `preview-state-spec-${entry.id}-${state}`);
      if (!node) {
        report.push(`${entry.id}.${state}: missing cell`);
        continue;
      }
      const acc = flattenAccess(app.accessibility(cell(state)));
      const ids = [...new Set(collectIDs(node.children ?? []))];
      const signals: string[] = [];
      if (namesProjection(acc) !== defaultNames) signals.push("text");
      if (semanticProjection(acc) !== defaultSem) signals.push("semantics");
      if (JSON.stringify(ids) !== JSON.stringify(defaultIDs)) signals.push("views");
      if (JSON.stringify(collectTypes(node.children ?? [])) !== JSON.stringify(defaultTypes)) signals.push("node-types");
      if (JSON.stringify(collectShape(node.children ?? [])) !== JSON.stringify(defaultShape)) signals.push("layout");
      let styleChanged = false;
      for (const id of ids.filter((candidate) => defaultIDs.includes(candidate))) {
        try {
          if (JSON.stringify(app.viewStyle(`${cell(state)} >> id:${id}`)) !== defaultStyle.get(id)) styleChanged = true;
        } catch {
          styleChanged = true;
        }
      }
      if (styleChanged) signals.push("style");
      if (signals.length === 0) report.push(`${entry.id}.${state}: identical to default (text, semantics, views, layout, style)`);
    }
  }
  // A sanity floor: the manifest has 55 multi-state entries and 87 non-default
  // pairs (142 state cells including default); a silent inventory shrink is a
  // failure too, not a quiet pass.
  expect(checked).toBe(87);
  const multi = PREVIEW_ENTRIES.filter((entry) => entry.states.length > 1).length;
  expect(multi).toBe(55);
  expect(report.join("\n")).toBe("");
});

// Dedicated live probes for the honesty cases that need proof beyond "the
// fixture compared differently": the focus ring, the filled textarea and the
// InlineConfirm focus copy.
test("gallery: state readouts match the rendered state (focus ring, filled textarea, InlineConfirm focus)", async () => {
  const app = await open("../../PreviewStates.fixture.tsx", { width: 1000, height: 40000, platform: "macos", clock: {} });
  // Button focus draws the focus-line ring on its wrapper; hover does not.
  const ring = (state: string) => app.viewStyle(`id:preview-state-spec-Button-${state} >> id:preview-button-ring`)?.boxShadow;
  expect(ring("focus")).toBeDefined();
  expect(ring("focus")).not.toBe(ring("default"));
  expect(ring("hover")).toBe(ring("default"));
  // Error states replace the field edge with the destructive tone.
  const edge = (state: string) => JSON.stringify(app.viewStyle(`id:preview-state-spec-Input-${state} >> id:preview-input-field`)?.boxShadow);
  expect(edge("error")).not.toBe(edge("default"));
  // Textarea default carries the filled sample text; `empty` clears it.
  const filled = app.value("id:preview-state-spec-Textarea-default >> id:preview-textarea") ?? "";
  const empty = app.value("id:preview-state-spec-Textarea-empty >> id:preview-textarea") ?? "";
  expect(filled.length > 0).toBe(true);
  expect(empty).toBe("");
  expect(filled).not.toBe(empty);
  // The InlineConfirm focus cell moves the initial focus to Allow and says so.
  const defaultName = app.accessibility("id:preview-state-spec-InlineConfirm-default")?.name ?? "";
  const focusName = app.accessibility("id:preview-state-spec-InlineConfirm-focus")?.name ?? "";
  expect(defaultName).toContain("initial focus on Cancel");
  expect(focusName).not.toBe(defaultName);
  expect(focusName).toContain("initial focus on Allow");
});
