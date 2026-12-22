// The floating Glass Shell over a Windows 11 Mica window (`windowBackdrop="window"`):
// the floating chrome layer paints the 40% wash over the window's own material
// with no per-view blur and the card keeps its opaque readable fill.
// `layout.test.ts` opens this entry on Windows and macOS. Test fixture, not an export.

import { mount, signal, Text } from "nsh";
import { AppShell, type ShellItem } from "./layout";

const items: ShellItem[] = [
  { id: "alpha", title: "Alpha", icon: "check", group: "First", detail: "Alpha detail" },
  { id: "beta", title: "Beta", icon: "x", group: "Second" },
  { id: "gamma", title: "Gamma", icon: "minus", group: "First" },
];

const route = signal("alpha");

function Harness() {
  return (
    <AppShell items={items} activeId={route()} onNavigate={(id) => route.set(id)} floatingCanvas windowBackdrop="window">
      <Text testID="harness-content">Content of {route()}</Text>
    </AppShell>
  );
}

mount(Harness);
