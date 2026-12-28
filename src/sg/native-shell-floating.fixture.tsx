// The native-app floating-canvas consumer: one chrome, one card, both optional
// panels and a status bar. `native-shell.test.tsx` opens this entry to prove the
// opt-in structure, panel threshold, navigation and status placement. It
// imports only nsh and `src/sg`, never the demo registry.

import { mount, signal, Text } from "nsh";
import type { ShellItem } from "./layout";
import { NativeShell } from "./native-shell";
import { pageGround } from "./ground";

const items: ShellItem[] = [
  { id: "inbox", title: "Inbox", icon: "inbox", group: "Mailbox", detail: "12 unread", count: 12 },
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
    <NativeShell
      items={items}
      activeId={route()}
      onNavigate={(id) => route.set(id)}
      brand={{ name: "Northwind", subtitle: "Mail", glyph: "N" }}
      statusLeft={<Text testID="floating-status">Ready</Text>}
      floatingCanvas
      floatingPanels={{
        bottom: <Text testID="floating-panel-bottom">Bottom timeline</Text>,
        right: <Text testID="floating-panel-right">Right inspector</Text>,
        bottomHeight: 140,
        rightWidth: 220,
      }}
      renderPage={(id) => (
        <>
          <Text testID="floating-page">Page of {id}</Text>
          <GroundReadout />
        </>
      )}
    />
  );
}

mount(Harness);
