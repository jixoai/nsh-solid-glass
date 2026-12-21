// The workspace consumer: `contentMode="fill"` with three independent scroll
// columns, an optional second nav column, a status bar and an appearance
// callback. `native-shell-workspace.test.tsx` opens this entry; it imports only
// nsh and `src/sg`, never the demo registry.

import { mount, Scroll, signal, Text, View } from "nsh";
import type { ShellItem } from "./layout";
import { NativeShell, type NativeShellSecondaryNav, type SecondaryNavItem } from "./native-shell";

const items: ShellItem[] = [
  { id: "workspace", title: "Workspace", icon: "list", group: "Start" },
  { id: "settings", title: "Settings", icon: "settings", group: "Start" },
];

const sections: SecondaryNavItem[] = [
  { id: "general", title: "General", icon: "sliders-horizontal", detail: "Language and updates", count: 2 },
  { id: "appearance", title: "Appearance", icon: "sun", badge: "New" },
  { id: "advanced", title: "Advanced", icon: "circle-x", disabled: true },
];

const route = signal("workspace");
const section = signal("general");
const appearance = signal<"light" | "dark">("dark");

function workspacePage(id: string) {
  return (
    <View testID="workspace-columns" style={{ flex: 1, flexDirection: "row", minHeight: 0 }}>
      <Scroll testID="workspace-column-list" style={{ flex: 1 }}>
        <View style={{ height: 1200, padding: 16, gap: 8 }}>
          <Text>List {id}</Text>
        </View>
      </Scroll>
      <Scroll testID="workspace-column-main" style={{ flex: 1 }}>
        <View style={{ height: 1200, padding: 16, gap: 8 }}>
          <Text>Chat {section()}</Text>
        </View>
      </Scroll>
      <Scroll testID="workspace-column-detail" style={{ flex: 1 }}>
        <View style={{ height: 1200, padding: 16, gap: 8 }}>
          <Text>Detail {section()}</Text>
        </View>
      </Scroll>
    </View>
  );
}

function Harness() {
  const nav = (): NativeShellSecondaryNav => ({
    items: sections,
    activeId: section(),
    onNavigate: (id) => section.set(id),
    title: "Settings sections",
    accessibilityLabel: "Settings sections",
  });
  return (
    <NativeShell
      contentMode="fill"
      items={items}
      activeId={route()}
      onNavigate={(id) => route.set(id)}
      secondaryNav={nav()}
      statusLeft={
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Text testID="workspace-status">Ready</Text>
          <Text testID="appearance-readout">Appearance: {appearance()}</Text>
        </View>
      }
      onAppearanceChange={(scheme) => appearance.set(scheme)}
      renderPage={(id) => workspacePage(id)}
    />
  );
}

mount(Harness);
