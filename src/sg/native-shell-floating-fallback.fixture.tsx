// The native-app floating fallback: an embedding host without a system
// material passes nativeGlass={false} and gets the opaque chrome. Test fixture,
// not an export.

import { mount, signal, Text } from "nsh";
import type { ShellItem } from "./layout";
import { NativeShell } from "./native-shell";

const items: ShellItem[] = [
  { id: "inbox", title: "Inbox", icon: "inbox", group: "Mailbox" },
  { id: "sent", title: "Sent", icon: "send", group: "Mailbox" },
];

const route = signal("inbox");

function Harness() {
  return (
    <NativeShell items={items} activeId={route()} onNavigate={(id) => route.set(id)} floatingCanvas nativeGlass={false}>
      <Text testID="native-content-text">Content of {route()}</Text>
    </NativeShell>
  );
}

mount(Harness);
