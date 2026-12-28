// The smallest native-app consumer: no demo registry, no demo copy. The
// tests in `native-shell.test.ts` open this entry to prove the grouped
// sidebar, counts, selection, collapse, toolbar slots and the phone bottom
// bar with its More sheet. It is a test fixture, not an export.

import { mount, signal, Text } from "nsh";
import type { ShellItem } from "./layout";
import { NativeShell } from "./native-shell";
import { pageGround } from "./ground";
import { Btn, Chip, Kbd } from "./ui";

const items: ShellItem[] = [
  { id: "inbox", title: "Inbox", icon: "inbox", group: "Mailbox", detail: "12 unread", count: 12 },
  { id: "sent", title: "Sent", icon: "send", group: "Mailbox" },
  { id: "drafts", title: "Drafts", icon: "star", group: "Mailbox", count: 3 },
  { id: "junk", title: "Junk", icon: "trash", group: "Mailbox", count: 5 },
  { id: "archive", title: "Archive", icon: "archive", group: "Other" },
  { id: "settings", title: "Settings", icon: "settings", group: "Other" },
];

const route = signal("inbox");

function GroundReadout() {
  return <Text testID="ground-readout">{`ground=${pageGround().length}`}</Text>;
}

function Harness() {
  return (
    <NativeShell
      items={items}
      activeId={route()}
      onNavigate={(id) => route.set(id)}
      brand={{ name: "Northwind", subtitle: "Mail", glyph: "N" }}
      sidebarHeader={<Chip label="Beta" tone="secondary" />}
      sidebarSearch={<Chip label="Quick search" tone="outline" />}
      toolbarLeading={<Btn kind="ghost" size="sm" icon="chevron-left" accessibilityLabel="Back" />}
      toolbarActions={<Btn kind="ghost" size="sm" icon="refresh-cw" accessibilityLabel="Refresh" />}
      toolbarSearch={<Kbd label="⌘K" />}
      headerMeta={<Chip label="Northwind 2.0" tone="secondary" />}
    >
      <Text testID="native-content-text">Content of {route()}</Text>
      <GroundReadout />
    </NativeShell>
  );
}

mount(Harness);
