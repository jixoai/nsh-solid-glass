// The unified-toolbar shell fixture: a no-top-bar sidebar/detail layout whose
// native controls float above the sidebar or main content and migrate when the
// sidebar collapses. `unified-shell.test.tsx` opens this entry to prove the
// geometry, binary sidebar states, control placement and slots.

import { colorScheme, mount, signal, Text, token } from "nsh";
import type { ShellItem } from "./layout";
import { UnifiedShell } from "./unified-shell";

const items: ShellItem[] = [
  { id: "inbox", title: "Inbox", icon: "inbox", group: "Mailbox", detail: "12 unread", count: 12 },
  { id: "sent", title: "Sent", icon: "send", group: "Mailbox" },
  { id: "archive", title: "Archive", icon: "archive", group: "Other" },
  { id: "settings", title: "Settings", icon: "settings", group: "Other" },
];

const route = signal("inbox");
const collapses = signal(0);
const reportedScheme = signal(colorScheme());

function Harness() {
  return (
    <UnifiedShell
      items={items}
      activeId={route()}
      onNavigate={(id) => route.set(id)}
      brand={{ name: "Northwind", subtitle: "Mail", glyph: "N" }}
      title={route() === "inbox" ? "Inbox" : undefined}
      headerMeta={
        <>
          <Text testID="unified-meta">meta</Text>
          <Text testID="unified-collapse-count">{String(collapses())}</Text>
          <Text testID="unified-reported-scheme">{reportedScheme()}</Text>
        </>
      }
      headerActions={<Text testID="unified-action">action</Text>}
      sidebarHeader={<Text testID="unified-sidebar-slot">slot</Text>}
      sidebarSearch={<Text testID="unified-sidebar-search-slot">Find</Text>}
      toolbarLeading={<Text testID="unified-leading">leading</Text>}
      onCollapsedChange={() => collapses.set(collapses() + 1)}
      onAppearanceChange={(scheme) => reportedScheme.set(scheme)}
      renderPage={(id) => (
        <Text testID="unified-page" style={{ color: token("foreground") }}>
          Page of {id}
        </Text>
      )}
    />
  );
}

mount(Harness);
