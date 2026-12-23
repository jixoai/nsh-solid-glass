// The NativeShell header-slot consumer: toolbar leading/actions and header
// meta/actions holding real `Btn` controls that report their press into the
// content readout. `native-shell-header.test.tsx` opens this entry headless and
// on the native macOS host (`nsh test --target macos`) to prove slot buttons
// keep their presses without relying on `modules` stand-ins (issue #141).
// It imports only nsh and `src/sg`, never the demo registry.

import { mount, signal, Text } from "nsh";
import type { ShellItem } from "./layout";
import { NativeShell } from "./native-shell";
import { Btn } from "./ui";

const items: ShellItem[] = [
  { id: "inbox", title: "Inbox", icon: "inbox", group: "Mailbox" },
  { id: "sent", title: "Sent", icon: "send", group: "Mailbox" },
];

const route = signal("inbox");
const log = signal("none");

function Harness() {
  return (
    <NativeShell
      items={items}
      activeId={route()}
      onNavigate={(id) => route.set(id)}
      brand={{ name: "Northwind", subtitle: "Mail", glyph: "N" }}
      toolbarLeading={<Btn kind="ghost" size="sm" icon="chevron-left" accessibilityLabel="Back" onPress={() => log.set("back")} />}
      toolbarActions={<Btn kind="ghost" size="sm" icon="refresh-cw" accessibilityLabel="Refresh" onPress={() => log.set("refresh")} />}
      headerMeta={<Btn kind="ghost" size="sm" label="Meta" onPress={() => log.set("meta")} />}
      headerActions={<Btn kind="ghost" size="sm" label="Action" onPress={() => log.set("action")} />}
    >
      <Text testID="native-header-log">Log: {log()}</Text>
    </NativeShell>
  );
}

mount(Harness);
