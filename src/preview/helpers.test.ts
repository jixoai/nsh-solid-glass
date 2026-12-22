// Selection/filter helpers: positive paths and the negative paths that would
// otherwise degrade silently (unknown ids, empty inventories, unsupported
// states, a query that matches nothing).
import { expect, test } from "nsh/test";
import { t, type TranslationKey } from "nsh/i18n";
import { PREVIEW_ENTRIES, PREVIEW_STATES, type PreviewEntry, type PreviewStateId } from "./manifest";
import {
  explanationFor,
  filterEntries,
  groupEntries,
  parsePreviewSelection,
  resolveEntry,
  resolveState,
  resolveVariant,
  stateOptions,
  supportFor,
} from "./helpers";

const translate = (key: TranslationKey) => t(key);

const button = PREVIEW_ENTRIES.find((entry) => entry.id === "Button") as PreviewEntry;
const switchEntry = PREVIEW_ENTRIES.find((entry) => entry.id === "Switch") as PreviewEntry;

test("helpers: resolveEntry falls back to the first entry for an unknown id", () => {
  expect(resolveEntry(PREVIEW_ENTRIES, "Button")?.id).toBe("Button");
  expect(resolveEntry(PREVIEW_ENTRIES, "DoesNotExist")?.id).toBe(PREVIEW_ENTRIES[0].id);
  expect(resolveEntry(PREVIEW_ENTRIES, null)?.id).toBe(PREVIEW_ENTRIES[0].id);
  // An empty inventory is not a fallback: there is no entry to fabricate.
  expect(resolveEntry([], "Button")).toBe(undefined);
});

test("helpers: resolveVariant falls back to the entry's first variant", () => {
  expect(resolveVariant(button, "outline")?.id).toBe("outline");
  expect(resolveVariant(button, "nope")?.id).toBe(button.variants[0].id);
  expect(resolveVariant(button, "")?.id).toBe(button.variants[0].id);
  const noVariants: PreviewEntry = { ...button, variants: [] };
  expect(resolveVariant(noVariants, "primary")).toBe(undefined);
});

test("helpers: resolveState keeps a valid unsupported state and falls back for unknown ids", () => {
  expect(resolveState(button, "focus")).toBe("focus");
  // error is a real state id, but Button refuses it: keep it so the panel can
  // show the explanation instead of silently rendering default.
  expect(resolveState(button, "error")).toBe("error");
  expect(supportFor(button, "error").supported).toBe(false);
  expect(resolveState(button, "not-a-state")).toBe("default");
  expect(resolveState(button, null)).toBe("default");
  const noDefault: PreviewEntry = { ...button, states: ["focus"] };
  expect(resolveState(noDefault, "nope")).toBe("focus");
});

test("helpers: supportFor refuses a missing support record instead of assuming support", () => {
  const broken = { ...button, support: {} as PreviewEntry["support"] };
  const support = supportFor(broken, "hover");
  expect(support.supported).toBe(false);
  if (!support.supported) expect(explanationFor(broken, "hover", translate).includes("hover")).toBe(true);
});

test("helpers: stateOptions lists every state with its support flag", () => {
  const options = stateOptions(switchEntry);
  expect(options.map((option) => option.id).join(",")).toBe(PREVIEW_STATES.join(","));
  const supported = options.filter((option) => option.supported).map((option) => option.id);
  expect(supported.join(",")).toBe(switchEntry.states.join(","));
  expect(options.find((option) => option.id === "loading")?.supported).toBe(false);
});

test("helpers: filterEntries searches ids, names, tags, summaries and variants", () => {
  expect(filterEntries(PREVIEW_ENTRIES, "", translate).length).toBe(PREVIEW_ENTRIES.length);
  const switches = filterEntries(PREVIEW_ENTRIES, "switch", translate).map((entry) => entry.id);
  expect(switches.includes("Switch")).toBe(true);
  // MorphSwitch carries the same word in its id; the query is a search, not an exact id match.
  expect(switches.includes("MorphSwitch")).toBe(true);
  expect(filterEntries(PREVIEW_ENTRIES, "multi-select", translate).map((entry) => entry.id).join(",")).toBe("Checkbox,Combobox");
  // Two terms must both match: "form password" narrows to Input (its variant
  // ids carry "password") and PasswordInput (its id and name), and excludes Switch.
  const twoTerms = filterEntries(PREVIEW_ENTRIES, "form password", translate);
  expect(twoTerms.map((entry) => entry.id).join(",")).toBe("Input,PasswordInput");
  // Tags are searchable too.
  expect(filterEntries(PREVIEW_ENTRIES, "overlay", translate).some((entry) => entry.id === "Popover")).toBe(true);
  // No match is an empty list, not "everything".
  expect(filterEntries(PREVIEW_ENTRIES, "zzzz-no-match", translate).length).toBe(0);
});

test("helpers: groupEntries keeps category order and drops empty groups", () => {
  const groups = groupEntries(PREVIEW_ENTRIES);
  expect(groups.length > 0).toBe(true);
  const categories = groups.map((group) => group.category);
  expect(categories.join(",")).toBe("shell,action,selection,form,display,feedback,navigation,overlay,motion,effects,ai,primitive,hud");
  expect(groups.every((group) => group.entries.length > 0)).toBe(true);
  const total = groups.reduce((count, group) => count + group.entries.length, 0);
  expect(total).toBe(PREVIEW_ENTRIES.length);
  // Filtering first narrows the grouping instead of leaking hidden entries.
  const filtered = groupEntries(filterEntries(PREVIEW_ENTRIES, "checkbox", translate));
  expect(filtered.map((group) => group.category).join(",")).toBe("selection");
});

test("helpers: parsePreviewSelection reads a reproducible scenario", () => {
  const selection = parsePreviewSelection(PREVIEW_ENTRIES, "?page=preview&entry=Switch&variant=on&state=focus&theme=light");
  expect(Boolean(selection)).toBe(true);
  expect(selection?.entryId).toBe("Switch");
  expect(selection?.variantId).toBe("on");
  expect(selection?.stateId).toBe("focus");
  expect(selection?.scheme).toBe("light");
});

test("helpers: parsePreviewSelection falls back safely for bad query values", () => {
  const unknown = parsePreviewSelection(PREVIEW_ENTRIES, "?page=preview&entry=Nope&variant=nope&state=nope&theme=neon");
  expect(unknown?.entryId).toBe(PREVIEW_ENTRIES[0].id);
  expect(unknown?.variantId).toBe(PREVIEW_ENTRIES[0].variants[0].id);
  expect(unknown?.stateId).toBe("default");
  expect(unknown?.scheme).toBe(null);
  // The unsupported state survives parsing so the panel can explain it.
  const refused = parsePreviewSelection(PREVIEW_ENTRIES, "?entry=Button&state=error");
  expect(refused?.stateId).toBe("error");
  expect(refused?.scheme).toBe(null);
  const empty = parsePreviewSelection(PREVIEW_ENTRIES, "");
  expect(empty?.entryId).toBe(PREVIEW_ENTRIES[0].id);
  expect(empty?.stateId).toBe("default");
  // An empty inventory has no selection to fall back to.
  expect(parsePreviewSelection([], "?entry=Button")).toBe(null);
});

test("helpers: the supported state is the one the manifest declares", () => {
  const stateIds: PreviewStateId[] = ["default", "hover", "focus", "disabled", "loading", "empty", "error"];
  for (const entry of PREVIEW_ENTRIES) {
    for (const state of stateIds) {
      const declared = entry.states.includes(state);
      expect(`${entry.id}:${state}:${supportFor(entry, state).supported}`).toBe(`${entry.id}:${state}:${declared}`);
    }
  }
});
