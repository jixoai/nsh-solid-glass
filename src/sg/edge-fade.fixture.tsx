// Shell edge fade fixture: one shell (AppShell, NativeShell or UnifiedShell,
// chosen with `NSH_SG_INTENT_SHELL` as in intent.fixture.tsx) whose nav length
// and state the page's buttons change. `edge-fade.test.tsx` opens it to prove
// the edge fade mask follows the measured nav and stays wired with blur off.
// A test fixture, not an export.

import { mount, signal, Text, View } from "nsh";
import process from "process";
import { AppShell, type ShellItem } from "./layout";
import { NativeShell } from "./native-shell";
import { UnifiedShell } from "./unified-shell";
import { Btn } from "./ui";

const SHORT: ShellItem[] = [
  { id: "item-1", title: "Item 1", icon: "check", group: "First" },
  { id: "item-2", title: "Item 2", icon: "check", group: "First" },
  { id: "item-3", title: "Item 3", icon: "check", group: "Second" },
];

const LONG: ShellItem[] = Array.from({ length: 40 }, (_, index) => ({
  id: `item-${index + 1}`,
  title: `Item ${index + 1}`,
  icon: "inbox" as const,
  group: index < 20 ? "First" : "Second",
}));

const long = signal(false);
const edgeFade = signal(true);
const blur = signal<"auto" | "always" | "off">("auto");

let shellName = "";
try {
  shellName = process.env?.NSH_SG_INTENT_SHELL ?? "";
} catch {
  // no environment in an embedded build: the glass shell applies
}

function Harness() {
  const content = (
    <View style={{ gap: 8, padding: 12 }}>
      <Text testID="edge-fade-state">{`${long() ? "long" : "short"}:${edgeFade() ? "on" : "off"}:${blur()}`}</Text>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        <Btn label="Short nav" size="sm" kind="secondary" onPress={() => long.set(false)} />
        <Btn label="Long nav" size="sm" kind="secondary" onPress={() => long.set(true)} />
        <Btn label="Edge fade on" size="sm" kind="secondary" onPress={() => edgeFade.set(true)} />
        <Btn label="Edge fade off" size="sm" kind="secondary" onPress={() => edgeFade.set(false)} />
        <Btn label="Blur off" size="sm" kind="secondary" onPress={() => blur.set("off")} />
        <Btn label="Blur auto" size="sm" kind="secondary" onPress={() => blur.set("auto")} />
        <Btn label="Blur always" size="sm" kind="secondary" onPress={() => blur.set("always")} />
      </View>
    </View>
  );
  if (shellName === "native") {
    return (
      <NativeShell
        items={long() ? LONG : SHORT}
        activeId="item-1"
        onNavigate={() => {}}
        edgeFade={edgeFade()}
        sidebarBlur={blur()}
        sidebarBlurHeight={18}
        brand={{ name: "Northwind", subtitle: "Mail", glyph: "N" }}
      >
        {content}
      </NativeShell>
    );
  }
  if (shellName === "unified") {
    return (
      <UnifiedShell
        items={long() ? LONG : SHORT}
        activeId="item-1"
        onNavigate={() => {}}
        edgeFade={edgeFade()}
        sidebarBlur={blur()}
        sidebarBlurHeight={18}
        brand={{ name: "Northwind", subtitle: "Mail", glyph: "N" }}
      >
        {content}
      </UnifiedShell>
    );
  }
  return (
    <AppShell
      items={long() ? LONG : SHORT}
      activeId="item-1"
      onNavigate={() => {}}
      edgeFade={edgeFade()}
      sidebarBlur={blur()}
      sidebarBlurHeight={18}
      brand={{ name: "Northwind", subtitle: "Mail", glyph: "N" }}
    >
      {content}
    </AppShell>
  );
}

mount(Harness);
