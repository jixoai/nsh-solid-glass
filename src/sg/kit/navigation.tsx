// The navigation half of the Solid Glass component kit.
//
// Every piece here is a thin, styled layer over `nsh/base`'s headless parts:
// the tab list springs its indicator, the accordion owns its open values, the
// disclosure animates its own height, and the scroll and split views stay
// native. The kit adds the Solid Glass finish — the edge, the clear-glass
// selected state, continuous corners — plus the shared motion tokens. Labels
// and icons are the caller's; this module has no copy and no i18n import.

import { Scroll, Text, token, View, type JSX, type ScrollRef, type ViewStyle } from "nsh";
import {
  Accordion as BaseAccordion,
  AccordionHeader as BaseAccordionHeader,
  AccordionItem as BaseAccordionItem,
  AccordionPanel as BaseAccordionPanel,
  AccordionTrigger as BaseAccordionTrigger,
  Collapsible as BaseCollapsible,
  ResizablePanel as BaseResizablePanel,
  ResizablePanelGroup as BaseResizablePanelGroup,
  Scrollbar as BaseScrollbar,
  Tab as BaseTab,
  Tabs as BaseTabs,
} from "nsh/base";
import { Icon, type IconName } from "../Icon";
import { control, corners, hovered, panel, pressed, R, selected, well } from "../materials";
import { concentric, MOTION, motion } from "../motion";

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

/** The style of one tab of an underline or pill list. */
function tabStyle(variant: "underline" | "pill", disabled?: boolean): ViewStyle {
  return {
    height: 30,
    paddingHorizontal: variant === "underline" ? 10 : 12,
    marginBottom: variant === "underline" ? 6 : 0,
    ...corners(variant === "underline" ? 7 : 9),
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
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
      style={tabStyle(props.variant ?? "pill", props.disabled)}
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
  /** What screen readers call the tab list. */
  accessibilityLabel?: string;
  testID?: string;
  style?: ViewStyle;
};

/**
 * A tab list with the Solid Glass finish. It owns no content: the caller keeps
 * the selected id and renders the matching panel beside it. The indicator is
 * placed by the core (a native spring), so no JS runs while it travels.
 */
export function Tabs(props: TabsProps) {
  const variant = () => props.variant ?? "pill";
  return (
    <View testID={props.testID} style={{ position: "relative", alignSelf: "flex-start", ...(props.style ?? {}) }}>
      <If when={variant() === "underline"}>
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 1, backgroundColor: token("border"), ...motion(MOTION.slow, MOTION.ease, "backgroundColor") }} />
      </If>
      <BaseTabs
        orientation="horizontal"
        accessibilityLabel={props.accessibilityLabel}
        style={{
          flexDirection: "row",
          gap: variant() === "underline" ? 6 : 2,
          padding: variant() === "pill" ? 3 : 0,
          ...(variant() === "pill" ? { ...corners(12), ...well() } : {}),
        }}
        indicatorStyle={
          variant() === "underline"
            ? { bottom: 0, height: 2, ...corners(1), backgroundColor: token("brand"), ...motion(MOTION.base, MOTION.ease, "backgroundColor") }
            : { top: 3, bottom: 3, ...corners(concentric(12, 3)), ...selected() }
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
              onPress={() => props.onChange(item().id)}
            />
          )}
        </Each>
      </BaseTabs>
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
 * A segmented control: the same spring-driven tab list in its well, with the
 * selected glass pane concentric inside the track (12 pt track, 3 pt inset,
 * 9 pt pane). Use it for a small set of views or a filter.
 */
export function Segmented(props: SegmentedProps) {
  return (
    <Tabs
      items={props.items}
      value={props.value}
      onChange={props.onChange}
      variant="pill"
      accessibilityLabel={props.accessibilityLabel}
      testID={props.testID}
      style={props.style}
    />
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
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                    minHeight: 46,
                    paddingHorizontal: 10,
                    paddingVertical: 7,
                    marginVertical: 1,
                    ...corners(9),
                    ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
                  }}
                >
                  <If when={Boolean(item().icon)}>
                    <View style={{ ...control(), width: 28, height: 28, ...corners(concentric(9, 1)), alignItems: "center", justifyContent: "center" }}>
                      <Icon name={item().icon ?? "circle-check"} size={15} tint={isOpen(item().value) ? token("brand") : token("muted-foreground")} />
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
  accessibilityLabel?: string;
  testID?: string;
  style?: ViewStyle;
};

/**
 * One disclosure: a glass row that flips open and rotates its chevron, over a
 * content region the core animates from zero height. The content stays mounted,
 * so an input inside it keeps its text between openings.
 */
export function Collapsible(props: CollapsibleProps) {
  return (
    <View testID={props.testID} style={{ ...panel(), padding: 6, ...(props.style ?? {}) }}>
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
            ...corners(9),
            opacity: props.disabled ? 0.45 : 1,
            ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
          }}
        >
          <If when={Boolean(props.icon)}>
            <View style={{ ...control(), width: 28, height: 28, ...corners(concentric(9, 1)), alignItems: "center", justifyContent: "center" }}>
              <Icon name={props.icon ?? "circle-check"} size={15} tint={props.open ? token("brand") : token("muted-foreground")} />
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
  /** A fixed height; without one the scroll view fills its parent. */
  height?: number;
  /** Padding and layout of the scrolling content. */
  contentStyle?: ViewStyle;
  accessibilityLabel?: string;
  testID?: string;
  style?: ViewStyle;
};

/**
 * A scroll view with the Solid Glass bar: the native indicator is off and a
 * rounded thumb of the kit's own follows the same scroll handle.
 */
export function ScrollArea(props: ScrollAreaProps) {
  let handle: ScrollRef | undefined;
  return (
    <View testID={props.testID} style={{ position: "relative", ...(props.height !== undefined ? { height: props.height } : {}), ...(props.style ?? {}) }}>
      <Scroll
        ref={(view) => (handle = view)}
        scrollbar={false}
        accessibilityLabel={props.accessibilityLabel}
        contentStyle={props.contentStyle}
        style={{ width: "100%", height: "100%" }}
      >
        {props.children}
      </Scroll>
      <BaseScrollbar
        scroll={handle}
        axis="vertical"
        mode="scrolling"
        accessibilityLabel={props.accessibilityLabel}
        style={{ position: "absolute", top: 2, right: 2, bottom: 2, width: 10, padding: 1 }}
        thumbStyle={{
          ...corners(R.pill),
          backgroundColor: token("muted-foreground"),
          opacity: 0.35,
          ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
        }}
      />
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
