// The classic NativeShell over a Windows 11 Mica window (`windowBackdrop="window"`):
// the sidebar, sidebar top band, toolbar and toolbar band wear the 40% wash over
// the window's own material with no per-view host blur. The first-level nav
// stays in the left sidebar on Windows (no horizontal top strip).
// `native-shell.test.tsx` opens this entry on Windows and macOS. Test fixture,
// not an export.

import { mount, signal, Text } from "nsh";
import type { ShellItem } from "./layout";
import { NativeShell } from "./native-shell";

const items: ShellItem[] = [
  { id: "inbox", title: "Inbox", icon: "inbox", group: "Mailbox", detail: "12 unread", count: 12 },
  { id: "sent", title: "Sent", icon: "send", group: "Mailbox" },
  { id: "settings", title: "Settings", icon: "settings", group: "Other" },
];

const route = signal("inbox");

function Harness() {
  return (
    <NativeShell
      items={items}
      activeId={route()}
      onNavigate={(id) => route.set(id)}
      brand={{ name: "Northwind", subtitle: "Mail", glyph: "N" }}
      windowBackdrop="window"
      statusLeft={<Text>Ready</Text>}
      renderPage={(id) => <Text testID="native-page">Page of {id}</Text>}
    />
  );
}

mount(Harness);
