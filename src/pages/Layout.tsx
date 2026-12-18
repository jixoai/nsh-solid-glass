import { Scroll, signal, Text, token, View } from "nsh";
import { DockArea, type DockAreaLayout, type DockAreaRef, ResizablePanel, ResizablePanelGroup } from "nsh/base";
import { Icon, type IconName } from "../sg/Icon";
import { Btn, Chip, Demo, Divider, Dot, Pane, Section } from "../sg/ui";
import { control, field, panel, pane, R, selected } from "../sg/materials";

/** Monospace, for the editor and the readouts. */
const mono = "monospace";

/** A hairline frame for a surface inside a demo card. */
const inset = () => ({
  backgroundColor: token("field"),
  boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${token("border")}`,
});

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

const INSPECTOR_ROWS: [string, string][] = [
  ["Material", "card"],
  ["Radius", "14 pt"],
  ["Corner curve", "continuous"],
  ["Backdrop", "blur 26 · saturate 180%"],
  ["Shadow", "rim · hairline · edge · contact · shade"],
  ["Size range", "180 – 340 pt"],
  ["Panel", "Editor"],
];

/** The explorer tree; its selection is local, as a real file pane's would be. */
function FileTree() {
  const active = signal("Layout.tsx");
  return (
    <View style={{ flex: 1, padding: 10, gap: 2 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 6, paddingVertical: 6 }}>
        <Icon name="folder-input" size={13} tint={token("muted-foreground")} />
        <Text style={{ flex: 1, fontSize: 11, fontWeight: "600", letterSpacing: 0.6, color: token("muted-foreground") }}>EXPLORER</Text>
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
                    borderRadius: 7,
                    ...(on() ? selected() : {}),
                  }}
                >
                  <Icon name={row().kind === "folder" ? "folder-input" : "file-text"} size={12.5} tint={on() ? token("foreground") : token("muted-foreground")} />
                  <Text style={{ fontSize: 12.5, color: on() ? token("foreground") : token("muted-foreground"), fontWeight: on() ? "500" : "400" }}>{row().name}</Text>
                  <If when={on()}>
                    <View style={{ marginLeft: "auto", width: 5, height: 5, borderRadius: 999, backgroundColor: token("brand") }} />
                  </If>
                </View>
              );
            }}
          </Each>
        </View>
      </Scroll>
      <Divider style={{ marginTop: 8 }} />
      <View style={{ paddingHorizontal: 6, paddingTop: 8, gap: 3 }}>
        <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>12 files · 3 folders</Text>
        <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>FDE2E Center / source</Text>
      </View>
    </View>
  );
}

/** The editor: two tabs, a gutter and a glass surface behind the code. */
function Editor() {
  const file = signal("Layout.tsx");
  const lines = () => SOURCES[file()] ?? [];
  return (
    <View style={{ flex: 1, padding: 10, gap: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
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
                  borderRadius: 8,
                  ...(on() ? selected() : {}),
                }}
              >
                <Icon name="square-code" size={12} tint={on() ? token("brand") : token("muted-foreground")} />
                <Text style={{ fontSize: 11.5, color: on() ? token("foreground") : token("muted-foreground"), fontWeight: on() ? "600" : "400" }}>{name()}</Text>
              </View>
            );
          }}
        </Each>
        <View style={{ flex: 1 }} />
        <Chip label={file()} tone="outline" />
      </View>
      <View style={{ flex: 1, borderRadius: R.control, overflow: "hidden", backgroundColor: token("background"), boxShadow: `inset 0 0 0 1px ${token("border")}` }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: token("border") }}>
          <View style={{ flexDirection: "row", gap: 5 }}>
            <View style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: token("status-interrupted") }} />
            <View style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: token("status-done") }} />
            <View style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: token("success") }} />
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
                  <Text style={{ flex: 1, fontSize: 11.5, lineHeight: 18, color: i() === 4 ? token("brand") : token("foreground"), fontFamily: mono, opacity: i() === 4 ? 1 : 0.86 }}>{line()}</Text>
                </View>
              )}
            </Each>
          </View>
        </Scroll>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 2 }}>
        <Icon name="circle-check" size={11} tint={token("success")} />
        <Text style={{ flex: 1, fontSize: 10.5, color: token("muted-foreground"), fontFamily: mono }}>no diagnostics · main</Text>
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
        <Text style={{ flex: 1, fontSize: 11, fontWeight: "600", letterSpacing: 0.6, color: token("muted-foreground") }}>INSPECTOR</Text>
        <Chip label="panel" tone="outline" />
      </View>
      <View style={{ gap: 0 }}>
        <Each of={INSPECTOR_ROWS}>
          {(row, i) => (
            <View style={{ gap: 2, paddingVertical: 6, borderTopWidth: i() === 0 ? 0 : 1, borderTopColor: token("border") }}>
              <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{row()[0]}</Text>
              <Text style={{ fontSize: 11.5, color: token("foreground"), fontFamily: i() === 4 ? undefined : mono }}>{row()[1]}</Text>
            </View>
          )}
        </Each>
      </View>
      <Divider />
      <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>Depth is thickness</Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1, gap: 5 }}>
          <View style={{ height: 34, ...panel(), borderRadius: 9 }} />
          <Text style={{ fontSize: 9.5, textAlign: "center", color: token("muted-foreground") }}>panel</Text>
        </View>
        <View style={{ flex: 1, gap: 5 }}>
          <View style={{ height: 34, ...pane(), borderRadius: 9 }} />
          <Text style={{ fontSize: 9.5, textAlign: "center", color: token("muted-foreground") }}>card</Text>
        </View>
        <View style={{ flex: 1, gap: 5 }}>
          <View style={{ height: 34, backgroundColor: token("popover"), borderRadius: 9, boxShadow: `inset 0 1px 0 ${token("glass-rim")}, 0 0 0 1px ${token("popover-edge")}, 0 8px 18px -8px ${token("glass-shade")}` }} />
          <Text style={{ fontSize: 9.5, textAlign: "center", color: token("muted-foreground") }}>popover</Text>
        </View>
      </View>
      <Divider />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Icon name="grip-vertical" size={13} tint={token("muted-foreground")} />
        <Text style={{ flex: 1, fontSize: 10.5, color: token("muted-foreground") }}>Drag a hairline to share the room</Text>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// The dock workspace: a center split, files on the left, a terminal below.

const TITLES: Record<string, string> = {
  files: "Files",
  editor: "main.tsx",
  readme: "README.md",
  preview: "Preview",
  terminal: "Terminal",
};

const DOCK_ICONS: Record<string, IconName> = {
  files: "folder-input",
  editor: "square-code",
  readme: "file-text",
  preview: "image",
  terminal: "code",
};

const titleOf = (key: string) => TITLES[key] ?? key;

const README = [
  "# Solid Glass on NSH",
  "",
  "A workspace made of the same panes as the rest of",
  "the demo: the center splits, the left dock holds the",
  "files, the bottom dock holds the terminal.",
  "",
  "- Drag a tab onto another group to join it.",
  "- Drag it to a group's edge to split it.",
  "- Close one; Reset brings the layout back.",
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
              style={{ flexDirection: "row", alignItems: "center", gap: 6, height: 23, paddingLeft: 6 + row().depth * 11, paddingRight: 6, borderRadius: 6, ...(on() ? selected() : {}) }}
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
              <Text style={{ fontSize: 11, lineHeight: 17, color: token("foreground"), fontFamily: mono, opacity: 0.85 }}>{line()}</Text>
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
      <View style={{ width: 132, height: 76, ...pane(), borderRadius: 12, alignItems: "center", justifyContent: "center" }}>
        <Icon name="sparkles" size={22} tint={token("brand")} />
      </View>
      <View style={{ alignItems: "center", gap: 3 }}>
        <Text style={{ fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>Live preview</Text>
        <Text style={{ fontSize: 11, color: token("muted-foreground"), textAlign: "center" }}>The pane keeps its state wherever it moves.</Text>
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
            <Text style={{ fontSize: 10.5, lineHeight: 16, fontFamily: mono, color: line().tone === "ok" ? token("success") : line().tone === "brand" ? token("brand") : token("muted-foreground") }}>{line().text}</Text>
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
        borderRadius: 8,
        ...(active ? selected() : {}),
      }}
    >
      <Icon name={DOCK_ICONS[props.tab.panel] ?? "file-text"} size={12} tint={active ? token("foreground") : token("muted-foreground")} />
      <Text style={{ fontSize: 11.5, fontWeight: active ? "600" : "400", color: active ? token("foreground") : token("muted-foreground") }}>{titleOf(props.tab.panel)}</Text>
      <If when={active}>
        <View style={{ width: 4, height: 4, borderRadius: 999, backgroundColor: token("brand") }} />
      </If>
      <If when={active && props.tab.closable}>
        <View
          role="button"
          accessibilityLabel={`Close ${titleOf(props.tab.panel)}`}
          onPress={props.onClose}
          hoverStyle={{ backgroundColor: token("hover") }}
          style={{ width: 16, height: 16, borderRadius: 5, alignItems: "center", justifyContent: "center", marginLeft: 1 }}
        >
          <Icon name="x" size={10} tint={token("muted-foreground")} />
        </View>
      </If>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Scroll containment data.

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

const STRIPS: [string, string][] = [
  ["panel", "4.5% fill"],
  ["card", "46% fill"],
  ["popover", "96% fill"],
  ["control", "clear glass"],
  ["field", "6% fill"],
  ["selected", "one state"],
];

export function LayoutPage() {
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

  const reset = () => {
    sidebar.set(238);
    inspector.set(252);
    inspectorShown.set(true);
    last.set("reset");
  };

  return (
    <View style={{ gap: 26 }}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>Layout</Text>
        <Text style={{ fontSize: 13.5, color: token("muted-foreground") }}>
          Resizable panels and a dockable workspace, then a scroll that stays inside its pane. The glass is the same material at every depth.
        </Text>
        <View style={{ flexDirection: "row", gap: 8, paddingTop: 2 }}>
          <Chip label="ResizablePanelGroup" tone="outline" />
          <Chip label="DockArea" tone="outline" />
          <Chip label="Scroll" tone="outline" />
        </View>
      </View>

      <Section title="Split workspace" detail="A file tree, an editor and an inspector; drag either hairline within the panels' ranges.">
        <Demo
          title="Editor workspace"
          detail="Three glass panes in one group; the inspector can be hidden and keeps its size."
          right={<Chip label={last() === "—" ? "not resized" : last()} tone="secondary" />}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 7, flex: 1 }}>
              <Icon name="panel-left" size={14} tint={token("muted-foreground")} />
              <Text style={{ fontSize: 12, color: token("muted-foreground") }}>
                files {Math.round(sidebar())} pt · inspector {inspectorShown() ? `${Math.round(inspector())} pt` : "hidden"}
              </Text>
            </View>
            <Btn size="sm" kind="ghost" icon="lock" label={locked() ? "Locked" : "Lock"} selected={locked()} onPress={() => locked.set(!locked())} />
            <Btn size="sm" kind="ghost" icon="maximize-2" label={inspectorShown() ? "Hide inspector" : "Show inspector"} onPress={() => inspectorShown.set(!inspectorShown())} />
            <Btn size="sm" kind="ghost" icon="refresh-cw" label="Reset" onPress={reset} />
          </View>
          <View style={{ height: 442, ...inset(), overflow: "hidden", borderRadius: R.control }}>
            <ResizablePanelGroup
              axis="horizontal"
              disabled={locked()}
              handleStyle={{ backgroundColor: token("border") }}
              handleThumbStyle={{ width: 4, height: 44, borderRadius: 999, backgroundColor: token("muted-foreground"), opacity: 0.28 }}
              handleAccessibilityLabel="Resize the pane"
              onResize={({ sizes }) => last.set(sizes.map((n) => Math.round(n)).join(" · "))}
            >
              <ResizablePanel size={sidebar()} minSize={180} maxSize={340} onResize={({ size }) => sidebar.set(size)}>
                <View style={{ flex: 1, padding: 8 }}>
                  <View style={{ flex: 1, ...panel(), borderRadius: R.control, overflow: "hidden" }}>
                    <FileTree />
                  </View>
                </View>
              </ResizablePanel>
              <ResizablePanel minSize={300}>
                <View style={{ flex: 1, padding: 8 }}>
                  <View style={{ flex: 1, ...pane(), borderRadius: R.control, overflow: "hidden" }}>
                    <Editor />
                  </View>
                </View>
              </ResizablePanel>
              <ResizablePanel size={inspector()} minSize={190} maxSize={340} visible={inspectorShown()} onResize={({ size }) => inspector.set(size)}>
                <View style={{ flex: 1, padding: 8 }}>
                  <View style={{ flex: 1, ...panel(), borderRadius: R.control, overflow: "hidden" }}>
                    <Inspector />
                  </View>
                </View>
              </ResizablePanel>
            </ResizablePanelGroup>
          </View>
        </Demo>
      </Section>

      <Section title="Dock workspace" detail="Two tab groups in the center, files on the left and a terminal below; drag a tab to rearrange.">
        <Pane style={{ padding: 14, gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 7, flex: 1 }}>
              <Icon name="layers" size={14} tint={token("muted-foreground")} />
              <Text style={{ fontSize: 12, color: token("muted-foreground") }}>Center row(editor, readme | preview) · two docks</Text>
            </View>
            <Btn size="sm" kind="secondary" icon="panel-left" label="Files" selected={leftOpen()} onPress={() => area.toggleDock("left")} />
            <Btn size="sm" kind="secondary" icon="panel-bottom" label="Terminal" selected={bottomOpen()} onPress={() => area.toggleDock("bottom")} />
            <Btn size="sm" kind="ghost" icon="lock" label={dockLocked() ? "Locked" : "Lock"} selected={dockLocked()} onPress={() => dockLocked.set(!dockLocked())} />
            <Btn size="sm" kind="ghost" icon="refresh-cw" label="Reset" onPress={() => layout.set(initialDock())} />
          </View>
          <View style={{ height: 430, ...inset(), overflow: "hidden", borderRadius: R.control }}>
            <DockArea
              ref={area}
              layout={layout()}
              locked={dockLocked()}
              onLayoutChange={({ layout: next }) => layout.set(next)}
              onDockOpenChange={({ placement, open }) => {
                if (placement === "left") leftOpen.set(open);
                if (placement === "bottom") bottomOpen.set(open);
              }}
              groupStyle={{ backgroundColor: token("panel") }}
              tabBarStyle={{ flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 6, paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: token("border") }}
              tabStyle={{ borderRadius: 8 }}
              contentStyle={{ flex: 1 }}
              handleStyle={{ backgroundColor: token("border") }}
              handleThumbStyle={{ width: 4, height: 40, borderRadius: 999, backgroundColor: token("muted-foreground"), opacity: 0.28 }}
              handleAccessibilityLabel="Resize the dock"
              dockStyle={{ backgroundColor: token("sidebar") }}
              dropIndicatorStyle={{ backgroundColor: token("brand-muted"), borderRadius: 10, borderWidth: 1, borderColor: token("brand") }}
              renderTab={(tab) => <DockTabView tab={tab} onClose={() => area.closePanel(tab.panel)} />}
              renderDock={(info) => (
                <View style={{ height: 28, flexDirection: "row", alignItems: "center", gap: 6, paddingLeft: 10, paddingRight: 4, borderBottomWidth: 1, borderBottomColor: token("border") }}>
                  <Text style={{ flex: 1, fontSize: 9.5, fontWeight: "600", letterSpacing: 0.7, color: token("muted-foreground") }}>
                    {(info.placement === "bottom" ? "Terminal" : "Files").toUpperCase()}
                  </Text>
                  <Btn size="sm" kind="ghost" label="Hide" onPress={() => area.toggleDock(info.placement)} />
                </View>
              )}
              renderDragPreview={(tab) => (
                <View style={{ ...pane(), paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 }}>
                  <Text style={{ fontSize: 11.5, color: token("foreground") }}>{titleOf(tab.panel)}</Text>
                </View>
              )}
              renderEmpty={() => (
                <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 4 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>Every editor is closed</Text>
                  <Text style={{ fontSize: 11, color: token("muted-foreground") }}>Reset brings the layout back</Text>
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
                          <Each of={README}>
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
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Dot tone={leftOpen() ? "ok" : "muted"} />
            <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>files {leftOpen() ? "open" : "closed"}</Text>
            <Dot tone={bottomOpen() ? "ok" : "muted"} />
            <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>terminal {bottomOpen() ? "open" : "closed"}</Text>
            <View style={{ flex: 1 }} />
            <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>Tabs keep their state as they move</Text>
          </View>
        </Pane>
      </Section>

      <Section title="Scroll containment" detail="A scroll view stays inside the pane that owns it; the page scrolls on its own.">
        <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start" }}>
          <Demo title="A fixed-height pane" detail="The build log scrolls; its 260 pt frame does not grow." right={<Chip label={`offset ${Math.round(offset())} pt`} tone="outline" />} style={{ flex: 1.35 }}>
            <View style={{ height: 260, flexDirection: "column", ...panel(), borderRadius: R.control, overflow: "hidden" }}>
              <View style={{ height: 40, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: token("border") }}>
                <Icon name="scroll-text" size={13} tint={token("muted-foreground")} />
                <Text style={{ flex: 1, fontSize: 12, fontWeight: "600", color: token("foreground") }}>Build log</Text>
                <Chip label="contained" tone="secondary" />
              </View>
              <Scroll style={{ flex: 1 }} scrollEventThrottle={60} onScroll={(e) => offset.set(e.offset.y)}>
                <View style={{ paddingHorizontal: 12, paddingVertical: 8 }}>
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
            </View>
            <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}>
              The window is the pane's, not the content's: the log scrolls under a fixed header while the page around it keeps its own position.
            </Text>
          </Demo>

          <Demo title="A horizontal strip" detail="Nested on one axis: only this band scrolls sideways." style={{ flex: 1 }}>
            <View style={{ height: 160, flexDirection: "column", ...panel(), borderRadius: R.control, overflow: "hidden" }}>
              <View style={{ height: 36, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: token("border") }}>
                <Icon name="grip-horizontal" size={13} tint={token("muted-foreground")} />
                <Text style={{ flex: 1, fontSize: 12, fontWeight: "600", color: token("foreground") }}>Materials</Text>
                <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>drag →</Text>
              </View>
              <Scroll horizontal scrollbar={false} style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", gap: 10, padding: 12 }}>
                  <Each of={STRIPS}>
                    {(item, i) => (
                      <View style={{ ...(i() === 2 ? selected() : control()), width: 128, gap: 8, padding: 10, borderRadius: 10 }}>
                        <View style={{ ...(i() === 2 ? pane() : i() === 4 ? field() : panel()), height: 30, borderRadius: 8 }} />
                        <Text style={{ fontSize: 11, fontWeight: "600", color: token("foreground") }}>{item()[0]}</Text>
                        <Text style={{ fontSize: 9.5, color: token("muted-foreground") }}>{item()[1]}</Text>
                      </View>
                    )}
                  </Each>
                </View>
              </Scroll>
            </View>
            <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}>
              A horizontal scroll view inside a vertical one takes only its own axis. The page below never moves sideways.
            </Text>
          </Demo>
        </View>
      </Section>
    </View>
  );
}
