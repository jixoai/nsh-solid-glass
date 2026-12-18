import { Text, token, View } from "nsh";
import { Btn, Chip, Panel, Section } from "../sg/ui";
import { corners, ink } from "../sg/materials";
import { nav } from "./registry";

const groups: [string, string, string[]][] = [
  ["Controls", "controls", ["Button", "Link", "Toggle", "ToggleGroup", "Toolbar", "ToolbarGroup", "ToolbarSeparator", "Switch", "Checkbox", "Radio", "RadioGroup", "Slider", "Progress", "NumberInput", "OtpInput"]],
  ["Forms", "forms", ["Input", "Select", "Combobox", "DatePicker", "TimeField", "Calendar", "ColorPicker", "ColorArea", "ColorSlider", "ColorField", "ColorSwatch", "ColorEyeDropper", "Input (native)", "Avatar", "AvatarGroup"]],
  ["Overlays", "overlays", ["Popover", "Tooltip", "HoverCard", "Menu", "MenuItem", "MenuSeparator", "Submenu", "ContextMenu", "Sheet", "AlertDialog", "Command", "Toast", "ToastStack"]],
  ["Navigation", "navigation", ["Tabs", "Tab", "Accordion", "AccordionItem", "AccordionHeader", "AccordionTrigger", "AccordionPanel", "Collapsible"]],
  ["Collections", "collections", ["Table", "TableHeader", "TableBody", "TableFooter", "TableRow", "TableHead", "TableCell", "TableCaption", "DataTable", "Carousel", "CarouselContent", "CarouselItem", "CarouselPrevious", "CarouselNext", "CarouselPagination", "CarouselPaginationItem", "Pagination", "Tree", "Scrollbar"]],
  ["Editors", "editors", ["Editor", "RichEditor", "DiffView", "TextView"]],
  ["Layout", "layout", ["ResizablePanelGroup", "ResizablePanel", "DockArea", "Scroll"]],
  ["Media", "media", ["Image", "Canvas", "Shader", "Video", "WebView"]],
  ["Primitives", "text", ["Text", "View", "Scroll", "Canvas", "Shader"]],
];

export function CoveragePage() {
  const total = groups.reduce((n, g) => n + g[2].length, 0);
  return (
    <View style={{ gap: 24 }}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>Coverage</Text>
        <Text style={{ fontSize: 13.5, color: token("muted-foreground") }}>Component parts the nsh 0.10.0 runtime exports, and the page that shows each one live.</Text>
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          <Chip label={`${total} entries`} tone="default" />
          <Chip label="all live" tone="secondary" />
          <Chip label="runtime 0.10.0" tone="outline" />
          <Chip label="window chrome: native TitleBar" tone="outline" />
        </View>
      </View>

      <Each of={groups}>
        {(group, i) => (
          <Panel style={{ padding: 16, gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ width: 18, height: 18, ...corners(5), alignItems: "center", justifyContent: "center", ...ink() }}>
                <Text style={{ fontSize: 11, color: token("primary-foreground") }}>✓</Text>
              </View>
              <Text style={{ fontSize: 15, fontWeight: "600", color: token("foreground") }}>{group()[0]}</Text>
              <Chip label={`${group()[2].length}`} />
              <View style={{ flex: 1 }} />
              <Btn kind="ghost" size="sm" label="Open" onPress={() => nav.go(group()[1])} />
            </View>
            <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
              <Each of={group()[2]}>{(name) => <Chip label={name()} tone="outline" />}</Each>
            </View>
          </Panel>
        )}
      </Each>

      <Section title="Shell primitives" detail="Exported, but not a visual specimen: this demo's own shell replaces them.">
        <Panel style={{ padding: 16, gap: 8 }}>
          <Each of={[
            ["NavStack / NavPage", "The demo uses a persistent sidebar and one scroll surface instead of a stacked page router. A production app would choose one; the material does not change."],
            ["TitleBar", "The window chrome is app-owned: AppShell draws the native TitleBar (drag, double-click, traffic-light/caption room) and adds safeAreaInsets().top off the desktops. The Layout page shows the live titleBar() / safe-area readout."],
            ["List", "DataTable and Table cover the collection surface; List is a virtualized host primitive, not a themed control."],
            ["Overlay", "Popover, HoverCard, Sheet and Toast cover floating content through their own components."],
          ]}>
            {(row) => (
              <View style={{ flexDirection: "row", gap: 12 }}>
                <Text style={{ width: 170, fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>{row()[0]}</Text>
                <Text style={{ flex: 1, fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{row()[1]}</Text>
              </View>
            )}
          </Each>
        </Panel>
      </Section>

      <Section title="What is not here" detail="Deliberate exclusions, not gaps.">
        <Panel style={{ padding: 16, gap: 8 }}>
          <Each of={[
            ["Electron shell APIs", "Tray, auto-launch, updater, deep links, IPC — a separate feasibility track from the visual port."],
            ["Packaging and signing", "Icons, store distribution, notarization and updates belong to the packaging pipeline, not the style demo."],
            ["Linux / GPUI blur", "The backends do not draw backdrop blur; the material uses its opaque progressive tint and keeps the same edge recipe. Both are in scope."],
          ]}>
            {(row) => (
              <View style={{ flexDirection: "row", gap: 12 }}>
                <Text style={{ width: 170, fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>{row()[0]}</Text>
                <Text style={{ flex: 1, fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{row()[1]}</Text>
              </View>
            )}
          </Each>
        </Panel>
      </Section>
    </View>
  );
}
