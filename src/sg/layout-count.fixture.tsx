// The AppShell count consumer: `ShellItem.count` renders a trailing count in
// the glass rail, matching the native shell's sidebar row. `shell-parity.test.tsx`
// opens this entry; it imports only nsh and `src/sg`.

import { mount, signal, Text } from "nsh";
import { AppShell, type ShellItem } from "./layout";

const items: ShellItem[] = [
  { id: "inbox", title: "Inbox", icon: "inbox", group: "Mailbox", count: 12 },
  { id: "drafts", title: "Drafts", icon: "send", group: "Mailbox", count: "3" },
  { id: "archive", title: "Archive", icon: "archive", group: "Mailbox", badge: "New" },
];

const route = signal("inbox");

function Harness() {
  return (
    <AppShell items={items} activeId={route()} onNavigate={(id) => route.set(id)}>
      <Text testID="layout-count-content">Content of {route()}</Text>
    </AppShell>
  );
}

mount(Harness);
