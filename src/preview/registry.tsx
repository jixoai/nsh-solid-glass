// Live specimens for the ComponentsPreview manifest.
//
// Every renderer mounts the real public component and dresses it with Solid
// Glass materials from src/sg. No screenshots, no static boxes, no hex
// literals: colours come from token() and every surface from materials.ts.
// Copy comes from preview.* / catalog.* locale keys read through t() at render
// time.
//
// Each specimen group module is reached only through a dynamic `import()` in
// `PREVIEW_RENDERER_GROUPS`, so `nsh package --target web` splits the 17
// specimen groups into chunks: only the group of the selected entry is
// imported, on demand. `previewRenderers` still has one stable function per
// entry id: the first render starts the group's import and shows the Solid
// Glass loading pane until it resolves, then calls the real specimen with the
// same `{ variantId, state }`. A resolved group stays cached, so rendering an
// entry again is immediate; a failed import resets so a later render retries.
//
// The panel remounts the selected renderer when the scenario changes, so a
// renderer reads `variantId` / `state` once at mount and owns its signals from
// there. A test checks the group table against the manifest's entry ids and
// against each specimen module's own renderer map.

import { type JSX, View } from "nsh";
import { t } from "nsh/i18n";
import type { PreviewRenderer, PreviewRendererProps } from "./specimens/shared";
import { createLazyResource, lazyComponent, PREVIEW_LOADING_TESTID, type LazyResource } from "../lazy";

export type { PreviewRenderer, PreviewRendererProps } from "./specimens/shared";

/** One specimen group: its module name, the exact entry ids its `*Renderers`
 * map exports, and the dynamic-import loader that resolves that map. */
export type PreviewRendererGroup = {
  readonly name: string;
  readonly ids: readonly string[];
  readonly load: () => Promise<Readonly<Record<string, PreviewRenderer>>>;
};

/** The 17 specimen groups. Each group's `load` is a literal relative dynamic
 * `import()` evaluated only when the group is first needed (the module table
 * keeps the function, never its result): the web bundler resolves it into a
 * chunk; the ids are the entry ids the module's renderer map must export. */
export const PREVIEW_RENDERER_GROUPS: readonly PreviewRendererGroup[] = [
  { name: "actions", ids: ["Button", "IconButton", "Link", "Toggle"], load: () => import("./specimens/actions").then((m) => m.actionRenderers) },
  { name: "selection", ids: ["Switch", "Checkbox", "Radio", "Slider", "Listbox"], load: () => import("./specimens/selection").then((m) => m.selectionRenderers) },
  { name: "forms", ids: ["GlassField", "Input", "Textarea", "Select", "Combobox", "NumberInput", "OtpInput", "ShortcutInput", "PasswordInput", "SearchField"], load: () => import("./specimens/forms").then((m) => m.formRenderers) },
  { name: "display", ids: ["Badge", "Card", "ChartStatCard", "Table", "Avatar", "Separator", "GradientText", "Loading", "TileGrid", "Item", "Status"], load: () => import("./specimens/display").then((m) => m.displayRenderers) },
  { name: "feedback", ids: ["Alert", "Empty", "Progress"], load: () => import("./specimens/feedback").then((m) => m.feedbackRenderers) },
  { name: "navigation", ids: ["Tabs", "PanelTabs", "Segmented", "Accordion", "Collapsible", "Breadcrumb", "Pagination", "ScrollArea", "Resizable", "PageHeader"], load: () => import("./specimens/navigation").then((m) => m.navigationRenderers) },
  { name: "overlays", ids: ["Popover", "Dialog", "DropdownMenu", "ContextMenu", "Sheet", "HoverCard", "Command", "Toast"], load: () => import("./specimens/overlays").then((m) => m.overlayRenderers) },
  { name: "motion", ids: ["NumberFlow", "BlurReveal", "FluidHighlight", "MorphSwitch"], load: () => import("./specimens/motion").then((m) => m.motionRenderers) },
  { name: "effects", ids: ["Aurora", "Particles", "BorderBeam", "CountUp", "BlurText", "SpotlightCard"], load: () => import("./specimens/effects").then((m) => m.effectsRenderers) },
  { name: "liquid", ids: ["LiquidButton", "LiquidMenu"], load: () => import("./specimens/liquid").then((m) => m.liquidRenderers) },
  {
    name: "ai",
    ids: [
      "Bubble",
      "Message",
      "MessageScroller",
      "Attachment",
      "Composer",
      "StatusGlyph",
      "ToolSteps",
      "AskCard",
      "ContextRing",
      "TaskNotice",
      "Tag",
      "AgentPanel",
      "Questionnaire",
      "InputGroup",
      "CodeBlock",
      "Trace",
      "Marker",
      "Reasoning",
      "Tool",
      "ChainOfThought",
      "Plan",
      "Task",
      "Queue",
      "Sources",
      "InlineCitation",
      "Context",
      "Confirmation",
      "DecisionCard",
      "ModelSelector",
      "Checkpoint",
      "Suggestion",
      "StackTrace",
      "Subagent",
      "Terminal",
      "TestResults",
      "FileTree",
      "PromptInput",
      "Chat",
      "AIChatView",
      "AIChatCommandView",
    ],
    load: () => import("./specimens/ai").then((m) => m.aiRenderers),
  },
  { name: "shell", ids: ["Primitives", "Icon", "ProgressiveBlur", "GlassMark", "LanguageSwitcher", "AppShell", "NativeShell", "UnifiedShell", "SmallWindow", "PageStack"], load: () => import("./specimens/shell").then((m) => m.shellRenderers) },
  { name: "families", ids: ["Calendar", "DatePicker", "TimeField", "ColorPicker", "EmojiPicker", "Carousel", "DataTable", "Tree", "Scrollbar", "Toolbar", "MenuBar", "AspectRatio", "Drawer"], load: () => import("./specimens/families").then((m) => m.familyRenderers) },
  { name: "editors", ids: ["Editor", "RichEditor", "TextView"], load: () => import("./specimens/editors").then((m) => m.editorRenderers) },
  { name: "batch2", ids: ["SplitView", "DockArea", "NavStack", "TitleBar", "AccordionParts", "Menu"], load: () => import("./specimens/batch2").then((m) => m.batch2Renderers) },
  { name: "hud", ids: ["Waveform", "LiveTranscript", "InlineConfirm", "RingMeter"], load: () => import("./specimens/hud").then((m) => m.hudRenderers) },
  { name: "preview", ids: ["PreviewPanel"], load: () => import("./specimens/preview").then((m) => m.previewCatalogRenderers) },
];

const loadingLabel = () => t("preview.panel.loadingSpecimen");
const loadingErrorLabel = () => t("shell.loadingFailed");
const retryLabel = () => t("shell.retry");

// One lazy resource per group, created once at module init: each loader is
// stored, never evaluated here, so the web bundler keeps every group in its
// own chunk.
const groupResources: Record<string, LazyResource<Readonly<Record<string, PreviewRenderer>>>> = {};
for (const group of PREVIEW_RENDERER_GROUPS) {
  groupResources[group.name] = createLazyResource(group.load);
}

const groupOfEntry: Record<string, string> = {};
for (const group of PREVIEW_RENDERER_GROUPS) {
  for (const id of group.ids) groupOfEntry[id] = group.name;
}

// One stable lazy renderer per manifest entry: created once here so the
// panel's renderer identity never churns across renders.
const registry: Record<string, PreviewRenderer> = {};
for (const group of PREVIEW_RENDERER_GROUPS) {
  const resource = groupResources[group.name];
  for (const entryId of group.ids) {
    const id = entryId;
    const select = (loaded: Readonly<Record<string, PreviewRenderer>>, props: PreviewRendererProps): JSX.Element => {
      const Render = loaded[id];
      if (!Render) return <View testID={`${PREVIEW_LOADING_TESTID}-missing-${id}`} />;
      return <Render variantId={props.variantId} state={props.state} />;
    };
    registry[id] = lazyComponent(resource, select, {
      label: loadingLabel,
      errorLabel: loadingErrorLabel,
      retryLabel,
      testID: `${PREVIEW_LOADING_TESTID}-${id}`,
    });
  }
}

/** The full inventory: one live (lazy) renderer per manifest entry. */
export const previewRenderers: Readonly<Record<string, PreviewRenderer>> = registry;

// Own-property lookup only: prototype names such as "toString" or "__proto__"
// resolve to undefined instead of an inherited member.
const own = <T,>(table: Record<string, T>, key: string): T | undefined =>
  Object.prototype.hasOwnProperty.call(table, key) ? table[key] : undefined;

/** The renderer for a manifest entry, or undefined when the two inventories disagree. */
export function rendererFor(entryId: string): PreviewRenderer | undefined {
  return own(previewRenderers as Record<string, PreviewRenderer>, entryId);
}

/** Start the group's import for an entry id (rail hover/focus intent, or a
 * selection change). Repeated calls share one in-flight promise; a resolved
 * group is cached; a failed import retries on the next call. */
export function preloadSpecimen(entryId: string): Promise<unknown> {
  const group = own(groupOfEntry, entryId);
  return group ? preloadSpecimenGroup(group) : Promise.resolve(undefined);
}

/** Start a group's import by module name (the name in the group table). */
export function preloadSpecimenGroup(name: string): Promise<unknown> {
  const resource = own(groupResources, name);
  return resource ? resource.preload() : Promise.resolve(undefined);
}

/** Whether an entry's specimen group has resolved (tests read this). */
export function specimenReady(entryId: string): boolean {
  const group = own(groupOfEntry, entryId);
  return group ? Boolean(own(groupResources, group)?.ready()) : false;
}
