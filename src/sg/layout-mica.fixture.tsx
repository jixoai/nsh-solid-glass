// The classic Glass Shell over a Windows 11 Mica window (`windowBackdrop="window"`):
// the bar and docked rail wear the 40% wash over the window's own material and
// mount no per-view host blur. `layout.test.ts` opens this entry on Windows and
// macOS to prove the Windows-only wash and the unchanged other platforms.
// Test fixture, not an export.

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
    <AppShell items={items} activeId={route()} onNavigate={(id) => route.set(id)} windowBackdrop="window">
      <Text testID="harness-content">Content of {route()}</Text>
    </AppShell>
  );
}

mount(Harness);
