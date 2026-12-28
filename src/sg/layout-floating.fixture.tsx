// The floating-canvas consumer without panels: one chrome layer and one
// floating content card. `layout.test.ts` opens this entry to prove the opt-in
// structure and that the classic shell stays the default. Test fixture, not an export.

import { mount, signal, Text } from "nsh";
import { AppShell, type ShellItem } from "./layout";
import { pageGround } from "./ground";

const items: ShellItem[] = [
  { id: "alpha", title: "Alpha", icon: "check", group: "First", detail: "Alpha detail" },
  { id: "beta", title: "Beta", icon: "x", group: "Second" },
  { id: "gamma", title: "Gamma", icon: "minus", group: "First" },
];

const route = signal("alpha");

function GroundReadout() {
  return <Text testID="ground-readout">{`ground=${pageGround().length}`}</Text>;
}

function Harness() {
  return (
    <AppShell items={items} activeId={route()} onNavigate={(id) => route.set(id)} floatingCanvas>
      <Text testID="harness-content">Content of {route()}</Text>
      <GroundReadout />
    </AppShell>
  );
}

mount(Harness);
