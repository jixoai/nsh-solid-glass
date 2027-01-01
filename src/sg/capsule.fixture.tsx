// The toolbar capsule selected-radius fixture: three `Btn` actions in
// `toolbarActions` (selected first / middle / last via `NSH_SG_CAPSULE_SELECT`
// = `one` | `two` | `three` | `none`), an `IconButton` in `toolbarLeading`
// (selected via `NSH_SG_CAPSULE_ICON=1`) and two plain buttons outside any
// capsule (`plain-selected`, for the default-radius control). A test fixture,
// not an export.

import { mount, signal, Text, View } from "nsh";
import process from "process";
import { IconButton } from "./kit/base";
import { NativeShell, type ShellItem } from "./native-shell";
import { Btn } from "./ui";

const items: ShellItem[] = [
  { id: "alpha", title: "Alpha", icon: "check", group: "First", detail: "Alpha detail" },
  { id: "beta", title: "Beta", icon: "x", group: "Second" },
];

const route = signal("alpha");
const picked = signal("one");
const plain = signal(true);

let initial = "one";
let iconSelected = false;
try {
  const value = process.env?.NSH_SG_CAPSULE_SELECT ?? "";
  if (value === "one" || value === "two" || value === "three" || value === "none") initial = value;
  iconSelected = process.env?.NSH_SG_CAPSULE_ICON === "1";
} catch {
  // embedded build: default selections apply
}
picked.set(initial);

function Harness() {
  return (
    <NativeShell
      items={items}
      activeId={route()}
      onNavigate={(id) => route.set(id)}
      brand={{ name: "Northwind", subtitle: "Mail" }}
      toolbarLeading={
        <IconButton
          testID="capsule-leading-icon"
          icon="chevron-left"
          size="sm"
          accessibilityLabel="Back"
          selected={iconSelected}
          onPress={() => picked.set("back")}
        />
      }
      toolbarActions={
        <>
          <Btn testID="capsule-one" kind="ghost" size="sm" icon="bell" accessibilityLabel="Alerts" selected={picked() === "one"} onPress={() => picked.set("one")} />
          <Btn testID="capsule-two" kind="secondary" size="sm" icon="command" accessibilityLabel="Command" selected={picked() === "two"} onPress={() => picked.set("two")} />
          <Btn testID="capsule-three" kind="ghost" size="sm" icon="volume" accessibilityLabel="Sound" selected={picked() === "three"} onPress={() => picked.set("three")} />
        </>
      }
    >
      <View testID="plain-box" style={{ flexDirection: "row", gap: 6 }}>
        <Btn testID="plain-selected" kind="ghost" size="sm" label="Plain" selected={plain()} onPress={() => plain.set(!plain())} />
        <Btn testID="plain-unselected" kind="ghost" size="sm" label="Idle" />
      </View>
      <Text testID="brand-content">Content of {route()}</Text>
      <Text testID="capsule-selection">Selected: {picked()}</Text>
    </NativeShell>
  );
}

mount(Harness);
