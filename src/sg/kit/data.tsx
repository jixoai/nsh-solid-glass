// The data half of the Solid Glass component kit: a virtualized table and a
// tree, both wearing the same glass frame as the rest of the layer.
//
// nsh/base owns the hard parts — virtualization, sorting reports, selection,
// column resize/move, tree expansion and typeahead. This module only dresses
// their parts: token fills, continuous corners, the shared motion vocabulary
// and the one selected/hover recipe the theme uses everywhere.
//
// Rules kept here, for every component:
// - colours come from `token()` and the materials, never hex;
// - every radius is a superellipse through `corners()`; nested panes use
//   `concentric()`;
// - state changes carry `motion()`;
// - copy stays with the app: no i18n import and no visible labels.

import { Text, token, View, type JSX, type TextStyle, type ViewStyle } from "nsh";
import {
  DataTable as BaseDataTable,
  Tree as BaseTree,
  type DataTableClasses,
  type DataTableProps as BaseDataTableProps,
  type DataTableStyles,
  type TreeEntry,
  type TreeProps as BaseTreeProps,
} from "nsh/base";
import { Icon } from "../Icon";
import { corners, hovered, panel, R, selected } from "../materials";
import { concentric, MOTION, motion } from "../motion";

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

/** Join class fragments without leaving stray spaces. */
function joinClass(...parts: Array<string | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

// ---------------------------------------------------------------------------
// DataTable
// ---------------------------------------------------------------------------

/** The class map every `DataTable` part starts with: structural utilities and
 * state selectors (`selected:`, `hover:`). Consumer classes follow, but the
 * token-coloured inline `styles` map below applies over classes; consumers
 * overriding colours should pass `styles` (layout/state classes can merge). */
const DATATABLE_CLASSES: DataTableClasses = {
  root: "overflow-hidden",
  header: "bg-hover-faint border-b border-border",
  groupCell: "bg-hover-faint text-muted-foreground font-semibold",
  headerCell: "text-muted-foreground font-semibold",
  headerContent: "gap-1.5 items-center",
  headerCellDragging: "opacity-80",
  headerCellSorted: "bg-hover text-foreground",
  headerCellSelected: "bg-glass-state text-foreground",
  sortIndicator: "text-muted-foreground",
  // The resting chevron dims itself so a selected one can reach full opacity
  // (a parent opacity would cap both).
  sortAscending: "text-muted-foreground opacity-80 selected:text-foreground selected:opacity-100",
  sortDescending: "text-muted-foreground opacity-80 selected:text-foreground selected:opacity-100",
  resizeHandle: "bg-border",
  moveIndicator: "bg-brand",
  row: "border-b border-border",
  rowOdd: "bg-hover-faint",
  rowHover: "bg-hover",
  rowSelected: "bg-glass-state text-foreground",
  rowActive: "bg-hover",
  cell: "text-foreground",
  cellSelected: "bg-glass-state",
  cellActive: "bg-hover",
  cellColumnSelected: "bg-hover-faint",
  rowHeader: "bg-hover-faint text-muted-foreground border-r border-border",
  rowHeaderHighlighted: "bg-glass-state text-foreground",
  rowHeaderCorner: "bg-hover-faint",
  fixedEdge: "bg-border",
  selectionFill: "bg-glass-state opacity-70",
  selectionOutline: "outline-1 outline-ring",
  empty: "text-muted-foreground",
};

/** The inline styles every `DataTable` part starts with. Called per binding
 * read (never at module scope) so theme tokens follow light/dark; these win
 * over the class map and leave the consumer's `styles` last. */
function dataTableStyles(): DataTableStyles {
  return {
  root: { ...panel(), overflow: "hidden" },
  header: {
    backgroundColor: token("hover-faint"),
    borderBottomWidth: 1,
    borderBottomColor: token("border"),
    ...motion(MOTION.slow, MOTION.ease, "backgroundColor, boxShadow"),
  },
  groupCell: {
    backgroundColor: token("hover-faint"),
    color: token("muted-foreground"),
    fontWeight: "600",
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  headerCell: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: token("muted-foreground"),
    fontWeight: "600",
    ...motion(MOTION.base, MOTION.ease, "backgroundColor, color"),
  },
  headerContent: { flexDirection: "row", alignItems: "center", gap: 6 },
  headerCellDragging: { opacity: 0.78 },
  headerCellSorted: {
    backgroundColor: token("hover"),
    color: token("foreground"),
    ...corners(concentric(R.card, 2)),
    ...motion(MOTION.base, MOTION.ease, "backgroundColor, color"),
  },
  headerCellSelected: { ...selected(), color: token("foreground") },
  sortIndicator: {
    color: token("muted-foreground"),
    ...corners(R.control),
    ...motion(MOTION.base, MOTION.ease, "color, opacity"),
  },
  resizeHandle: { backgroundColor: token("border") },
  moveIndicator: { backgroundColor: token("brand") },
  row: {
    borderBottomWidth: 1,
    borderBottomColor: token("border"),
    ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, color, opacity"),
  },
  rowOdd: { backgroundColor: token("hover-faint") },
  rowHover: hovered(),
  rowSelected: selected(),
  rowActive: {
    backgroundColor: token("glass-state"),
    ...corners(R.control),
    ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
  },
  cell: { paddingHorizontal: 12, color: token("foreground") },
  cellSelected: selected(),
  cellActive: {
    backgroundColor: token("glass-state"),
    ...corners(R.control),
    ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
  },
  cellColumnSelected: { backgroundColor: token("hover-faint") },
  rowHeader: {
    backgroundColor: token("hover-faint"),
    color: token("muted-foreground"),
    borderRightWidth: 1,
    borderRightColor: token("border"),
  },
  rowHeaderHighlighted: selected(),
  rowHeaderCorner: { backgroundColor: token("hover-faint") },
  fixedEdge: { backgroundColor: token("border") },
  selectionFill: {
    backgroundColor: `color-mix(in oklab, ${token("glass-state")} 72%, transparent)`,
  },
  selectionOutline: { boxShadow: `inset 0 0 0 1px ${token("focus-line")}` },
  empty: {
    paddingVertical: 24,
    paddingHorizontal: 16,
    color: token("muted-foreground"),
    ...corners(concentric(R.card, 1)),
  },
  };
}

function mergeDataTableClasses(extra?: DataTableClasses): DataTableClasses {
  const merged: DataTableClasses = {};
  for (const part of Object.keys(DATATABLE_CLASSES) as Array<keyof DataTableClasses>) {
    merged[part] = joinClass(DATATABLE_CLASSES[part], extra?.[part]);
  }
  return merged;
}

function mergeDataTableStyles(extra?: DataTableStyles): DataTableStyles {
  const base = dataTableStyles();
  const merged: DataTableStyles = {};
  for (const part of Object.keys(base) as Array<keyof DataTableStyles>) {
    merged[part] = [base[part], extra?.[part]];
  }
  return merged;
}

/** What `DataTable` takes: every `nsh/base` prop, with the kit's own look
 * underneath the app's `classes` and `styles`. */
export interface DataTableProps<T = unknown> extends BaseDataTableProps<T> {}

/**
 * A table of rows and columns that scrolls both ways, dressed in Solid Glass:
 * a panel frame, a quiet header band, hairline row rules, the shared hover
 * wash and the one selected pane. Sorting, selection, row/column presses,
 * resize, moves, loading, the empty/loading slots, the ref and every event
 * stay `nsh/base`'s; this component only forwards them.
 *
 * Scrollbars default to off (trackpad and wheel scrolling still work), which
 * keeps the frame clean on every backend. Pass `scrollbar` to bring them back.
 */
export function DataTable<T = unknown>(props: DataTableProps<T>) {
  return (
    <BaseDataTable
      {...props}
      accessibilityLabel={props.accessibilityLabel ?? "Data table"}
      classes={mergeDataTableClasses(props.classes)}
      styles={mergeDataTableStyles(props.styles)}
      scrollbar={props.scrollbar ?? false}
    />
  );
}

// ---------------------------------------------------------------------------
// Tree
// ---------------------------------------------------------------------------

/** The row's state recipes: the list's hover wash, the one selected pane,
 * the keyboard's inset ring and the disabled fade. The radius is in the
 * style, concentric with the tree's card. */
const TREE_ITEM_CLASS =
  "group text-foreground hover:bg-hover selected:bg-glass-state selected:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-40";

/** How far each level indents, in points. */
const TREE_INDENT = 14;
/** The list's padding inside the tree's card. */
const TREE_LIST_PADDING = 6;

/** What `TreeRow` takes: the entry the tree gives it, plus an optional
 * testID for layout/style assertions. */
interface TreeRowProps {
  entry: TreeEntry;
  testID?: string;
}

/**
 * The default row content: a disclosure chevron for folders (turned by the
 * row's `aria-expanded` state), a folder/file mark, the label, indented by
 * the entry's depth. It never draws state itself; the row's `itemClass`
 * carries selection, focus and disabled recipes.
 */
function TreeRow(props: TreeRowProps) {
  return (
    <View
      testID={props.testID}
      style={{
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingLeft: 4 + props.entry.depth * TREE_INDENT,
        paddingRight: 8,
      }}
    >
      <View
        class="group-aria-expanded:rotate-90"
        style={{
          width: 14,
          height: 14,
          alignItems: "center",
          justifyContent: "center",
          opacity: props.entry.folder ? 1 : 0,
          ...motion(MOTION.base, MOTION.float, "opacity, transform"),
        }}
      >
        <Icon name="chevron-right" size={12} tint={token("muted-foreground")} />
      </View>
      <Icon
        name={props.entry.folder ? "folder-input" : "file-text"}
        size={14}
        tint={props.entry.folder ? token("foreground") : token("muted-foreground")}
      />
      <Text style={{ flex: 1, minWidth: 0, numberOfLines: 1, fontSize: 12.5 }}>
        {props.entry.label}
      </Text>
    </View>
  );
}

/** What `Tree` takes: every `nsh/base` prop, with the kit's row and list
 * styling underneath the app's overrides. */
export interface TreeProps extends BaseTreeProps {}

/**
 * A virtualized tree in a glass card. Expansion, selection, keyboard moves,
 * typeahead, reveal, the ref and every event stay `nsh/base`'s. The kit adds
 * a `TreeRow` default renderer (folder/leaf marks and depth indent) and the
 * row/list recipes: hover wash, the one selected pane, an inset focus ring
 * and the disabled fade.
 *
 * Pass `renderItem` to draw your own row; pass `itemClass`/`itemStyle` and
 * `listStyle` to refine the kit's recipes, not replace them.
 */
export function Tree(props: TreeProps) {
  return (
    <BaseTree
      {...props}
      accessibilityLabel={props.accessibilityLabel ?? "Tree"}
      reveal={props.reveal ?? true}
      listStyle={[
        {
          padding: TREE_LIST_PADDING,
          ...motion(MOTION.base, MOTION.ease, "backgroundColor"),
        },
        props.listStyle ?? {},
      ]}
      itemClass={joinClass(TREE_ITEM_CLASS, props.itemClass ?? undefined)}
      itemStyle={[
        {
          height: 30,
          paddingHorizontal: 8,
          color: token("foreground"),
          fontSize: 12.5,
          ...corners(concentric(R.card, TREE_LIST_PADDING)),
          ...motion(MOTION.base, MOTION.ease, "color, backgroundColor, opacity, boxShadow"),
        },
        props.itemStyle ?? {},
      ]}
      renderItem={
        props.renderItem === undefined
          ? (entry) => <TreeRow entry={entry} />
          : props.renderItem
      }
      style={[{ ...panel(), overflow: "hidden" }, props.style ?? {}]}
    />
  );
}

// ---------------------------------------------------------------------------
// Prop types the app is likely to name
// ---------------------------------------------------------------------------

export type {
  DataTableCell,
  DataTableCellClass,
  DataTableCellPosition,
  DataTableCellRange,
  DataTableClasses,
  DataTableColumn,
  DataTableColumnGroup,
  DataTableColumnMove,
  DataTableColumnPress,
  DataTableContextMenu,
  DataTableDump,
  DataTableHeaderCell,
  DataTablePress,
  DataTableRange,
  DataTableRef,
  DataTableSelection,
  DataTableSort,
  DataTableSortDirection,
  DataTableStyles,
  DataTableTarget,
  TreeEntry,
  TreeItem,
  TreeRef,
} from "nsh/base";
