// The fallback consumer: an embedding host without a system material (GPUI) passes.
// `layout.test.ts` opens this entry to prove the defaults (title/subtitle from
// the active item, brand, status dock) and the navigation contract. It is a test fixture, not an export.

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
    <AppShell items={items} activeId={route()} onNavigate={(id) => route.set(id)}>
      <Text testID="harness-content">Content of {route()}</Text>
      <GroundReadout />
    </AppShell>
  );
}

mount(Harness);
