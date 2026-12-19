// The floating-canvas fallback consumer: an embedding host without a system
// material passes nativeGlass={false} and gets the opaque chrome. Test fixture,
// not an export.

import { mount, signal, Text } from "nsh";
import { AppShell, type ShellItem } from "./layout";

const items: ShellItem[] = [
  { id: "alpha", title: "Alpha", icon: "check", group: "First" },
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
      nativeGlass={false}
    >
      <Text testID="harness-content">Content of {route()}</Text>
    </AppShell>
  );
}

mount(Harness);
