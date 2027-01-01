// The public entry of the Solid Glass layer.
//
// Consumers import the whole layer from this one module. `src/pages/**`,
// `src/shell/**`, `src/preview/**` and `App.tsx` are the demo gallery: useful
// as specimens, not part of the versioned surface. INTEGRATION.md is the
// consumption contract (submodule, theme wiring, platform limits, tag policy).

// UI primitives. `selected` and `pressed` are materials, not primitives: they
// are re-exported once below, through `./materials`.
export {
  Btn,
  Chip,
  Demo,
  Divider,
  Dot,
  Field,
  Pane,
  Panel,
  PopoverPane,
  Row,
  Section,
  Swatch,
} from "./ui";

// The Solid Glass release version shown beside the runtime version.
export * from "./version";

// Materials: radii, blur strengths, surface recipes, state styles, text roles.
export * from "./materials";

// Motion: the shared timings and curves, the concentric-radius helper, popup
// and blur-reveal styles.
export * from "./motion";

// The component kit: actions, display, forms, navigation, overlays and the
// SmoothUI-inspired motion components, all on the shared materials and motion.
export * from "./kit/base";
export * from "./kit/navigation";
export * from "./kit/grid";
export * from "./kit/overlays";
// Liquid Glass controls: the native material where nsh draws it, the Solid
// Glass controls everywhere else, and an explicit web opt-in.
export * from "./kit/liquid";
export * from "./kit/motion-extras";
export * from "./kit/ai";
// The server-owned decision-card protocol (deadline, pause/resume, sensitive
// free text, 56 pt action rows, batch answers, receipt): additive on sg-v2.8.0.
export { DecisionCard } from "./kit/decision";
export type {
  DecisionAnswer,
  DecisionAnswerRecord,
  DecisionCardLabels,
  DecisionCardProps,
  DecisionCardStatus,
  DecisionOption,
  DecisionQuestion,
  DecisionReceipt,
} from "./kit/decision";
// The traceable statistics card: a backend-traceable bucket series shown as a
// big value + 40 pt mini chart inside one pressable card, with a read-only
// detail dialog (full chart + per-day table); no series renders nothing.
// Additive on sg-v2.11.0 (issue #190).
export { ChartStatCard, buildUsageSeriesWindow, usagePointsFromSeries, utcDayKey, utcDayStartMs } from "./kit/stats";
export type { ChartStatCardLabels, ChartStatCardProps, UsageSeriesBucket, UsageSeriesPoint } from "./kit/stats";
export * from "./kit/solid-ai";
// Consumer components: the item row family, the inline Listbox, Status, the
// masked PasswordInput and the responsive PageHeader (issue #135).
export { Item, ItemGroup, ItemSeparator, Listbox, PageHeader, PasswordInput, SearchField, Status } from "./kit/consumer";
export type { ItemGroupProps, ItemProps, ItemSeparatorProps, ListboxItem, ListboxProps, PageHeaderProps, PasswordInputLabels, PasswordInputProps, SearchFieldLabels, SearchFieldProps, StatusProps, StatusTone } from "./kit/consumer";
export * from "./kit/effects";
// HUD primitives: the voice waveform (with the pure AudioLevel helpers), the
// live transcript line, the default-deny inline consent bar and the direction-B
// RingMeter instrument.
export { AudioLevel, InlineConfirm, LiveTranscript, RING_METER_MARK_ALPHA, RING_METER_SIZES, RING_METER_TICKS, RingMeter, WAVEFORM_BAR_ALPHA, Waveform, isForbiddenConfirmKey, ringMeterTicks } from "./kit/hud";
export type { AudioLevelBarsOptions, InlineConfirmDenyReason, InlineConfirmOutcome, InlineConfirmProps, LiveTranscriptProps, RingMeterCore, RingMeterProps, RingMeterTick, RingMeterTickOptions, RingMeterTickStatus, WaveformProps, WaveformState, WaveformTone } from "./kit/hud";

// Batch 1 families: date/time, color, emoji, carousel, data collections,
// toolbars/menus and small layout companions.
export { Calendar, DatePicker, TimeField } from "./kit/date";
export type { CalendarEntry, CalendarLabels, CalendarProps, CalendarValue, DateMatcher, DatePickerProps, DatePickerValue, DateRangePreset, HourCycle, OpenChangeReason, TimeFieldProps, TimeFieldSegmentEntry, TimePrecision } from "./kit/date";
export { ColorArea, ColorEyeDropper, ColorField, ColorPicker, ColorSlider, ColorSwatch } from "./kit/color";
export type { ColorAreaProps, ColorEyeDropperProps, ColorFieldProps, ColorPickerProps, ColorSliderProps, ColorSwatchProps } from "./kit/color";
export { EmojiPicker } from "./kit/pickers";
export type { EmojiAnnotation, EmojiEntry, EmojiGroup, EmojiGroupId, EmojiGroupLabels, EmojiPickerProps, EmojiPickerRef, EmojiSkinTone } from "./kit/pickers";
export { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPagination, CarouselPaginationItem, CarouselPrevious } from "./kit/carousel";
export type { CarouselContentProps, CarouselItemProps, CarouselNextProps, CarouselPaginationItemProps, CarouselPaginationProps, CarouselPreviousProps, CarouselProps } from "./kit/carousel";
export { DataTable, Tree } from "./kit/data";
export type { DataTableCell, DataTableCellClass, DataTableCellPosition, DataTableCellRange, DataTableClasses, DataTableColumn, DataTableColumnGroup, DataTableColumnMove, DataTableColumnPress, DataTableContextMenu, DataTableDump, DataTableHeaderCell, DataTablePress, DataTableProps, DataTableRange, DataTableRef, DataTableSelection, DataTableSort, DataTableSortDirection, DataTableStyles, DataTableTarget, TreeEntry, TreeItem, TreeProps, TreeRef } from "./kit/data";
export { MenuBar, MenuButton, Submenu, Toolbar, ToolbarGroup, ToolbarSeparator } from "./kit/toolbar";
export type { MenuBarProps, MenuButtonItem, MenuButtonProps, SubmenuProps, ToolbarAxis, ToolbarGroupProps, ToolbarProps, ToolbarSeparatorProps } from "./kit/toolbar";
export { AspectRatio, Drawer, Scrollbar } from "./kit/layout-parts";
export type { AspectRatioProps, DrawerProps, ScrollbarProps } from "./kit/layout-parts";

// Batch 2 editors: the code editor, the rich document editor and the
// read-only text view, dressed in Solid Glass materials and motion.
export { Editor, RichEditor, TextView } from "./kit/editors";
export type { EditorProps, RichEditorProps, TextViewProps } from "./kit/editors";
export type {
  EditorBlock,
  EditorBounds,
  EditorClasses,
  EditorCodeActionRequest,
  EditorCommand,
  EditorCompletionAcceptEvent,
  EditorCompletionItem,
  EditorCompletionKind,
  EditorCompletionRequest,
  EditorCompletionTrigger,
  EditorContextMenuEvent,
  EditorDecoration,
  EditorDefinitionRequest,
  EditorDefinitionTrigger,
  EditorDiagnostic,
  EditorEdit,
  EditorFoldRange,
  EditorGutterMark,
  EditorHoverEvent,
  EditorInlineCompletionRequest,
  EditorLocation,
  EditorOverviewRulerLane,
  EditorOverviewRulerMark,
  EditorPosition,
  EditorRange,
  EditorRect,
  EditorRef,
  EditorReplaceAll,
  EditorSearch,
  EditorSearchResult,
  EditorSelection,
  EditorStyles,
  EditorTextPressEvent,
  EditorToken,
} from "./kit/editors";
export type {
  RichEditorChange,
  RichEditorClasses,
  RichEditorFile,
  RichEditorOptions,
  RichEditorPastedFiles,
  RichEditorRef,
  RichEditorScrollOptions,
  RichEditorSelection,
  RichEditorStateJSON,
  RichEditorStyles,
  RichEditorTableMenu,
  RichEditorUnreadFile,
} from "./kit/editors";
export type {
  TextViewBlock,
  TextViewClasses,
  TextViewCodeAction,
  TextViewCodeActionEvent,
  TextViewCodeBlock,
  TextViewContextMenuSelectEvent,
  TextViewCustomNode,
  TextViewDocument,
  TextViewFootnote,
  TextViewImage,
  TextViewImageContext,
  TextViewInline,
  TextViewLinks,
  TextViewListItem,
  TextViewMath,
  TextViewMenuItem,
  TextViewRange,
  TextViewRef,
  TextViewSelectionEvent,
  TextViewStyles,
  TextViewTable,
  TextViewTaskPressEvent,
} from "./kit/editors";
// Batch 2 layout and navigation wrappers: the native split view, dock area,
// navigation stack/pages, standalone title bar, accordion parts and menu.
export { DockArea, NavPage, NavStack, SplitView, TitleBar, createNavStack } from "./kit/layout";
export type { ColumnVisibility, DockAreaLayout, DockAreaProps, DockAreaRef, DockDropIndicator, DockInfo, DockNode, DockPanel, DockPanelOptions, DockPlacement, DockRegion, DockTab, DockTarget, HeaderStyle, NavPageProps, NavStackChangeEvent, NavStackProps, NavStackState, SplitColumnWidth, SplitViewProps, StatusBar, StatusBarForeground, TitleBarProps } from "./kit/layout";
export type { MenuProps } from "./kit/overlays";

// The brand mark: the Solid Glass icon SVG rendered through Image.
export { GlassMark } from "./brand";

// The language switch: follow the system, English or Simplified Chinese.
export { applyLocalePreference, LanguageSwitcher, localePreference, type LocalePreference } from "./language";

// The normalized controls: a switch row, checkbox row, radio/group, field,
// number input, OTP input, shortcut recorder, progress and slider built from
// nsh/base's parts.
export {
  GlassCheckbox,
  GlassField,
  GlassNumberInput,
  GlassOtpInput,
  GlassProgress,
  GlassRadio,
  GlassRadioGroup,
  GlassShortcutInput,
  GlassSlider,
  GlassSwitch,
  glassFieldStyle,
} from "./controls";

// The page transition: shared-element pairing plus BlurIn/BlurOut, used by
// both public layouts and available to a consumer with its own chrome.
export * from "./page-transition";

// Lucide icons, drawn on a Canvas (`IconName` is the generated name union).
export { Icon, type IconName } from "./Icon";

// Progressive blur: layer builder, opaque fallback, component and types.
export * from "./progressive-blur";

// The window shell: a native TitleBar, responsive rail/drawer, content region
// and status dock built from caller slots.
export { AppShell, DEFAULT_BRAND_MODE, DEFAULT_SHELL_LABELS, groupItems, shellBrandMode, type AppShellProps, type FloatingPanels, type ShellBrand, type ShellBrandMode, type ShellContentMode, type ShellGroup, type ShellItem, type ShellLabels, type ShellStatus } from "./layout";

// The native-app shell: unified vibrancy chrome, grouped sidebar with counts,
// a collapsing icon rail, an optional second nav column and a phone bottom bar
// with a More sheet.
export { NativeShell, type NativeShellProps, type NativeShellSecondaryNav, type SecondaryNavItem } from "./native-shell";

// The unified-toolbar shell: no top bar, a full-height sidebar beside main and
// native window controls floating over whichever pane owns the window edge.
export { UnifiedShell, type UnifiedShellProps } from "./unified-shell";

// The compact native-material window: top band, bottom action band or whole
// pane over the platform material, with slots only.
export {
  DEFAULT_SMALL_WINDOW_LABELS,
  SMALL_WINDOW_BOTTOM_BAND,
  SMALL_WINDOW_FACE_INSET,
  SMALL_WINDOW_TOP_BAND,
  SmallWindow,
  smallWindowBand,
  smallWindowLabel,
  smallWindowMaterial,
  smallWindowTier,
  smallWindowTint,
  smallWindowWash,
  smallWindowWindow,
} from "./small-window";
export type {
  SmallWindowBand,
  SmallWindowBandOptions,
  SmallWindowLabels,
  SmallWindowMaterial,
  SmallWindowProps,
  SmallWindowTier,
  SmallWindowTierOptions,
  SmallWindowVariant,
  SmallWindowWebGlass,
  SmallWindowWindowAttributes,
} from "./small-window";

// Window and width decisions for a responsive shell, as pure functions.
export * from "./window";

// The AI Chat View: the headless controller/runtime, context-reading
// primitives and the slot view with defaults (`AIChatView`), plus the second
// command/result view over the same controller (`AIChatCommandView`). One
// public module; `AIChatView` virtualizes the transcript with nsh's recycling
// `List`, while `AIChatCommandView` shows only the latest exchange.
export { AIChatCommandView, AIChatProvider, AIChatView, aiChatCommandSlice, useAIChat } from "./views/ai-chat/index";
export { DEFAULT_AI_CHAT_LABELS, createAIChat, resolveAIChatLabels } from "./views/ai-chat/index";
export type {
  AIChatApprovalPart,
  AIChatApprovalRequest,
  AIChatApprovalStatus,
  AIChatAttachment,
  AIChatAttachmentPart,
  AIChatCacheStats,
  AIChatCapabilities,
  AIChatCoalesceOptions,
  AIChatCommandRenderers,
  AIChatCommandViewProps,
  AIChatCommandViewSlots,
  AIChatController,
  AIChatDataPart,
  AIChatError,
  AIChatEvent,
  AIChatLabels,
  AIChatMessage,
  AIChatMessagePage,
  AIChatMessagePart,
  AIChatMessageStatus,
  AIChatModel,
  AIChatModelPickerApi,
  AIChatNoticePart,
  AIChatNoticeTone,
  AIChatOptions,
  AIChatPageRequest,
  AIChatReasoningPart,
  AIChatRenderers,
  AIChatRequest,
  AIChatRole,
  AIChatRun,
  AIChatStatus,
  AIChatTelemetryEvent,
  AIChatTextPart,
  AIChatToolPart,
  AIChatToolStatus,
  AIChatTranscriptApi,
  AIChatTransport,
  AIChatViewProps,
  AIChatViewSlots,
} from "./views/ai-chat/index";

// The Components Preview panel as a public component over a host-owned
// plain-string catalog (`PreviewPanel`, `src/sg/preview/`): the panel, the
// catalog types, the seven states, the English label defaults/resolver and the
// pure helpers hosts and tests share. The demo Components Preview is the first
// consumer; private catalogs stay in the consumer's app.
export {
  DEFAULT_PREVIEW_PANEL_LABELS,
  PREVIEW_OTHER_CATEGORY,
  PREVIEW_STATES,
  PreviewPanel,
  previewExplanationFor,
  previewFilterEntries,
  previewGroupEntries,
  previewIsStateSupported,
  previewParseSelection,
  previewResolveEntry,
  previewResolveState,
  previewResolveVariant,
  previewStateOptions,
  previewSupportFor,
  previewVariantState,
  resolvePreviewPanelLabels,
} from "./preview/index";
export type {
  PreviewCatalogCategory,
  PreviewCatalogEntry,
  PreviewCatalogGroup,
  PreviewCatalogVariant,
  PreviewPanelLabels,
  PreviewPanelProps,
  PreviewRenderer,
  PreviewRendererProps,
  PreviewSelection,
  PreviewStateId,
  PreviewStateOption,
} from "./preview/index";
