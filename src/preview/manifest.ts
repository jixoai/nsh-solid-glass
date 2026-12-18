// The ComponentsPreview manifest: what can be inspected, in which variants,
// and which states the real component can honestly show.
//
// This file is data only. It imports nothing from nsh, src/sg or the preview
// registry, so tests and the panel can read it without mounting a renderer.
// `src/preview/registry.tsx` maps every entry id to a live renderer; a test
// checks the two inventories have no missing or extra entry.

/** The states the preview can ask for. An entry declares only the ones it can
 * really express; every other state carries an explanation instead of being
 * rendered as a look-alike default. */
export const PREVIEW_STATES = ["default", "hover", "focus", "disabled", "loading", "empty", "error"] as const;
export type PreviewStateId = (typeof PREVIEW_STATES)[number];

export type PreviewCategory = "action" | "selection" | "form" | "overlay" | "feedback" | "navigation" | "display";

export const PREVIEW_CATEGORY_ORDER: readonly PreviewCategory[] = ["action", "selection", "form", "overlay", "feedback", "navigation", "display"];

export const PREVIEW_CATEGORY_LABELS: Record<PreviewCategory, string> = {
  action: "Actions",
  selection: "Selection",
  form: "Forms",
  overlay: "Overlays",
  feedback: "Feedback",
  navigation: "Navigation",
  display: "Display",
};

/** One selectable look of an entry. `props` is descriptive metadata for the
 * renderer (a kind, a placement, a tone); it never feeds a production API
 * directly. */
export type PreviewVariant = {
  readonly id: string;
  readonly label: string;
  readonly props?: Readonly<Record<string, string | number | boolean>>;
};

/** A state is either rendered for real or refused with a reason a reviewer can
 * read. There is no third "pretend it works" case. */
export type PreviewSupport = { readonly supported: true } | { readonly supported: false; readonly explanation: string };

export type PreviewEntry = {
  readonly id: string;
  readonly name: string;
  readonly category: PreviewCategory;
  readonly tags: readonly string[];
  readonly summary: string;
  /** The production component this entry renders, named for the reader. */
  readonly source: string;
  /** How the renderer builds it, in one sentence. */
  readonly renderedBy: string;
  readonly variants: readonly PreviewVariant[];
  /** The states this entry declares and can show. At least one. */
  readonly states: readonly PreviewStateId[];
  /** The full matrix: every PREVIEW_STATES id is present. */
  readonly support: Record<PreviewStateId, PreviewSupport>;
  readonly notes?: string;
  /** Set when the runtime has no primitive by this name: what stands in for it. */
  readonly runtimeNote?: string;
};

type EntryInput = Omit<PreviewEntry, "support"> & {
  /** Why a non-declared state is not shown. Missing keys get a generic, visible reason. */
  readonly unsupported: Partial<Record<PreviewStateId, string>>;
};

function defineEntry(input: EntryInput): PreviewEntry {
  const support = {} as Record<PreviewStateId, PreviewSupport>;
  for (const state of PREVIEW_STATES) {
    if (input.states.includes(state)) {
      support[state] = { supported: true };
    } else {
      support[state] = {
        supported: false,
        explanation: `${state} · ${input.unsupported[state] ?? `${input.name} 没有声明这个状态；预览不会用一个默认外观冒充它。`}`,
      };
    }
  }
  const { unsupported: _unsupported, ...entry } = input;
  return { ...entry, support };
}

const BUTTON_VARIANTS: readonly PreviewVariant[] = [
  { id: "primary", label: "Primary", props: { kind: "primary" } },
  { id: "secondary", label: "Secondary", props: { kind: "secondary" } },
  { id: "outline", label: "Outline", props: { kind: "outline" } },
  { id: "ghost", label: "Ghost", props: { kind: "ghost" } },
];

const BADGE_VARIANTS: readonly PreviewVariant[] = [
  { id: "default", label: "Default", props: { tone: "default" } },
  { id: "secondary", label: "Secondary", props: { tone: "secondary" } },
  { id: "outline", label: "Outline", props: { tone: "outline" } },
  { id: "destructive", label: "Destructive", props: { tone: "destructive" } },
];

const SWITCH_VARIANTS: readonly PreviewVariant[] = [
  { id: "off", label: "Off", props: { checked: false } },
  { id: "on", label: "On", props: { checked: true } },
];

const CHECKBOX_VARIANTS: readonly PreviewVariant[] = [
  { id: "unchecked", label: "Unchecked", props: { checked: false } },
  { id: "checked", label: "Checked", props: { checked: true } },
  { id: "indeterminate", label: "Indeterminate", props: { indeterminate: true } },
];

const RADIO_VARIANTS: readonly PreviewVariant[] = [
  { id: "unselected", label: "Unselected", props: { checked: false } },
  { id: "selected", label: "Selected", props: { checked: true } },
];

const INPUT_VARIANTS: readonly PreviewVariant[] = [
  { id: "text", label: "Text", props: { icon: "text-cursor-input" } },
  { id: "search", label: "Search", props: { icon: "search" } },
  { id: "password", label: "Password", props: { masked: true } },
];

const TEXTAREA_VARIANTS: readonly PreviewVariant[] = [
  { id: "empty", label: "Empty", props: { value: "" } },
  { id: "filled", label: "Filled", props: { value: "A native text area for notes, changelogs and review comments." } },
];

const SELECT_VARIANTS: readonly PreviewVariant[] = [
  { id: "closed", label: "Closed", props: { open: false } },
  { id: "open", label: "Open", props: { open: true } },
];

const POPOVER_VARIANTS: readonly PreviewVariant[] = [
  { id: "bottom", label: "Bottom", props: { placement: "bottom" } },
  { id: "right", label: "Right", props: { placement: "right" } },
];

const DIALOG_VARIANTS: readonly PreviewVariant[] = [
  { id: "confirm", label: "Confirm", props: { tone: "default" } },
  { id: "form", label: "Form", props: { tone: "form" } },
];

const TABS_VARIANTS: readonly PreviewVariant[] = [
  { id: "underline", label: "Underline", props: { indicator: "underline" } },
  { id: "pill", label: "Pill", props: { indicator: "pill" } },
];

const PROGRESS_VARIANTS: readonly PreviewVariant[] = [
  { id: "determinate", label: "Determinate", props: { indeterminate: false } },
  { id: "indeterminate", label: "Indeterminate", props: { indeterminate: true } },
];

const TOAST_VARIANTS: readonly PreviewVariant[] = [
  { id: "success", label: "Success", props: { tone: "success" } },
  { id: "info", label: "Info", props: { tone: "info" } },
];

/**
 * The inventory. Thirteen entries cover the components a production screen actually
 * uses; where nsh 0.10 has no primitive (Badge, Textarea) the entry says so and
 * renders the runtime-equivalent composition instead of inventing a control.
 */
export const PREVIEW_ENTRIES: readonly PreviewEntry[] = [
  defineEntry({
    id: "Button",
    name: "Button",
    category: "action",
    tags: ["control", "action", "press"],
    summary: "Primary, secondary, outline and ghost actions on one press target.",
    source: "nsh/base Button · styled like src/sg/ui.tsx Btn",
    renderedBy: "BaseButton with primary()/control()/outline material; a live signal counts presses.",
    variants: BUTTON_VARIANTS,
    states: ["default", "hover", "focus", "disabled", "loading"],
    unsupported: {
      empty: "Button 没有空数据状态；空态由页面内容表达，按钮本身仍是一个动作。",
      error: "Button 没有错误态；错误属于字段或结果，不是按钮。失败提示用 Toast 或字段错误行。",
    },
    notes: "The same recipe as sg/ui.tsx Btn, with the hover and focus materials held so the state picker can inspect them.",
  }),
  defineEntry({
    id: "Badge",
    name: "Badge",
    category: "display",
    tags: ["label", "status", "tone"],
    summary: "A small non-interactive label for status, counts and tags.",
    source: "nsh View + src/sg/ui.tsx Chip · materials.badge()",
    renderedBy: "Chip over badge(): ink, clear glass, hairline frame or a destructive tint.",
    runtimeNote: "nsh 0.10 has no Badge primitive. This entry is the production composition (View + badge material), not a missing control.",
    variants: BADGE_VARIANTS,
    states: ["default"],
    unsupported: {
      hover: "Badge 是静态标签，没有 hover 态；需要交互时请用 Button。",
      focus: "Badge 不接收焦点，没有 focus 态。",
      disabled: "Badge 没有 disabled；不可用语义用 muted 文本表达。",
      loading: "Badge 没有加载态；进度用 Progress 或 Toast 承载。",
      empty: "Badge 必须带文本；空标签没有可读含义。",
      error: "错误语义由 destructive 变体表达；Badge 没有独立的 error 状态。",
    },
  }),
  defineEntry({
    id: "Switch",
    name: "Switch",
    category: "selection",
    tags: ["control", "toggle", "settings"],
    summary: "An on/off setting that takes effect at once.",
    source: "nsh/base Switch · track/thumb materials",
    renderedBy: "Switch with a controlled checked signal; track is primary()/field(), thumb is knob().",
    variants: SWITCH_VARIANTS,
    states: ["default", "hover", "focus", "disabled"],
    unsupported: {
      loading: "Switch 没有加载态；异步设置应禁用开关并在旁边显示进度。",
      empty: "Switch 没有空态，只有开和关。",
      error: "Switch 没有错误态；校验失败显示在它所控制的字段旁。",
    },
    notes: "The track keeps its border: the light line is the border's top edge, as on the Controls page.",
  }),
  defineEntry({
    id: "Checkbox",
    name: "Checkbox",
    category: "selection",
    tags: ["control", "multi-select", "filter"],
    summary: "Checked, unchecked or mixed, with an app-owned indicator.",
    source: "nsh/base Checkbox · indicator materials",
    renderedBy: "Checkbox with controlled checked/indeterminate; indicator is ink() or field(), mark is a Lucide icon.",
    variants: CHECKBOX_VARIANTS,
    states: ["default", "hover", "focus", "disabled", "error"],
    unsupported: {
      loading: "Checkbox 没有加载态；提交中应 disabled 并另行显示 Progress。",
      empty: "Checkbox 没有空态，只有未选。",
    },
    notes: "The error state uses the runtime's invalid flag and the destructive line; the box itself stays a real checkbox.",
  }),
  defineEntry({
    id: "Radio",
    name: "Radio",
    category: "selection",
    tags: ["control", "single-select", "group"],
    summary: "One choice from a set; the chosen row carries the shared selected state.",
    source: "nsh/base Radio + RadioGroup",
    renderedBy: "Two real Radio controls in a RadioGroup; the selected one wears ink() with an inner dot.",
    variants: RADIO_VARIANTS,
    states: ["default", "hover", "focus", "disabled"],
    unsupported: {
      loading: "Radio 没有加载态；选项加载时禁用整组并显示进度。",
      empty: "Radio 组至少要有选项；空组不是可交互的 radio 状态。",
      error: "Radio 没有错误态；校验失败显示在组旁的字段错误行。",
    },
  }),
  defineEntry({
    id: "Input",
    name: "Input",
    category: "form",
    tags: ["field", "text", "form"],
    summary: "A single line of text on a pane of clear glass.",
    source: "nsh/base Input · field() material",
    renderedBy: "BaseInput inside a field() frame; value signal, focus ring and error line are live.",
    variants: INPUT_VARIANTS,
    states: ["default", "hover", "focus", "disabled", "empty", "error"],
    unsupported: {
      loading: "Input 没有加载态；请求中应禁用字段并在旁边显示 Progress。",
    },
    notes: "The empty state is the placeholder; typing always works, whatever state is selected.",
  }),
  defineEntry({
    id: "Textarea",
    name: "Textarea",
    category: "form",
    tags: ["field", "multiline", "form"],
    summary: "A multi-line field for notes and longer copy.",
    source: "nsh/base Input (multiline) · field() material",
    renderedBy: "Input multiline at 96 pt inside a field() frame; controlled value, focus line and error line.",
    runtimeNote: "nsh 0.10 has no Textarea primitive. Input with multiline is the runtime's native text area; the entry stays live rather than showing a placeholder.",
    variants: TEXTAREA_VARIANTS,
    states: ["default", "hover", "focus", "disabled", "empty", "error"],
    unsupported: {
      loading: "Textarea 没有加载态；保存中应禁用并在旁边显示进度。",
    },
  }),
  defineEntry({
    id: "Select",
    name: "Select",
    category: "form",
    tags: ["field", "popup", "single-select"],
    summary: "One value from a list, on a glass trigger with a popover list.",
    source: "nsh/base Select · popover() popup",
    renderedBy: "Real Select with items; trigger is field(), popup is popover(), the chosen row wears selected().",
    variants: SELECT_VARIANTS,
    states: ["default", "hover", "focus", "disabled", "empty", "error"],
    unsupported: {
      loading: "Select 没有加载态；选项未就绪时应禁用，并在列表里放一行 Progress。",
    },
    notes: "The open variant starts with the real popup open; it still closes like a normal Select.",
  }),
  defineEntry({
    id: "Popover",
    name: "Popover",
    category: "overlay",
    tags: ["overlay", "anchored", "popup"],
    summary: "Content anchored to a trigger, lifted on the thickest pane.",
    source: "nsh/base Popover · popover() popup",
    renderedBy: "Controlled Popover; the trigger is a View (a Button cannot anchor a Popover in 0.10), content is popover().",
    variants: POPOVER_VARIANTS,
    states: ["default", "hover", "focus", "disabled", "empty"],
    unsupported: {
      loading: "Popover 没有加载态；等待内容时在浮层里放 Progress，而不是给浮层加状态。",
      error: "Popover 是容器，错误内容由里面渲染，不是浮层状态。",
    },
    notes: "The trigger is the production pattern from the Overlays page: one clear-glass pane, press to toggle, Escape closes.",
  }),
  defineEntry({
    id: "Dialog",
    name: "Dialog",
    category: "overlay",
    tags: ["overlay", "modal", "confirm"],
    summary: "A modal surface for confirmation and short forms.",
    source: "nsh/base Dialog · popover() popup",
    renderedBy: "Controlled Dialog with a real trigger; content sits on popover(), with a backdrop token.",
    variants: DIALOG_VARIANTS,
    states: ["default", "hover", "focus", "disabled", "empty", "error"],
    unsupported: {
      loading: "Dialog 没有加载态；提交时应禁用动作并在按钮内显示 busy。",
    },
    notes: "On macOS and web the runtime's Dialog is a transparent layer; the page owns the popup look. Empty and error states open the dialog with that body so the state is visible.",
  }),
  defineEntry({
    id: "Tabs",
    name: "Tabs",
    category: "navigation",
    tags: ["navigation", "selection", "sections"],
    summary: "A tab list whose indicator travels with the selected tab.",
    source: "nsh/base Tabs + Tab",
    renderedBy: "Tabs with a controlled selection; the indicator is an underline or the selected() pill.",
    variants: TABS_VARIANTS,
    states: ["default", "hover", "focus", "disabled"],
    unsupported: {
      loading: "Tabs 没有加载态；内容未就绪时用 Progress 占位。",
      empty: "Tabs 至少有一个标签；空集合不是 tabs 的真实状态。",
      error: "Tabs 没有错误态；错误内容显示在所属面板里。",
    },
  }),
  defineEntry({
    id: "Progress",
    name: "Progress",
    category: "feedback",
    tags: ["feedback", "progress", "status"],
    summary: "A linear bar for known and unknown work.",
    source: "nsh/base Progress · well()/ink()",
    renderedBy: "Progress with a well() track and ink() indicator; a signal and an Advance button drive the value.",
    variants: PROGRESS_VARIANTS,
    states: ["default", "loading", "empty", "error"],
    unsupported: {
      hover: "Progress 不接收指针输入，没有 hover 态。",
      focus: "Progress 不接收焦点，没有 focus 态。",
      disabled: "Progress 没有 disabled；停止的传输应显示在文案里，或直接移除这一行。",
    },
    notes: "Error is the app's own styling choice: a destructive indicator and label over the same real Progress.",
  }),
  defineEntry({
    id: "Toast",
    name: "Toast",
    category: "feedback",
    tags: ["feedback", "overlay", "message"],
    summary: "A short glass message over the page, dismissible by the user.",
    source: "nsh/base Toast + ToastStack · popover()",
    renderedBy: "Real Toast inside ToastStack; Show adds one, dismiss removes one, tone picks the icon and tint.",
    variants: TOAST_VARIANTS,
    states: ["default", "loading", "error", "empty"],
    unsupported: {
      hover: "Toast 的 hover 只用于展开堆叠，不是单条消息的视觉状态。",
      focus: "Toast 不接收键盘焦点；它的关闭按钮才是可聚焦目标。",
      disabled: "Toast 没有 disabled；不要在展示后禁用一条消息，直接替换或移除它。",
    },
  }),
];

/** The entries as a map, for direct id lookup in a renderer. */
export const PREVIEW_ENTRY_BY_ID: Readonly<Record<string, PreviewEntry>> = Object.fromEntries(
  PREVIEW_ENTRIES.map((entry) => [entry.id, entry]),
);
