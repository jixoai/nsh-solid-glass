// The Solid Glass date kit: a calendar, a date picker and a time field.
//
// `nsh/base` owns the behaviour — the calendar grid and its keys, the picker's
// popup and range logic, the time field's segments — and leaves every surface
// to the app. This module draws those surfaces once, from the theme tokens and
// the shared materials, so a consumer composes a date control instead of
// rebuilding one.
//
// Rules kept here, for every component:
// - colours come from `token()` (no hex), surfaces from `../materials`;
// - every radius is a superellipse through `corners()`; a radius nested in a
//   pane goes through `concentric()`;
// - every state change carries `motion()`; the picker's popup uses
//   `popupMotion()` with the native starting/ending styles;
// - copy is technical and overridable: labels arrive as props, never from an
//   i18n module. The defaults are English and every part can be replaced.

import { signal, Text, token, View, type JSX, type StyleProp, type TextStyle, type ViewStyle } from "nsh";
import {
  Calendar as BaseCalendar,
  DatePicker as BaseDatePicker,
  TimeField as BaseTimeField,
  type CalendarEntry,
  type CalendarProps as BaseCalendarProps,
  type DatePickerProps as BaseDatePickerProps,
  type DatePickerValue,
  type TimeFieldProps as BaseTimeFieldProps,
} from "nsh/base";
import { Icon } from "../Icon";
import { corners, field, hovered, panel, popover, R } from "../materials";
import { concentric, MOTION, motion, POPUP_EXIT, POPUP_START, popupMotion } from "../motion";

// Re-export the value and part types a consumer needs beside the components.
export type { CalendarEntry, CalendarValue, DateMatcher, DatePickerValue, DateRangePreset, HourCycle, OpenChangeReason, TimeFieldSegmentEntry, TimePrecision } from "nsh/base";

// ---------------------------------------------------------------------------
// Shared words
// ---------------------------------------------------------------------------

/** The calendar's words, each English by default and overridable as a whole
 * array (a language's month names, a weekday's full name for screen readers).
 * The kit never reads an i18n module: a page passes its translated labels. */
export interface CalendarLabels {
  /** January to December, for the header's month toggle and a month's title. */
  months?: readonly string[];
  /** Jan to Dec, for the month view's cells. */
  monthsShort?: readonly string[];
  /** Su to Sa, over the days. */
  weekdaysShort?: readonly string[];
  /** Sunday to Saturday, for screen readers (two letters say nothing there). */
  weekdaysLong?: readonly string[];
  /** What screen readers say for the header's Previous. */
  previousMonth?: string;
  /** What screen readers say for the header's Next. */
  nextMonth?: string;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] as const;
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
const WEEKDAYS_SHORT = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;
const WEEKDAYS_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

/** One cell of the day grid: a control-height square, so a day reads as a row. */
const CELL = 30;

/** A class list from the parts that have one, in order. */
function joinClass(...parts: (string | null | undefined | false)[]): string {
  return parts.filter(Boolean).join(" ");
}

/** The calendar's own surface: a panel, with room around the grid. */
function calendarSurface(): ViewStyle {
  return {
    ...panel(),
    padding: 10,
    gap: 2,
  };
}

function calendarHeaderStyle(): ViewStyle {
  return {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 2,
    paddingBottom: 8,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: token("border"),
    ...motion(MOTION.base, MOTION.ease, "borderColor"),
  };
}

function calendarBodyStyle(): ViewStyle {
  return { gap: 2 };
}

function calendarMonthStyle(): ViewStyle {
  return { gap: 2 };
}

function calendarRowStyle(): ViewStyle {
  return { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 1 };
}

/** The state classes every calendar item carries: the item root is `group`,
 * so what the default renderer draws follows its selected, disabled, today,
 * range and keyboard states. No `rounded` utility is used here; the radii
 * live in the renderer's styles through `corners()`. */
const CALENDAR_ITEM_CLASS = "group grow";

/** One item of the default calendar renderer: arrows, toggles, weekdays,
 * month/year cells or a day. The states are the item's classes; the renderer
 * is called once per item and never reads its state. */
function defaultCalendarItem(item: CalendarEntry, labels: CalendarLabels | undefined, months: number, testIDPrefix?: string): JSX.Element {
  const monthName = (value: number) => labels?.months?.[value - 1] ?? MONTHS[value - 1] ?? MONTHS[0];
  const monthShort = (value: number) => labels?.monthsShort?.[value - 1] ?? MONTHS_SHORT[value - 1] ?? MONTHS_SHORT[0];
  const weekdayShort = (value: number) => labels?.weekdaysShort?.[value] ?? WEEKDAYS_SHORT[value] ?? WEEKDAYS_SHORT[0];
  const weekdayLong = (value: number) => labels?.weekdaysLong?.[value] ?? WEEKDAYS_LONG[value] ?? WEEKDAYS_LONG[0];
  const id = (suffix: string) => (testIDPrefix ? `${testIDPrefix}-${suffix}` : undefined);
  const kind = item.kind;

  if (kind === "previous" || kind === "next") {
    return (
      <View
        testID={id(kind)}
        class="group-hover:bg-hover group-disabled:opacity-40"
        style={{
          width: 28,
          height: 28,
          alignItems: "center",
          justifyContent: "center",
          ...corners(R.pill),
          ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
        }}
      >
        <Icon name={kind === "previous" ? "chevron-left" : "chevron-right"} size={14} tint={token("muted-foreground")} />
      </View>
    );
  }

  if (kind === "monthToggle" || kind === "yearToggle") {
    const title = kind === "monthToggle" ? (months > 1 ? `${monthName(item.value)} ${item.year}` : monthName(item.value)) : String(item.value);
    return (
      <Text
        testID={id(kind)}
        class="rounded-[6px] corner-squircle text-foreground group-hover:bg-hover group-aria-selected:bg-glass-state group-aria-selected:text-foreground"
        style={{ paddingHorizontal: 4, fontSize: 12.5, fontWeight: "600", ...motion(MOTION.base, MOTION.ease, "color, backgroundColor") }}
      >
        {title}
      </Text>
    );
  }

  if (kind === "weekday") {
    return (
      <Text
        testID={id(`weekday-${item.value}`)}
        accessibilityLabel={weekdayLong(item.value)}
        class="text-muted-foreground"
        style={{ width: CELL, paddingVertical: 4, textAlign: "center", fontSize: 10.5, fontWeight: "600" }}
      >
        {weekdayShort(item.value)}
      </Text>
    );
  }

  if (kind === "month" || kind === "year") {
    return (
      <View
        testID={id(`${kind}-${item.value}`)}
        class="items-center justify-center group-hover:bg-hover group-aria-selected:bg-glass-state"
        style={{
          width: kind === "month" ? 62 : 44,
          height: 28,
          ...corners(concentric(R.card, 10)),
          ...motion(MOTION.base, MOTION.ease, "backgroundColor"),
        }}
      >
        <Text class="text-foreground group-aria-selected:text-foreground" style={{ fontSize: 12 }}>
          {kind === "month" ? monthShort(item.value) : String(item.value)}
        </Text>
      </View>
    );
  }

  return (
    <View testID={id(item.date ? `day-${item.date}` : `day-${item.value}`)} style={{ width: CELL, height: CELL, alignItems: "center", justifyContent: "center" }}>
      {/* A range's band: it runs from an end's middle to the other's. */}
      <View
        class={
          "absolute inset-y-1 left-0 right-0 hidden group-data-range-middle:flex group-data-range-start:left-1/2 group-data-range-start:flex " +
          "group-data-range-end:right-1/2 group-data-range-end:flex group-data-range-start:group-data-range-end:hidden"
        }
        style={{ backgroundColor: token("brand-muted") }}
      />
      <View
        testID={id(item.date ? `cell-${item.date}` : `cell-${item.value}`)}
        class={
          "items-center justify-center border border-transparent group-hover:bg-glass-state group-data-today:bg-glass-state " +
          "group-aria-selected:bg-glass-state group-aria-selected:border-glass-state-edge group-data-range-middle:bg-transparent " +
          "group-disabled:opacity-40 group-focus:border-focus-line"
        }
        style={{
          width: 28,
          height: 28,
          ...corners(R.pill),
          ...motion(MOTION.base, MOTION.ease, "backgroundColor, borderColor, opacity"),
        }}
      >
        <Text
          class="text-foreground group-aria-selected:text-foreground group-data-range-middle:text-foreground"
          style={{ fontSize: 12.5, fontVariant: ["tabular-nums"] }}
        >
          {String(item.value)}
        </Text>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Calendar
// ---------------------------------------------------------------------------

export interface CalendarProps extends BaseCalendarProps {
  /** `class` under the name React-shaped call sites use. Merged with `class`. */
  className?: string;
  /** The calendar's words; every array falls back to the English defaults. */
  labels?: CalendarLabels;
}

/**
 * A month of days, in the Solid Glass panel: the header's arrows and toggles,
 * the weekday row and the day grid. Every `nsh/base` Calendar prop passes
 * through (value, range, disabled dates, months, keyboard); the default
 * renderer draws the Solid Glass cells, and `renderItem` replaces it whole.
 */
export function Calendar(props: CalendarProps) {
  return (
    <BaseCalendar
      {...props}
      value={props.value}
      defaultValue={props.defaultValue}
      defaultMonth={props.defaultMonth}
      range={props.range}
      numberOfMonths={props.numberOfMonths}
      firstDayOfWeek={props.firstDayOfWeek}
      disabledMatcher={props.disabledMatcher}
      yearRange={props.yearRange}
      onChange={props.onChange}
      onChangeStart={props.onChangeStart}
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? "Calendar"}
      accessibilityHint={props.accessibilityHint}
      previousAccessibilityLabel={props.previousAccessibilityLabel ?? props.labels?.previousMonth ?? "Previous month"}
      nextAccessibilityLabel={props.nextAccessibilityLabel ?? props.labels?.nextMonth ?? "Next month"}
      class={joinClass(props.class, props.className)}
      style={[calendarSurface(), props.style ?? {}]}
      headerClass={props.headerClass}
      headerStyle={[calendarHeaderStyle(), props.headerStyle ?? {}]}
      bodyClass={props.bodyClass}
      bodyStyle={[calendarBodyStyle(), props.bodyStyle ?? {}]}
      monthClass={props.monthClass}
      monthStyle={[calendarMonthStyle(), props.monthStyle ?? {}]}
      rowClass={props.rowClass}
      rowStyle={[calendarRowStyle(), props.rowStyle ?? {}]}
      itemClass={joinClass(CALENDAR_ITEM_CLASS, props.itemClass)}
      itemStyle={props.itemStyle}
      renderItem={props.renderItem ?? ((item) => defaultCalendarItem(item, props.labels, props.numberOfMonths ?? 1, props.testID))}
    />
  );
}

// ---------------------------------------------------------------------------
// DatePicker
// ---------------------------------------------------------------------------

export interface DatePickerProps extends BaseDatePickerProps {
  /** `class` under the name React-shaped call sites use. Merged with `class`. */
  className?: string;
  /** The calendar's words; every array falls back to the English defaults. */
  labels?: CalendarLabels;
  /** What the default trigger says when there is no value. */
  placeholder?: string;
  /** Formats the default trigger's value; the ISO value is shown as written,
   * a range as `start – end`. */
  formatValue?: (value: DatePickerValue) => string;
  /** The default trigger's own id (default `<testID>-trigger`). */
  triggerTestID?: string;
  /** Classes on the default trigger. */
  triggerClass?: string;
  /** The default trigger's own style, over the glass field's. */
  triggerStyle?: ViewStyle;
}

/** A date as the default trigger shows it: an ISO date, a date and time as
 * two words, or a range's two ends. */
function formatDateValue(value: DatePickerValue): string {
  if (typeof value === "string") return value.replace("T", " ");
  if (Array.isArray(value)) return `${value[0] ?? "…"} – ${value[1] ?? "…"}`;
  return "";
}

/** A value with nothing picked: no date, or a range with neither end. */
function emptyValue(value: DatePickerValue): boolean {
  return value == null || (Array.isArray(value) && value[0] == null && value[1] == null);
}

/** A value that finished a pick: a single value, or a range with both ends. */
function completeValue(value: DatePickerValue): boolean {
  return value == null || typeof value === "string" || (Array.isArray(value) && value[0] != null && value[1] != null);
}

/** The glass field the default trigger wears, lit on its edge while open. */
function triggerSurface(open: boolean): ViewStyle {
  return {
    ...field(),
    boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${open ? token("focus-line") : token("field-edge")}, 0 1px 2px ${token("glass-contact")}`,
    ...motion(MOTION.base, MOTION.ease, "boxShadow, backgroundColor, opacity"),
  };
}

/** The default trigger: a glass field with the calendar mark, the value (or
 * the placeholder, muted) and a chevron that turns while the picker is open.
 * It reads `value` and `open` through accessors in its own expressions, so a
 * value the app changes updates the field without rebuilding the picker. */
function DefaultDateTrigger(props: {
  value: () => DatePickerValue;
  open: () => boolean;
  disabled: () => boolean;
  placeholder: () => string;
  formatValue: (value: DatePickerValue) => string;
  accessibilityLabel: () => string;
  accessibilityHint?: () => string | undefined;
  testID?: string;
  class?: string;
  style?: ViewStyle;
}) {
  const empty = () => emptyValue(props.value());
  const text = () => (empty() ? props.placeholder() : props.formatValue(props.value()));
  return (
    <View
      testID={props.testID}
      class={props.class}
      accessibilityLabel={props.accessibilityLabel()}
      accessibilityHint={props.accessibilityHint?.()}
      hoverStyle={hovered()}
      style={[
        triggerSurface(props.open()),
        {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          height: 36,
          paddingHorizontal: 11,
          minWidth: 170,
          opacity: props.disabled() ? 0.55 : 1,
        },
        props.style ?? {},
      ]}
    >
      <Icon name="calendar-days" size={15} tint={token("muted-foreground")} />
      <Text style={{ flex: 1, numberOfLines: 1, fontSize: 14, color: empty() ? token("muted-foreground") : token("foreground") }}>{text()}</Text>
      <View style={{ rotate: props.open() ? 180 : 0, ...motion(MOTION.base, MOTION.float, "transform") }}>
        <Icon name="chevron-down" size={14} tint={token("muted-foreground")} />
      </View>
    </View>
  );
}

function datePickerTimeStyle(): ViewStyle {
  return {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 8,
    paddingTop: 10,
    paddingHorizontal: 2,
    borderTopWidth: 1,
    borderTopColor: token("border"),
    ...motion(MOTION.base, MOTION.ease, "borderColor"),
  };
}

function datePickerTimeFieldStyle(): ViewStyle {
  return {
    flexDirection: "row",
    alignItems: "center",
    height: 30,
    paddingHorizontal: 7,
    ...corners(concentric(R.card, 8)),
    backgroundColor: token("field"),
    boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${token("field-edge")}`,
  };
}

function segmentStyle(override?: TextStyle): TextStyle {
  return {
    paddingHorizontal: 4,
    paddingVertical: 3,
    fontSize: 14,
    color: token("foreground"),
    fontVariant: ["tabular-nums"],
    ...corners(R.pill),
    ...motion(MOTION.base, MOTION.ease, "backgroundColor, color"),
    ...(override ?? {}),
  };
}

function separatorStyle(override?: TextStyle): TextStyle {
  return {
    fontSize: 14,
    color: token("muted-foreground"),
    paddingHorizontal: 1,
    ...(override ?? {}),
  };
}

function presetsStyle(): ViewStyle {
  return { flexDirection: "row", flexWrap: "wrap", gap: 4, paddingBottom: 6 };
}

function presetStyle(): TextStyle {
  return {
    fontSize: 12.5,
    color: token("foreground"),
    paddingHorizontal: 8,
    paddingVertical: 5,
    ...corners(concentric(R.card, 8)),
  };
}

function popupStyle(override?: StyleProp<ViewStyle>): StyleProp<ViewStyle> {
  return [popover(), popupMotion(), { padding: 8, minWidth: 240 }, override];
}

/**
 * A date, a range of dates, or a date and time, in a glass popup at the
 * trigger: the Solid Glass calendar with the kit's own default trigger. Every
 * `nsh/base` DatePicker prop passes through (value, range, presets, time,
 * disabled dates, open state); `trigger` replaces the default field, and the
 * calendar, time, preset and popup part styles are forwarded over the kit's.
 */
export function DatePicker(props: DatePickerProps) {
  // Only the callbacks are wrapped and the trigger is built here. Every other
  // prop stays on `props` and is read where the base component takes it, so a
  // signal-backed `open`, `value` or `disabled` follows the app: nsh binds the
  // prop the app passes, and destructuring it here would freeze that binding.
  const internalOpen = signal(Boolean(props.defaultOpen));
  const internalValue = signal<DatePickerValue>(props.defaultValue ?? null);
  const committed = signal<DatePickerValue>(props.defaultValue ?? null);
  const controlledOpen = () => props.open !== undefined && props.open !== null;
  const isOpen = () => (controlledOpen() ? Boolean(props.open) : internalOpen());
  const value = () => (props.value !== undefined ? props.value : internalValue());
  const title = () => props.placeholder ?? "Pick a date";
  const label = () => props.accessibilityLabel ?? title();
  const format = (next: DatePickerValue) => (props.formatValue ? props.formatValue(next) : formatDateValue(next));
  const months = () => props.numberOfMonths ?? 1;
  const triggerNode = () =>
    props.trigger ?? (
      <DefaultDateTrigger
        value={value}
        open={isOpen}
        disabled={() => Boolean(props.disabled)}
        placeholder={title}
        formatValue={format}
        accessibilityLabel={label}
        accessibilityHint={() => props.accessibilityHint}
        testID={props.triggerTestID ?? (props.testID ? `${props.testID}-trigger` : undefined)}
        class={props.triggerClass}
        style={props.triggerStyle}
      />
    );

  return (
    <BaseDatePicker
      {...props}
      value={props.value}
      defaultValue={props.defaultValue}
      open={props.open}
      defaultOpen={props.defaultOpen}
      disabled={props.disabled}
      // The trigger and the callbacks are the kit's; the rest passes through.
      trigger={triggerNode()}
      class={joinClass(props.class, props.className)}
      accessibilityLabel={label()}
      placement={props.placement ?? "bottom"}
      align={props.align ?? "start"}
      offset={props.offset ?? 6}
      margin={props.margin ?? 8}
      popupStyle={popupStyle(props.popupStyle)}
      popupStartingStyle={props.popupStartingStyle ?? POPUP_START}
      popupEndingStyle={props.popupEndingStyle ?? POPUP_EXIT}
      calendarStyle={[{ padding: 2 }, props.calendarStyle ?? {}]}
      headerStyle={[calendarHeaderStyle(), props.headerStyle ?? {}]}
      bodyStyle={[calendarBodyStyle(), props.bodyStyle ?? {}]}
      monthStyle={[calendarMonthStyle(), props.monthStyle ?? {}]}
      rowStyle={[calendarRowStyle(), props.rowStyle ?? {}]}
      itemClass={joinClass(CALENDAR_ITEM_CLASS, props.itemClass)}
      renderItem={props.renderItem ?? ((item) => defaultCalendarItem(item, props.labels, months(), props.testID ? `${props.testID}-entry` : undefined))}
      previousAccessibilityLabel={props.previousAccessibilityLabel ?? props.labels?.previousMonth ?? "Previous month"}
      nextAccessibilityLabel={props.nextAccessibilityLabel ?? props.labels?.nextMonth ?? "Next month"}
      timeStyle={[datePickerTimeStyle(), props.timeStyle ?? {}]}
      timeFieldStyle={[datePickerTimeFieldStyle(), props.timeFieldStyle ?? {}]}
      timeAccessibilityLabel={props.timeAccessibilityLabel ?? "Time"}
      segmentClass={props.segmentClass ?? "focus:bg-brand-muted"}
      segmentStyle={[segmentStyle(), props.segmentStyle ?? {}]}
      separatorStyle={[separatorStyle(), props.separatorStyle ?? {}]}
      presetsStyle={[presetsStyle(), props.presetsStyle ?? {}]}
      presetStyle={[presetStyle(), props.presetStyle ?? {}]}
      clearButtonAccessibilityLabel={props.clearButtonAccessibilityLabel ?? "Clear date"}
      clearButton={props.clearButton ?? <Icon name="x" size={13} tint={token("muted-foreground")} />}
      clearButtonStyle={[
        { width: 22, height: 22, alignItems: "center", justifyContent: "center", ...corners(concentric(R.card, 8)) },
        props.clearButtonStyle ?? {},
      ]}
      onChange={(event) => {
        committed.set(event.value);
        internalValue.set(event.value);
        props.onChange?.(event);
      }}
      onChangeStart={(event) => {
        internalValue.set(event.value);
        props.onChangeStart?.(event);
      }}
      onOpenChange={(event) => {
        if (!controlledOpen()) internalOpen.set(event.open);
        if (!event.open && !completeValue(internalValue())) internalValue.set(committed());
        props.onOpenChange?.(event);
      }}
      onClose={() => {
        if (!completeValue(internalValue())) internalValue.set(committed());
        props.onClose?.();
      }}
    />
  );
}

// ---------------------------------------------------------------------------
// TimeField
// ---------------------------------------------------------------------------

export interface TimeFieldProps extends BaseTimeFieldProps {
  /** `class` under the name React-shaped call sites use. Merged with `class`. */
  className?: string;
}

/** The glass frame the time field sits in: a field, lit on its edge while a
 * segment edits. */
function timeFieldSurface(): ViewStyle {
  return {
    ...field(),
    flexDirection: "row",
    alignItems: "center",
    height: 34,
    paddingHorizontal: 10,
    gap: 2,
    ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
  };
}

function timeFieldFocus(): ViewStyle {
  return {
    boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${token("focus-line")}, 0 1px 2px ${token("glass-contact")}`,
    ...motion(MOTION.base, MOTION.ease, "boxShadow"),
  };
}

/**
 * A time of day edited a segment at a time, in the glass field: the hour, the
 * minute, the second with `precision="second"` and AM/PM with
 * `hourCycle="h12"`. Every `nsh/base` TimeField prop passes through (value,
 * min/max, keys, presses); the segments and separators carry the kit's type
 * and motion.
 */
export function TimeField(props: TimeFieldProps) {
  return (
    <BaseTimeField
      {...props}
      value={props.value}
      defaultValue={props.defaultValue}
      min={props.min}
      max={props.max}
      precision={props.precision}
      hourCycle={props.hourCycle}
      disabled={props.disabled}
      onChange={props.onChange}
      renderSegment={props.renderSegment}
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? "Time"}
      accessibilityDescribedBy={props.accessibilityDescribedBy}
      class={joinClass(props.class, props.className)}
      style={[timeFieldSurface(), props.style ?? {}]}
      focusWithinStyle={[timeFieldFocus(), props.focusWithinStyle ?? {}]}
      disabledStyle={[props.disabledStyle ?? { opacity: 0.55 }]}
      segmentClass={props.segmentClass ?? "focus:bg-brand-muted"}
      segmentStyle={[segmentStyle(), props.segmentStyle ?? {}]}
      separatorClass={props.separatorClass}
      separatorStyle={[separatorStyle(), props.separatorStyle ?? {}]}
    />
  );
}
