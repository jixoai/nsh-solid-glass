// The floating-canvas consumer with both optional panels; `collapseBelow` is
// the default 1100 so the test can cross the threshold by resizing. Test
// fixture, not an export.

import { mount, signal, Text } from "nsh";
import { AppShell, type ShellItem } from "./layout";

const items: ShellItem[] = [
  { id: "alpha", title: "Alpha", icon: "check", group: "First", detail: "Alpha detail" },
  { id: "beta", title: "Beta", icon: "x", group: "Second" },
];

const route = signal("alpha");

function Harness() {
  return (
    <AppShell
      items={items}
      activeId={route()}
      onNavigate={(id) => route.set(id)}
      floatingCanvas
      floatingPanels={{
        bottom: <Text testID="panel-bottom-content">Bottom panel</Text>,
        right: <Text testID="panel-right-content">Right panel</Text>,
        bottomHeight: 160,
        rightWidth: 240,
      }}
    >
      <Text testID="harness-content">Content of {route()}</Text>
    </AppShell>
  );
}

mount(Harness);
