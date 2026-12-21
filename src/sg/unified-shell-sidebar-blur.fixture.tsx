// The unified-shell sidebar-blur + contentMode consumer: a live nav whose
// length and blur mode a test changes through the page, plus a fill-content
// toggle. `shell-parity.test.tsx` opens this entry; it imports only nsh and
// `src/sg`.

import { mount, signal, Text, View } from "nsh";
import type { ShellItem } from "./layout";
import { UnifiedShell } from "./unified-shell";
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
const fill = signal(false);
const collapses = signal(0);

function Harness() {
  return (
    <UnifiedShell
      items={long() ? LONG : SHORT}
      activeId="item-1"
      onNavigate={() => {}}
      brand={{ name: "Northwind", subtitle: "Mail", glyph: "N" }}
      sidebarBlur={blur()}
      sidebarBlurHeight={18}
      sidebarBlurMode={mode()}
      contentMode={fill() ? "fill" : "padded"}
      onCollapsedChange={() => collapses.set(collapses() + 1)}
      statusLeft={<Text testID="unified-status-left">Ready</Text>}
      statusRight={<Text testID="unified-collapse-count">{String(collapses())}</Text>}
    >
      <View style={{ gap: 8 }}>
        <Text testID="unified-parity-state">{`${long() ? "long" : "short"}:${blur()}:${mode() ?? "auto"}:${fill() ? "fill" : "padded"}`}</Text>
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          <Btn label="Short nav" size="sm" kind="secondary" onPress={() => long.set(false)} />
          <Btn label="Long nav" size="sm" kind="secondary" onPress={() => long.set(true)} />
          <Btn label="Auto blur" size="sm" kind="secondary" onPress={() => blur.set("auto")} />
          <Btn label="Always blur" size="sm" kind="secondary" onPress={() => blur.set("always")} />
          <Btn label="Off blur" size="sm" kind="secondary" onPress={() => blur.set("off")} />
          <Btn label="Fill content" size="sm" kind="secondary" onPress={() => fill.set(true)} />
          <Btn label="Padded content" size="sm" kind="secondary" onPress={() => fill.set(false)} />
        </View>
      </View>
    </UnifiedShell>
  );
}

mount(Harness);
