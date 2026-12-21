// The NativeShell status-bar toggle consumer: status slots provided while
// `showStatusBar` flips between shown and hidden through the page.
// `shell-parity.test.tsx` opens this entry.

import { mount, signal, Text, View } from "nsh";
import type { ShellItem } from "./layout";
import { NativeShell } from "./native-shell";
import { Btn } from "./ui";

const items: ShellItem[] = [
  { id: "inbox", title: "Inbox", icon: "inbox", group: "Mailbox" },
  { id: "sent", title: "Sent", icon: "send", group: "Mailbox" },
];

const route = signal("inbox");
const show = signal(true);

function Harness() {
  return (
    <NativeShell
      items={items}
      activeId={route()}
      onNavigate={(id) => route.set(id)}
      showStatusBar={show()}
      statusLeft={<Text testID="native-status-left">Ready</Text>}
      statusRight={<Text testID="native-status-right">40 items</Text>}
    >
      <View style={{ gap: 8 }}>
        <Text testID="native-status-toggle-state">{show() ? "shown" : "hidden"}</Text>
        <Btn label="Hide status" size="sm" kind="secondary" onPress={() => show.set(false)} />
        <Btn label="Show status" size="sm" kind="secondary" onPress={() => show.set(true)} />
      </View>
    </NativeShell>
  );
}

mount(Harness);
