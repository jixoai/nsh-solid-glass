// Shell item-intent fixture: the same three shells (AppShell, NativeShell,
// UnifiedShell) with an `onItemIntent` log, so a test proves hover and
// keyboard focus on a nav row fire the callback on each shell. The shell is
// chosen with `NSH_SG_INTENT_SHELL` (`native` / `unified`, else the glass
// shell); NativeShell can be asked for its phone layout on any engine with
// `NSH_SG_INTENT_MOBILE=1` (`forceMobile`), because a headless iOS/Android
// phone has no mouse to hover with and moves no keyboard focus, while the
// phone idiom's press path stays available at 420×850. A test fixture, not an
// export.

import { mount, signal, Text, View } from "nsh";
import process from "process";
import { AppShell, type ShellItem } from "./layout";
import { NativeShell } from "./native-shell";
import { UnifiedShell } from "./unified-shell";

const items: ShellItem[] = [
  { id: "alpha", title: "Alpha", icon: "check", group: "First", detail: "Alpha detail" },
  { id: "beta", title: "Beta", icon: "x", group: "Second" },
  { id: "gamma", title: "Gamma", icon: "minus", group: "First" },
];

const route = signal("alpha");
const intents = signal<string[]>([]);
const onIntent = (id: string) => intents.update((list) => [...list, id]);
const log = () => <Text testID="intent-log">{intents().join(",")}</Text>;
const content = () => <Text testID="harness-content">Content of {route()}</Text>;
const brand = { name: "Northwind", subtitle: "Mail", glyph: "N" };

let shellName = "";
let forceMobile = false;
try {
  shellName = process.env?.NSH_SG_INTENT_SHELL ?? "";
  forceMobile = process.env?.NSH_SG_INTENT_MOBILE === "1";
} catch {
  // no environment in an embedded build: the glass shell applies
}

function Harness() {
  if (shellName === "native") {
    return (
      <NativeShell
        items={items}
        activeId={route()}
        onNavigate={(id) => route.set(id)}
        onItemIntent={onIntent}
        brand={brand}
        forceMobile={forceMobile ? true : undefined}
      >
        {content()}
      </NativeShell>
    );
  }
  if (shellName === "unified") {
    return (
      <UnifiedShell items={items} activeId={route()} onNavigate={(id) => route.set(id)} onItemIntent={onIntent} brand={brand}>
        {content()}
      </UnifiedShell>
    );
  }
  return (
    <AppShell
      items={items}
      activeId={route()}
      onNavigate={(id) => route.set(id)}
      onItemIntent={onIntent}
      brand={brand}
    >
      {content()}
    </AppShell>
  );
}

mount(() => (
  <View style={{ flex: 1 }}>
    <View style={{ flex: 1 }}><Harness /></View>
    {log()}
  </View>
));
