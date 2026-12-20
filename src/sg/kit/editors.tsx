// The Solid Glass editor kit: a code editor, a rich document editor and a
// read-only text view (Markdown, HTML or blocks).
//
// `nsh/base` owns the hard parts — the code editor's text model, highlighting,
// folding, search, diagnostics and completions; the rich editor's session and
// document schema; the text view's Markdown/HTML parsing and native layout.
// This module dresses their parts from the theme tokens and the shared
// materials and forwards every behaviour, callback, ref and host prop
// untouched.
//
// Rules kept here, for every component:
// - colours come from `token()` (no hex), surfaces from `../materials`;
// - every radius is a superellipse through `corners()`; nested ones through
//   `concentric()`;
// - state changes carry `motion()`;
// - copy and labels arrive as props: no i18n import here.

import { token, type StyleProp, type TextStyle, type ViewStyle } from "nsh";
import {
  Editor as BaseEditor,
  RichEditor as BaseRichEditor,
  TextView as BaseTextView,
  type EditorClasses,
  type EditorProps as BaseEditorProps,
  type EditorStyles,
  type RichEditorClasses,
  type RichEditorProps as BaseRichEditorProps,
  type RichEditorStyles,
  type TextViewClasses,
  type TextViewProps as BaseTextViewProps,
  type TextViewStyles,
} from "nsh/base";
import { corners, field, panel, popover, R, selected, toneInk } from "../materials";
import { concentric, MOTION, motion } from "../motion";

// The types a consumer names when driving the three components. Value exports
// stay the wrappers below; sessions, commands and extensions are `nsh/base`'s.
export type {
  EditorBlock,
  EditorBlockPlacement,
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
  EditorDiagnosticCodeDescription,
  EditorDiagnosticRelatedInformation,
  EditorDiagnosticSeverity,
  EditorDiagnosticTag,
  EditorEdit,
  EditorFoldRange,
  EditorGutterMark,
  EditorGutterPlacement,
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
} from "nsh/base";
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
} from "nsh/base";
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
} from "nsh/base";

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

/** Join class fragments without leaving stray spaces. */
function joinClass(...parts: Array<string | null | undefined | false>): string {
  return parts.filter(Boolean).join(" ");
}

/** A token colour as a translucent wash: how the kit draws selections and
 * search/diagnostic backgrounds over whatever surface is behind them. */
function wash(color: string, share: number): string {
  return `color-mix(in oklab, ${color} ${share}%, transparent)`;
}

/** Merge two flat style maps part by part: the kit's recipe first, the
 * consumer's last, and any consumer-only part kept. */
function mergeStyleMap<T extends object>(base: T, extra?: Partial<T>): T {
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(base)) {
    out[key] = [(base as Record<string, unknown>)[key], extra ? (extra as Record<string, unknown>)[key] : undefined];
  }
  if (extra) {
    for (const key of Object.keys(extra)) {
      if (key in out) continue;
      out[key] = [(extra as Record<string, unknown>)[key]];
    }
  }
  return out as T;
}

/** The focus edge of a glass field: the outer line lights while the editor
 * inside holds the keyboard focus. */
function editorFocus(): ViewStyle {
  return {
    boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${token("focus-line")}, 0 1px 2px ${token("glass-contact")}`,
    ...motion(MOTION.base, MOTION.ease, "boxShadow"),
  };
}

/** The editor's surface: a pane of clear glass to type on, with continuous
 * corners and the field's rim/edge. */
function editorSurface(): ViewStyle {
  return {
    ...field(),
    overflow: "hidden",
    ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
  };
}

// ---------------------------------------------------------------------------
// Editor
// ---------------------------------------------------------------------------

/** What `Editor` takes: every `nsh/base` Editor prop, unchanged. */
export interface EditorProps extends BaseEditorProps {}

/** The parts of a code editor, in SG tokens: a muted gutter, muted line
 * numbers with tabular digits, the active line's faint band, a brand-tinted
 * selection, semantic diagnostic inks, warning-tinted search matches and the
 * popover recipe for the completion list. Built per read so light/dark
 * follow the theme; the caller's `styles` comes last and wins. */
function editorStyles(): EditorStyles {
  const muted = token("muted-foreground");
  const fg = token("foreground");
  const handle = () => ({ backgroundColor: token("primary"), ...corners(R.pill) });
  return {
    gutter: {
      backgroundColor: token("muted"),
      paddingHorizontal: 8,
      borderRightWidth: 1,
      borderRightColor: token("border"),
    },
    lineNumber: { color: muted, fontVariant: ["tabular-nums"] },
    activeLineNumber: { color: fg, fontVariant: ["tabular-nums"] },
    foldMarker: { color: muted },
    content: { paddingHorizontal: 12, paddingVertical: 10 },
    line: { color: fg },
    activeLine: { backgroundColor: token("hover-faint") },
    selection: { backgroundColor: token("brand-muted") },
    caret: { backgroundColor: fg },
    composition: { color: fg },
    searchMatch: { backgroundColor: wash(token("status-interrupted"), 24) },
    currentSearchMatch: { backgroundColor: wash(token("status-interrupted"), 42) },
    matchingBracket: { boxShadow: `inset 0 0 0 1px ${token("border")}` },
    indentGuide: { backgroundColor: token("border") },
    foldPlaceholder: { color: muted },
    placeholder: { color: muted },
    diagnosticError: { color: token("destructive") },
    diagnosticWarning: { color: token("status-interrupted") },
    diagnosticInfo: { color: token("link") },
    diagnosticHint: { color: muted },
    unnecessaryText: { color: muted },
    deprecatedText: { color: muted, textDecorationLine: "line-through" },
    whitespace: { color: muted, opacity: 0.6 },
    ruler: { backgroundColor: token("border") },
    selectionHandle: handle(),
    selectionHandleStart: handle(),
    selectionHandleEnd: handle(),
    completionMenu: { ...popover(), ...corners(R.control), padding: 4 },
    completionItem: { color: fg },
    selectedCompletionItem: { ...selected(), ...corners(concentric(R.control, 4)), color: fg },
    completionMatch: { color: toneInk("brand"), fontWeight: "600" },
    completionDetail: { color: muted },
    completionKind: { color: muted },
    completionDocumentation: {
      ...popover(),
      ...corners(R.control),
      padding: 10,
      color: token("popover-foreground"),
    },
    inlineCompletion: { color: muted },
    definitionLink: { backgroundColor: toneInk("brand") },
  };
}

function mergeEditorStyles(extra?: EditorStyles): EditorStyles {
  return mergeStyleMap(editorStyles(), extra);
}

/**
 * A code editor in a glass field: nsh/base draws the rows, the built-in
 * syntax colours, the gutter of line numbers and fold markers, carets and
 * selections, folding, soft wrap, search and replace, diagnostics and the
 * completion list. The kit adds the Solid Glass field surface, continuous
 * corners, the focus edge and token-based part styles; every prop, the
 * `EditorRef` methods, value/onChange, selections, folds, search, scroll,
 * commands and accessibility labels pass through untouched.
 */
export function Editor(props: EditorProps) {
  return (
    <BaseEditor
      {...props}
      ref={props.ref}
      accessibilityLabel={props.accessibilityLabel ?? "Code editor"}
      style={[editorSurface(), props.style ?? {}]}
      focusWithinStyle={[editorFocus(), props.focusWithinStyle ?? {}]}
      classes={props.classes}
      styles={mergeEditorStyles(props.styles)}
    />
  );
}

// ---------------------------------------------------------------------------
// RichEditor
// ---------------------------------------------------------------------------

/** What `RichEditor` takes: every `nsh/base` RichEditor prop (the session,
 * initial content/schema/plugins, editable, placeholder(s), bubble menu,
 * content layer, callbacks and host props), unchanged. */
export interface RichEditorProps extends BaseRichEditorProps {}

/** The task checkbox wears the field/glass rim and the primary fill once
 * checked, with `primary-foreground` as its mark ink (AA in both schemes);
 * its radius and motion live in `richEditorStyles` (the class list carries no
 * `rounded` utility, so the curve comes from the style). */
const RICH_TASK_CHECKBOX_CLASS = "border border-border checked:bg-primary checked:border-primary hover:border-focus-line";

/** The rich document's parts and node/mark styles in SG tokens: relaxed
 * paragraphs, sized headings, quiet quotes and markers, token-coded code,
 * indented lists, table selection/grips, selection handles and brand links.
 * Built per read so light/dark follow the theme; the caller's `styles` wins
 * per part and per node/mark name. */
function richEditorStyles(): RichEditorStyles {
  const muted = token("muted-foreground");
  const fg = token("foreground");
  const codeRadius = concentric(R.control, 4);
  const handle = () => ({ backgroundColor: token("primary"), ...corners(R.pill) });
  return {
    root: { color: fg },
    content: { paddingHorizontal: 16, paddingVertical: 12, gap: 6 },
    caret: { backgroundColor: fg },
    selection: { backgroundColor: token("brand-muted") },
    placeholder: { color: muted },
    gapCursor: { backgroundColor: fg },
    dropCursor: { backgroundColor: toneInk("brand") },
    taskCheckbox: {
      borderWidth: 1,
      borderColor: token("border"),
      backgroundColor: token("field"),
      ...corners(concentric(R.control, 5)),
    },
    taskCheckmark: { color: token("primary-foreground"), fontSize: 12, fontWeight: "700" },
    composition: { color: fg },
    selectedNode: { ...selected(), color: fg },
    bulletMarker: { color: muted },
    orderedMarker: { color: muted },
    selectedCell: { backgroundColor: token("brand-muted") },
    tableGrip: { backgroundColor: muted, ...corners(R.pill) },
    tableResizeHandle: { backgroundColor: toneInk("brand") },
    tableDropIndicator: { backgroundColor: toneInk("brand") },
    selectionHandle: handle(),
    selectionHandleStart: handle(),
    selectionHandleEnd: handle(),
    nodes: {
      paragraph: { fontSize: 14, lineHeight: 23, color: fg },
      "heading[level=1]": { fontSize: 22, lineHeight: 30, fontWeight: "700", letterSpacing: -0.3, color: fg },
      "heading[level=2]": { fontSize: 17.5, lineHeight: 25, fontWeight: "650", color: fg },
      "heading[level=3]": { fontSize: 15, lineHeight: 22, fontWeight: "600", color: fg },
      "heading[level=4]": { fontSize: 14, lineHeight: 21, fontWeight: "600", color: fg },
      "heading[level=5]": { fontSize: 13.5, lineHeight: 20, fontWeight: "600", color: fg },
      "heading[level=6]": { fontSize: 13, lineHeight: 20, fontWeight: "600", color: muted },
      blockquote: {
        borderLeftWidth: 3,
        borderLeftColor: token("border"),
        paddingLeft: 10,
        color: muted,
      },
      codeBlock: {
        fontFamily: "monospace",
        fontSize: 12,
        lineHeight: 20,
        backgroundColor: token("muted"),
        color: fg,
        paddingHorizontal: 10,
        paddingVertical: 8,
        ...corners(codeRadius),
      },
      bulletList: { paddingLeft: 18, gap: 2 },
      orderedList: { paddingLeft: 18, gap: 2 },
      taskList: { gap: 2 },
      horizontalRule: { height: 1, backgroundColor: token("border") },
      tableHeader: { backgroundColor: token("field") },
    },
    marks: {
      bold: { fontWeight: "700" },
      italic: { fontStyle: "italic" },
      code: {
        fontFamily: "monospace",
        fontSize: 12,
        backgroundColor: token("muted"),
        color: token("code-inline"),
        paddingHorizontal: 4,
        ...corners(codeRadius),
      },
      link: { color: token("link"), textDecorationLine: "underline" },
      strike: { textDecorationLine: "line-through" },
      underline: { textDecorationLine: "underline" },
    },
  };
}

function mergeNestedStyleMap(
  base: Record<string, StyleProp<TextStyle>> | null | undefined,
  extra: Record<string, StyleProp<TextStyle>> | null | undefined,
): Record<string, StyleProp<TextStyle>> | null {
  if (!base && !extra) return null;
  const out: Record<string, StyleProp<TextStyle>> = {};
  for (const key of Object.keys(base ?? {})) {
    out[key] = [base?.[key], extra?.[key]];
  }
  for (const key of Object.keys(extra ?? {})) {
    if (key in out) continue;
    out[key] = [extra?.[key]];
  }
  return out;
}

function mergeRichEditorStyles(extra?: RichEditorStyles): RichEditorStyles {
  const base = richEditorStyles();
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(base)) {
    if (key === "nodes" || key === "marks") continue;
    out[key] = [(base as Record<string, unknown>)[key], extra ? (extra as Record<string, unknown>)[key] : undefined];
  }
  if (extra) {
    for (const key of Object.keys(extra)) {
      if (key === "nodes" || key === "marks" || key in out) continue;
      out[key] = [(extra as Record<string, unknown>)[key]];
    }
  }
  out.nodes = mergeNestedStyleMap(base.nodes, extra?.nodes);
  out.marks = mergeNestedStyleMap(base.marks, extra?.marks);
  return out as RichEditorStyles;
}

/** Merge the kit's part classes (the task checkbox) with the caller's, name
 * by name; `nodes` and `marks` are the caller's own maps. */
function mergeRichEditorClasses(extra?: RichEditorClasses): RichEditorClasses {
  return {
    ...(extra ?? {}),
    taskCheckbox: joinClass(RICH_TASK_CHECKBOX_CLASS, extra?.taskCheckbox) || null,
  };
}

/**
 * A rich document editor in a glass field: nsh/base's `RichEditor` renders the
 * session's nodes, marks, caret, selection, placeholder, bubble menu and
 * content layer natively. The kit adds the Solid Glass field surface,
 * continuous corners, the focus edge and token-based document typography and
 * chrome; the session, `RichEditorRef` methods, every callback and the
 * accessibility label (else the placeholder) pass through untouched.
 */
export function RichEditor(props: RichEditorProps) {
  return (
    <BaseRichEditor
      {...props}
      ref={props.ref}
      accessibilityLabel={props.accessibilityLabel ?? props.placeholder ?? "Rich text editor"}
      style={[editorSurface(), props.style ?? {}]}
      focusWithinStyle={[editorFocus(), props.focusWithinStyle ?? {}]}
      classes={mergeRichEditorClasses(props.classes)}
      styles={mergeRichEditorStyles(props.styles)}
    />
  );
}

// ---------------------------------------------------------------------------
// TextView
// ---------------------------------------------------------------------------

/** What `TextView` takes: every `nsh/base` TextView prop (markdown, html or
 * document, options, extensions, classes/styles, links, search matches,
 * render hooks and callbacks), unchanged. */
export interface TextViewProps extends BaseTextViewProps {}

/** The text view's surface: a Solid Glass panel with room around the reading
 * column, continuous corners and the panel's rim/edge. */
function textViewSurface(): ViewStyle {
  return {
    ...panel(),
    overflow: "hidden",
    paddingHorizontal: 16,
    paddingVertical: 14,
    ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
  };
}

/** The reading parts in SG tokens: foreground text, a clear heading scale,
 * muted quotes/markers/footnotes, code in a bordered field box, highlight and
 * search washes, brand-tinted selection, token link ink and ruled table text.
 * Built per read so light/dark follow the theme; the caller's `styles` wins. */
function textViewStyles(): TextViewStyles {
  const fg = token("foreground");
  const muted = token("muted-foreground");
  const boxRadius = concentric(R.card, 6);
  const box = () => ({
    backgroundColor: token("field"),
    boxShadow: `inset 0 0 0 1px ${token("border")}`,
    ...corners(boxRadius),
  });
  return {
    root: { color: fg },
    paragraph: { fontSize: 14, lineHeight: 23, color: fg },
    heading: { color: fg, fontWeight: "650" },
    heading1: { fontSize: 22, lineHeight: 30, fontWeight: "700", letterSpacing: -0.3, color: fg },
    heading2: { fontSize: 17.5, lineHeight: 25, fontWeight: "650", color: fg },
    heading3: { fontSize: 15, lineHeight: 22, fontWeight: "600", color: fg },
    heading4: { fontSize: 14, lineHeight: 21, fontWeight: "600", color: fg },
    heading5: { fontSize: 13.5, lineHeight: 20, fontWeight: "600", color: fg },
    heading6: { fontSize: 13, lineHeight: 20, fontWeight: "600", color: muted },
    blockquote: { color: muted },
    list: { gap: 2 },
    listItem: { fontSize: 14, lineHeight: 23, color: fg },
    listMarker: { color: muted },
    taskMarker: { borderColor: token("border"), ...corners(concentric(R.card, 10)) },
    taskMarkerChecked: { backgroundColor: token("primary"), borderColor: token("primary") },
    codeBlock: { ...box(), paddingHorizontal: 12, paddingVertical: 10 },
    codeBlockCode: { fontFamily: "monospace", fontSize: 12.5, lineHeight: 20, color: fg },
    code: { fontFamily: "monospace", fontSize: 12.5, color: token("code-inline") },
    keyboard: {
      fontFamily: "monospace",
      fontSize: 12,
      color: fg,
      backgroundColor: token("muted"),
      paddingHorizontal: 4,
      ...corners(R.pill),
    },
    strong: { fontWeight: "650" },
    emphasis: { fontStyle: "italic" },
    strikethrough: { textDecorationLine: "line-through" },
    underline: { textDecorationLine: "underline" },
    highlight: { backgroundColor: token("brand-muted"), color: fg },
    searchMatch: { backgroundColor: wash(token("status-interrupted"), 24) },
    currentSearchMatch: { backgroundColor: wash(token("status-interrupted"), 42) },
    textStyle: { color: fg },
    link: { color: token("link"), textDecorationLine: "underline" },
    math: { color: fg },
    mathBlock: { ...box(), paddingHorizontal: 12, paddingVertical: 10, color: fg },
    table: { color: fg },
    tableHead: { backgroundColor: token("field") },
    tableCell: { fontSize: 13, lineHeight: 21, color: fg },
    tableHeaderCell: { fontSize: 12, lineHeight: 18, fontWeight: "600", color: muted },
    rule: { backgroundColor: token("border") },
    footnotes: { color: muted },
    footnote: { color: muted },
    footnoteLabel: { color: muted },
    footnoteReference: { color: muted },
    summary: { color: fg, fontWeight: "600" },
    summaryMarker: { color: muted },
  };
}

function mergeTextViewStyles(extra?: TextViewStyles): TextViewStyles {
  return mergeStyleMap(textViewStyles(), extra);
}

/**
 * A document of Markdown, HTML or blocks in a glass panel: nsh/base lays out
 * headings, paragraphs, lists, quotes and alerts, code blocks, tables, images,
 * formulas, footnotes and disclosures natively from the theme tokens. The kit
 * adds the Solid Glass panel surface, continuous corners and token-based part
 * styles; the document/markdown/html props, extensions, render hooks, search
 * matches, callbacks and the `TextViewRef` pass through untouched.
 *
 * The three static helpers of `nsh/base` TextView (`parse`, `parseHtml`,
 * `plainText`) stay on the wrapper, bound to the base export.
 */
function TextViewRoot(props: TextViewProps) {
  return (
    <BaseTextView
      {...props}
      ref={props.ref}
      accessibilityLabel={props.accessibilityLabel ?? "Document"}
      style={[textViewSurface(), props.style ?? {}]}
      classes={props.classes}
      styles={mergeTextViewStyles(props.styles)}
    />
  );
}

export const TextView = Object.assign(TextViewRoot, {
  parse: BaseTextView.parse.bind(BaseTextView),
  parseHtml: BaseTextView.parseHtml.bind(BaseTextView),
  plainText: BaseTextView.plainText.bind(BaseTextView),
});
