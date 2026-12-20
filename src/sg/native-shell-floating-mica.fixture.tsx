// The native-app floating canvas with a window-level system backdrop
// (`windowBackdrop="window"`, Windows 11 Mica): one chrome wash over the
// material and one opaque readable card. `native-shell.test.tsx` opens this
// entry on Windows and macOS to prove the Windows-only chrome wash and the
// unchanged other platforms. Test fixture, not an export.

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
      floatingCanvas
      windowBackdrop="window"
      renderPage={(id) => <Text testID="mica-page">Page of {id}</Text>}
    />
  );
}

mount(Harness);
