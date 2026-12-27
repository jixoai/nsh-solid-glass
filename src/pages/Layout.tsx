import { effect, horizontalSizeClass, platform, safeAreaInsets, Scroll, signal, Text, token, View, windowSize } from "nsh";
import { t, type TranslationKey } from "nsh/i18n";
import { DockArea, type DockAreaLayout, type DockAreaRef, ResizablePanel, ResizablePanelGroup } from "nsh/base";
import { titleBar } from "nsh/desktop";
import { Icon, type IconName } from "../sg/Icon";
import { Btn, Chip, Demo, Divider, Dot, Pane, Section } from "../sg/ui";
import { barSurface, control, corners, field, panel, pane, R, selected, toneInk } from "../sg/materials";
import { concentric, MOTION, motion } from "../sg/motion";
import { containerQuery } from "../sg/container";
import { buildRows, nativeMode, ProgressiveBlur, rampBaseStyle } from "../sg/progressive-blur";
import {
  APP_BAR_HEIGHT,
  RAIL_COMPACT_BREAKPOINT,
  RAIL_DRAWER_BREAKPOINT,
  insetsLabel,
  railModeFor,
  titleBarRoom,
} from "../sg/window";
import { platformFacts, documentedPlatforms, measuredPlatforms } from "./platform-facts";
import { shellCollapsed } from "../shell/state";

/** Monospace, for the editor and the readouts. */
const mono = "monospace";

/** Below this window width the Layout page stacks its three-pane demos: the
 * shell's minimum window (760 pt) must already read as narrow, so the
 * threshold sits above it and below the shell's 960 pt compact-rail step. */
const LAYOUT_NARROW_BREAKPOINT = 840;

/** A hairline frame for a surface inside a demo card. */
const inset = () => ({
  backgroundColor: token("field"),
  boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${token("border")}`,
});

// ---------------------------------------------------------------------------
// A live readout tile: a label and the value the host reports.

function Readout(props: { label: string; value: string; testID?: string }) {
  return (
    <View testID={props.testID} style={{ ...field(), paddingHorizontal: 12, paddingVertical: 9, gap: 2, minWidth: 158, flexGrow: 1 }}>
      <Text style={{ fontSize: 9.5, fontWeight: "600", letterSpacing: 0.6, color: token("muted-foreground") }}>{props.label.toUpperCase()}</Text>
      <Text style={{ fontSize: 12.5, fontWeight: "600", color: token("foreground"), fontFamily: mono, numberOfLines: 1 }}>
        {props.value}
      </Text>
    </View>
  );
}

/** One of the shell's width regimes; the active one wears the selected glass. */
function Breakpoint(props: { label: string; detail: string; on: boolean }) {
  return (
    <View style={{ ...(props.on ? selected() : field()), paddingHorizontal: 10, paddingVertical: 6, gap: 1, ...corners(R.control) }}>
      <Text style={{ fontSize: 11, fontWeight: "600", color: token("foreground") }}>{props.label}</Text>
      <Text style={{ fontSize: 9.5, color: token("muted-foreground") }}>{props.detail}</Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// The editor's data: a small tree, two sources and a property sheet.

type FileRow = { name: string; depth: number; kind: "folder" | "file" };

const FILES: FileRow[] = [
  { name: "src", depth: 0, kind: "folder" },
  { name: "assets", depth: 1, kind: "folder" },
  { name: "glass-specimen.svg", depth: 2, kind: "file" },
  { name: "sg", depth: 1, kind: "folder" },
  { name: "materials.ts", depth: 2, kind: "file" },
  { name: "ui.tsx", depth: 2, kind: "file" },
  { name: "pages", depth: 1, kind: "folder" },
  { name: "Layout.tsx", depth: 2, kind: "file" },
  { name: "Media.tsx", depth: 2, kind: "file" },
  { name: "theme", depth: 0, kind: "folder" },
  { name: "solid-glass.json", depth: 1, kind: "file" },
  { name: "nsh.json", depth: 0, kind: "file" },
];

const SOURCES: Record<string, string[]> = {
  "Layout.tsx": [
    "export function LayoutPage() {",
    "  const left = signal(238);",
    "  const inspector = signal(252);",
    "",
    "  return (",
    "    <ResizablePanelGroup axis=\"horizontal\">",
    "      <ResizablePanel size={left()} minSize={180}>",
    "        <FileTree />",
    "      </ResizablePanel>",
    "      <ResizablePanel minSize={280}>",
    "        <Editor />",
    "      </ResizablePanel>",
    "    </ResizablePanelGroup>",
    "  );",
    "}",
  ],
  "Media.tsx": [
    "export function MediaPage() {",
    "  const depth = signal(1);",
    "  const pointer = signal([0, 0]);",
    "",
    "  return (",
    "    <Canvas",
    "      style={{ height: 300 }}",
    "      draw={(cx, { width, height }) => {",
    "        drawEdgeRecipe(cx, width, height, depth());",
    "      }}",
    "    />",
    "  );",
    "}",
  ],
};

/** Property labels are translated; the values are the theme's technical names. */
const INSPECTOR_ROWS: [TranslationKey, string][] = [
  ["layout.resizable.inspectorRows.material", "card"],
  ["layout.resizable.inspectorRows.radius", "14 pt"],
  ["layout.resizable.inspectorRows.curve", "continuous"],
  ["layout.resizable.inspectorRows.backdrop", "blur 26 · saturate 180%"],
  ["layout.resizable.inspectorRows.shadow", "rim · hairline · edge · contact · shade"],
  ["layout.resizable.inspectorRows.sizeRange", "180 – 340 pt"],
  ["layout.resizable.inspectorRows.panel", "Editor"],
];

/** The explorer tree; its selection is local, as a real file pane's would be. */
function FileTree() {
  const active = signal("Layout.tsx");
  return (
    <View style={{ flex: 1, padding: 10, gap: 2 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 6, paddingVertical: 6 }}>
        <Icon name="folder-input" size={13} tint={token("muted-foreground")} />
        <Text style={{ flex: 1, fontSize: 11, fontWeight: "600", letterSpacing: 0.6, color: token("muted-foreground") }}>{t("layout.resizable.explorer").toUpperCase()}</Text>
        <Icon name="ellipsis" size={13} tint={token("muted-foreground")} />
      </View>
      <Scroll style={{ flex: 1 }}>
        <View style={{ gap: 2 }}>
          <Each of={FILES}>
            {(row) => {
              const on = () => active() === row().name;
              return (
                <View
                  role="button"
                  accessibilityLabel={row().name}
                  onPress={() => active.set(row().name)}
                  hoverStyle={{ backgroundColor: token("hover-faint") }}
                  activeStyle={{ opacity: 0.7 }}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 7,
                    height: 26,
                    paddingLeft: 8 + row().depth * 13,
                    paddingRight: 8,
                    ...corners(7),
                    ...(on() ? selected() : {}),
                    ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
                  }}
                >
                  <Icon name={row().kind === "folder" ? "folder-input" : "file-text"} size={12.5} tint={on() ? token("foreground") : token("muted-foreground")} />
                  <Text style={{ fontSize: 12.5, color: on() ? token("foreground") : token("muted-foreground"), fontWeight: on() ? "500" : "400" }}>{row().name}</Text>
                  <If when={on()}>
                    <View style={{ marginLeft: "auto", width: 5, height: 5, ...corners(999), backgroundColor: toneInk("brand") }} />
                  </If>
                </View>
              );
            }}
          </Each>
        </View>
      </Scroll>
      <Divider style={{ marginTop: 8 }} />
      <View style={{ paddingHorizontal: 6, paddingTop: 8, gap: 3 }}>
        <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{t("layout.resizable.fileCount")}</Text>
        <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{t("layout.resizable.sourcePath")}</Text>
      </View>
    </View>
  );
}

/** The editor: two tabs, a gutter and a glass surface behind the code. */
function Editor() {
  const q = containerQuery();
  const file = signal("Layout.tsx");
  const lines = () => SOURCES[file()] ?? [];
  return (
    <View style={{ flex: 1, padding: 10, gap: 8 }} onLayout={q.onLayout}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
        <Each of={["Layout.tsx", "Media.tsx"]}>
          {(name) => {
            const on = () => file() === name();
            return (
              <View
                role="button"
                accessibilityLabel={name()}
                onPress={() => file.set(name())}
                hoverStyle={{ backgroundColor: token("hover-faint") }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  ...corners(8),
                  ...(on() ? selected() : {}),
                  ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
                }}
              >
                <Icon name="square-code" size={12} tint={on() ? toneInk("brand") : token("muted-foreground")} />
                <Text style={{ fontSize: 11.5, color: on() ? token("foreground") : token("muted-foreground"), fontWeight: on() ? "600" : "400" }}>{name()}</Text>
              </View>
            );
          }}
        </Each>
        <View style={{ flex: 1 }} />
        <Chip label={file()} tone="outline" />
      </View>
      <View style={{ flex: 1, ...corners(R.control), overflow: "hidden", backgroundColor: token("background"), boxShadow: `inset 0 0 0 1px ${token("border")}` }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: token("border") }}>
          <View style={{ flexDirection: "row", gap: 5 }}>
            <View style={{ width: 8, height: 8, ...corners(999), backgroundColor: token("status-interrupted") }} />
            <View style={{ width: 8, height: 8, ...corners(999), backgroundColor: token("status-done") }} />
            <View style={{ width: 8, height: 8, ...corners(999), backgroundColor: token("success") }} />
          </View>
          <Text style={{ flex: 1, fontSize: 10.5, color: token("muted-foreground"), fontFamily: mono }}>src/pages/{file()}</Text>
          <Text style={{ fontSize: 10.5, color: token("muted-foreground"), fontFamily: mono }}>TSX</Text>
        </View>
        <Scroll style={{ flex: 1 }}>
          <View style={{ paddingVertical: 10, paddingHorizontal: 12, gap: 3 }}>
            <Each of={lines()}>
              {(line, i) => (
                <View style={{ flexDirection: "row", gap: 12 }}>
                  <Text style={{ width: 22, textAlign: "right", fontSize: 11, lineHeight: 18, color: token("muted-foreground"), fontFamily: mono, opacity: 0.6 }}>{String(i() + 1)}</Text>
                  <Text style={{ width: "82%", minWidth: 0, fontSize: 11.5, lineHeight: 18, color: i() === 4 ? toneInk("brand") : token("foreground"), fontFamily: mono, opacity: i() === 4 ? 1 : 0.86 }}>{line()}</Text>
                </View>
              )}
            </Each>
          </View>
        </Scroll>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 2 }}>
        <Icon name="circle-check" size={11} tint={token("success")} />
        <Text style={{ flex: 1, fontSize: 10.5, color: token("muted-foreground"), fontFamily: mono }}>{t("layout.resizable.editorStatus")}</Text>
        <Text style={{ fontSize: 10.5, color: token("muted-foreground"), fontFamily: mono }}>Ln 5, Col 1</Text>
      </View>
    </View>
  );
}

/** The inspector: property rows and the three thicknesses. */
function Inspector() {
  return (
    <View style={{ flex: 1, padding: 12, gap: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
        <Icon name="sliders-horizontal" size={13} tint={token("muted-foreground")} />
        <Text style={{ flex: 1, fontSize: 11, fontWeight: "600", letterSpacing: 0.6, color: token("muted-foreground") }}>{t("layout.resizable.inspector").toUpperCase()}</Text>
        <Chip label="panel" tone="outline" />
      </View>
      <View style={{ gap: 0 }}>
        <Each of={INSPECTOR_ROWS}>
          {(row, i) => (
            <View style={{ gap: 2, paddingVertical: 6, borderTopWidth: i() === 0 ? 0 : 1, borderTopColor: token("border") }}>
              <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{t(row()[0])}</Text>
              <Text style={{ fontSize: 11.5, color: token("foreground"), fontFamily: i() === 4 ? undefined : mono }}>{row()[1]}</Text>
            </View>
          )}
        </Each>
      </View>
      <Divider />
      <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{t("layout.resizable.depth")}</Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1, gap: 5 }}>
          <View style={{ height: 34, ...panel(), ...corners(9) }} />
          <Text style={{ fontSize: 9.5, textAlign: "center", color: token("muted-foreground") }}>panel</Text>
        </View>
        <View style={{ flex: 1, gap: 5 }}>
          <View style={{ height: 34, ...pane(), ...corners(9) }} />
          <Text style={{ fontSize: 9.5, textAlign: "center", color: token("muted-foreground") }}>card</Text>
        </View>
        <View style={{ flex: 1, gap: 5 }}>
          <View style={{ height: 34, backgroundColor: token("popover"), ...corners(9), boxShadow: `inset 0 1px 0 ${token("glass-rim")}, 0 0 0 1px ${token("popover-edge")}, 0 8px 18px -8px ${token("glass-shade")}` }} />
          <Text style={{ fontSize: 9.5, textAlign: "center", color: token("muted-foreground") }}>popover</Text>
        </View>
      </View>
      <Divider />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Icon name="grip-vertical" size={13} tint={token("muted-foreground")} />
        <Text style={{ flex: 1, fontSize: 10.5, color: token("muted-foreground") }}>{t("layout.resizable.drag")}</Text>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// The dock workspace: a center split, files on the left, a terminal below.

const TITLES: Record<string, TranslationKey> = {
  files: "layout.dock.panels.files",
  editor: "layout.dock.panels.editor",
  readme: "layout.dock.panels.readme",
  preview: "layout.dock.panels.preview",
  terminal: "layout.dock.panels.terminal",
};

const DOCK_ICONS: Record<string, IconName> = {
  files: "folder-input",
  editor: "square-code",
  readme: "file-text",
  preview: "image",
  terminal: "code",
};

const titleOf = (key: string) => {
  const title = TITLES[key];
  return title ? t(title) : key;
};

const readme = () => [
  t("layout.dock.readme.title"),
  "",
  t("layout.dock.readme.p1"),
  t("layout.dock.readme.p2"),
  t("layout.dock.readme.p3"),
  "",
  t("layout.dock.readme.b1"),
  t("layout.dock.readme.b2"),
  t("layout.dock.readme.b3"),
];

const TERMINAL: { tone: "muted" | "ok" | "brand"; text: string }[] = [
  { tone: "muted", text: "$ nsh build" },
  { tone: "muted", text: "  compiling App.tsx · 12 modules" },
  { tone: "ok", text: "  ✓ built App.tsx into .nsh/out" },
  { tone: "muted", text: "  104.6 KB js · 311.6 KB bytecode · 37 ms" },
  { tone: "brand", text: "$ nsh run --target macos" },
];

function initialDock(): DockAreaLayout {
  return {
    center: {
      type: "split",
      axis: "horizontal",
      children: [
        { type: "tabs", panels: ["editor", "readme"], activeIndex: 0 },
        { type: "tabs", panels: ["preview"] },
      ],
      sizes: [null, 300],
    },
    left: { layout: { type: "tabs", panels: ["files"] }, size: 208 },
    bottom: { layout: { type: "tabs", panels: ["terminal"] }, size: 142 },
  };
}

/** The narrow dock: one tab group and the terminal, no side dock. */
function narrowDock(): DockAreaLayout {
  return {
    center: { type: "tabs", panels: ["editor", "readme", "preview"], activeIndex: 0 },
    bottom: { layout: { type: "tabs", panels: ["terminal"] }, size: 110 },
  };
}

/** The dock's files panel: the same tree, a little denser. */
function DockFiles() {
  const active = signal("Media.tsx");
  return (
    <View style={{ flex: 1, padding: 8, gap: 1 }}>
      <Each of={FILES}>
        {(row) => {
          const on = () => active() === row().name;
          return (
            <View
              role="button"
              accessibilityLabel={row().name}
              onPress={() => active.set(row().name)}
              hoverStyle={{ backgroundColor: token("hover-faint") }}
              style={{ flexDirection: "row", alignItems: "center", gap: 6, height: 23, paddingLeft: 6 + row().depth * 11, paddingRight: 6, ...corners(6), ...(on() ? selected() : {}), ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow") }}
            >
              <Icon name={row().kind === "folder" ? "folder-input" : "file-text"} size={11.5} tint={on() ? token("foreground") : token("muted-foreground")} />
              <Text style={{ fontSize: 11.5, color: on() ? token("foreground") : token("muted-foreground") }}>{row().name}</Text>
            </View>
          );
        }}
      </Each>
    </View>
  );
}

/** The dock's editor panel: a gutter and the file's lines. */
function DockEditor() {
  return (
    <Scroll style={{ flex: 1 }}>
      <View style={{ padding: 12, gap: 3 }}>
        <Each of={SOURCES["Layout.tsx"]}>
          {(line, i) => (
            <View style={{ flexDirection: "row", gap: 12 }}>
              <Text style={{ width: 20, textAlign: "right", fontSize: 10.5, lineHeight: 17, color: token("muted-foreground"), fontFamily: mono, opacity: 0.55 }}>{String(i() + 1)}</Text>
              <Text style={{ width: "82%", fontSize: 11, lineHeight: 17, color: token("foreground"), fontFamily: mono, opacity: 0.85 }}>{line()}</Text>
            </View>
          )}
        </Each>
      </View>
    </Scroll>
  );
}

/** The dock's preview: a quiet plate of glass. */
function DockPreview() {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 16 }}>
      <View style={{ width: 132, height: 76, ...pane(), ...corners(12), alignItems: "center", justifyContent: "center" }}>
        <Icon name="sparkles" size={22} tint={toneInk("brand")} />
      </View>
      <View style={{ alignItems: "center", gap: 3 }}>
        <Text style={{ fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>{t("layout.dock.previewTitle")}</Text>
        <Text style={{ fontSize: 11, color: token("muted-foreground"), textAlign: "center" }}>{t("layout.dock.previewDetail")}</Text>
      </View>
      <Chip label="renderPanel" tone="outline" />
    </View>
  );
}

function DockTerminal() {
  return (
    <Scroll style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 12, paddingVertical: 8, gap: 2 }}>
        <Each of={TERMINAL}>
          {(line) => (
            <Text style={{ fontSize: 10.5, lineHeight: 16, fontFamily: mono, color: line().tone === "ok" ? token("success") : line().tone === "brand" ? toneInk("brand") : token("muted-foreground") }}>{line().text}</Text>
          )}
        </Each>
      </View>
    </Scroll>
  );
}

/** A dock tab: an icon, its title, a brand dot while it is shown, and a
 * close button on the shown tab. */
function DockTabView(props: { tab: { panel: string; active: boolean; closable: boolean }; onClose: () => void }) {
  const active = props.tab.active;
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 5,
        ...corners(8),
        ...(active ? selected() : {}),
        ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
      }}
    >
      <Icon name={DOCK_ICONS[props.tab.panel] ?? "file-text"} size={12} tint={active ? token("foreground") : token("muted-foreground")} />
      <Text style={{ fontSize: 11.5, fontWeight: active ? "600" : "400", color: active ? token("foreground") : token("muted-foreground") }}>{titleOf(props.tab.panel)}</Text>
      <If when={active}>
        <View style={{ width: 4, height: 4, ...corners(999), backgroundColor: toneInk("brand") }} />
      </If>
      <If when={active && props.tab.closable}>
        <View
          role="button"
          accessibilityLabel={t("layout.dock.close", { title: titleOf(props.tab.panel) })}
          onPress={props.onClose}
          hoverStyle={{ backgroundColor: token("hover") }}
          style={{ width: 16, height: 16, ...corners(concentric(8, 3)), alignItems: "center", justifyContent: "center", marginLeft: 1, ...motion(MOTION.base, MOTION.ease, "backgroundColor") }}
        >
          <Icon name="x" size={10} tint={token("muted-foreground")} />
        </View>
      </If>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Scroll containment data: a build log under a glass header, tokens under a
// glass dock.

const LOG: [string, string, "ok" | "warn" | "bad" | "busy"][] = [
  ["catalog.index", "08:41:02", "ok"],
  ["installer.verify", "08:41:04", "ok"],
  ["web-bridge.build", "08:41:09", "busy"],
  ["codec-pack.fetch", "08:41:12", "busy"],
  ["catalog.publish", "08:41:16", "ok"],
  ["codec-pack.decode", "08:41:19", "warn"],
  ["installer.sign", "08:41:23", "busy"],
  ["core-runtime.mount", "08:41:27", "ok"],
  ["web-bridge.reload", "08:41:31", "warn"],
  ["codec-pack.retry", "08:41:35", "bad"],
  ["catalog.reindex", "08:41:38", "ok"],
  ["installer.cleanup", "08:41:42", "ok"],
  ["core-runtime.health", "08:41:46", "ok"],
  ["web-bridge.ping", "08:41:49", "busy"],
];

const TOKENS: [string, TranslationKey][] = [
  ["panel", "layout.glass.tokenRows.panel"],
  ["card", "layout.glass.tokenRows.card"],
  ["popover", "layout.glass.tokenRows.popover"],
  ["control", "layout.glass.tokenRows.control"],
  ["field", "layout.glass.tokenRows.field"],
  ["well", "layout.glass.tokenRows.well"],
  ["knob", "layout.glass.tokenRows.knob"],
  ["selected", "layout.glass.tokenRows.selected"],
  ["hover", "layout.glass.tokenRows.hover"],
  ["primary", "layout.glass.tokenRows.primary"],
  ["badge", "layout.glass.tokenRows.badge"],
  ["bar", "layout.glass.tokenRows.bar"],
];

// ---------------------------------------------------------------------------
// The page.

export function LayoutPage() {
  const q = containerQuery();
  const stacked = () => q.narrow(620);
  const sidebar = signal(238);
  const inspector = signal(252);
  const inspectorShown = signal(true);
  const locked = signal(false);
  const last = signal("—");

  const layout = signal<DockAreaLayout>(initialDock());
  const dockLocked = signal(false);
  const leftOpen = signal(true);
  const bottomOpen = signal(true);
  let area!: DockAreaRef;

  const offset = signal(0);
  const insets = safeAreaInsets();

  const width = () => windowSize().width;
  const height = () => windowSize().height;
  const narrow = () => width() < LAYOUT_NARROW_BREAKPOINT;
  // The readout follows the demo shell's live pinned state, not a constant:
  // collapsing the rail (pinned off) reports compact at a wide width.
  const rail = () => railModeFor(width(), horizontalSizeClass(), !shellCollapsed());
  const room = () => titleBarRoom(platform.desktop, titleBar(), insets().top);
  const barLine = () => {
    // titleBar() is all zeros off the desktops and on the web, where the app
    // bar is the app's own height; do not call that native chrome.
    const native = platform.desktop && platform.idiom !== "terminal" && titleBar().height > 0;
    if (native) {
      return t("layout.windowFit.readoutNative", {
        height: Math.round(room().height),
        left: Math.round(room().left),
        right: Math.round(room().right),
      });
    }
    return t("layout.windowFit.readoutApp", {
      bar: APP_BAR_HEIGHT,
      safe: Math.round(insets().top),
      total: Math.round(room().height),
    });
  };

  // Crossing into the narrow layout swaps the dock to its single-column
  // arrangement; crossing back restores the three-pane demo.
  effect(() => {
    layout.set(narrow() ? narrowDock() : initialDock());
    leftOpen.set(!narrow());
  });

  const reset = () => {
    sidebar.set(238);
    inspector.set(252);
    inspectorShown.set(true);
    last.set("reset");
  };

  const lastLabel = () => (last() === "—" ? t("layout.resizable.notResized") : last() === "reset" ? t("layout.resizable.lastReset") : last());

  return (
    <View style={{ gap: 26 }} onLayout={q.onLayout}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>{t("layout.title")}</Text>
        <Text style={{ fontSize: 13.5, color: token("muted-foreground") }}>{t("layout.intro")}</Text>
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", paddingTop: 2 }}>
          <Chip label={t("layout.chips.titleBar")} tone="outline" />
          <Chip label={t("layout.chips.resizable")} tone="outline" />
          <Chip label={t("layout.chips.dock")} tone="outline" />
          <Chip label={t("layout.chips.blur")} tone="outline" />
        </View>
      </View>

      <Section title={t("layout.windowFit.title")} detail={t("layout.windowFit.detail")}>
        <Pane style={{ padding: 16, gap: 12 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Readout label={t("layout.windowFit.readouts.window")} value={`${Math.round(width())} × ${Math.round(height())} pt`} />
            <Readout label={t("layout.windowFit.readouts.sizeClass")} value={horizontalSizeClass()} />
            <Readout label={t("layout.windowFit.readouts.safeArea")} value={insetsLabel(insets())} />
            <Readout testID="sg-readout-title-bar" label={t("layout.windowFit.readouts.titleBar")} value={barLine()} />
            <Readout testID="sg-readout-shell-rail" label={t("layout.windowFit.readouts.shellRail")} value={rail()} />
            <Readout label={t("layout.windowFit.readouts.platform")} value={`${platform.os} · ${platform.idiom}`} />
          </View>
          <Divider />
          <View style={{ flexDirection: stacked() ? "column" : "row", alignItems: stacked() ? "stretch" : "flex-start", gap: 10, flexWrap: "wrap" }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1, minWidth: stacked() ? 0 : 260 }}>
              <Icon name="panel-left" size={15} tint={token("muted-foreground")} />
              <Text style={{ flex: 1, fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>
                {t("layout.windowFit.note", { room: t("layout.windowFit.room", { left: Math.round(room().left), right: Math.round(room().right) }) })}
              </Text>
            </View>
            <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
              <Breakpoint label={t("layout.windowFit.breakpoints.drawer")} detail={`< ${RAIL_DRAWER_BREAKPOINT} pt`} on={rail() === "drawer"} />
              <Breakpoint label={t("layout.windowFit.breakpoints.icons")} detail={`< ${RAIL_COMPACT_BREAKPOINT} pt`} on={rail() === "compact"} />
              <Breakpoint label={t("layout.windowFit.breakpoints.full")} detail={`≥ ${RAIL_COMPACT_BREAKPOINT} pt`} on={rail() === "full"} />
            </View>
          </View>
        </Pane>
      </Section>

      <Section title={t("layout.resizable.title")} detail={t("layout.resizable.detail")}>
        <Demo
          title={t("layout.resizable.demoTitle")}
          detail={t("layout.resizable.demoDetail")}
          right={<View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}><Chip label={narrow() ? t("layout.resizable.vertical") : t("layout.resizable.horizontal")} tone="secondary" /><Chip label={lastLabel()} tone="secondary" /></View>}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 7, flex: 1, minWidth: 180 }}>
              <Icon name="panel-left" size={14} tint={token("muted-foreground")} />
              <Text style={{ fontSize: 12, color: token("muted-foreground") }}>
                {t("layout.resizable.fileStats", {
                  files: Math.round(sidebar()),
                  inspector: inspectorShown() && !narrow() ? `${Math.round(inspector())} pt` : t("layout.resizable.hidden"),
                })}
              </Text>
            </View>
            <Btn size="sm" kind="ghost" icon="lock" label={locked() ? t("layout.resizable.locked") : t("layout.resizable.lock")} selected={locked()} onPress={() => locked.set(!locked())} />
            <If when={!narrow()}>
              <Btn size="sm" kind="ghost" icon="maximize-2" label={inspectorShown() ? t("layout.resizable.hideInspector") : t("layout.resizable.showInspector")} onPress={() => inspectorShown.set(!inspectorShown())} />
            </If>
            <Btn size="sm" kind="ghost" icon="refresh-cw" label={t("layout.resizable.reset")} onPress={reset} />
          </View>
          <View style={{ height: 442, ...inset(), overflow: "hidden", ...corners(R.control) }}>
            <ResizablePanelGroup
              axis={narrow() ? "vertical" : "horizontal"}
              disabled={locked()}
              handleStyle={{ backgroundColor: token("border") }}
              handleThumbStyle={{ width: narrow() ? 44 : 4, height: narrow() ? 4 : 44, ...corners(999), backgroundColor: token("muted-foreground"), opacity: 0.28 }}
              handleAccessibilityLabel={t("layout.resizable.handle")}
              onResize={({ sizes }) => last.set(sizes.map((n) => Math.round(n)).join(" · "))}
            >
              <ResizablePanel size={narrow() ? undefined : sidebar()} minSize={narrow() ? 110 : 180} maxSize={narrow() ? undefined : 340} onResize={({ size }) => sidebar.set(size)}>
                <View style={{ flex: 1, padding: 8 }}>
                  <View style={{ flex: 1, ...panel(), ...corners(R.control), overflow: "hidden" }}>
                    <FileTree />
                  </View>
                </View>
              </ResizablePanel>
              <ResizablePanel minSize={narrow() ? 180 : 300}>
                <View style={{ flex: 1, padding: 8 }}>
                  <View style={{ flex: 1, ...pane(), ...corners(R.control), overflow: "hidden" }}>
                    <Editor />
                  </View>
                </View>
              </ResizablePanel>
              <ResizablePanel size={narrow() ? undefined : inspector()} minSize={narrow() ? 140 : 190} maxSize={narrow() ? undefined : 340} visible={inspectorShown() && !narrow()} onResize={({ size }) => inspector.set(size)}>
                <View style={{ flex: 1, padding: 8 }}>
                  <View style={{ flex: 1, ...panel(), ...corners(R.control), overflow: "hidden" }}>
                    <Inspector />
                  </View>
                </View>
              </ResizablePanel>
            </ResizablePanelGroup>
          </View>
        </Demo>
      </Section>

      <Section title={t("layout.dock.title")} detail={t("layout.dock.detail")}>
        <Pane style={{ padding: 14, gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 7, flex: 1, minWidth: stacked() ? 0 : 200 }}>
              <Icon name="layers" size={14} tint={token("muted-foreground")} />
              <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{narrow() ? t("layout.dock.summaryNarrow") : t("layout.dock.summaryWide")}</Text>
            </View>
            <If when={!narrow()}>
              <Btn size="sm" kind="secondary" icon="panel-left" label={t("layout.dock.files")} selected={leftOpen()} onPress={() => area.toggleDock("left")} />
            </If>
            <Btn size="sm" kind="secondary" icon="panel-bottom" label={t("layout.dock.terminal")} selected={bottomOpen()} onPress={() => area.toggleDock("bottom")} />
            <Btn size="sm" kind="ghost" icon="lock" label={dockLocked() ? t("layout.dock.locked") : t("layout.dock.lock")} selected={dockLocked()} onPress={() => dockLocked.set(!dockLocked())} />
            <Btn size="sm" kind="ghost" icon="refresh-cw" label={t("layout.dock.reset")} onPress={() => layout.set(narrow() ? narrowDock() : initialDock())} />
          </View>
          <View style={{ height: 430, ...inset(), overflow: "hidden", ...corners(R.control) }}>
            <DockArea
              ref={area}
              layout={layout()}
              locked={dockLocked()}
              style={{ flex: 1 }}
              onLayoutChange={({ layout: next }) => layout.set(next)}
              onDockOpenChange={({ placement, open }) => {
                if (placement === "left") leftOpen.set(open);
                if (placement === "bottom") bottomOpen.set(open);
              }}
              groupStyle={{ backgroundColor: token("panel") }}
              tabBarStyle={{ flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 6, paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: token("border") }}
              tabStyle={{ ...corners(8) }}
              contentStyle={{ flex: 1 }}
              handleStyle={{ backgroundColor: token("border") }}
              handleThumbStyle={{ width: 4, height: 40, ...corners(999), backgroundColor: token("muted-foreground"), opacity: 0.28 }}
              handleAccessibilityLabel={t("layout.dock.handle")}
              dockStyle={{ backgroundColor: token("sidebar") }}
              dropIndicatorStyle={{ backgroundColor: token("brand-muted"), ...corners(10), borderWidth: 1, borderColor: toneInk("brand") }}
              renderTab={(tab) => <DockTabView tab={tab} onClose={() => area.closePanel(tab.panel)} />}
              renderDock={(info) => (
                <View style={{ height: 28, flexDirection: "row", alignItems: "center", gap: 6, paddingLeft: 10, paddingRight: 4, borderBottomWidth: 1, borderBottomColor: token("border") }}>
                  <Text style={{ flex: 1, fontSize: 9.5, fontWeight: "600", letterSpacing: 0.7, color: token("muted-foreground") }}>
                    {(info.placement === "bottom" ? t("layout.glass.dockHeader.terminal") : t("layout.glass.dockHeader.files")).toUpperCase()}
                  </Text>
                  <Btn size="sm" kind="ghost" label={t("layout.dock.hide")} onPress={() => area.toggleDock(info.placement)} />
                </View>
              )}
              renderDragPreview={(tab) => (
                <View style={{ ...pane(), paddingHorizontal: 10, paddingVertical: 5, ...corners(8) }}>
                  <Text style={{ fontSize: 11.5, color: token("foreground") }}>{titleOf(tab.panel)}</Text>
                </View>
              )}
              renderEmpty={() => (
                <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 4 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>{t("layout.dock.emptyTitle")}</Text>
                  <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{t("layout.dock.emptyDetail")}</Text>
                </View>
              )}
              renderPanel={(panel) => {
                switch (panel.id) {
                  case "files":
                    return <DockFiles />;
                  case "editor":
                    return <DockEditor />;
                  case "readme":
                    return (
                      <Scroll style={{ flex: 1 }}>
                        <View style={{ padding: 14, gap: 4 }}>
                          <Each of={readme()}>
                            {(line) => (
                              <Text style={{ fontSize: 11.5, lineHeight: 18, fontFamily: line().startsWith("#") ? undefined : mono, fontWeight: line().startsWith("#") ? "700" : "400", color: line().startsWith("#") ? token("foreground") : token("muted-foreground") }}>{line()}</Text>
                            )}
                          </Each>
                        </View>
                      </Scroll>
                    );
                  case "preview":
                    return <DockPreview />;
                  case "terminal":
                    return <DockTerminal />;
                  default:
                    return <View style={{ flex: 1 }} />;
                }
              }}
            />
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <Dot tone={leftOpen() ? "ok" : "muted"} />
            <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{t("layout.dock.filesState", { state: leftOpen() ? t("layout.dock.open") : t("layout.dock.closed") })}</Text>
            <Dot tone={bottomOpen() ? "ok" : "muted"} />
            <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{t("layout.dock.terminalState", { state: bottomOpen() ? t("layout.dock.open") : t("layout.dock.closed") })}</Text>
            <View style={{ flex: 1 }} />
            <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{t("layout.dock.keepState")}</Text>
          </View>
        </Pane>
      </Section>

      <Section title={t("layout.glass.title")} detail={t("layout.glass.detail")}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14, alignItems: "flex-start" }}>
          <Demo title={t("layout.glass.headerTitle")} detail={t("layout.glass.headerDetail")} right={<Chip label={t("layout.glass.offset", { offset: Math.round(offset()) })} tone="outline" />} style={{ flex: stacked() ? undefined : 1.2, flexBasis: stacked() ? "100%" : undefined, minWidth: stacked() ? 0 : 320 }}>
            <View style={{ height: 300, ...panel(), ...corners(R.control), overflow: "hidden" }}>
              <If when={nativeMode() === "blur"}>
                <View testID="layout-blur-base-top" style={{ position: "absolute", top: 0, left: 0, right: 0, height: 58, pointerEvents: "none", ...rampBaseStyle([token("card"), token("panel")]) }} />
              </If>
              <Scroll style={{ flex: 1 }} scrollEventThrottle={60} onScroll={(e) => offset.set(e.offset.y)}>
                <View style={{ paddingTop: 56, paddingHorizontal: 12, paddingBottom: 10 }}>
                  <Each of={LOG}>
                    {(row, i) => (
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 9, paddingVertical: 6, borderTopWidth: i() === 0 ? 0 : 1, borderTopColor: token("border") }}>
                        <Text style={{ width: 18, fontSize: 10, color: token("muted-foreground"), fontFamily: mono, opacity: 0.55 }}>{String(i() + 1).padStart(2, "0")}</Text>
                        <Dot tone={row()[2] === "ok" ? "ok" : row()[2] === "warn" ? "warn" : row()[2] === "bad" ? "bad" : "busy"} />
                        <Text style={{ flex: 1, fontSize: 11.5, color: token("foreground"), fontFamily: mono }}>{row()[0]}</Text>
                        <Text style={{ fontSize: 10.5, color: token("muted-foreground"), fontFamily: mono }}>{row()[1]}</Text>
                      </View>
                    )}
                  </Each>
                </View>
              </Scroll>
              <ProgressiveBlur rows={() => buildRows({ count: 5, maxBlur: 16, dir: "top" })} style={{ top: 0, left: 0, right: 0, height: 58 }} />
              <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: 44, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, ...barSurface("bottom") }}>
                <Icon name="scroll-text" size={13} tint={token("muted-foreground")} />
                <Text style={{ flex: 1, fontSize: 12, fontWeight: "600", color: token("foreground") }}>{t("layout.glass.buildLog")}</Text>
                <Chip label={t("layout.glass.contained")} tone="secondary" />
              </View>
            </View>
            <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}>{t("layout.glass.headerNote")}</Text>
          </Demo>

          <Demo title={t("layout.glass.dockTitle")} detail={t("layout.glass.dockDetail")} right={<Chip label={t("layout.glass.tokens", { count: TOKENS.length })} tone="outline" />} style={{ flex: stacked() ? undefined : 1, flexBasis: stacked() ? "100%" : undefined, minWidth: stacked() ? 0 : 300 }}>
            <View style={{ height: 300, ...panel(), ...corners(R.control), overflow: "hidden" }}>
              <If when={nativeMode() === "blur"}>
                <View testID="layout-blur-base-bottom" style={{ position: "absolute", left: 0, right: 0, bottom: 38, height: 54, pointerEvents: "none", ...rampBaseStyle([token("card"), token("panel")]) }} />
              </If>
              <Scroll style={{ flex: 1 }}>
                <View style={{ padding: 12, paddingBottom: 60, gap: 1 }}>
                  <Each of={TOKENS}>
                    {(row, i) => (
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 9, paddingVertical: 6, borderTopWidth: i() === 0 ? 0 : 1, borderTopColor: token("border") }}>
                        <View style={{ width: 18, height: 18, ...corners(5), ...(i() === 0 ? panel() : i() === 1 ? pane() : i() === 2 ? { backgroundColor: token("popover"), boxShadow: `0 0 0 1px ${token("popover-edge")}` } : control()) }} />
                        <Text style={{ width: 66, fontSize: 11, fontWeight: "600", color: token("foreground"), fontFamily: mono }}>{row()[0]}</Text>
                        <Text style={{ flex: 1, fontSize: 10.5, color: token("muted-foreground"), numberOfLines: 1 }}>{t(row()[1])}</Text>
                      </View>
                    )}
                  </Each>
                </View>
              </Scroll>
              <ProgressiveBlur rows={() => buildRows({ count: 5, maxBlur: 16, dir: "bottom" })} style={{ left: 0, right: 0, bottom: 38, height: 54 }} />
              <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 38, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, ...barSurface("top") }}>
                <Dot tone="ok" />
                <Text style={{ flex: 1, fontSize: 11, fontWeight: "600", color: token("foreground") }}>{t("layout.glass.dockLabel")}</Text>
                <Text style={{ fontSize: 10.5, color: token("muted-foreground"), fontFamily: mono }}>{t("layout.glass.live")}</Text>
              </View>
            </View>
            <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}>{t("layout.glass.dockNote")}</Text>
          </Demo>
        </View>
      </Section>

      <Section title={t("layout.platform.title")} detail={t("layout.platform.detail")}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          <Each of={platformFacts()}>
            {(fact) => (
              <View style={{ ...panel(), flexBasis: stacked() ? "100%" : "48%", flexGrow: 1, minWidth: stacked() ? 0 : 300, padding: 14, gap: 7 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                  <Text style={{ fontSize: 13.5, fontWeight: "600", color: token("foreground") }}>{fact().name}</Text>
                  <View style={{ flex: 1 }} />
                  <Chip label={fact().status === "measured" ? t("layout.platform.status.measured") : t("layout.platform.status.documented")} tone={fact().status === "measured" ? "default" : "outline"} />
                  <Chip label={fact().scope === "embed" ? t("layout.platform.scope.embed") : t("layout.platform.scope.app")} tone="secondary" />
                </View>
                <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
                  <Chip label={fact().blur} tone={fact().blurTone} />
                  <Chip label={fact().corners} tone="secondary" />
                </View>
                <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}>{t("layout.platform.window", { text: fact().chrome })}</Text>
                <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}>{t("layout.platform.safe", { text: fact().safe })}</Text>
                <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}>{t("layout.platform.fallback", { text: fact().fallback })}</Text>
                <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{fact().verdict}</Text>
              </View>
            )}
          </Each>
        </View>
        <View style={{ gap: 2 }}>
          <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{t("layout.platform.measured", { list: measuredPlatforms.join(", ") })}</Text>
          <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{t("layout.platform.documented", { list: documentedPlatforms.join(", ") })}</Text>
        </View>
      </Section>
    </View>
  );
}
