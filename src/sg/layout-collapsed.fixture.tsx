// The collapsed-rail consumer: AppShell with `defaultCollapsed` and
// `onCollapsedChange`. `layout.test.ts` opens this entry to prove the rail
// starts collapsed, the dock readout follows, and toggles report the new state.

import { mount, signal, Text } from "nsh";
import { AppShell, type ShellItem } from "./layout";

const items: ShellItem[] = [
  { id: "alpha", title: "Alpha", icon: "check", group: "First", detail: "Alpha detail" },
  { id: "beta", title: "Beta", icon: "x", group: "Second" },
];

const route = signal("alpha");
const reported = signal("none");

function Harness() {
  return (
    <AppShell
      items={items}
      activeId={route()}
      onNavigate={(id) => route.set(id)}
      defaultCollapsed
      onCollapsedChange={(collapsed) => reported.set(String(collapsed))}
      statusRight={<Text testID="collapsed-state">{`Collapsed: ${reported()}`}</Text>}
    >
      <Text testID="harness-content">Content of {route()}</Text>
    </AppShell>
  );
}

mount(Harness);
