// The header-brand consumer: the same three shells (AppShell, NativeShell,
// UnifiedShell) with a unique brand copy, a `brandMode` switch and slot
// probes, so a test proves where the brand renders and how the title is
// centered. The shell is chosen with `NSH_SG_BRAND_SHELL` (`native` /
// `unified`, else the glass shell); the brand mode with `NSH_SG_BRAND_MODE`
// (`none` / `logo` / `full`, default `full`); `NSH_SG_BRAND_COLLAPSED=1` starts
// the rail/sidebar collapsed. A test fixture, not an export.

import { mount, signal, Text, View } from "nsh";
import process from "process";
import { AppShell, type ShellItem } from "./layout";
import { NativeShell } from "./native-shell";
import { UnifiedShell } from "./unified-shell";
import type { ShellBrandMode } from "./shell-core";

const items: ShellItem[] = [
  { id: "alpha", title: "Alpha", icon: "check", group: "First", detail: "Alpha detail" },
  { id: "beta", title: "Beta", icon: "x", group: "Second" },
];

const route = signal("alpha");
const brand = { name: "Northwind", subtitle: "Mail" };
// Long brand names prove the sidebar panes shrink/ellipsize the name column
// instead of overflowing the pane (a long name must clip inside the brand
// wrapper while the mark itself keeps its width).
const longBrand = { name: "Northwind International Freight and Logistics", subtitle: "Enterprise Mail" };
const longNativeBrand = { name: "Northwind Mail Archive", subtitle: "Enterprise Mail" };

let shellName = "";
let brandMode: ShellBrandMode | undefined;
let collapsed = false;
let withSlot = false;
let wideSlot = false;
let longName = false;
let realisticSlots = false;
const slotNode = () => <Text testID="brand-sidebar-header">Header slot</Text>;
// A wide slot (75 pt text + padding, wider than the 48 pt reserve) proves the
// slot container clips/ellipsizes while the mark keeps its width.
const wideSlotNode = () => (
  <View testID="brand-wide-slot" style={{ paddingHorizontal: 8, flexDirection: "row", alignItems: "center" }}>
    <Text testID="brand-wide-slot-text" style={{ fontSize: 13 }}>Header slot long text</Text>
  </View>
);
try {
  shellName = process.env?.NSH_SG_BRAND_SHELL ?? "";
  const mode = process.env?.NSH_SG_BRAND_MODE ?? "";
  brandMode = mode === "none" || mode === "logo" || mode === "full" ? mode : undefined;
  collapsed = process.env?.NSH_SG_BRAND_COLLAPSED === "1";
  withSlot = process.env?.NSH_SG_BRAND_SLOT === "1";
  wideSlot = process.env?.NSH_SG_BRAND_WIDE_SLOT === "1";
  longName = process.env?.NSH_SG_BRAND_LONG === "1";
  realisticSlots = process.env?.NSH_SG_BRAND_SLOTS === "1";
} catch {
  // no environment in an embedded build: the glass shell and the default mode apply
}

function Harness() {
  if (shellName === "native") {
    return (
      <NativeShell
        items={items}
        activeId={route()}
        onNavigate={(id) => route.set(id)}
        brand={longName ? longNativeBrand : brand}
        brandMode={brandMode}
        defaultCollapsed={collapsed ? true : undefined}
        title="Alpha"
        subtitle="Alpha detail"
        headerActions={<Text testID="brand-actions">Actions</Text>}
        headerMeta={realisticSlots ? <Text testID="brand-meta">Meta</Text> : undefined}
        toolbarActions={
          realisticSlots ? (
            <>
              <Text testID="brand-action-one">One</Text>
              <Text testID="brand-action-two">Two</Text>
            </>
          ) : undefined
        }
        toolbarSearch={realisticSlots ? <Text testID="brand-toolbar-search">Search</Text> : undefined}
        sidebarHeader={wideSlot ? wideSlotNode() : withSlot ? slotNode() : undefined}
        sidebarSearch={<Text testID="brand-search">Search</Text>}
      >
        <Text testID="brand-content">Content of {route()}</Text>
      </NativeShell>
    );
  }
  if (shellName === "unified") {
    return (
      <UnifiedShell
        items={items}
        activeId={route()}
        onNavigate={(id) => route.set(id)}
        brand={longName ? longBrand : brand}
        brandMode={brandMode}
        defaultCollapsed={collapsed ? true : undefined}
        title="Alpha"
        subtitle="Alpha detail"
        headerActions={<Text testID="brand-actions">Actions</Text>}
        sidebarHeader={wideSlot ? wideSlotNode() : withSlot ? slotNode() : undefined}
        sidebarSearch={<Text testID="brand-search">Search</Text>}
      >
        <Text testID="brand-content">Content of {route()}</Text>
      </UnifiedShell>
    );
  }
  return (
    <AppShell
      items={items}
      activeId={route()}
      onNavigate={(id) => route.set(id)}
      brand={brand}
      brandMode={brandMode}
      defaultCollapsed={collapsed ? true : undefined}
      title="Alpha"
      subtitle="Alpha detail"
      headerActions={<Text testID="brand-actions">Actions</Text>}
      sidebarSearch={<Text testID="brand-search">Search</Text>}
    >
      <Text testID="brand-content">Content of {route()}</Text>
    </AppShell>
  );
}

mount(Harness);
