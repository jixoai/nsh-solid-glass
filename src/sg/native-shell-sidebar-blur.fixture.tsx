// The native-sidebar-blur consumer: a live NativeShell whose nav length and
// blur mode a test changes through the page. `sidebar-blur.test.tsx` opens this
// entry to prove the same ramps in the docked, collapsed, drawer and phone
// modes. It is a test fixture, not an export.

import { mount, signal, Text, View } from "nsh";
import type { ShellItem } from "./layout";
import { NativeShell } from "./native-shell";
import type { PBMode, SidebarBlur } from "./progressive-blur";
import { Btn } from "./ui";

const SHORT: ShellItem[] = [
  { id: "item-1", title: "Item 1", icon: "inbox", group: "First" },
  { id: "item-2", title: "Item 2", icon: "send", group: "First" },
  { id: "item-3", title: "Item 3", icon: "archive", group: "Second" },
];

const LONG: ShellItem[] = Array.from({ length: 40 }, (_, index) => ({
  id: `item-${index + 1}`,
  title: `Item ${index + 1}`,
  icon: "inbox" as const,
  group: index < 20 ? "First" : "Second",
}));

const long = signal(false);
const blur = signal<SidebarBlur>("auto");
const mode = signal<PBMode | undefined>(undefined);
const mobile = signal(false);

function Harness() {
  return (
    <NativeShell
      items={long() ? LONG : SHORT}
      activeId="item-1"
      onNavigate={() => {}}
      brand={{ name: "Northwind", subtitle: "Mail", glyph: "N" }}
      sidebarBlur={blur()}
      sidebarBlurHeight={18}
      sidebarBlurMode={mode()}
      forceMobile={mobile() ? true : undefined}
    >
      <View style={{ gap: 8 }}>
        <Text testID="native-sidebar-state">{`${long() ? "long" : "short"}:${blur()}:${mode() ?? "auto"}`}</Text>
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          <Btn label="Short nav" size="sm" kind="secondary" onPress={() => long.set(false)} />
          <Btn label="Long nav" size="sm" kind="secondary" onPress={() => long.set(true)} />
          <Btn label="Auto blur" size="sm" kind="secondary" onPress={() => blur.set("auto")} />
          <Btn label="Always blur" size="sm" kind="secondary" onPress={() => blur.set("always")} />
          <Btn label="Off blur" size="sm" kind="secondary" onPress={() => blur.set("off")} />
          <Btn label="Ramp blur" size="sm" kind="secondary" onPress={() => mode.set("blur")} />
          <Btn label="Ramp fallback" size="sm" kind="secondary" onPress={() => mode.set("fallback")} />
          <Btn label="Ramp auto" size="sm" kind="secondary" onPress={() => mode.set(undefined)} />
          <Btn label="Mobile shell" size="sm" kind="secondary" onPress={() => mobile.set(true)} />
        </View>
      </View>
    </NativeShell>
  );
}

mount(Harness);
