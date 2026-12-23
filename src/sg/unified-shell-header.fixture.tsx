// The UnifiedShell header-slot press regression (issue #141 resize follow-up):
// toolbar leading, header meta/actions and the sidebar header hold real `Btn`
// controls that report their press into the content readout. The unified bar
// arguments (`sidebarWidth()`, `narrow()`, `sidebarShown()`) are layout
// values, so resizing the window across breakpoints re-runs the bar frame and
// must keep the native `TitleBar` host and its slot children mounted.
// `unified-shell-header.test.tsx` opens this entry headless (and can be run
// with `nsh test --target macos` to prove the same on the native host).
// It imports only nsh and `src/sg`, never the demo registry.

import { mount, signal, Text } from "nsh";
import type { ShellItem } from "./layout";
import { UnifiedShell } from "./unified-shell";
import { Btn } from "./ui";

const items: ShellItem[] = [
  { id: "inbox", title: "Inbox", icon: "inbox", group: "Mailbox" },
  { id: "sent", title: "Sent", icon: "send", group: "Mailbox" },
];

const route = signal("inbox");
const log = signal("none");

function Harness() {
  return (
    <UnifiedShell
      items={items}
      activeId={route()}
      onNavigate={(id) => route.set(id)}
      brand={{ name: "Northwind", subtitle: "Mail", glyph: "N" }}
      toolbarLeading={<Btn kind="ghost" size="sm" icon="chevron-left" accessibilityLabel="Back" onPress={() => log.set("back")} />}
      headerMeta={<Btn kind="ghost" size="sm" label="Meta" onPress={() => log.set("meta")} />}
      headerActions={<Btn kind="ghost" size="sm" label="Action" onPress={() => log.set("action")} />}
      sidebarHeader={<Btn kind="ghost" size="sm" label="Side" onPress={() => log.set("side")} />}
    >
      <Text testID="unified-header-log">Log: {log()}</Text>
    </UnifiedShell>
  );
}

mount(Harness);
