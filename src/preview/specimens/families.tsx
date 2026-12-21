// Batch 1 family specimens (date/time, color, emoji, carousel, data
// collections, toolbar/menus and layout helpers), all mounted live.

import { locale, Scroll, signal, Text, token, View, type JSX, type ScrollRef } from "nsh";
import { t } from "nsh/i18n";
import { Icon } from "../../sg/Icon";
import { Button, Spinner } from "../../sg/kit/base";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPagination, CarouselPaginationItem, CarouselPrevious } from "../../sg/kit/carousel";
import { ColorArea, ColorEyeDropper, ColorField, ColorPicker, ColorSlider, ColorSwatch } from "../../sg/kit/color";
import { DataTable, Tree, type DataTableColumn, type DataTableSelection, type DataTableSort, type TreeItem } from "../../sg/kit/data";
import { Calendar, DatePicker, TimeField, type CalendarLabels, type CalendarValue, type DatePickerValue } from "../../sg/kit/date";
import { AspectRatio, Drawer, Scrollbar } from "../../sg/kit/layout-parts";
import { DropdownMenu, MenuItem } from "../../sg/kit/overlays";
import { EmojiPicker } from "../../sg/kit/pickers";
import { MenuBar, MenuButton, Submenu, Toolbar, ToolbarGroup, ToolbarSeparator } from "../../sg/kit/toolbar";
import { corners, field, pane, SCROLLBAR_GUTTER } from "../../sg/materials";
import { LiveNote, Trigger, type PreviewRenderer, type PreviewRendererProps } from "./shared";

function currentLocale(): string {
  try {
    return locale() || "en";
  } catch {
    return "en";
  }
}

function calendarLabels(): CalendarLabels {
  const language = currentLocale();
  const monthLong = new Intl.DateTimeFormat(language, { month: "long" });
  const monthShort = new Intl.DateTimeFormat(language, { month: "short" });
  const dayShort = new Intl.DateTimeFormat(language, { weekday: "short" });
  const dayLong = new Intl.DateTimeFormat(language, { weekday: "long" });
  const sunday = new Date(2026, 11, 6);
  return {
    months: Array.from({ length: 12 }, (_, month) => monthLong.format(new Date(2026, month, 1))),
    monthsShort: Array.from({ length: 12 }, (_, month) => monthShort.format(new Date(2026, month, 1))),
    weekdaysShort: Array.from({ length: 7 }, (_, index) => dayShort.format(new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + index))),
    weekdaysLong: Array.from({ length: 7 }, (_, index) => dayLong.format(new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + index))),
    previousMonth: t("catalog.spec.calendar.previousMonth"),
    nextMonth: t("catalog.spec.calendar.nextMonth"),
  };
}

function dateText(value: CalendarValue | DatePickerValue): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return `${value[0] ?? "…"} – ${value[1] ?? "…"}`;
  return t("catalog.spec.common.empty");
}

function CalendarSpecimen(props: PreviewRendererProps): JSX.Element {
  const range = props.variantId === "range";
  const value = signal<CalendarValue>(range ? ["2026-12-08", "2026-12-12"] : "2026-12-10");
  const labels = () => calendarLabels();
  const disabled = props.state === "disabled";
  const noteText = () => {
    const current = value();
    if (Array.isArray(current)) {
      return t("catalog.spec.calendar.rangeNote", {
        start: current[0] ?? t("catalog.spec.common.empty"),
        end: current[1] ?? t("catalog.spec.common.empty"),
      });
    }
    return t("catalog.spec.calendar.note", { value: dateText(current) });
  };
  return (
    <View style={{ gap: 10, alignItems: "flex-start" }}>
      <Calendar
        testID="preview-calendar"
        value={value()}
        range={range}
        onChange={({ value: next }) => value.set(next)}
        defaultMonth="2026-12-01"
        numberOfMonths={1}
        firstDayOfWeek={1}
        disabledMatcher={disabled ? { before: "2026-12-15" } : undefined}
        labels={labels()}
        accessibilityLabel={t("catalog.spec.calendar.label")}
        previousAccessibilityLabel={labels().previousMonth}
        nextAccessibilityLabel={labels().nextMonth}
      />
      <LiveNote text={noteText()} />
    </View>
  );
}

function DatePickerSpecimen(props: PreviewRendererProps): JSX.Element {
  const range = props.variantId === "range";
  const open = signal(false);
  const value = signal<DatePickerValue>(range ? ["2026-12-08", "2026-12-12"] : "2026-12-10");
  const labels = () => calendarLabels();
  return (
    <View style={{ gap: 10, alignItems: "flex-start", width: 300 }}>
      <DatePicker
        testID="preview-date-picker"
        value={value()}
        range={range}
        open={open()}
        onOpenChange={({ open: next }) => open.set(next)}
        onChange={({ value: next }) => value.set(next)}
        disabled={props.state === "disabled"}
        defaultMonth="2026-12-01"
        numberOfMonths={1}
        firstDayOfWeek={1}
        placeholder={t("catalog.spec.datePicker.placeholder")}
        accessibilityLabel={t("catalog.spec.datePicker.label")}
        labels={labels()}
        previousAccessibilityLabel={labels().previousMonth}
        nextAccessibilityLabel={labels().nextMonth}
      />
      <LiveNote text={t("catalog.spec.datePicker.note", { value: dateText(value()) })} />
    </View>
  );
}

function TimeFieldSpecimen(props: PreviewRendererProps): JSX.Element {
  const precision = props.variantId === "second" ? "second" : "minute";
  const value = signal(precision === "second" ? "09:30:15" : "09:30");
  return (
    <View style={{ gap: 10, alignItems: "flex-start" }}>
      <TimeField
        testID="preview-time-field"
        value={value()}
        onChange={({ value: next }) => value.set(next)}
        precision={precision}
        hourCycle="h23"
        disabled={props.state === "disabled"}
        accessibilityLabel={t("catalog.spec.timeField.label")}
        style={{ width: 140 }}
      />
      <LiveNote text={t("catalog.spec.timeField.note", { value: value() })} />
    </View>
  );
}

function ColorPickerSpecimen(props: PreviewRendererProps): JSX.Element {
  const color = signal("#3366ff");
  const formatted = signal("#3366ff");
  return (
    <View style={{ gap: 10, width: 300 }}>
      <ColorPicker
        testID="preview-color-picker"
        value={color()}
        format="hex"
        disabled={props.state === "disabled"}
        onChange={({ value, formatted: next }) => {
          color.set(value);
          formatted.set(next);
        }}
        accessibilityLabel={t("catalog.spec.colorPicker.label")}
        style={{ width: 300 }}
      >
        <ColorArea accessibilityLabel={t("catalog.spec.colorPicker.areaLabel")} style={{ width: 300, height: 140 }} />
        <ColorSlider channel="hue" accessibilityLabel={t("catalog.spec.colorPicker.hueLabel")} />
        <ColorSlider channel="alpha" accessibilityLabel={t("catalog.spec.colorPicker.alphaLabel")} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
          <ColorSwatch color="#22aa66" accessibilityLabel={t("catalog.spec.colorPicker.swatchGreen")} />
          <ColorSwatch color="#3366ff" accessibilityLabel={t("catalog.spec.colorPicker.swatchBlue")} />
          <ColorSwatch accessibilityLabel={t("catalog.spec.colorPicker.swatchCurrent")} />
          <ColorField
            accessibilityLabel={t("catalog.spec.colorPicker.fieldLabel")}
            placeholder={t("catalog.spec.colorPicker.fieldPlaceholder")}
            style={{ flex: 1, minWidth: 100 }}
          />
          <ColorEyeDropper accessibilityLabel={t("catalog.spec.colorPicker.eyedropperLabel")}>
            <Icon name="palette" size={15} tint={token("foreground")} />
          </ColorEyeDropper>
        </View>
      </ColorPicker>
      <LiveNote text={t("catalog.spec.colorPicker.note", { value: formatted() })} />
    </View>
  );
}

function EmojiPickerSpecimen(): JSX.Element {
  const query = signal("");
  const selected = signal("");
  return (
    <View style={{ gap: 10, width: 380 }}>
      <View style={{ width: 380, height: 340 }}>
        <EmojiPicker
          testID="preview-emoji-picker"
          style={{ flex: 1 }}
          accessibilityLabel={t("catalog.spec.emojiPicker.label")}
          searchAccessibilityLabel={t("catalog.spec.emojiPicker.placeholder")}
          placeholder={t("catalog.spec.emojiPicker.placeholder")}
          query={query()}
          onQueryChange={({ query: next }) => query.set(next)}
          groups={["smileysEmotion"]}
          groupLabels={{ smileysEmotion: t("catalog.spec.emojiPicker.groupSmileys") }}
          onSelect={({ emoji, label }) => selected.set(`${emoji} ${label}`)}
        />
      </View>
      <LiveNote text={t("catalog.spec.emojiPicker.note", { value: selected() || t("catalog.spec.common.empty") })} />
    </View>
  );
}

function CarouselSpecimen(): JSX.Element {
  const index = signal(0);
  const slides = () => [t("catalog.spec.carousel.slideOne"), t("catalog.spec.carousel.slideTwo"), t("catalog.spec.carousel.slideThree")];
  return (
    <View style={{ gap: 10, width: 380 }}>
      <Carousel
        testID="preview-carousel"
        index={index()}
        onChange={({ index: next }) => index.set(next)}
        accessibilityLabel={t("catalog.spec.carousel.label")}
        style={{ width: 380 }}
      >
        <CarouselContent style={{ height: 140 }}>
          <Each of={slides()}>
            {(slide, position) => (
              <CarouselItem
                accessibilityLabel={t("catalog.spec.carousel.slideLabel", { index: String(position() + 1) })}
                style={{ width: "100%", height: "100%" }}
              >
                <View style={{ flex: 1, padding: 16, alignItems: "center", justifyContent: "center" }}>
                  <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>{slide()}</Text>
                </View>
              </CarouselItem>
            )}
          </Each>
        </CarouselContent>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <CarouselPrevious accessibilityLabel={t("catalog.spec.carousel.previous")} />
          <CarouselPagination accessibilityLabel={t("catalog.spec.carousel.pagination")}>
            <Each of={slides()}>
              {(_, position) => (
                <CarouselPaginationItem index={position()} accessibilityLabel={t("catalog.spec.carousel.slideLabel", { index: String(position() + 1) })} />
              )}
            </Each>
          </CarouselPagination>
          <CarouselNext accessibilityLabel={t("catalog.spec.carousel.next")} />
        </View>
      </Carousel>
      <LiveNote text={t("catalog.spec.carousel.note", { index: String(index() + 1), total: String(slides().length) })} />
    </View>
  );
}

function DataTableSpecimen(props: PreviewRendererProps): JSX.Element {
  const sort = signal<DataTableSort | null>(null);
  const selection = signal<DataTableSelection | null>(null);
  const columns = (): DataTableColumn[] => [
    { key: "name", title: t("catalog.spec.dataTable.name"), width: 150, sortable: true },
    { key: "status", title: t("catalog.spec.dataTable.status"), width: 120 },
    { key: "owner", title: t("catalog.spec.dataTable.owner"), width: 120 },
  ];
  const rows = () => [
    { name: t("catalog.spec.dataTable.alpha"), status: t("catalog.spec.dataTable.ready"), owner: t("catalog.spec.dataTable.ownerAda") },
    { name: t("catalog.spec.dataTable.beta"), status: t("catalog.spec.dataTable.queued"), owner: t("catalog.spec.dataTable.ownerGrace") },
    { name: t("catalog.spec.dataTable.charlie"), status: t("catalog.spec.dataTable.blocked"), owner: t("catalog.spec.dataTable.ownerAda") },
  ];
  const emptySlot = () => (
    <View style={{ padding: 18, alignItems: "center" }}>
      <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>{t("catalog.spec.dataTable.empty")}</Text>
    </View>
  );
  const loadingSlot = () => (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: 18 }}>
      <Spinner decorative />
      <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>{t("catalog.spec.dataTable.loading")}</Text>
    </View>
  );
  const empty = props.state === "empty";
  const loading = props.state === "loading";
  return (
    <View style={{ gap: 10, width: 460 }}>
      <DataTable
        testID="preview-data-table"
        accessibilityLabel={t("catalog.spec.dataTable.label")}
        columns={columns()}
        data={empty || loading ? [] : rows()}
        loading={loading}
        loadingView={loadingSlot()}
        empty={emptySlot()}
        sort={sort()}
        selection={selection()}
        onSortChange={({ sort: next }) => {
          sort.set(next);
          selection.set(null);
        }}
        onSelectionChange={({ selection: next }) => selection.set(next)}
        rowHeight={34}
        headerHeight={34}
        style={{ height: 200 }}
      />
      <LiveNote text={t("catalog.spec.dataTable.note", { value: selection()?.row ?? t("catalog.spec.common.empty") })} />
    </View>
  );
}

function TreeSpecimen(props: PreviewRendererProps): JSX.Element {
  const expanded = signal(["src"]);
  const selected = signal<string | null>(null);
  const items = (): TreeItem[] => [
    {
      id: "src",
      label: t("catalog.spec.tree.src"),
      children: [
        { id: "kit", label: t("catalog.spec.tree.kit"), children: [{ id: "controls", label: t("catalog.spec.tree.controls") }, { id: "base", label: t("catalog.spec.tree.base") }] },
        { id: "motion", label: t("catalog.spec.tree.motion") },
      ],
    },
    { id: "docs", label: t("catalog.spec.tree.docs"), children: [{ id: "readme", label: t("catalog.spec.tree.readme") }] },
  ];
  return (
    <View style={{ gap: 10, width: 320 }}>
      <Tree
        testID="preview-tree"
        accessibilityLabel={t("catalog.spec.tree.label")}
        items={items()}
        expanded={expanded()}
        onExpandedChange={({ expanded: next }) => expanded.set(next)}
        selected={selected()}
        onSelectedChange={({ selected: next }) => selected.set(next)}
        disabled={props.state === "disabled"}
        style={{ height: 220 }}
      />
      <LiveNote text={t("catalog.spec.tree.note", { value: selected() ?? t("catalog.spec.common.empty") })} />
    </View>
  );
}

function ScrollbarSpecimen(): JSX.Element {
  let handle: ScrollRef | undefined;
  const rows = Array.from({ length: 12 }, (_, index) => index + 1);
  return (
    <View style={{ gap: 10, width: 300 }}>
      <View testID="preview-scrollbar-box" accessibilityLabel={t("catalog.spec.scrollbar.label")} style={{ ...field(), position: "relative", height: 140, padding: 0, overflow: "hidden" }}>
        <Scroll ref={(view) => (handle = view)} scrollbar={false} style={{ width: "100%", height: "100%" }}>
          <View style={{ gap: 4, padding: 10, paddingRight: 10 + SCROLLBAR_GUTTER }}>
            <Each of={rows}>
              {(row) => (
                <View testID={`preview-scrollbar-row-${row()}`} style={{ height: 22 }}>
                  <Text style={{ fontSize: 12.5, lineHeight: 22, color: token("foreground") }}>{t("catalog.spec.scrollbar.row", { index: String(row()) })}</Text>
                </View>
              )}
            </Each>
          </View>
        </Scroll>
        <Scrollbar scroll={handle} axis="vertical" accessibilityLabel={t("catalog.spec.scrollbar.label")} testID="preview-scrollbar" />
      </View>
    </View>
  );
}

function ToolbarSpecimen(props: PreviewRendererProps): JSX.Element {
  const pressed = signal("");
  const mark = (key: "catalog.spec.toolbar.undo" | "catalog.spec.toolbar.bold" | "catalog.spec.toolbar.italic") => () => pressed.set(t(key));
  return (
    <View style={{ gap: 10, alignItems: "flex-start" }}>
      <Toolbar accessibilityLabel={t("catalog.spec.toolbar.label")} disabled={props.state === "disabled"} testID="preview-toolbar">
        <ToolbarGroup accessibilityLabel={t("catalog.spec.toolbar.groupHistory")}>
          <Button label={t("catalog.spec.toolbar.undo")} icon="undo-2" size="sm" variant="ghost" onPress={mark("catalog.spec.toolbar.undo")} />
          <Button label={t("catalog.spec.toolbar.bold")} icon="bold" size="sm" variant="ghost" onPress={mark("catalog.spec.toolbar.bold")} />
        </ToolbarGroup>
        <ToolbarSeparator />
        <Button label={t("catalog.spec.toolbar.italic")} icon="italic" size="sm" variant="ghost" onPress={mark("catalog.spec.toolbar.italic")} />
      </Toolbar>
      <LiveNote text={t("catalog.spec.toolbar.note", { value: pressed() || t("catalog.spec.common.empty") })} />
    </View>
  );
}

function MenuBarSpecimen(): JSX.Element {
  const open = signal(false);
  const subOpen = signal(false);
  const choice = signal("");
  return (
    <View style={{ gap: 10, alignItems: "flex-start" }}>
      <MenuBar testID="preview-menubar" />
      <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("catalog.spec.menuBar.note")}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <MenuButton
          label={t("catalog.spec.menuBar.export")}
          icon="download"
          items={[
            { id: "pdf", label: t("catalog.spec.menuBar.pdf") },
            { id: "png", label: t("catalog.spec.menuBar.png"), disabled: true },
          ]}
          onSelect={({ id }) => choice.set(id)}
        />
        <DropdownMenu
          open={open()}
          onOpenChange={(next) => open.set(next)}
          trigger={<Trigger label={t("catalog.spec.menuBar.openActions")} icon="ellipsis" />}
          placement="bottom"
          align="start"
          offset={6}
        >
          <MenuItem onSelect={() => choice.set(t("catalog.spec.menuBar.rename"))}>
            <Text style={{ fontSize: 13, color: token("foreground") }}>{t("catalog.spec.menuBar.rename")}</Text>
          </MenuItem>
          <Submenu
            label={t("catalog.spec.menuBar.share")}
            icon="share-2"
            open={subOpen()}
            onOpenChange={({ open: next }) => subOpen.set(next)}
          >
            <MenuItem onSelect={() => choice.set(t("catalog.spec.menuBar.copyLink"))}>
              <Text style={{ fontSize: 13, color: token("foreground") }}>{t("catalog.spec.menuBar.copyLink")}</Text>
            </MenuItem>
            <MenuItem onSelect={() => choice.set(t("catalog.spec.menuBar.email"))}>
              <Text style={{ fontSize: 13, color: token("foreground") }}>{t("catalog.spec.menuBar.email")}</Text>
            </MenuItem>
          </Submenu>
        </DropdownMenu>
      </View>
      <LiveNote text={t("catalog.spec.menuBar.choice", { value: choice() || t("catalog.spec.common.empty") })} />
    </View>
  );
}

function AspectRatioSpecimen(): JSX.Element {
  return (
    <View style={{ gap: 12, width: 320 }}>
      <AspectRatio ratio={16 / 9} testID="preview-aspect-ratio" accessibilityLabel={t("catalog.spec.aspectRatio.label")} style={{ ...corners(10), ...pane(), padding: 0 }}>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ fontSize: 13, fontWeight: "500", color: token("card-foreground") }}>{t("catalog.spec.aspectRatio.caption")}</Text>
        </View>
      </AspectRatio>
      <LiveNote text={t("catalog.spec.aspectRatio.note", { ratio: "16:9" })} />
    </View>
  );
}

function DrawerSpecimen(): JSX.Element {
  const open = signal(false);
  return (
    <View style={{ gap: 10, alignItems: "flex-start" }}>
      <Button label={t("catalog.spec.drawer.open")} onPress={() => open.set(true)} />
      <LiveNote text={t("catalog.spec.drawer.note", { state: open() ? t("catalog.spec.common.live") : t("catalog.spec.common.empty") })} />
      <Drawer
        open={open()}
        onOpenChange={(next) => open.set(next)}
        side="right"
        title={t("catalog.spec.drawer.title")}
        testID="preview-drawer"
        footer={<Button label={t("catalog.spec.drawer.footer")} variant="primary" onPress={() => open.set(false)} />}
      >
        <Text style={{ fontSize: 13, lineHeight: 20, color: token("popover-foreground") }}>{t("catalog.spec.drawer.body")}</Text>
      </Drawer>
    </View>
  );
}

export const familyRenderers: Readonly<Record<string, PreviewRenderer>> = {
  Calendar: CalendarSpecimen,
  DatePicker: DatePickerSpecimen,
  TimeField: TimeFieldSpecimen,
  ColorPicker: ColorPickerSpecimen,
  EmojiPicker: EmojiPickerSpecimen,
  Carousel: CarouselSpecimen,
  DataTable: DataTableSpecimen,
  Tree: TreeSpecimen,
  Scrollbar: ScrollbarSpecimen,
  Toolbar: ToolbarSpecimen,
  MenuBar: MenuBarSpecimen,
  AspectRatio: AspectRatioSpecimen,
  Drawer: DrawerSpecimen,
};
