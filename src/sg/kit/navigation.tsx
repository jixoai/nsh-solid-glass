// The navigation half of the Solid Glass component kit.
//
// Every piece here is a thin, styled layer over `nsh/base`'s headless parts:
// the tab list springs its indicator, the accordion owns its open values, the
// disclosure animates its own height, and the scroll and split views stay
// native. The kit adds the Solid Glass finish — the edge, the clear-glass
// selected state, continuous corners — plus the shared motion tokens. Labels
// and icons are the caller's; this module has no copy and no i18n import.

import { effect, platform, Scroll, signal, Text, token, untracked, View, type JSX, type ScrollRef, type ViewStyle } from "nsh";
import {
  Accordion as BaseAccordion,
  Button as BaseButton,
  AccordionHeader as BaseAccordionHeader,
  AccordionItem as BaseAccordionItem,
  AccordionPanel as BaseAccordionPanel,
  AccordionTrigger as BaseAccordionTrigger,
  Collapsible as BaseCollapsible,
  type AccordionHeaderProps as BaseAccordionHeaderProps,
  type AccordionItemProps as BaseAccordionItemProps,
  type AccordionPanelProps as BaseAccordionPanelProps,
  type AccordionTriggerProps as BaseAccordionTriggerProps,
  Radio as BaseRadio,
  RadioGroup as BaseRadioGroup,
  ResizablePanel as BaseResizablePanel,
  ResizablePanelGroup as BaseResizablePanelGroup,
  Scrollbar as BaseScrollbar,
  Tab as BaseTab,
  Tabs as BaseTabs,
} from "nsh/base";
import { Icon, type IconName } from "../Icon";
import { control, corners, hovered, panel, pressed, R, SCROLLBAR_GUTTER, selected, toneInk, well } from "../materials";
import { concentric, MOTION, motion } from "../motion";
import { HoverCard } from "./overlays";

/** One entry of a tab list, a segmented control or a fluid highlight. */
export type NavItem = {
  /** What identifies it in `value` and in the callbacks. */
  id: string;
  /** The visible label and the accessible name. */
  label: string;
  /** A leading Lucide icon. */
  icon?: IconName;
  /** A trailing count, drawn muted. */
  count?: number;
  /** It takes no presses. */
  disabled?: boolean;
  /** Forwarded to the tab element for consumer tests. */
  testID?: string;
};

/** An icon that crossfades between the muted and the active tint, so a tab's
 * colour change is a transition rather than a cut (the Canvas' own tint is
 * not animatable). */
export function NavIcon(props: { name: IconName; size?: number; active: boolean }) {
  const size = props.size ?? 14;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center", opacity: props.active ? 0 : 1, ...motion(MOTION.base, MOTION.ease, "opacity") }}>
        <Icon name={props.name} size={size} tint={token("muted-foreground")} />
      </View>
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center", opacity: props.active ? 1 : 0, ...motion(MOTION.base, MOTION.ease, "opacity") }}>
        <Icon name={props.name} size={size} tint={token("foreground")} />
      </View>
    </View>
  );
}

/** The direction a tab list runs. */
export type TabOrientation = "horizontal" | "vertical";

/** The style of one tab of an underline or pill list. */
function tabStyle(variant: "underline" | "pill", disabled?: boolean, orientation: TabOrientation = "horizontal"): ViewStyle {
  return {
    height: 30,
    paddingHorizontal: variant === "underline" ? 10 : 12,
    marginBottom: variant === "underline" && orientation === "horizontal" ? 6 : 0,
    ...corners(variant === "underline" ? 7 : 9),
    flexDirection: "row",
    alignItems: "center",
    justifyContent: orientation === "vertical" ? "flex-start" : "center",
    ...(orientation === "vertical" ? { width: "100%" } : {}),
    gap: 6,
    opacity: disabled ? 0.45 : 1,
    ...motion(MOTION.base, MOTION.ease, "opacity, backgroundColor"),
  };
}

/**
 * One styled tab. The low-level export: use it when a list needs a tab the
 * `Tabs` items do not describe, and keep it inside `nsh/base`'s `Tabs` for the
 * tab-list keyboard and screen-reader semantics.
 */
export function Tab(props: {
  label: string;
  selected?: boolean;
  icon?: IconName;
  count?: number;
  disabled?: boolean;
  variant?: "underline" | "pill";
  /** The direction of the list it sits in; a vertical tab fills the rail. */
  orientation?: TabOrientation;
  accessibilityLabel?: string;
  testID?: string;
  onPress?: () => void;
}) {
  return (
    <BaseTab
      selected={props.selected}
      disabled={props.disabled}
      onPress={props.onPress}
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      testID={props.testID}
      hoverStyle={props.selected || props.disabled ? undefined : hovered()}
      activeStyle={pressed}
      style={tabStyle(props.variant ?? "pill", props.disabled, props.orientation)}
    >
      <If when={Boolean(props.icon)}>
        <NavIcon name={props.icon ?? "circle-check"} size={14} active={Boolean(props.selected)} />
      </If>
      <Text
        style={{
          fontSize: 13,
          fontWeight: props.selected ? "600" : "450",
          color: props.selected ? token("foreground") : token("muted-foreground"),
          ...motion(MOTION.base, MOTION.ease, "color"),
        }}
      >
        {props.label}
      </Text>
      <If when={props.count !== undefined}>
        <Text
          style={{
            fontSize: 11,
            fontWeight: "500",
            color: token("muted-foreground"),
            opacity: props.selected ? 0.85 : 0.7,
            ...motion(MOTION.base, MOTION.ease, "color, opacity"),
          }}
        >
          {props.count ?? 0}
        </Text>
      </If>
    </BaseTab>
  );
}

/** What `Tabs` takes. */
export type TabsProps = {
  items: readonly NavItem[];
  value: string;
  onChange: (id: string) => void;
  /** `"pill"` (the default) is a clear-glass pane on a well; `"underline"`
   * draws the line the core springs from tab to tab. */
  variant?: "underline" | "pill";
  /** The direction of the list. Default `"horizontal"`: a vertical list is a
   * rail, its tabs full width and its indicator inset left and right. */
  orientation?: TabOrientation;
  /** Put the list in a native scroll view with hidden scrollbars and fading
   * edges when it is wider (or taller) than `style` allows. Off by default so
   * a short list keeps its exact intrinsic size. */
  scrollable?: boolean;
  /** What screen readers call the tab list. */
  accessibilityLabel?: string;
  testID?: string;
  style?: ViewStyle;
};

/** The edge fade of a scrolling tab strip, in points. */
const TAB_FADE = 18;

/**
 * A tab list with the Solid Glass finish. It owns no content: the caller keeps
 * the selected id and renders the matching panel beside it. The indicator is
 * placed by the core (a native spring), so no JS runs while it travels.
 *
 * A list laid out horizontally runs as a row with the underline below or the
 * pill well around it; vertically it becomes a rail with the same well, its
 * indicator inset on the left and right. With `scrollable`, the native scroll
 * view around the list keeps the scrollbar out and fades the content at the
 * edges that still have tabs beyond them.
 */
export function Tabs(props: TabsProps) {
  const variant = () => props.variant ?? "pill";
  const orientation = (): TabOrientation => props.orientation ?? "horizontal";
  const horizontal = () => orientation() === "horizontal";

  const list = () => (
    <BaseTabs
      orientation={orientation()}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        flexDirection: horizontal() ? "row" : "column",
        gap: variant() === "underline" ? 6 : 2,
        padding: variant() === "pill" ? 3 : 0,
        ...(variant() === "pill" ? { ...corners(12), ...well() } : {}),
        ...(horizontal() ? {} : { alignSelf: "stretch" }),
      }}
      indicatorStyle={
        variant() === "underline"
          ? horizontal()
            ? { bottom: 0, height: 2, ...corners(1), backgroundColor: toneInk("brand"), ...motion(MOTION.base, MOTION.ease, "backgroundColor") }
            : { left: 0, width: 2, ...corners(1), backgroundColor: toneInk("brand"), ...motion(MOTION.base, MOTION.ease, "backgroundColor") }
          : horizontal()
            ? { top: 3, bottom: 3, ...corners(concentric(12, 3)), ...selected() }
            : { left: 3, right: 3, ...corners(concentric(12, 3)), ...selected() }
      }
    >
      <Each of={props.items} key={(item) => item.id}>
        {(item) => (
          <Tab
            label={item().label}
            icon={item().icon}
            count={item().count}
            disabled={item().disabled}
            selected={props.value === item().id}
            variant={variant()}
            orientation={orientation()}
            testID={item().testID}
            onPress={() => props.onChange(item().id)}
          />
        )}
      </Each>
    </BaseTabs>
  );

  return (
    <View testID={props.testID} style={{ position: "relative", alignSelf: "flex-start", ...(props.scrollable ? { maxWidth: "100%" } : {}), ...(props.style ?? {}) }}>
      <If when={variant() === "underline" && horizontal()}>
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 1, backgroundColor: token("border"), ...motion(MOTION.slow, MOTION.ease, "backgroundColor") }} />
      </If>
      <If when={variant() === "underline" && !horizontal()}>
        <View style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: 1, backgroundColor: token("border"), ...motion(MOTION.slow, MOTION.ease, "backgroundColor") }} />
      </If>
      <If when={Boolean(props.scrollable)}>
        <Scroll
          horizontal={horizontal()}
          scrollbar={false}
          fadingEdgeLength={TAB_FADE}
          style={{ maxWidth: "100%", maxHeight: "100%" }}
        >
          {list()}
        </Scroll>
      </If>
      <If when={!props.scrollable}>{list()}</If>
    </View>
  );
}

/** A tab's connection/stream health signal. */
export type PanelTabStatus = "idle" | "ok" | "busy" | "warn" | "error";

/** Which parts of `PanelTabs` to render: the whole component, only the tab
 * strip (e.g. inside an AppShell top bar), or only the panel area (filling the
 * content region, sharing the controlled `tabs`/`value`/`onChange`). */
export type PanelTabsParts = "all" | "strip" | "panels";

/** One tab of `PanelTabs`: a document or a view that keeps its own state. */
export type PanelTab = {
  /** What identifies it in `value`, `onChange`, `onCloseTab` and the rects. */
  id: string;
  /** The visible label and the accessible name. */
  label: string;
  /** A leading Lucide icon. */
  icon?: IconName;
  /** A trailing count, drawn muted. */
  count?: number;
  /** The tab has unsaved changes: a small dot joins the label and screen
   * readers name the tab as modified. */
  dirty?: boolean;
  /** The tab shows a close button. Defaults to true when `onCloseTab` is
   * supplied. */
  closable?: boolean;
  /** The tab takes no presses. */
  disabled?: boolean;
  /** A small status signal beside the title (connection/stream health). */
  status?: PanelTabStatus;
  /** Accessible description of the status; defaults to the localized labels
   * from `PanelTabsLabels.status` or the English defaults. */
  statusLabel?: string;
  /** Rich hover content (URL/binding, fps, lease/controller, an error reason):
   * a string or any Solid Glass JSX, rendered in a `HoverCard`. */
  tooltip?: JSX.Element | string;
  /** Accessible summary of a JSX tooltip; string tooltips use their own text. */
  tooltipLabel?: string;
};

/** The copy `PanelTabs` needs. Every string is the caller's; the English
 * defaults below keep it usable without a locale catalog. */
export type PanelTabsLabels = {
  /** The accessible name of the tab list. */
  list: string;
  /** The accessible name of the add-tab button. */
  add: string;
  /** The accessible name of a tab's close button. */
  close: (label: string) => string;
  /** The accessible name of a tab with unsaved changes. */
  dirty: (label: string) => string;
  /** The accessible name and value of the orientation toggle. */
  orientation: string;
  /** The name of the horizontal orientation. */
  horizontal: string;
  /** The name of the vertical orientation. */
  vertical: string;
  /** Accessible status labels, overridable per status. */
  status?: Partial<Record<PanelTabStatus, string>>;
};

/** Accessible status labels the component falls back to when the caller does
 * not supply `labels.status`. */
const DEFAULT_PANEL_TAB_STATUS_LABELS: Record<PanelTabStatus, string> = {
  idle: "Idle",
  ok: "Ready",
  busy: "Busy",
  warn: "Warning",
  error: "Error",
};

/** The English copy `PanelTabs` falls back to; a consumer overrides any field
 * through `labels`. */
const DEFAULT_PANEL_TABS_LABELS: PanelTabsLabels = {
  list: "Panels",
  add: "New tab",
  close: (label) => `Close ${label}`,
  dirty: (label) => `${label}, modified`,
  orientation: "Tab orientation",
  horizontal: "Horizontal",
  vertical: "Vertical",
  status: DEFAULT_PANEL_TAB_STATUS_LABELS,
};

function panelStatusInk(status: PanelTabStatus): string {
  return status === "ok"
    ? toneInk("success")
    : status === "busy"
      ? toneInk("running")
      : status === "warn"
        ? toneInk("warning")
        : status === "error"
          ? toneInk("destructive")
          : token("muted-foreground");
}

/** What `PanelTabs` takes. */
export type PanelTabsProps = {
  tabs: readonly PanelTab[];
  /** The selected tab id; the caller owns it. */
  value: string;
  onChange: (id: string) => void;
  /** Render the whole component (default), only its strip (for a top bar), or
   * only its panel area (filling a content region). Split instances share the
   * same controlled `tabs`/`value`/`onChange`. */
  parts?: PanelTabsParts;
  /** Trailing tools in the strip header beside the add/orientation controls
   * (e.g. a plus button or a toggle). */
  actions?: JSX.Element;
  /** Hover delay for `PanelTab.tooltip`, in milliseconds. Default 350. */
  tooltipDelay?: number;
  /** The direction of the tab strip. Default `"horizontal"`. */
  orientation?: TabOrientation;
  /** Show a built-in orientation toggle. Defaults to true when this callback
   * is supplied. */
  onOrientationChange?: (next: TabOrientation) => void;
  /** Force the toggle on or off (when `onOrientationChange` exists). */
  showOrientationToggle?: boolean;
  /** Show an add-tab button; the caller appends the new tab. */
  onAddTab?: () => void;
  /** Show close buttons and close a tab. */
  onCloseTab?: (id: string) => void;
  /** Visited panels stay mounted, hidden and inert, so their views, editors
   * and web views keep their state. Default true; false unmounts a panel when
   * it leaves. */
  keepMounted?: boolean;
  /** The active tab's content; called for every mounted panel. Required when
   * rendering panels (`parts` is `"all"` or `"panels"`). */
  renderPanel?: (tab: PanelTab) => JSX.Element;
  /** Every user-visible string, in the caller's language. A partial object
   * overrides only the keys it names. */
  labels?: Partial<PanelTabsLabels>;
  /** Overrides `labels.list` as the accessible name of the tab list. */
  accessibilityLabel?: string;
  testID?: string;
  style?: ViewStyle;
  /** Padding and layout of the panel region each panel mounts in. */
  panelStyle?: ViewStyle;
};

/** The width of the vertical tab rail. */
const PANEL_RAIL_WIDTH = 168;
/** How tall the vertical tab rail grows before it scrolls. */
const PANEL_RAIL_MAX_HEIGHT = 280;
/** How far an auto-scrolled tab keeps from the edge, in points. */
const PANEL_SCROLL_PAD = 6;

/** One tab of a `PanelTabs` strip: icon, label, dirty dot and count. The
 * close button is drawn by the strip, outside the tab list but over the tab's
 * trailing edge, so it stays an independent focusable control without
 * disturbing the tab list's own roving focus. */
function PanelTabButton(props: {
  tab: PanelTab;
  selected: boolean;
  orientation: TabOrientation;
  labels: PanelTabsLabels;
  testID: string;
  closable: boolean;
  tooltipDelay?: number;
  onSelect: () => void;
  onMeasure: (id: string, bounds: { x: number; y: number; width: number; height: number }) => void;
}) {
  const vertical = props.orientation === "vertical";
  const statusLabel = () => {
    if (!props.tab.status) return "";
    return props.tab.statusLabel ?? props.labels.status?.[props.tab.status] ?? DEFAULT_PANEL_TAB_STATUS_LABELS[props.tab.status];
  };
  const description = () => {
    const bits: string[] = [];
    const status = statusLabel();
    if (status) bits.push(status);
    const tipLabel = props.tab.tooltipLabel ?? (typeof props.tab.tooltip === "string" ? props.tab.tooltip : "");
    if (tipLabel) bits.push(tipLabel);
    if (props.closable) bits.push(props.labels.close(props.tab.label));
    return bits.length > 0 ? bits.join(" · ") : null;
  };
  const tab = (
    <BaseTab
      selected={props.selected}
      disabled={props.tab.disabled}
      onPress={props.onSelect}
      accessibilityLabel={props.tab.dirty ? props.labels.dirty(props.tab.label) : props.tab.label}
      accessibilityDescription={description()}
      testID={`${props.testID}-tab-${props.tab.id}`}
      hoverStyle={props.selected || props.tab.disabled ? undefined : hovered()}
      activeStyle={pressed}
      style={{
        height: 30,
        paddingHorizontal: 10,
        paddingEnd: props.closable ? 28 : 10,
        ...corners(9),
        flexDirection: "row",
        alignItems: "center",
        justifyContent: vertical ? "flex-start" : "center",
        ...(vertical ? { width: "100%" } : {}),
        gap: 5,
        opacity: props.tab.disabled ? 0.45 : 1,
        ...motion(MOTION.base, MOTION.ease, "opacity, backgroundColor"),
      }}
    >
      <If when={Boolean(props.tab.icon)}>
        <NavIcon name={props.tab.icon ?? "circle-check"} size={14} active={props.selected} />
      </If>
      <Text
        style={{
          fontSize: 13,
          fontWeight: props.selected ? "600" : "450",
          color: props.selected ? token("foreground") : token("muted-foreground"),
          flexShrink: 1,
          numberOfLines: 1,
          textOverflow: "ellipsis",
          ...motion(MOTION.base, MOTION.ease, "color"),
        }}
        >
        {props.tab.label}
      </Text>
      <If when={Boolean(props.tab.status)}>
        <View
          testID={`${props.testID}-status-${props.tab.id}`}
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            width: 6,
            height: 6,
            ...corners(R.pill),
            backgroundColor: panelStatusInk(props.tab.status ?? "idle"),
            opacity: props.tab.disabled ? 0.6 : 1,
            ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
          }}
        />
      </If>
      <If when={Boolean(props.tab.dirty)}>
        <View
          testID={`${props.testID}-dirty-${props.tab.id}`}
          style={{
            width: 6,
            height: 6,
            ...corners(R.pill),
            backgroundColor: toneInk("brand"),
            opacity: props.tab.disabled ? 0.6 : 1,
            ...motion(MOTION.base, MOTION.ease, "opacity, backgroundColor"),
          }}
        />
      </If>
      <If when={props.tab.count !== undefined}>
        <Text
          style={{
            fontSize: 11,
            fontWeight: "500",
            color: token("muted-foreground"),
            opacity: props.selected ? 0.85 : 0.7,
            ...motion(MOTION.base, MOTION.ease, "color, opacity"),
          }}
        >
          {props.tab.count ?? 0}
        </Text>
      </If>
    </BaseTab>
  );
  const tipLabel = props.tab.tooltipLabel ?? (typeof props.tab.tooltip === "string" ? props.tab.tooltip : props.tab.label);
  // HoverCard opens on press on touch platforms, where a tab press must only
  // switch tabs. Rich hover tooltips are a pointer affordance; touch users
  // still get the status/tooltip label in the tab's accessibility description.
  const withTooltip =
    props.tab.tooltip !== undefined && props.tab.tooltip !== null && platform.desktop ? (
      <HoverCard
        trigger={tab}
        placement={vertical ? "right" : "bottom"}
        align="start"
        offset={6}
        openDelay={props.tooltipDelay ?? 350}
        closeDelay={100}
        accessibilityLabel={tipLabel}
        testID={`${props.testID}-tooltip-${props.tab.id}`}
      >
        {typeof props.tab.tooltip === "string" ? (
          <Text style={{ fontSize: 12, lineHeight: 18, color: token("popover-foreground") }}>{props.tab.tooltip}</Text>
        ) : (
          props.tab.tooltip
        )}
      </HoverCard>
    ) : (
      tab
    );
  // Every tab mounts one wrapper as the direct child of the tab list so
  // `onLayout` is in the strip's coordinate space whether or not HoverCard
  // inserts a trigger host (tooltip tabs would otherwise measure from 0,0).
  return (
    <View
      style={{ flexDirection: "column", alignItems: vertical ? "stretch" : "center" }}
      onLayout={(e) =>
        props.onMeasure(props.tab.id, {
          x: e.bounds.origin.x,
          y: e.bounds.origin.y,
          width: e.bounds.size.width,
          height: e.bounds.size.height,
        })
      }
    >
      {withTooltip}
    </View>
  );
}

/** A 24 pt clear-glass square for the strip's add and orientation buttons. */
function stripButtonStyle(): ViewStyle {
  return {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    ...corners(7),
    ...motion(MOTION.base, MOTION.ease, "backgroundColor"),
  };
}

/**
 * Multi-instance tabs for a panel workspace: a scrollable strip of tabs with
 * close and dirty markers, an optional add button and orientation toggle, and
 * one independent panel per visited tab.
 *
 * The strip scrolls natively when it overflows (no scrollbar, fading edges)
 * and keeps the selected or newly added tab in view. The tabs themselves are
 * the runtime's `Tabs`/`Tab` parts, so arrows, Home/End, Space and Return keep
 * their native tab-list behaviour; the close, add and orientation controls are
 * separate focusable buttons. With `keepMounted` (the default) a visited
 * panel stays mounted while another is shown: hidden panels are inert and out
 * of the accessibility tree, so editors and web views keep their state.
 */
export function PanelTabs(props: PanelTabsProps) {
  const rootTestID = props.testID ?? "panel-tabs";
  const orientation = (): TabOrientation => props.orientation ?? "horizontal";
  const horizontal = () => orientation() === "horizontal";
  const labels = (): PanelTabsLabels => ({
    ...DEFAULT_PANEL_TABS_LABELS,
    ...(props.labels ?? {}),
    status: { ...DEFAULT_PANEL_TAB_STATUS_LABELS, ...(props.labels?.status ?? {}) },
  });
  const showOrientation = () => Boolean(props.onOrientationChange) && (props.showOrientationToggle ?? true);

  const positions = signal<Record<string, { x: number; y: number; width: number; height: number }>>({});
  const viewport = signal({ width: 0, height: 0 });
  const offset = signal({ x: 0, y: 0 });
  const visited = signal<string[]>([props.value]);
  const pendingReveal = signal<string | null>(null);

  let horizontalScroll: ScrollRef | undefined;
  let verticalScroll: ScrollRef | undefined;
  const scroll = () => (horizontal() ? horizontalScroll : verticalScroll);

  const measureTab = (id: string, bounds: { x: number; y: number; width: number; height: number }) => {
    const prior = positions()[id];
    if (prior && prior.x === bounds.x && prior.y === bounds.y && prior.width === bounds.width && prior.height === bounds.height) return;
    positions.set({ ...positions(), [id]: { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height } });
  };

  /** Bring `id` inside the strip: no-op until its tab and the scroll view have
   * measured, and only when the tab lies outside the current viewport. */
  const revealTab = (id: string, animated: boolean) => {
    const bounds = positions()[id];
    const view = viewport();
    if (!bounds || (horizontal() ? view.width <= 0 : view.height <= 0)) return;
    const current = untracked(offset);
    if (horizontal()) {
      if (bounds.x < current.x) scroll()?.scrollTo({ x: Math.max(0, bounds.x - PANEL_SCROLL_PAD), animated });
      else if (bounds.x + bounds.width > current.x + view.width) {
        scroll()?.scrollTo({ x: Math.max(0, bounds.x + bounds.width - view.width + PANEL_SCROLL_PAD), animated });
      }
    } else {
      if (bounds.y < current.y) scroll()?.scrollTo({ y: Math.max(0, bounds.y - PANEL_SCROLL_PAD), animated });
      else if (bounds.y + bounds.height > current.y + view.height) {
        scroll()?.scrollTo({ y: Math.max(0, bounds.y + bounds.height - view.height + PANEL_SCROLL_PAD), animated });
      }
    }
  };

  let firstReveal = true;
  effect(() => {
    const id = props.value;
    positions();
    viewport();
    const animated = !firstReveal;
    firstReveal = false;
    untracked(() => revealTab(id, animated));
  });

  let knownTabs: string[] | null = null;
  effect(() => {
    const ids = props.tabs.map((tab) => tab.id);
    if (knownTabs) {
      const added = ids.find((id) => !knownTabs?.includes(id));
      if (added) pendingReveal.set(added);
    }
    knownTabs = ids;
  });
  effect(() => {
    const id = pendingReveal();
    if (!id) return;
    const measured = positions();
    viewport();
    if (measured[id]) {
      untracked(() => revealTab(id, true));
      pendingReveal.set(null);
    }
  });

  effect(() => {
    const active = props.value;
    const ids = props.tabs.map((tab) => tab.id);
    visited.update((prior) => {
      const kept = prior.filter((id) => ids.includes(id));
      if (!ids.includes(active) || kept.includes(active)) return kept;
      return [...kept, active];
    });
  });

  const visibleTabs = (): readonly PanelTab[] => {
    if (props.keepMounted === false) return props.tabs.filter((tab) => tab.id === props.value);
    const seen = visited();
    return props.tabs.filter((tab) => seen.includes(tab.id));
  };

  const closeLayer = () => (
    <View style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, pointerEvents: "box-none", zIndex: 1 }}>
      <Each of={props.tabs} key={(tab) => tab.id}>
        {(tab) => (
          <If when={Boolean(props.onCloseTab) && (tab().closable ?? true)}>
            <BaseButton
              accessibilityLabel={labels().close(tab().label)}
              testID={`${rootTestID}-close-${tab().id}`}
              onPress={() => props.onCloseTab?.(tab().id)}
              hoverStyle={hovered()}
              activeStyle={pressed}
              focusVisibleStyle={{ outlineWidth: 2, outlineColor: token("focus-line"), outlineOffset: 1 }}
              style={{
                position: "absolute",
                left: (positions()[tab().id]?.x ?? 0) + (positions()[tab().id]?.width ?? 0) - 22,
                top: (positions()[tab().id]?.y ?? 0) + 7,
                width: 16,
                height: 16,
                alignItems: "center",
                justifyContent: "center",
                ...corners(5),
                opacity: positions()[tab().id] ? 1 : 0,
                ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
              }}
            >
              <Icon name="x" size={11} tint={token("muted-foreground")} />
            </BaseButton>
          </If>
        )}
      </Each>
    </View>
  );

  const tabsContent = () => (
    <View style={{ position: "relative", width: "100%" }}>
      {tabsList()}
      {closeLayer()}
    </View>
  );

  const tabsList = () => (
    <BaseTabs
      orientation={orientation()}
      accessibilityLabel={props.accessibilityLabel ?? labels().list}
      style={{
        flexDirection: horizontal() ? "row" : "column",
        gap: 2,
        padding: 3,
        ...corners(12),
        ...well(),
        ...(horizontal() ? {} : { alignSelf: "stretch" }),
      }}
      indicatorStyle={
        horizontal()
          ? { top: 3, bottom: 3, ...corners(concentric(12, 3)), ...selected() }
          : { left: 3, right: 3, ...corners(concentric(12, 3)), ...selected() }
      }
    >
      <Each of={props.tabs} key={(tab) => tab.id}>
        {(tab) => (
          <PanelTabButton
            tab={tab()}
            selected={props.value === tab().id}
            orientation={orientation()}
            labels={labels()}
            testID={rootTestID}
            closable={Boolean(props.onCloseTab) && (tab().closable ?? true)}
            tooltipDelay={props.tooltipDelay}
            onSelect={() => props.onChange(tab().id)}
            onMeasure={measureTab}
          />
        )}
      </Each>
    </BaseTabs>
  );

  const parts = (): PanelTabsParts => props.parts ?? "all";
  const showStrip = () => parts() !== "panels";
  const showPanels = () => parts() !== "strip";

  return (
    <View
      testID={rootTestID}
      style={{
        flexDirection: horizontal() ? "column" : "row",
        alignItems: "stretch",
        gap: 8,
        ...(parts() === "strip" && horizontal() ? { width: "100%", flexShrink: 1, minWidth: 0 } : {}),
        ...(parts() === "panels" ? { flexGrow: 1, flexShrink: 1, minWidth: 0, minHeight: 0 } : {}),
        ...(props.style ?? {}),
      }}
    >
      <If when={showStrip()}>
        <View
          style={{
            flexDirection: horizontal() ? "row" : "column",
            alignItems: horizontal() ? "center" : "stretch",
            gap: 4,
            ...(horizontal() ? { minWidth: 0 } : { width: PANEL_RAIL_WIDTH, flexShrink: 0 }),
          }}
        >
          <If when={horizontal()}>
            <Scroll
              ref={(view) => (horizontalScroll = view)}
              horizontal
              scrollbar={false}
              fadingEdgeLength={TAB_FADE}
              onLayout={(e) => {
                const width = e.bounds.size.width;
                const height = e.bounds.size.height;
                if (width !== viewport().width || height !== viewport().height) viewport.set({ width, height });
              }}
              onScroll={(e) => offset.set({ x: e.offset.x, y: e.offset.y })}
              testID={`${rootTestID}-strip`}
              style={{ flexGrow: 1, flexShrink: 1, minWidth: 0 }}
            >
              {tabsContent()}
            </Scroll>
          </If>
          <If when={!horizontal()}>
            <Scroll
              ref={(view) => (verticalScroll = view)}
              scrollbar={false}
              fadingEdgeLength={TAB_FADE}
              onLayout={(e) => {
                const width = e.bounds.size.width;
                const height = e.bounds.size.height;
                if (width !== viewport().width || height !== viewport().height) viewport.set({ width, height });
              }}
              onScroll={(e) => offset.set({ x: e.offset.x, y: e.offset.y })}
              testID={`${rootTestID}-strip`}
              style={{ width: "100%", maxHeight: PANEL_RAIL_MAX_HEIGHT }}
            >
              {tabsContent()}
            </Scroll>
          </If>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4, flexShrink: 0 }}>
            <If when={Boolean(props.onAddTab)}>
              <BaseButton
                accessibilityLabel={labels().add}
                testID={`${rootTestID}-add`}
                onPress={props.onAddTab}
                hoverStyle={hovered()}
                activeStyle={pressed}
                focusVisibleStyle={{ outlineWidth: 2, outlineColor: token("focus-line"), outlineOffset: 1 }}
                style={stripButtonStyle()}
              >
                <Icon name="plus" size={13} tint={token("muted-foreground")} />
              </BaseButton>
            </If>
            <If when={showOrientation()}>
              <BaseButton
                accessibilityLabel={labels().orientation}
                accessibilityValue={{ text: horizontal() ? labels().horizontal : labels().vertical }}
                testID={`${rootTestID}-orientation`}
                onPress={() => props.onOrientationChange?.(horizontal() ? "vertical" : "horizontal")}
                hoverStyle={hovered()}
                activeStyle={pressed}
                focusVisibleStyle={{ outlineWidth: 2, outlineColor: token("focus-line"), outlineOffset: 1 }}
                style={stripButtonStyle()}
              >
                <Icon name={horizontal() ? "panel-left" : "panel-top"} size={13} tint={token("muted-foreground")} />
              </BaseButton>
            </If>
            {props.actions}
          </View>
        </View>
      </If>
      <If when={showPanels()}>
        <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 0, minHeight: 0 }}>
          <Each of={visibleTabs()} key={(tab) => tab.id}>
            {(tab) => {
              const active = () => props.value === tab().id;
              return (
                <View
                  testID={`${rootTestID}-panel-${tab().id}`}
                  role={active() ? "tabpanel" : undefined}
                  accessibilityLabel={active() ? (tab().dirty ? labels().dirty(tab().label) : tab().label) : undefined}
                  accessibilityElementsHidden={!active()}
                  importantForAccessibility={active() ? "yes" : "no-hide-descendants"}
                  style={{
                    display: active() ? "flex" : "none",
                    flexDirection: "column",
                    flexGrow: 1,
                    minWidth: 0,
                    minHeight: 0,
                    pointerEvents: active() ? "auto" : "none",
                    ...(props.panelStyle ?? {}),
                  }}
                >
                  {props.renderPanel ? props.renderPanel(tab()) : <View />}
                </View>
              );
            }}
          </Each>
        </View>
      </If>
    </View>
  );
}

/** What `Segmented` takes. */
export type SegmentedProps = {
  items: readonly NavItem[];
  value: string;
  onChange: (id: string) => void;
  accessibilityLabel?: string;
  testID?: string;
  style?: ViewStyle;
};

/**
 * A segmented control: a single-choice set in its well, with the selected
 * glass pane concentric inside the track (12 pt track, 3 pt inset, 9 pt pane).
 *
 * The parts are `nsh/base`'s `RadioGroup`/`Radio`: the group is named by
 * `accessibilityLabel`, each segment is a radio named by its label, Tab enters
 * the group at the checked segment, Left/Right move and check (wrapping and
 * skipping disabled segments) and Space checks the focused one. The clear-glass
 * selected pane is revealed per checked segment (the base Radio draws no
 * travelling indicator).
 */
export function Segmented(props: SegmentedProps) {
  const segmentStyle = (checked: boolean, disabled?: boolean): ViewStyle => ({
    height: 30,
    paddingHorizontal: 12,
    ...corners(concentric(12, 3)),
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    opacity: disabled ? 0.45 : 1,
    ...(checked ? selected() : {}),
    ...motion(MOTION.base, MOTION.ease, "opacity, backgroundColor, boxShadow"),
  });
  return (
    <View testID={props.testID} style={{ position: "relative", alignSelf: "flex-start", ...(props.style ?? {}) }}>
      <BaseRadioGroup
        axis="horizontal"
        accessibilityLabel={props.accessibilityLabel}
        style={{ flexDirection: "row", gap: 2, padding: 3, ...corners(12), ...well() }}
      >
        <Each of={props.items} key={(item) => item.id}>
          {(item) => {
            const active = () => props.value === item().id;
            return (
              <BaseRadio
                checked={active()}
                disabled={item().disabled}
                onChange={(event) => {
                  if (event.checked) props.onChange(item().id);
                }}
                accessibilityLabel={item().label}
                testID={item().testID}
                hoverStyle={active() || item().disabled ? undefined : hovered()}
                activeStyle={pressed}
                style={segmentStyle(active(), item().disabled)}
              >
                <If when={Boolean(item().icon)}>
                  <NavIcon name={item().icon ?? "circle-check"} size={14} active={active()} />
                </If>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: active() ? "600" : "450",
                    color: active() ? token("foreground") : token("muted-foreground"),
                    ...motion(MOTION.base, MOTION.ease, "color"),
                  }}
                >
                  {item().label}
                </Text>
                <If when={item().count !== undefined}>
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: "500",
                      color: token("muted-foreground"),
                      opacity: active() ? 0.85 : 0.7,
                      ...motion(MOTION.base, MOTION.ease, "color, opacity"),
                    }}
                  >
                    {item().count ?? 0}
                  </Text>
                </If>
              </BaseRadio>
            );
          }}
        </Each>
      </BaseRadioGroup>
    </View>
  );
}

/** One section of `Accordion`. */
export type AccordionEntry = {
  /** What identifies it in the open-values array. */
  value: string;
  title: string;
  description?: string;
  icon?: IconName;
  disabled?: boolean;
  /** The panel content. */
  content: JSX.Element;
};

/** The trigger glass row: the kit's clear-glass hover, press and open
 * states, continuous 9 pt corners (concentric with the 6 pt-inset section
 * content), and the shared colour/shadow motion. */
function accordionTriggerBaseStyle(): ViewStyle {
  return {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 46,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginVertical: 1,
    ...corners(9),
    ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
  };
}

/** What `Accordion` takes. */
export type AccordionProps = {
  items: readonly AccordionEntry[];
  /** The values of the open sections; the caller owns them. */
  open: readonly string[];
  onOpenChange: (value: string[]) => void;
  /** Several sections open at once. */
  multiple?: boolean;
  /** Reveal the panels with the core's native spring. Default true. */
  reveal?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  style?: ViewStyle;
};

/**
 * Open sections that each reveal their panel with the core's clipped-height
 * spring. The trigger wears the shared clear-glass state while its section is
 * open and rotates its chevron; a section's padding lives on its content, so a
 * closed panel is truly zero high.
 */
export function Accordion(props: AccordionProps) {
  const isOpen = (value: string) => props.open.includes(value);
  return (
    <BaseAccordion
      multiple={props.multiple}
      value={[...props.open]}
      onChange={({ value }) => props.onOpenChange(value)}
      accessibilityLabel={props.accessibilityLabel}
      testID={props.testID}
      style={{ ...panel(), padding: 6, ...(props.style ?? {}) }}
    >
      <Each of={props.items} key={(item) => item.value}>
        {(item, index) => (
          <View>
            <If when={index() > 0}>
              <View style={{ height: 1, marginHorizontal: 10, backgroundColor: token("border"), ...motion(MOTION.slow, MOTION.ease, "backgroundColor") }} />
            </If>
            <BaseAccordionItem value={item().value} disabled={item().disabled}>
              <BaseAccordionHeader level={3}>
                <BaseAccordionTrigger
                  accessibilityLabel={item().title}
                  hoverStyle={isOpen(item().value) || item().disabled ? undefined : hovered()}
                  activeStyle={pressed}
                  expandedStyle={selected()}
                  disabledStyle={{ opacity: 0.4 }}
                  style={accordionTriggerBaseStyle()}
                >
                  <If when={Boolean(item().icon)}>
                    <View style={{ ...control(), width: 28, height: 28, ...corners(concentric(9, 1)), alignItems: "center", justifyContent: "center" }}>
                      <Icon name={item().icon ?? "circle-check"} size={15} tint={isOpen(item().value) ? toneInk("brand") : token("muted-foreground")} />
                    </View>
                  </If>
                  <View style={{ flex: 1, gap: 1, minWidth: 0 }}>
                    <Text style={{ fontSize: 13.5, fontWeight: isOpen(item().value) ? "600" : "500", color: token("foreground"), ...motion(MOTION.base, MOTION.ease, "color") }}>
                      {item().title}
                    </Text>
                    <If when={Boolean(item().description)}>
                      <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{item().description ?? ""}</Text>
                    </If>
                  </View>
                  <View
                    style={{
                      width: 16,
                      height: 16,
                      alignItems: "center",
                      justifyContent: "center",
                      rotate: isOpen(item().value) ? 90 : 0,
                      ...motion(MOTION.base, MOTION.float, "transform"),
                    }}
                  >
                    <Icon name="chevron-right" size={14} tint={token("muted-foreground")} />
                  </View>
                </BaseAccordionTrigger>
              </BaseAccordionHeader>
              <BaseAccordionPanel reveal={props.reveal ?? true} accessibilityLabel={item().title}>
                <View style={{ paddingStart: 48, paddingEnd: 12, paddingBottom: 12, paddingTop: 2, gap: 6 }}>{item().content}</View>
              </BaseAccordionPanel>
            </BaseAccordionItem>
          </View>
        )}
      </Each>
    </BaseAccordion>
  );
}

// ---------------------------------------------------------------------------
// Accordion parts
// ---------------------------------------------------------------------------

/** The trigger's glass row: the kit's clear-glass hover, press and open
 * states, continuous 9 pt corners (concentric with the 6 pt-inset section
 * content), and the shared colour/shadow motion. */
const accordionTriggerStyle = (): ViewStyle => accordionTriggerBaseStyle();

const accordionPanelStyle = (): ViewStyle => ({
  ...motion(MOTION.base, MOTION.ease, "opacity"),
});

/** What `AccordionHeader` takes: the native heading props (`level`, children)
 * with the kit's optional `style`. */
export type AccordionHeaderProps = BaseAccordionHeaderProps;

/**
 * The heading of an `AccordionItem`, around its `AccordionTrigger`. The
 * runtime keeps the heading level and screen-reader semantics; the kit leaves
 * the layout to the caller's `style`.
 */
export function AccordionHeader(props: AccordionHeaderProps) {
  return (
    <BaseAccordionHeader
      {...props}
      level={props.level}
      testID={props.testID}
      class={props.class}
      classList={props.classList}
      style={props.style}
    >
      {props.children}
    </BaseAccordionHeader>
  );
}

/** What `AccordionItem` takes: the native item props (`value`, `disabled`,
 * children) with the kit's optional `style`. */
export type AccordionItemProps = BaseAccordionItemProps;

/**
 * One section of an `Accordion`: a header with its trigger and the panel
 * shown while open. `nsh/base` owns the open state, the disabled cascade and
 * the trigger/panel wiring; the kit adds the item's own transition token and
 * forwards `style` over it.
 */
export function AccordionItem(props: AccordionItemProps) {
  return (
    <BaseAccordionItem
      {...props}
      value={props.value}
      disabled={props.disabled}
      testID={props.testID}
      class={props.class}
      classList={props.classList}
      style={[{ ...motion(MOTION.base, MOTION.ease, "opacity") }, props.style]}
    >
      {props.children}
    </BaseAccordionItem>
  );
}

/** What `AccordionTrigger` takes: the native trigger props (expanded/hover/
 * active/focus/disabled styles, `accessibilityLabel`, children). */
export type AccordionTriggerProps = BaseAccordionTriggerProps;

/**
 * What expands and collapses its `AccordionItem`, dressed in the Solid Glass
 * clear-glass row: hover wash, press dim, the shared selected pane while
 * expanded, the disabled fade, an inset focus ring, continuous 9 pt corners
 * and the shared motion. `hoverStyle` is left to the caller (the expanded,
 * disabled rules can then suppress it as the composed `Accordion` does, so an
 * open section keeps its clear-glass pane under the pointer). nsh/base keeps
 * the button role, the expanded state and the press/keyboard activation;
 * every state style prop and `style` may be overridden by the caller.
 */
export function AccordionTrigger(props: AccordionTriggerProps) {
  return (
    <BaseAccordionTrigger
      {...props}
      accessibilityLabel={props.accessibilityLabel}
      activeStyle={props.activeStyle ?? pressed}
      focusStyle={props.focusStyle}
      focusVisibleStyle={props.focusVisibleStyle ?? { outlineWidth: 2, outlineColor: token("focus-line"), outlineOffset: -2 }}
      expandedStyle={props.expandedStyle ?? selected()}
      disabledStyle={props.disabledStyle ?? { opacity: 0.4 }}
      testID={props.testID}
      class={props.class}
      classList={props.classList}
      style={[accordionTriggerStyle(), props.style]}
    >
      {props.children}
    </BaseAccordionTrigger>
  );
}

/** What `AccordionPanel` takes: the native panel props (`reveal`,
 * `revealSpring`, `keepMounted`, `accessibilityLabel`, children). */
export type AccordionPanelProps = BaseAccordionPanelProps;

/**
 * The content of an `AccordionItem`, shown while the item is open. The
 * runtime owns the region semantics, the hidden-from-assistive-tech state
 * and the native spring reveal; the kit adds the panel's shared opacity
 * motion over the caller's `style`. Its padding belongs on its content (the
 * panel is in the layout while closed, zero high), as the runtime documents.
 */
export function AccordionPanel(props: AccordionPanelProps) {
  return (
    <BaseAccordionPanel
      {...props}
      reveal={props.reveal}
      revealSpring={props.revealSpring}
      keepMounted={props.keepMounted}
      accessibilityLabel={props.accessibilityLabel}
      testID={props.testID}
      class={props.class}
      classList={props.classList}
      style={[accordionPanelStyle(), props.style]}
    >
      {props.children}
    </BaseAccordionPanel>
  );
}

/** The two disclosure faces: a framed panel of its own, or a bare row for a
 * caller-owned card or dialog. */
export type CollapsibleVariant = "framed" | "bare";

/** What `Collapsible` takes. */
export type CollapsibleProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  icon?: IconName;
  disabled?: boolean;
  /** Reveal the content with the core's native spring. Default true. */
  reveal?: boolean;
  /** The content shown while open. */
  children?: JSX.Element;
  /**
   * The disclosure's face. `"framed"` (default) draws one `panel()` card with
   * the trigger row inset 6 pt and concentric at `concentric(R.card, 6)`;
   * `"bare"` draws no panel, padding or ring of its own — the trigger row takes
   * the control radius `R.control` — for embedding inside a caller's `Card` or
   * dialog that already provides the outer face. Props, roles, motion and the
   * content region are identical in both.
   */
  variant?: CollapsibleVariant;
  accessibilityLabel?: string;
  testID?: string;
  style?: ViewStyle;
};

/** The inset of the trigger row inside a framed disclosure's panel. */
const COLLAPSIBLE_FRAME_INSET = 6;

/** The root face: the default framed variant draws one `panel()` card face
 * with the row inset 6 pt; `bare` adds no face, ring or padding of its own, so
 * an embedded disclosure never paints a second border layer over the caller's
 * card. */
function collapsibleFrameStyle(variant: CollapsibleVariant, style?: ViewStyle): ViewStyle {
  return variant === "bare" ? { ...(style ?? {}) } : { ...panel(), padding: COLLAPSIBLE_FRAME_INSET, ...(style ?? {}) };
}

/** The trigger row's radius: concentric with the framed panel
 * (`concentric(R.card, 6)` = 8) or the standard control radius when bare; the
 * row never paints a border or ring of its own (hover is a fill only). */
function collapsibleRowRadius(variant: CollapsibleVariant): number {
  return variant === "bare" ? R.control : concentric(R.card, COLLAPSIBLE_FRAME_INSET);
}

/**
 * One disclosure: a glass row that flips open and rotates its chevron, over a
 * content region the core animates from zero height. The content stays mounted,
 * so an input inside it keeps its text between openings.
 *
 * `variant="framed"` (default) is the standalone one-face card: the root is a
 * single `panel()` with the row inset 6 pt and concentric at 8 pt, and the row
 * carries no ring of its own. `variant="bare"` drops the root face and padding
 * for a disclosure inside a caller's `Card` / dialog (single outer face; the
 * row is the shared control radius).
 */
export function Collapsible(props: CollapsibleProps) {
  const variant = (): CollapsibleVariant => props.variant ?? "framed";
  return (
    <View testID={props.testID} style={collapsibleFrameStyle(variant(), props.style)}>
      <BaseCollapsible
        open={props.open}
        reveal={props.reveal ?? true}
        content={
          <View style={{ paddingStart: 46, paddingEnd: 12, paddingBottom: 12, paddingTop: 2, gap: 6 }}>{props.children}</View>
        }
      >
        <View
          role="button"
          accessibilityLabel={props.accessibilityLabel ?? props.title}
          accessibilityState={{ expanded: props.open, disabled: props.disabled }}
          onPress={() => {
            if (!props.disabled) props.onOpenChange(!props.open);
          }}
          hoverStyle={props.disabled ? undefined : hovered()}
          activeStyle={pressed}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            minHeight: 42,
            paddingHorizontal: 10,
            paddingVertical: 7,
            ...corners(collapsibleRowRadius(variant())),
            opacity: props.disabled ? 0.45 : 1,
            ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
          }}
        >
          <If when={Boolean(props.icon)}>
            <View style={{ ...control(), width: 28, height: 28, ...corners(concentric(collapsibleRowRadius(variant()), 1)), alignItems: "center", justifyContent: "center" }}>
              <Icon name={props.icon ?? "circle-check"} size={15} tint={props.open ? toneInk("brand") : token("muted-foreground")} />
            </View>
          </If>
          <View style={{ flex: 1, gap: 1, minWidth: 0 }}>
            <Text style={{ fontSize: 13.5, fontWeight: "500", color: token("foreground") }}>{props.title}</Text>
            <If when={Boolean(props.description)}>
              <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{props.description ?? ""}</Text>
            </If>
          </View>
          <View
            style={{
              width: 16,
              height: 16,
              alignItems: "center",
              justifyContent: "center",
              rotate: props.open ? 90 : 0,
              ...motion(MOTION.base, MOTION.float, "transform"),
            }}
          >
            <Icon name="chevron-right" size={14} tint={token("muted-foreground")} />
          </View>
        </View>
      </BaseCollapsible>
    </View>
  );
}

/** One step of a breadcrumb: the last one is the current page. */
export type BreadcrumbItem = {
  label: string;
  icon?: IconName;
  /** Pressing a non-current step; the current step ignores it. */
  onPress?: () => void;
};

/** What `Breadcrumb` takes. */
export type BreadcrumbProps = {
  items: readonly BreadcrumbItem[];
  /** The glyph between steps. Default `chevron-right`. */
  separatorIcon?: IconName;
  accessibilityLabel?: string;
  testID?: string;
  style?: ViewStyle;
};

/**
 * A path of steps separated by a chevron. The last step is the current page:
 * muted, not pressable and announced as the current location. Earlier steps
 * take a press with the shared hover and press states.
 */
export function Breadcrumb(props: BreadcrumbProps) {
  const isCurrent = (index: number) => index === props.items.length - 1;
  return (
    <View
      role="navigation"
      accessibilityLabel={props.accessibilityLabel}
      testID={props.testID}
      style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 2, ...(props.style ?? {}) }}
    >
      <Each of={props.items} key={(item, index) => `${item.label}-${index}`}>
        {(item, index) => (
          <View
            role={isCurrent(index()) || !item().onPress ? undefined : "button"}
            accessibilityLabel={item().label}
            accessibilityState={isCurrent(index()) ? { current: "location" } : undefined}
            onPress={isCurrent(index()) || !item().onPress ? undefined : () => item().onPress?.()}
            hoverStyle={isCurrent(index()) || !item().onPress ? undefined : hovered()}
            activeStyle={isCurrent(index()) || !item().onPress ? undefined : pressed}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
              height: 24,
              paddingHorizontal: 6,
              ...corners(6),
              ...motion(MOTION.base, MOTION.ease, "backgroundColor"),
            }}
          >
            <If when={Boolean(item().icon)}>
              <Icon name={item().icon ?? "circle-check"} size={13} tint={token("muted-foreground")} />
            </If>
            <Text
              style={{
                fontSize: 12.5,
                fontWeight: isCurrent(index()) ? "600" : "500",
                color: isCurrent(index()) ? token("muted-foreground") : token("foreground"),
                ...motion(MOTION.base, MOTION.ease, "color"),
              }}
            >
              {item().label}
            </Text>
            <If when={!isCurrent(index())}>
              <Icon name={props.separatorIcon ?? "chevron-right"} size={12} tint={token("muted-foreground")} />
            </If>
          </View>
        )}
      </Each>
    </View>
  );
}

/** What `Pagination` takes. */
export type PaginationProps = {
  /** The current page, from 1. */
  page: number;
  /** How many pages there are, at least 1. */
  pageCount: number;
  onPageChange: (page: number) => void;
  /** How many pages show on each side of the current one. Default 1. */
  siblingCount?: number;
  /** The accessible name of the previous button (a caller's translation). */
  previousLabel: string;
  /** The accessible name of the next button (a caller's translation). */
  nextLabel: string;
  /** The accessible name of one numbered page. Default `pageLabel`'s number. */
  pageLabel?: (page: number) => string;
  accessibilityLabel?: string;
  disabled?: boolean;
  testID?: string;
  style?: ViewStyle;
};

/** One slot of a pager: a page, or the ellipsis standing for a run. */
export type PageSlot = { key: string; kind: "page" | "ellipsis"; page: number };

/** First, last and a window of siblings around the current page, with an
 * ellipsis for each run left out. The arithmetic follows the usual pager. */
export function pageSlots(page: number, pageCount: number, siblingCount = 1): PageSlot[] {
  const total = Math.max(1, Math.floor(pageCount));
  const current = Math.min(Math.max(1, Math.floor(page)), total);
  const siblings = Math.max(0, Math.floor(siblingCount));
  const slots: PageSlot[] = [];
  const addPage = (value: number) => slots.push({ key: `page-${value}`, kind: "page", page: value });
  const addEllipsis = (after: number) => slots.push({ key: `ellipsis-after-${after}`, kind: "ellipsis", page: after });

  // First, last, current and up to two ellipses: below this, show every page.
  if (total <= siblings * 2 + 5) {
    for (let value = 1; value <= total; value++) addPage(value);
    return slots;
  }

  const windowStart = Math.max(2, current - siblings);
  const windowEnd = Math.min(total - 1, current + siblings);

  addPage(1);
  if (windowStart > 2) addEllipsis(1);
  for (let value = windowStart; value <= windowEnd; value++) addPage(value);
  if (windowEnd < total - 1) addEllipsis(windowEnd);
  addPage(total);
  return slots;
}

/** The shell of one pager button: a clear-glass tile, or the selected pane. */
function PagerButton(props: {
  accessibilityLabel: string;
  selected?: boolean;
  current?: boolean;
  disabled?: boolean;
  onPress: () => void;
  testID?: string;
  children?: JSX.Element;
}) {
  return (
    <View
      role="button"
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={{ current: props.current ? "page" : undefined, disabled: props.disabled }}
      onPress={props.disabled ? undefined : props.onPress}
      hoverStyle={props.disabled || props.selected ? undefined : hovered()}
      activeStyle={props.disabled ? undefined : pressed}
      style={{
        minWidth: 30,
        height: 30,
        paddingHorizontal: 8,
        alignItems: "center",
        justifyContent: "center",
        ...corners(8),
        ...(props.selected ? selected() : control()),
        opacity: props.disabled ? 0.35 : 1,
        ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
      }}
    >
      {props.children}
    </View>
  );
}

/**
 * A pager in the Solid Glass finish: the current page wears the selected pane,
 * the other pages are clear-glass tiles, and the previous/next labels are the
 * caller's. Pages past the sibling window fold into an ellipsis.
 */
export function Pagination(props: PaginationProps) {
  const current = () => Math.min(Math.max(1, Math.floor(props.page)), Math.max(1, Math.floor(props.pageCount)));
  const total = () => Math.max(1, Math.floor(props.pageCount));
  const go = (next: number) => {
    const target = Math.min(Math.max(1, next), total());
    if (target !== current()) props.onPageChange(target);
  };
  const pageName = (value: number) => (props.pageLabel ? props.pageLabel(value) : String(value));
  return (
    <View
      role="navigation"
      accessibilityLabel={props.accessibilityLabel}
      testID={props.testID}
      style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 4, ...(props.style ?? {}) }}
    >
      <PagerButton
        accessibilityLabel={props.previousLabel}
        disabled={props.disabled || current() <= 1}
        onPress={() => go(current() - 1)}
      >
        <Icon name="chevron-left" size={13} tint={token("muted-foreground")} />
      </PagerButton>
      <Each of={pageSlots(current(), total(), props.siblingCount)} key={(slot) => slot.key}>
        {(slot) => (
          <View>
            <If when={slot().kind === "ellipsis"}>
              <View style={{ width: 24, height: 30, alignItems: "center", justifyContent: "center" }}>
                <Icon name="ellipsis" size={13} tint={token("muted-foreground")} />
              </View>
            </If>
            <If when={slot().kind === "page"}>
              <PagerButton
                accessibilityLabel={pageName(slot().page)}
                selected={current() === slot().page}
                current={current() === slot().page}
                disabled={props.disabled}
                onPress={() => go(slot().page)}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: current() === slot().page ? "600" : "500",
                    color: current() === slot().page ? token("foreground") : token("muted-foreground"),
                    ...motion(MOTION.base, MOTION.ease, "color"),
                  }}
                >
                  {slot().page}
                </Text>
              </PagerButton>
            </If>
          </View>
        )}
      </Each>
      <PagerButton
        accessibilityLabel={props.nextLabel}
        disabled={props.disabled || current() >= total()}
        onPress={() => go(current() + 1)}
      >
        <Icon name="chevron-right" size={13} tint={token("muted-foreground")} />
      </PagerButton>
    </View>
  );
}

/** What `ScrollArea` takes. */
export type ScrollAreaProps = {
  children?: JSX.Element;
  /** A fixed height in points. Without `height` or `maxHeight` the view
   * fills its parent, so the parent must give it a height (a fixed height or
   * a flex track); otherwise nothing scrolls. */
  height?: number;
  /** The tallest the view grows before its content scrolls; ignored when
   * `height` is set. */
  maxHeight?: number;
  /** Padding and layout of the scrolling content. */
  contentStyle?: ViewStyle;
  accessibilityLabel?: string;
  testID?: string;
  style?: ViewStyle;
};

/**
 * A scroll view with the Solid Glass bar. The native indicator is off and a
 * rounded thumb of the kit's own follows the same scroll handle from a
 * reserved trailing gutter: the viewport and the `SCROLLBAR_GUTTER`-wide track
 * are laid out side by side, so content never runs under the thumb. `height`
 * fixes the viewport; `maxHeight` caps it while its content sizes it; with
 * neither the view fills the parent's height (a flex track or a fixed-height
 * parent), which is what makes it scroll.
 */
export function ScrollArea(props: ScrollAreaProps) {
  let handle: ScrollRef | undefined;
  const capped = () => props.height === undefined && props.maxHeight !== undefined;
  const fills = () => props.height === undefined && props.maxHeight === undefined;
  return (
    <View
      testID={props.testID}
      style={{
        flexDirection: "row",
        alignItems: "stretch",
        ...(props.height !== undefined ? { height: props.height } : fills() ? { height: "100%" } : {}),
        ...(capped() ? { maxHeight: props.maxHeight } : {}),
        ...(props.style ?? {}),
      }}
    >
      <Scroll
        testID={props.testID ? `${props.testID}-viewport` : undefined}
        ref={(view) => (handle = view)}
        scrollbar={false}
        accessibilityLabel={props.accessibilityLabel}
        contentStyle={props.contentStyle}
        style={{ flex: 1, minWidth: 0, ...(capped() ? { maxHeight: props.maxHeight } : {}) }}
      >
        {props.children}
      </Scroll>
      <View
        testID={props.testID ? `${props.testID}-bar` : undefined}
        style={{ width: SCROLLBAR_GUTTER, flexShrink: 0, paddingVertical: 2 }}
      >
        <BaseScrollbar
          scroll={handle}
          axis="vertical"
          mode="scrolling"
          accessibilityLabel={props.accessibilityLabel}
          style={{ flex: 1, width: "100%", padding: 1 }}
          thumbStyle={{
            ...corners(R.pill),
            backgroundColor: token("muted-foreground"),
            opacity: 0.35,
            ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
          }}
        />
      </View>
    </View>
  );
}

/** What `ResizablePanelGroup` takes. */
export type ResizablePanelGroupProps = {
  axis?: "horizontal" | "vertical";
  disabled?: boolean;
  handleAccessibilityLabel?: string;
  onResize?: (event: { sizes: number[] }) => void;
  testID?: string;
  style?: ViewStyle;
  children?: JSX.Element;
};

/**
 * A split layout with a glass handle: the indicator is a rounded hairline that
 * fades in under the pointer and brightens while it is dragged. Panels are the
 * core's, so a drag moves the space in the core with no JS round trip.
 */
export function ResizablePanelGroup(props: ResizablePanelGroupProps) {
  return (
    <BaseResizablePanelGroup
      axis={props.axis}
      disabled={props.disabled}
      handleAccessibilityLabel={props.handleAccessibilityLabel}
      onResize={({ sizes }) => props.onResize?.({ sizes })}
      testID={props.testID}
      style={props.style}
      handleClass="opacity-50 group-hover:opacity-80 group-active:opacity-100"
      handleStyle={{
        backgroundColor: token("border"),
        ...corners(R.pill),
        ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
      }}
      handleThumbStyle={{
        backgroundColor: token("muted-foreground"),
        opacity: 0.55,
        ...corners(R.pill),
        ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
      }}
    >
      {props.children}
    </BaseResizablePanelGroup>
  );
}

/** What `ResizablePanel` takes, the core's panel with the kit's types. */
export type ResizablePanelProps = {
  size?: number | null;
  minSize?: number;
  maxSize?: number | null;
  fixed?: boolean;
  visible?: boolean;
  onResize?: (event: { size: number }) => void;
  testID?: string;
  style?: ViewStyle;
  children?: JSX.Element;
};

/** One panel of a `ResizablePanelGroup`. */
export function ResizablePanel(props: ResizablePanelProps) {
  return (
    <BaseResizablePanel
      size={props.size}
      minSize={props.minSize}
      maxSize={props.maxSize}
      fixed={props.fixed}
      visible={props.visible}
      onResize={({ size }) => props.onResize?.({ size })}
      testID={props.testID}
      style={props.style}
    >
      {props.children}
    </BaseResizablePanel>
  );
}
