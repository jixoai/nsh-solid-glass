// The appearance callback consumer for the glass layout: `layout.test.ts`
// opens this entry to prove the built-in sun/moon toggle reports the scheme it
// switched to. It is a test fixture, not an export.

import { mount, signal, Text } from "nsh";
import { AppShell, type ShellItem } from "./layout";

const items: ShellItem[] = [
  { id: "alpha", title: "Alpha", icon: "check", group: "First" },
  { id: "beta", title: "Beta", icon: "x", group: "Second" },
];

const appearance = signal<"light" | "dark">("dark");

function Harness() {
  return (
    <AppShell
      items={items}
      activeId="alpha"
      onNavigate={() => {}}
      onAppearanceChange={(scheme) => appearance.set(scheme)}
      statusRight={<Text testID="layout-appearance-readout">Appearance: {appearance()}</Text>}
    >
      <Text testID="layout-content">Content</Text>
    </AppShell>
  );
}

mount(Harness);
