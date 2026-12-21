// The smallest consumer of the Command wrapper: one palette with autoFocus,
// a caller prefix/suffix and a loading toggle, beside a default palette. The
// test drives Escape, typing, loading and the search slots against real state
// readouts. It is a test fixture, not an export.

import { mount, signal, Text, token, View } from "nsh";
import { Button } from "nsh/base";
import { Command, type CommandAction } from "./overlays";

const items: CommandAction[] = [
  { id: "install", label: "Install kit", group: "Actions", icon: "download", keywords: ["add", "component"] },
  { id: "settings", label: "Open settings", group: "Navigate", icon: "settings", keywords: ["preferences"] },
];

const loading = signal(false);
const autoFocusState = signal("none");
const defaultFocusState = signal("none");
const autoCancels = signal(0);
const defaultCancels = signal(0);

function Harness() {
  return (
    <View style={{ padding: 16, gap: 12, backgroundColor: token("background") }}>
      <View testID="cmd-auto-wrap" onFocusIn={() => autoFocusState.set("focused")} onFocusOut={() => autoFocusState.set("blurred")}>
        <Command
          testID="cmd-auto"
          items={items}
          autoFocus
          loading={loading()}
          placeholder="Type a command"
          accessibilityLabel="Auto commands"
          searchAccessibilityLabel="Search auto"
          emptyText="No matching command"
          onCancel={() => autoCancels.update((count) => count + 1)}
          searchPrefix={<Text testID="custom-prefix">custom prefix</Text>}
          searchSuffix={<Text testID="custom-suffix">custom suffix</Text>}
          width={260}
        />
      </View>
      <View testID="cmd-default-wrap" onFocusIn={() => defaultFocusState.set("focused")} onFocusOut={() => defaultFocusState.set("blurred")}>
        <Command
          testID="cmd-default"
          items={items}
          placeholder="Type a command"
          accessibilityLabel="Default commands"
          searchAccessibilityLabel="Search default"
          emptyText="No matching command"
          onCancel={() => defaultCancels.update((count) => count + 1)}
          width={260}
        />
      </View>
      <Button accessibilityLabel="Toggle loading" testID="toggle-loading" onPress={() => loading.set(!loading())}>
        <Text style={{ fontSize: 12.5, color: token("foreground") }}>Toggle loading</Text>
      </Button>
      <Text testID="auto-focus">auto focus={autoFocusState()}</Text>
      <Text testID="default-focus">default focus={defaultFocusState()}</Text>
      <Text testID="auto-cancels">auto cancels={autoCancels()}</Text>
      <Text testID="default-cancels">default cancels={defaultCancels()}</Text>
    </View>
  );
}

mount(Harness);
