// The AppShell parity slots consumer: `sidebarSearch` in the rail's search
// overlay header (the brand lives in the top bar), `toolbarLeading` between the
// brand and the title, `showStatusBar={false}` with status slots present.
// `shell-parity.test.tsx` opens this entry.

import { mount, signal, Text } from "nsh";
import { AppShell, type ShellItem } from "./layout";

const items: ShellItem[] = [
  { id: "inbox", title: "Inbox", icon: "inbox", group: "Mailbox", count: 12 },
  { id: "sent", title: "Sent", icon: "send", group: "Mailbox" },
];

const route = signal("inbox");

function Harness() {
  return (
    <AppShell
      items={items}
      activeId={route()}
      onNavigate={(id) => route.set(id)}
      sidebarSearch={<Text testID="layout-search-slot">Quick search</Text>}
      toolbarLeading={<Text testID="layout-leading">Back</Text>}
      statusLeft={<Text testID="layout-status-left">Ready</Text>}
      showStatusBar={false}
    >
      <Text testID="layout-slots-content">Content of {route()}</Text>
    </AppShell>
  );
}

mount(Harness);
