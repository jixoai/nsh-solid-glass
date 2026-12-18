import { colorScheme, setColorScheme, Text, token, View } from "nsh";
import { AppShell as SgAppShell, type ShellItem } from "../sg/layout";
import { Btn, Chip, Kbd } from "../sg/ui";
import { corners } from "../sg/materials";
import { nav, pages } from "../pages/registry";

// The demo's gallery, projected onto the public layout's nav contract. Groups
// and active state are the layout's job; this file only says what the demo has.
const items: ShellItem[] = pages.map((page) => ({
  id: page.id,
  title: page.title,
  icon: page.icon,
  group: page.group,
  detail: page.detail,
}));

const brand = { name: "Solid Glass", subtitle: "NSH · Theme demo" };

/**
 * The demo shell: the public `AppShell` plus this gallery's nav, copy, chips
 * and status. Everything visual and responsive lives in `src/sg/layout.tsx`,
 * which is the code consumer apps import.
 */
export function AppShell() {
  return (
    <SgAppShell
      items={items}
      activeId={nav.route()}
      onNavigate={(id) => nav.go(id)}
      brand={brand}
      renderPage={(id) => (pages.find((page) => page.id === id) ?? pages[0]).render()}
      title={nav.page().title}
      subtitle={nav.page().detail}
      headerMeta={
        <>
          <Chip label="NSH 0.10.0" tone="outline" />
          <Chip label={colorScheme()} tone="secondary" />
          <Kbd label="⌘K" />
        </>
      }
      headerActions={
        <Btn
          kind="ghost"
          size="sm"
          icon={colorScheme() === "dark" ? "sun" : "moon"}
          accessibilityLabel={colorScheme() === "dark" ? "Switch to light appearance" : "Switch to dark appearance"}
          onPress={() => setColorScheme(colorScheme() === "dark" ? "light" : "dark")}
        />
      }
      statusLeft={
        <>
          <View style={{ width: 6, height: 6, ...corners(999), backgroundColor: token("success") }} />
          <Text style={{ fontSize: 10.5, color: token("muted-foreground"), numberOfLines: 1 }}>nsh 0.10.0 · live</Text>
        </>
      }
      statusRight={<Text style={{ fontSize: 10.5, color: token("muted-foreground"), numberOfLines: 1 }}>{nav.page().title}</Text>}
    >
      {nav.page().render()}
    </SgAppShell>
  );
}
