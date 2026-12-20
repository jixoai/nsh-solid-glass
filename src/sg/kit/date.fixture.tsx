// The date kit's live gallery: one calendar, one date picker and one time
// field, each mounted from the kit and driven by a signal. `date.test.tsx`
// opens this entry to pick a day, open and close the popup, and edit a time
// segment. It is a test fixture, not an export.

import { mount, signal, Text, token, View, type JSX } from "nsh";
import { Calendar, DatePicker, TimeField, type DatePickerValue } from "./date";

const day = signal<string | null>("2026-12-10");
const picked = signal<DatePickerValue>("2031-06-10");
const pickerOpen = signal(false);
const time = signal("09:30");
const blocked = signal(false);

/** A date picker value as the fixture's readout spells it. */
function valueText(value: DatePickerValue): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return `${value[0] ?? "…"} – ${value[1] ?? "…"}`;
  return "none";
}

function Block(props: { title: string; children?: JSX.Element }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontSize: 11, fontWeight: "600", letterSpacing: 0.5, color: token("muted-foreground") }}>{props.title}</Text>
      {props.children}
    </View>
  );
}

function Harness() {
  return (
    <View style={{ width: 960, height: 840, padding: 20, gap: 14, backgroundColor: token("background") }}>
      <Text style={{ fontSize: 16, fontWeight: "600", color: token("foreground") }}>Solid Glass date kit</Text>
      <View style={{ flexDirection: "row", gap: 18, alignItems: "flex-start" }}>
        <Block title="CALENDAR">
          <Text testID="calendar-readout">Calendar: {day() ?? "none"}</Text>
          <Calendar
            testID="calendar"
            value={day()}
            onChange={({ value }) =>
              day.set(typeof value === "string" ? value : Array.isArray(value) && typeof value[0] === "string" ? value[0] : null)
            }
            defaultMonth="2026-12-01"
            numberOfMonths={1}
            firstDayOfWeek={0}
            disabledMatcher={blocked() ? { before: "2026-12-13" } : undefined}
            previousAccessibilityLabel="Previous month"
            nextAccessibilityLabel="Next month"
          />
        </Block>

        <View style={{ width: 340, gap: 18 }}>
          <Block title="DATE PICKER">
            <Text testID="picked-readout">Picked: {valueText(picked())}</Text>
            <DatePicker
              testID="datepicker"
              value={picked()}
              open={pickerOpen()}
              onOpenChange={({ open }) => pickerOpen.set(open)}
              onChange={({ value }) => picked.set(value)}
              accessibilityLabel="Start date"
              placeholder="Pick a date"
              numberOfMonths={1}
              firstDayOfWeek={0}
              previousAccessibilityLabel="Previous month"
              nextAccessibilityLabel="Next month"
            />
            <Text testID="picker-open">Picker: {pickerOpen() ? "open" : "closed"}</Text>
          </Block>

          <Block title="TIME FIELD">
            <Text testID="time-readout">Time: {time()}</Text>
            <TimeField
              testID="time"
              value={time()}
              onChange={({ value }) => time.set(value)}
              accessibilityLabel="Start time"
              precision="minute"
              hourCycle="h23"
              style={{ width: 140 }}
            />
          </Block>
        </View>
      </View>
      <View role="button" accessibilityLabel="Toggle blocked date" onPress={() => blocked.set(!blocked())} style={{ alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 6, backgroundColor: token("field") }}>
        <Text>Toggle blocked date</Text>
      </View>
    </View>
  );
}

mount(Harness);
