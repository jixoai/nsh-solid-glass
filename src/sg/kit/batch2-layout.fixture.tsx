// Batch 2 layout/navigation fixture: SplitView, DockArea, NavStack/NavPage,
// TitleBar, the accordion parts and the Menu. `batch2-layout.test.tsx` drives
// it through real presses and layout queries. It is a test fixture, not an
// export.

import { mount, signal, Text, token, View } from "nsh";
import { Accordion as BaseAccordion } from "nsh/base";
import { Button } from "./base";
import { DockArea, NavPage, NavStack, SplitView, TitleBar, createNavStack, type DockAreaLayout, type DockAreaRef } from "./layout";
import { AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger, type AccordionEntry } from "./navigation";
import { Menu, MenuItem } from "./overlays";
import { corners, panel, R } from "../materials";

const visibility = signal<"all" | "doubleColumn" | "detailOnly">("doubleColumn");
const sidebarState = createNavStack(["sidebar-root"]);
const contentState = createNavStack(["content-root"]);
const detailState = createNavStack(["detail-root"]);
const pushState = createNavStack(["root"]);
const accOpen = signal<string[]>(["general"]);
const menuOpen = signal(false);
const menuChoice = signal("none");

const dockLayout = (): DockAreaLayout => ({
  center: { type: "tabs", panels: ["editor"], activeIndex: 0 },
  left: { layout: { type: "tabs", panels: ["files"] }, size: 160 },
  bottom: { layout: { type: "tabs", panels: ["terminal"] }, size: 90 },
});

const dock = signal<DockAreaLayout>(dockLayout());
let dockRef: DockAreaRef | undefined;

const sections: AccordionEntry[] = [
  { value: "general", title: "General", content: <Text>Body general</Text> },
  { value: "privacy", title: "Privacy", content: <Text>Body privacy</Text> },
  { value: "legacy", title: "Legacy", disabled: true, content: <Text>Body legacy</Text> },
];

function Harness() {
  const label = () => (visibility() === "all" ? "all" : visibility() === "doubleColumn" ? "doubleColumn" : "detailOnly");
  const navPage = (title: string, body: string, testID: string) => (
    <NavPage
      testID={testID}
      header={
        <View style={{ height: 36, flexDirection: "row", alignItems: "center", paddingHorizontal: 10 }}>
          <Text style={{ fontSize: 12, fontWeight: "600", color: token("foreground") }}>{title}</Text>
        </View>
      }
    >
      <View style={{ flex: 1, padding: 10 }}>
        <Text testID={`${testID}-body`}>{body}</Text>
      </View>
    </NavPage>
  );
  return (
    <View style={{ width: 960, height: 900, padding: 16, gap: 14, backgroundColor: token("background") }}>
      <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
        <Button
          testID="sv-cycle"
          label="Cycle visibility"
          size="sm"
          onPress={() => visibility.set(visibility() === "doubleColumn" ? "all" : visibility() === "all" ? "detailOnly" : "doubleColumn")}
        />
        <Text testID="sv-readout">Visibility: {label()}</Text>
      </View>
      <View testID="sv" style={{ height: 220, width: "100%", overflow: "hidden" }}>
        <SplitView
          columnVisibility={visibility()}
          onColumnVisibilityChange={({ columnVisibility }) => {
            if (columnVisibility !== "automatic") visibility.set(columnVisibility);
          }}
          sidebarWidth={{ min: 120, ideal: 180, max: 240 }}
          contentWidth={{ min: 140, ideal: 200, max: 260 }}
          sidebar={
            <NavStack state={sidebarState} testID="sv-sidebar-stack">
              {() => navPage("Sidebar", "Sidebar body", "sv-sidebar")}
            </NavStack>
          }
          content={
            <NavStack state={contentState} testID="sv-content-stack">
              {() => navPage("Content", "Content body", "sv-content")}
            </NavStack>
          }
          detail={
            <NavStack state={detailState} testID="sv-detail-stack">
              {() => navPage("Detail", "Detail body", "sv-detail")}
            </NavStack>
          }
          style={{ flex: 1 }}
        />
      </View>

      <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
        <Button testID="dock-toggle" label="Toggle terminal" size="sm" onPress={() => dockRef?.toggleDock("bottom")} />
        <Button testID="dock-select" label="Select editor" size="sm" onPress={() => dockRef?.selectPanel("files")} />
        <Text testID="dock-readout">{dock().bottom?.open === false ? "bottom closed" : "bottom open"}</Text>
      </View>
      <View testID="dock-frame" style={{ height: 260, width: "100%", overflow: "hidden" }}>
        <DockArea
          testID="dock"
          ref={(r) => (dockRef = r)}
          layout={dock()}
          onLayoutChange={({ layout }) => dock.set(layout)}
          panels={[{ id: "files" }, { id: "editor" }, { id: "terminal" }]}
          handleAccessibilityLabel="Resize dock"
          renderTab={(tab) => <Text testID={`dock-tab-${tab.panel}`}>{tab.panel}</Text>}
          renderPanel={(panel) => (
            <View style={{ flex: 1, padding: 8 }}>
              <Text testID={`dock-panel-${panel.id}`}>{panel.id} body</Text>
            </View>
          )}
          style={{ flex: 1 }}
        />
      </View>

      <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
        <Button testID="nav-push" label="Push page" size="sm" onPress={() => pushState.push(`page-${pushState.routes().length + 1}`)} />
        <Button testID="nav-pop" label="Pop page" size="sm" onPress={() => pushState.pop()} />
        <Text testID="nav-readout">Routes: {pushState.routes().join(",")}</Text>
      </View>
      <View testID="nav-frame" style={{ height: 180, width: "100%", overflow: "hidden", ...panel(), ...corners(R.card) }}>
        <NavStack state={pushState} testID="nav-stack">
          {(route) => (
            <NavPage testID={`nav-page-${route}`} header={<Text style={{ padding: 8 }}>Header: {route}</Text>}>
              <View style={{ flex: 1, padding: 10 }}>
                <Text testID={`nav-body-${route}`}>Route: {route}</Text>
              </View>
            </NavPage>
          )}
        </NavStack>
      </View>

      <View testID="titlebar-frame" style={{ width: "100%", overflow: "hidden", ...panel(), ...corners(R.card) }}>
        <TitleBar testID="titlebar" nativeGlass={false}>
          <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 10 }}>
            <Text testID="titlebar-child">TitleBar child</Text>
          </View>
        </TitleBar>
      </View>

      <Text testID="acc-readout">Acc: {accOpen().join(",") || "none"}</Text>
      <BaseAccordion
        value={accOpen()}
        onChange={({ value }) => accOpen.set(value)}
        testID="acc-base"
        style={{ gap: 4, padding: 6, ...panel() }}
      >
        <Each of={sections} key={(item) => item.value}>
          {(item) => (
            <AccordionItem value={item().value} disabled={item().disabled}>
              <AccordionHeader level={3}>
                <AccordionTrigger accessibilityLabel={item().title}>
                  <Text style={{ flex: 1, fontSize: 13, color: token("foreground") }}>{item().title}</Text>
                </AccordionTrigger>
              </AccordionHeader>
              <AccordionPanel reveal accessibilityLabel={item().title}>
                <View style={{ padding: 10 }}>{item().content}</View>
              </AccordionPanel>
            </AccordionItem>
          )}
        </Each>
      </BaseAccordion>

      <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
        <Menu
          testID="native-menu"
          open={menuOpen()}
          onOpenChange={({ open }) => menuOpen.set(open)}
          trigger={<Button testID="menu-trigger" label="Open native menu" size="sm" />}
          placement="bottom"
          align="start"
          offset={6}
        >
          <MenuItem onSelect={() => menuChoice.set("alpha")}>
            <Text style={{ fontSize: 13, color: token("popover-foreground") }}>Alpha</Text>
          </MenuItem>
          <MenuItem onSelect={() => menuChoice.set("beta")}>
            <Text style={{ fontSize: 13, color: token("popover-foreground") }}>Beta</Text>
          </MenuItem>
        </Menu>
        <Text testID="menu-readout">Menu choice: {menuChoice()}</Text>
      </View>
    </View>
  );
}

mount(Harness);
