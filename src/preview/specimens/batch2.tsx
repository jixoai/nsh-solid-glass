// Batch 2 layout/navigation specimens: the native split view, dock area,
// navigation stack, standalone title bar, composed accordion parts and the
// glass Menu. All mounted live through the public kit wrappers.

import { signal, Text, token, View, type JSX } from "nsh";
import { Accordion as BaseAccordion } from "nsh/base";
import { t } from "nsh/i18n";
import { Button } from "../../sg/kit/base";
import { DockArea, NavPage, NavStack, SplitView, TitleBar, createNavStack, type DockAreaLayout } from "../../sg/kit/layout";
import { AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from "../../sg/kit/navigation";
import { Icon } from "../../sg/Icon";
import { Menu, MenuItem, MenuSectionHeading } from "../../sg/kit/overlays";
import { corners, panel, R, toneInk } from "../../sg/materials";
import { LiveNote, Trigger, type PreviewRenderer, type PreviewRendererProps } from "./shared";

function cellStyle(tone: "base" | "alt" = "base") {
  return {
    flex: 1,
    minHeight: 0,
    padding: 12,
    gap: 4,
    backgroundColor: tone === "alt" ? token("hover-faint") : token("background"),
  };
}

function Label(props: { children: string; muted?: boolean }) {
  return (
    <Text style={{ fontSize: props.muted ? 11.5 : 12.5, fontWeight: props.muted ? "400" : "600", color: props.muted ? token("muted-foreground") : token("foreground") }}>
      {props.children}
    </Text>
  );
}

function SplitViewSpecimen(props: PreviewRendererProps): JSX.Element {
  const three = props.variantId === "three";
  const visibility = signal<"all" | "doubleColumn" | "detailOnly">(three ? "all" : "doubleColumn");
  const sidebarState = createNavStack(["row-1"]);
  const contentState = createNavStack(["content"]);
  const detailState = createNavStack(["detail-1"]);
  const label = () => (visibility() === "all" ? "all" : visibility() === "doubleColumn" ? "doubleColumn" : "detailOnly");
  const navCol = (state: ReturnType<typeof createNavStack<string>>, title: string, body: string) => (
    <NavStack state={state} style={{ flex: 1, minWidth: 0 }}>
      {(route) => (
        <NavPage header={<Text style={{ fontSize: 12, fontWeight: "600", color: token("foreground"), padding: 10 }}>{title}</Text>}>
          <View style={{ padding: 12, gap: 4 }}>
            <Label>{route}</Label>
            <Label muted>{body}</Label>
          </View>
        </NavPage>
      )}
    </NavStack>
  );
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <Button
          label={t("catalog.spec.splitView.note", { value: label() })}
          size="sm"
          variant="secondary"
          onPress={() => visibility.set(visibility() === "all" ? "detailOnly" : visibility() === "detailOnly" ? "doubleColumn" : "all")}
        />
      </View>
      <View testID="preview-splitview" style={{ height: 220, width: "100%", overflow: "hidden" }}>
        <SplitView
          columnVisibility={visibility()}
          onColumnVisibilityChange={({ columnVisibility }) => {
            if (columnVisibility !== "automatic") visibility.set(columnVisibility);
          }}
          sidebarWidth={{ min: 140, ideal: 180, max: 260 }}
          contentWidth={three ? { min: 160, ideal: 220, max: 300 } : undefined}
          sidebar={navCol(sidebarState, t("catalog.spec.splitView.sidebar"), t("catalog.spec.splitView.row"))}
          content={three ? navCol(contentState, t("catalog.spec.splitView.content"), t("catalog.spec.splitView.row")) : undefined}
          detail={navCol(detailState, t("catalog.spec.splitView.detail"), t("catalog.spec.splitView.row"))}
          style={{ flex: 1 }}
        />
      </View>
      <LiveNote text={t("catalog.spec.splitView.note", { value: label() })} />
    </View>
  );
}

function dockLayout(): DockAreaLayout {
  return {
    center: {
      type: "split",
      axis: "horizontal",
      children: [
        { type: "tabs", panels: ["editor", "preview"], activeIndex: 0 },
      ],
      sizes: [null],
    },
    left: { layout: { type: "tabs", panels: ["files"] }, size: 160 },
    bottom: { layout: { type: "tabs", panels: ["terminal"] }, size: 90 },
  };
}

function DockAreaSpecimen(): JSX.Element {
  const layout = signal<DockAreaLayout>(dockLayout());
  const bodyFor = (id: string): string => {
    if (id === "files") return t("catalog.spec.dockArea.bodyFiles");
    if (id === "preview") return t("catalog.spec.dockArea.bodyPreview");
    if (id === "terminal") return t("catalog.spec.dockArea.bodyTerminal");
    return t("catalog.spec.dockArea.bodyEditor");
  };
  const titleFor = (id: string): string => {
    if (id === "files") return t("catalog.spec.dockArea.tabFiles");
    if (id === "preview") return t("catalog.spec.dockArea.tabPreview");
    if (id === "terminal") return t("catalog.spec.dockArea.tabTerminal");
    return t("catalog.spec.dockArea.tabEditor");
  };
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <View testID="preview-dockarea" style={{ height: 320, width: "100%", overflow: "hidden" }}>
        <DockArea
          layout={layout()}
          onLayoutChange={({ layout: next }) => layout.set(next)}
          panels={[
            { id: "files" },
            { id: "editor" },
            { id: "preview" },
            { id: "terminal" },
          ]}
          handleAccessibilityLabel={t("catalog.spec.dockArea.handle")}
          renderTab={(tab) => (
            <Text style={{ fontSize: 12, color: token("foreground") }}>{titleFor(tab.panel)}</Text>
          )}
          renderPanel={(panel) => (
            <View style={cellStyle()}>
              <Label>{titleFor(panel.id)}</Label>
              <Label muted>{bodyFor(panel.id)}</Label>
            </View>
          )}
          style={{ flex: 1 }}
        />
      </View>
      <LiveNote text={t("catalog.spec.dockArea.note", { value: "4" })} />
    </View>
  );
}

function NavStackSpecimen(): JSX.Element {
  const state = createNavStack(["library", "details"]);
  // Official NavPage back contract: `popOnBack` is a reactive boolean prop
  // decided natively (false keeps the page on every native back and reports
  // `onBackPress`), `onBackPress` hears every native back press whether or not
  // it popped, and `onDismiss` fires once the route is removed. Popping from
  // code (`state.pop()`) still pops and does not report either callback.
  const guarded = signal(false);
  const presses = signal(0);
  const blocked = signal(0);
  const dismisses = signal(0);
  const routes = () => state.routes().join(" › ");
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <Button
          label={t("catalog.spec.navStack.next")}
          size="sm"
          variant="secondary"
          testID="preview-navstack-push"
          onPress={() => state.push(`page-${state.routes().length + 1}`)}
        />
        <Button
          label={t("catalog.spec.navStack.guard")}
          size="sm"
          variant="outline"
          selected={guarded()}
          testID="preview-navstack-guard"
          onPress={() => guarded.set(!guarded())}
        />
        <Button
          label={t("catalog.spec.navStack.discard")}
          size="sm"
          variant="outline"
          disabled={!guarded()}
          testID="preview-navstack-discard"
          onPress={() => state.pop()}
        />
      </View>
      <View testID="preview-navstack" style={{ height: 200, width: "100%", overflow: "hidden", ...panel(), ...corners(R.card) }}>
        <NavStack state={state}>
          {(route) => (
            <NavPage
              popOnBack={!guarded()}
              onBackPress={() => {
                presses.update((n) => n + 1);
                if (guarded()) blocked.update((n) => n + 1);
              }}
              onDismiss={() => dismisses.update((n) => n + 1)}
              header={
                <View style={{ height: 40, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: token("border") }}>
                  {/* Desktop/web draw the app header: the back control calls state.pop() while a page stands below. iOS/Android draw the system header's own back button. */}
                  <If when={state.routes().length > 1}>
                    <Button
                      icon="chevron-left"
                      accessibilityLabel={t("catalog.spec.navStack.back")}
                      size="sm"
                      variant="ghost"
                      testID="preview-navstack-back"
                      onPress={() => state.pop()}
                    />
                  </If>
                  <Text style={{ fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>
                    {route === "library" ? t("catalog.spec.navStack.root") : t("catalog.spec.navStack.detail")}
                  </Text>
                </View>
              }
            >
              <View style={{ flex: 1, padding: 12, gap: 4 }}>
                <Label>{route}</Label>
                <Label muted>{route === "library" ? t("catalog.spec.navStack.rootBody") : t("catalog.spec.navStack.detailBody")}</Label>
              </View>
            </NavPage>
          )}
        </NavStack>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <LiveNote text={t("catalog.spec.navStack.note", { value: routes() })} />
        <LiveNote tone={guarded() ? "bad" : "ok"} text={guarded() ? t("catalog.spec.navStack.guardOn") : t("catalog.spec.navStack.guardOff")} />
        <LiveNote text={t("catalog.spec.navStack.presses", { count: presses() })} />
        <LiveNote tone={blocked() > 0 ? "bad" : "muted"} text={t("catalog.spec.navStack.blocked", { count: blocked() })} />
        <LiveNote text={t("catalog.spec.navStack.dismisses", { count: dismisses() })} />
      </View>
    </View>
  );
}

function TitleBarSpecimen(): JSX.Element {
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <View testID="preview-titlebar-frame" style={{ width: "100%", overflow: "hidden", ...panel(), ...corners(R.card) }}>
        <TitleBar testID="preview-titlebar">
          <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12 }}>
            <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>{t("catalog.spec.titleBar.title")}</Text>
            <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{t("catalog.spec.titleBar.subtitle")}</Text>
          </View>
        </TitleBar>
      </View>
      <LiveNote text={t("catalog.spec.titleBar.note")} />
    </View>
  );
}

function AccordionPartsSpecimen(props: PreviewRendererProps): JSX.Element {
  const open = signal<string[]>(["appearance"]);
  const disabled = props.state === "disabled";
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <BaseAccordion
        multiple
        value={open()}
        onChange={({ value }) => open.set(value)}
        style={{ gap: 6, padding: 6, ...panel() }}
      >
        <AccordionItem value="appearance" disabled={disabled}>
          <AccordionHeader level={3}>
            <AccordionTrigger accessibilityLabel={t("catalog.spec.accordionParts.sectionTitle")}>
              <View style={{ flex: 1, gap: 1 }}>
                <Label>{t("catalog.spec.accordionParts.sectionTitle")}</Label>
                <Label muted>{t("catalog.spec.accordionParts.sectionDetail")}</Label>
              </View>
              <Icon name={open().includes("appearance") ? "minus" : "plus"} size={13} tint={token("muted-foreground")} />
            </AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel reveal accessibilityLabel={t("catalog.spec.accordionParts.sectionTitle")}>
            <View style={{ paddingStart: 12, paddingEnd: 12, paddingBottom: 12, gap: 4 }}>
              <Label muted>{t("catalog.spec.accordionParts.body")}</Label>
            </View>
          </AccordionPanel>
        </AccordionItem>
        <AccordionItem value="notifications" disabled={disabled}>
          <AccordionHeader level={3}>
            <AccordionTrigger accessibilityLabel={t("catalog.spec.accordionParts.secondTitle")}>
              <View style={{ flex: 1, gap: 1 }}>
                <Label>{t("catalog.spec.accordionParts.secondTitle")}</Label>
                <Label muted>{t("catalog.spec.accordionParts.secondDetail")}</Label>
              </View>
              <Icon name={open().includes("notifications") ? "minus" : "plus"} size={13} tint={token("muted-foreground")} />
            </AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel reveal accessibilityLabel={t("catalog.spec.accordionParts.secondTitle")}>
            <View style={{ paddingStart: 12, paddingEnd: 12, paddingBottom: 12, gap: 4 }}>
              <Label muted>{t("catalog.spec.accordionParts.secondBody")}</Label>
            </View>
          </AccordionPanel>
        </AccordionItem>
        <AccordionItem value="legacy" disabled>
          <AccordionHeader level={3}>
            <AccordionTrigger accessibilityLabel={t("catalog.spec.accordionParts.disabledTitle")}>
              <View style={{ flex: 1, gap: 1 }}>
                <Label>{t("catalog.spec.accordionParts.disabledTitle")}</Label>
                <Label muted>{t("catalog.spec.accordionParts.disabledDetail")}</Label>
              </View>
            </AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel reveal accessibilityLabel={t("catalog.spec.accordionParts.disabledTitle")}>
            <View style={{ paddingStart: 12, paddingEnd: 12, paddingBottom: 12, gap: 4 }}>
              <Label muted>{t("catalog.spec.accordionParts.disabledBody")}</Label>
            </View>
          </AccordionPanel>
        </AccordionItem>
      </BaseAccordion>
      <LiveNote text={t("catalog.spec.accordionParts.note", { value: open().join(", ") || t("catalog.spec.common.empty") })} />
    </View>
  );
}

function MenuSpecimen(): JSX.Element {
  const last = signal("");
  const open = signal(false);
  return (
    <View style={{ gap: 10, alignItems: "flex-start" }}>
      <Menu
        open={open()}
        onOpenChange={({ open: next }) => open.set(next)}
        trigger={<Trigger label={t("catalog.spec.menu.trigger")} icon="ellipsis" testID="preview-menu-native-trigger" />}
        placement="bottom"
        align="start"
        offset={8}
      >
        <MenuSectionHeading label={t("catalog.spec.menuSection.heading")} />
        <MenuItem onSelect={() => last.set(t("catalog.spec.menu.rename"))}>
          <Text style={{ fontSize: 13, color: token("popover-foreground") }}>{t("catalog.spec.menu.rename")}</Text>
        </MenuItem>
        <MenuItem onSelect={() => last.set(t("catalog.spec.menu.duplicate"))}>
          <Text style={{ fontSize: 13, color: token("popover-foreground") }}>{t("catalog.spec.menu.duplicate")}</Text>
        </MenuItem>
        <MenuItem destructive onSelect={() => last.set(t("catalog.spec.menu.delete"))}>
          <Text style={{ fontSize: 13, color: toneInk("destructive") }}>{t("catalog.spec.menu.delete")}</Text>
        </MenuItem>
      </Menu>
      <LiveNote text={t("catalog.spec.menu.note", { value: last() || t("catalog.spec.common.empty") })} />
    </View>
  );
}

export const batch2Renderers: Readonly<Record<string, PreviewRenderer>> = {
  SplitView: SplitViewSpecimen,
  DockArea: DockAreaSpecimen,
  NavStack: NavStackSpecimen,
  TitleBar: TitleBarSpecimen,
  AccordionParts: AccordionPartsSpecimen,
  Menu: MenuSpecimen,
};
