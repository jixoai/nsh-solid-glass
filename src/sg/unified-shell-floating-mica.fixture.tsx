// The unified-shell floating canvas over a Windows 11 Mica window
// (`windowBackdrop="window"`): the full-window chrome layer wears the 40% wash
// over the window's own material with no per-view host blur, the docked
// sidebar and main draw no fill over the chrome, and the main card keeps its
// opaque readable fill. `unified-shell.test.tsx` opens this entry on Windows
// and macOS. Test fixture, not an export.

import { mount, signal, Text } from "nsh";
import type { ShellItem } from "./layout";
import { UnifiedShell } from "./unified-shell";

const items: ShellItem[] = [
  { id: "inbox", title: "Inbox", icon: "inbox", group: "Mailbox", detail: "12 unread", count: 12 },
  { id: "sent", title: "Sent", icon: "send", group: "Mailbox" },
  { id: "settings", title: "Settings", icon: "settings", group: "Other" },
];

const route = signal("inbox");

function Harness() {
  return (
    <UnifiedShell
      items={items}
      activeId={route()}
      onNavigate={(id) => route.set(id)}
      brand={{ name: "Northwind", subtitle: "Mail", glyph: "N" }}
      floatingCanvas
      windowBackdrop="window"
      renderPage={(id) => <Text testID="unified-mica-floating-page">Page of {id}</Text>}
    />
  );
}

mount(Harness);
