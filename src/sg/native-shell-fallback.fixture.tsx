// The classic native-app fallback consumer: an embedding host without a system
// material (GPUI) passes nativeGlass={false}; `native-shell.test.tsx` opens this
// entry to prove the sidebar top band and the drawer wrapper paint the fallback
// fill instead of leaving them material-only. Test fixture, not an export.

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
    <NativeShell items={items} activeId={route()} onNavigate={(id) => route.set(id)} nativeGlass={false}>
      <Text testID="native-content-text">Content of {route()}</Text>
    </NativeShell>
  );
}

mount(Harness);
