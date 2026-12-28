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
import { createNavStack, NavStack } from "./kit/layout";
import { Btn } from "./ui";

const items: ShellItem[] = [
  { id: "alpha", title: "Alpha", icon: "check", group: "First", detail: "Alpha detail" },
  { id: "beta", title: "Beta", icon: "x", group: "Second" },
  { id: "gamma", title: "Gamma", icon: "minus", group: "First" },
];

const route = signal("alpha");
const intents = signal<string[]>([]);
const onIntent = (id: string) => intents.update((list) => [...list, id]);
const log = () => <Text testID="intent-log">{intents().join(",")}</Text>;
// Back routing: a two-page NavStack proves an unhandled press falls through to
// nsh's default back (the top stack page pops), while onBack can handle it.
const stack = createNavStack(["home", "detail"]);
const backHandled = signal(true);
const backCalls = signal(0);
const collapses = signal(0);
const mounted = signal(true);
const onBack = () => {
  backCalls.update((n) => n + 1);
  return backHandled();
};
const content = () => (
  <View style={{ flex: 1, gap: 6 }}>
    <Text testID="harness-content">Content of {route()}</Text>
    <Text testID="back-stack-routes">{stack.routes().join(",")}</Text>
    <View style={{ height: 120 }}>
      <NavStack state={stack} style={{ flex: 1 }}>
        {(page) => (
          <View style={{ flex: 1 }}>
            <Text testID="back-stack-page">{`Page ${page}`}</Text>
          </View>
        )}
      </NavStack>
    </View>
  </View>
);
const brand = { name: "Northwind", subtitle: "Mail", glyph: "N" };

let shellName = "";
let forceMobile = false;
let omitBack = false;
try {
  shellName = process.env?.NSH_SG_INTENT_SHELL ?? "";
  forceMobile = process.env?.NSH_SG_INTENT_MOBILE === "1";
  omitBack = process.env?.NSH_SG_INTENT_NO_BACK === "1";
} catch {
  // no environment in an embedded build: the glass shell applies
}
const backProp = () => (omitBack ? undefined : onBack);

function Harness() {
  if (shellName === "native") {
    return (
      <NativeShell
        items={items}
        activeId={route()}
        onNavigate={(id) => route.set(id)}
        onItemIntent={onIntent}
        onBack={backProp()}
        brand={brand}
        forceMobile={forceMobile ? true : undefined}
      >
        {content()}
      </NativeShell>
    );
  }
  if (shellName === "unified") {
    return (
      <UnifiedShell
        items={items}
        activeId={route()}
        onNavigate={(id) => route.set(id)}
        onItemIntent={onIntent}
        onBack={backProp()}
        onCollapsedChange={() => collapses.update((n) => n + 1)}
        brand={brand}
      >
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
      onBack={backProp()}
      brand={brand}
    >
      {content()}
    </AppShell>
  );
}

mount(() => (
  <View style={{ flex: 1 }}>
    <View style={{ flex: 1 }}><If when={mounted()}><Harness /></If></View>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, padding: 4 }}>
      <Btn label="Handle back" size="sm" kind="secondary" onPress={() => backHandled.set(true)} />
      <Btn label="Pass back" size="sm" kind="secondary" onPress={() => backHandled.set(false)} />
      <Btn label="Toggle shell" size="sm" kind="secondary" onPress={() => mounted.set(!mounted())} />
      <Text testID="back-calls">{String(backCalls())}</Text>
      <Text testID="back-handled">{String(backHandled())}</Text>
      <Text testID="back-collapses">{String(collapses())}</Text>
    </View>
    {log()}
  </View>
));
