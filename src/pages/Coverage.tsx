import { Text, token, View } from "nsh";
import { t, type TranslationKey } from "nsh/i18n";
import { Icon } from "../sg/Icon";
import { Btn, Chip, Panel, Section } from "../sg/ui";
import { corners, ink } from "../sg/materials";
import { containerQuery } from "../sg/container";
import { nav } from "./registry";

const groups: { name: TranslationKey; id: string; parts: string[] }[] = [
  { name: "coverage.groups.controls", id: "controls", parts: ["Button", "Link", "Toggle", "ToggleGroup", "Toolbar", "ToolbarGroup", "ToolbarSeparator", "Switch", "Checkbox", "Radio", "RadioGroup", "Slider", "Progress", "NumberInput", "OtpInput"] },
  { name: "coverage.groups.forms", id: "forms", parts: ["Input", "Select", "Combobox", "DatePicker", "TimeField", "Calendar", "ColorPicker", "ColorArea", "ColorSlider", "ColorField", "ColorSwatch", "ColorEyeDropper", "Input (native)", "Avatar", "AvatarGroup"] },
  { name: "coverage.groups.overlays", id: "overlays", parts: ["Popover", "Tooltip", "HoverCard", "Menu", "MenuItem", "MenuSeparator", "Submenu", "ContextMenu", "Sheet", "AlertDialog", "Command", "Toast", "ToastStack"] },
  { name: "coverage.groups.navigation", id: "navigation", parts: ["Tabs", "Tab", "Accordion", "AccordionItem", "AccordionHeader", "AccordionTrigger", "AccordionPanel", "Collapsible"] },
  { name: "coverage.groups.collections", id: "collections", parts: ["Table", "TableHeader", "TableBody", "TableFooter", "TableRow", "TableHead", "TableCell", "TableCaption", "DataTable", "Carousel", "CarouselContent", "CarouselItem", "CarouselPrevious", "CarouselNext", "CarouselPagination", "CarouselPaginationItem", "Pagination", "Tree", "Scrollbar"] },
  { name: "coverage.groups.editors", id: "editors", parts: ["Editor", "RichEditor", "DiffView", "TextView"] },
  { name: "coverage.groups.layout", id: "layout", parts: ["ResizablePanelGroup", "ResizablePanel", "DockArea", "Scroll"] },
  { name: "coverage.groups.media", id: "media", parts: ["Image", "Canvas", "Shader", "Video", "WebView"] },
  { name: "coverage.groups.primitives", id: "text", parts: ["Text", "View", "Scroll", "Canvas", "Shader"] },
];

const shellRows: { label: TranslationKey; body: TranslationKey }[] = [
  { label: "coverage.shell.navLabel", body: "coverage.shell.nav" },
  { label: "coverage.shell.titleBarLabel", body: "coverage.shell.titleBar" },
  { label: "coverage.shell.listLabel", body: "coverage.shell.list" },
  { label: "coverage.shell.overlayLabel", body: "coverage.shell.overlay" },
];

const notHere: { label: TranslationKey; body: TranslationKey }[] = [
  { label: "coverage.notHere.electronLabel", body: "coverage.notHere.electron" },
  { label: "coverage.notHere.packagingLabel", body: "coverage.notHere.packaging" },
  { label: "coverage.notHere.linuxLabel", body: "coverage.notHere.linux" },
];

export function CoveragePage() {
  const q = containerQuery();
  const stackRows = () => q.narrow(520);
  const total = groups.reduce((n, g) => n + g.parts.length, 0);
  return (
    <View style={{ gap: 24 }} onLayout={q.onLayout}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>{t("coverage.title")}</Text>
        <Text style={{ fontSize: 13.5, color: token("muted-foreground") }}>{t("coverage.intro")}</Text>
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          <Chip label={t("coverage.chips.entries", { total })} tone="default" />
          <Chip label={t("coverage.chips.allLive")} tone="secondary" />
          <Chip label={t("coverage.chips.runtime")} tone="outline" />
          <Chip label={t("coverage.chips.chrome")} tone="outline" />
        </View>
      </View>

      <Each of={groups}>
        {(group) => (
          <Panel style={{ padding: 16, gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ width: 18, height: 18, ...corners(5), alignItems: "center", justifyContent: "center", ...ink() }}>
                <Icon name="check" size={11} stroke={3} tint={token("primary-foreground")} />
              </View>
              <Text style={{ fontSize: 15, fontWeight: "600", color: token("foreground") }}>{t(group().name)}</Text>
              <Chip label={`${group().parts.length}`} />
              <View style={{ flex: 1 }} />
              <Btn kind="ghost" size="sm" label={t("coverage.open")} onPress={() => nav.go(group().id)} />
            </View>
            <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
              <Each of={group().parts}>{(name) => <Chip label={name()} tone="outline" />}</Each>
            </View>
          </Panel>
        )}
      </Each>

      <Section title={t("coverage.shell.title")} detail={t("coverage.shell.detail")}>
        <Panel style={{ padding: 16, gap: 8 }}>
          <Each of={shellRows}>
            {(row) => (
              <View
                testID={`coverage-shell-${row().label.split(".").pop()}`}
                style={{ flexDirection: stackRows() ? "column" : "row", gap: stackRows() ? 3 : 12 }}
              >
                <Text style={{ width: stackRows() ? "auto" : 170, fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>{t(row().label)}</Text>
                <Text testID={`coverage-shell-${row().label.split(".").pop()}-body`} style={{ ...(stackRows() ? {} : { flex: 1 }), minWidth: 0, fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t(row().body)}</Text>
              </View>
            )}
          </Each>
        </Panel>
      </Section>

      <Section title={t("coverage.notHere.title")} detail={t("coverage.notHere.detail")}>
        <Panel style={{ padding: 16, gap: 8 }}>
          <Each of={notHere}>
            {(row) => (
              <View
                testID={`coverage-nothere-${row().label.split(".").pop()}`}
                style={{ flexDirection: stackRows() ? "column" : "row", gap: stackRows() ? 3 : 12 }}
              >
                <Text style={{ width: stackRows() ? "auto" : 170, fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>{t(row().label)}</Text>
                <Text testID={`coverage-nothere-${row().label.split(".").pop()}-body`} style={{ ...(stackRows() ? {} : { flex: 1 }), minWidth: 0, fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t(row().body)}</Text>
              </View>
            )}
          </Each>
        </Panel>
      </Section>
    </View>
  );
}
