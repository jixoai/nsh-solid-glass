// The unified-shell floating-canvas consumer: one chrome layer, one main card
// with optional right/bottom panels and the shared status slots.
// `shell-parity.test.tsx` opens this entry; it imports only nsh and `src/sg`.

import { mount, signal, Text } from "nsh";
import type { ShellItem } from "./layout";
import { UnifiedShell } from "./unified-shell";
import { pageGround } from "./ground";

const items: ShellItem[] = [
  { id: "inbox", title: "Inbox", icon: "inbox", group: "Mailbox", count: 12 },
  { id: "sent", title: "Sent", icon: "send", group: "Mailbox" },
  { id: "archive", title: "Archive", icon: "archive", group: "Other" },
  { id: "settings", title: "Settings", icon: "settings", group: "Other" },
];

const route = signal("inbox");

function GroundReadout() {
  return <Text testID="ground-readout">{`ground=${pageGround().length}`}</Text>;
}

function Harness() {
  return (
    <UnifiedShell
      items={items}
      activeId={route()}
      onNavigate={(id) => route.set(id)}
      brand={{ name: "Northwind", subtitle: "Mail", glyph: "N" }}
      floatingCanvas
      statusLeft={<Text testID="unified-status-left">Ready</Text>}
      statusRight={<Text testID="unified-status-right">40 items</Text>}
      floatingPanels={{
        bottom: <Text testID="unified-panel-bottom-content">Bottom panel</Text>,
        right: <Text testID="unified-panel-right-content">Right panel</Text>,
        bottomHeight: 140,
        rightWidth: 220,
      }}
      sidebarSearch={<Text testID="unified-search-slot">Quick search</Text>}
      renderPage={(id) => (
        <>
          <Text testID="unified-floating-page" style={{ color: "#123456" }}>
            Page of {id}
          </Text>
          <GroundReadout />
        </>
      )}
    />
  );
}

mount(Harness);
