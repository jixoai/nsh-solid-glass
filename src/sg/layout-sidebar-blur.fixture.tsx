// The sidebar-blur consumer: a live AppShell whose nav length and blur mode a
// test changes through the page. `sidebar-blur.test.tsx` opens this entry to
// prove the auto/always/off ramps, the scroll edges and the fallback tint.
// It is a test fixture, not an export.

import { mount, signal, Text, View } from "nsh";
import { AppShell, type ShellItem } from "./layout";
import type { PBMode, SidebarBlur } from "./progressive-blur";
import { Btn } from "./ui";

const SHORT: ShellItem[] = [
  { id: "item-1", title: "Item 1", icon: "check", group: "First" },
  { id: "item-2", title: "Item 2", icon: "check", group: "First" },
  { id: "item-3", title: "Item 3", icon: "check", group: "Second" },
];

const LONG: ShellItem[] = Array.from({ length: 40 }, (_, index) => ({
  id: `item-${index + 1}`,
  title: `Item ${index + 1}`,
  icon: "check" as const,
  group: index < 20 ? "First" : "Second",
}));

const long = signal(false);
const blur = signal<SidebarBlur>("auto");
const mode = signal<PBMode | undefined>(undefined);

function Harness() {
  return (
    <AppShell
      items={long() ? LONG : SHORT}
      activeId="item-1"
      onNavigate={() => {}}
      sidebarBlur={blur()}
      sidebarBlurHeight={18}
      sidebarBlurMode={mode()}
    >
      <View style={{ gap: 8 }}>
        <Text testID="layout-sidebar-state">{`${long() ? "long" : "short"}:${blur()}:${mode() ?? "auto"}`}</Text>
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          <Btn label="Short nav" size="sm" kind="secondary" onPress={() => long.set(false)} />
          <Btn label="Long nav" size="sm" kind="secondary" onPress={() => long.set(true)} />
          <Btn label="Auto blur" size="sm" kind="secondary" onPress={() => blur.set("auto")} />
          <Btn label="Always blur" size="sm" kind="secondary" onPress={() => blur.set("always")} />
          <Btn label="Off blur" size="sm" kind="secondary" onPress={() => blur.set("off")} />
          <Btn label="Ramp blur" size="sm" kind="secondary" onPress={() => mode.set("blur")} />
          <Btn label="Ramp fallback" size="sm" kind="secondary" onPress={() => mode.set("fallback")} />
          <Btn label="Ramp auto" size="sm" kind="secondary" onPress={() => mode.set(undefined)} />
        </View>
      </View>
    </AppShell>
  );
}

mount(Harness);
