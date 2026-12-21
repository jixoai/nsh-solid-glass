// The NativeShell collapsed-state consumer: `defaultCollapsed` and the shared
// `onCollapsedChange` callback on the native sidebar. `shell-parity.test.tsx`
// opens this entry; it imports only nsh and `src/sg`.

import { mount, signal, Text } from "nsh";
import type { ShellItem } from "./layout";
import { NativeShell } from "./native-shell";

const items: ShellItem[] = [
  { id: "inbox", title: "Inbox", icon: "inbox", group: "Mailbox", count: 12 },
  { id: "sent", title: "Sent", icon: "send", group: "Mailbox" },
];

const route = signal("inbox");
const reported = signal("none");

function Harness() {
  return (
    <NativeShell
      items={items}
      activeId={route()}
      onNavigate={(id) => route.set(id)}
      brand={{ name: "Northwind", subtitle: "Mail", glyph: "N" }}
      defaultCollapsed
      onCollapsedChange={(collapsed) => reported.set(String(collapsed))}
      statusLeft={<Text testID="native-collapsed-state">{`Collapsed: ${reported()}`}</Text>}
    >
      <Text testID="native-content-text">Content of {route()}</Text>
    </NativeShell>
  );
}

mount(Harness);
