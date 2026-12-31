// Live specimens for the Liquid Glass controls: the real `LiquidButton` and
// `LiquidMenu` on this host, with a forced fallback and the web opt-in beside
// them so a test can compare the branches. No static glass: every surface is
// the production component.

import { colorScheme, mount, platform, setColorScheme, signal, Text, View } from "nsh";
import { LiquidButton, LiquidMenu, liquidGlassEffect, liquidTier, type MenuAction } from "../../sg";

function LiquidGallery() {
  const presses = signal(0);
  const solidPresses = signal(0);
  const menuOpen = signal(false);
  const plainOpen = signal(false);
  const solidMenuOpen = signal(false);
  const webMenuOpen = signal(false);
  const last = signal("");
  const items: MenuAction[] = [
    { id: "rename", label: "Rename", icon: "pencil", shortcut: "⌘R", onSelect: () => last.set("renamed") },
    { id: "duplicate", label: "Duplicate", icon: "copy", separatorBefore: true, onSelect: () => last.set("duplicated") },
    { id: "delete", label: "Delete", icon: "trash", destructive: true, separatorBefore: true, onSelect: () => last.set("deleted") },
  ];
  const solidItems: MenuAction[] = [
    { id: "rename", label: "Solid rename", icon: "pencil", shortcut: "⌘R", onSelect: () => last.set("renamed") },
    { id: "duplicate", label: "Solid duplicate", icon: "copy", separatorBefore: true, onSelect: () => last.set("duplicated") },
    { id: "delete", label: "Solid delete", icon: "trash", destructive: true, separatorBefore: true, onSelect: () => last.set("deleted") },
  ];
  const webItems: MenuAction[] = [
    { id: "rename", label: "Web rename", icon: "pencil", shortcut: "⌘R", onSelect: () => last.set("renamed") },
    { id: "duplicate", label: "Web duplicate", icon: "copy", separatorBefore: true, onSelect: () => last.set("duplicated") },
    { id: "delete", label: "Web delete", icon: "trash", destructive: true, separatorBefore: true, onSelect: () => last.set("deleted") },
  ];
  const tier = () => liquidTier({ terminal: platform.idiom === "terminal" });
  return (
    <View style={{ padding: 40, gap: 14, alignItems: "flex-start" }}>
      <Text testID="liquid-platform">{`${platform.os} ${platform.version}`}</Text>
      <Text testID="liquid-tier">{tier()}</Text>
      <Text testID="liquid-tier-css">{liquidTier({ webGlass: "css", terminal: platform.idiom === "terminal" })}</Text>
      <Text testID="liquid-tier-shader">{liquidTier({ webGlass: "shader", shaders: false, terminal: platform.idiom === "terminal" })}</Text>
      <Text testID="liquid-tier-off">{liquidTier({ glass: "off", terminal: platform.idiom === "terminal" })}</Text>
      <Text testID="liquid-effects">{`enabled=${liquidGlassEffect(tier(), "regular", true, false) ?? "none"} disabled=${liquidGlassEffect(tier(), "regular", true, true) ?? "none"} popup=${liquidGlassEffect(tier(), "regular", false) ?? "none"}`}</Text>

      <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
        <LiquidButton testID="liquid-button" label="Glass action" icon="sparkles" onPress={() => presses.set(presses() + 1)} />
        <LiquidButton testID="liquid-solid" label="Solid action" glass="off" onPress={() => solidPresses.set(solidPresses() + 1)} />
        <LiquidButton testID="liquid-primary" label="Primary" tone="primary" icon="check" />
        <LiquidButton testID="liquid-selected-primary" label="Selected primary" tone="primary" selected webGlass="css" />
        <LiquidButton testID="liquid-destructive" label="Delete" tone="destructive" icon="trash" />
      </View>

      <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
        <LiquidButton testID="liquid-capsule" label="Capsule" shape="capsule" webGlass="css" />
        <LiquidButton testID="liquid-rounded" label="Rounded" shape="rounded" webGlass="css" />
        <LiquidButton testID="liquid-clear" label="Clear" material="clear" />
        <LiquidButton testID="liquid-small" label="Small" size="sm" />
        <LiquidButton testID="liquid-large" label="Large" size="lg" />
      </View>

      <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
        <LiquidButton testID="liquid-icon" icon="ellipsis" accessibilityLabel="More actions" tooltip="More actions" />
        <LiquidButton testID="liquid-loading" label="Saving" loading />
        <LiquidButton testID="liquid-disabled" label="Disabled" disabled />
        <LiquidButton testID="liquid-full" label="Full width" fullWidth style={{ width: 260 }} />
      </View>

      <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
        <LiquidButton testID="liquid-web-default" label="Web default" onPress={() => presses.set(presses() + 1)} />
        <LiquidButton testID="liquid-web-css" label="Web css" webGlass="css" onPress={() => presses.set(presses() + 1)} />
        <LiquidButton testID="liquid-web-shader" label="Web shader" webGlass="shader" onPress={() => presses.set(presses() + 1)} />
      </View>

      <Text testID="liquid-presses">{`Presses: ${presses()} / solid: ${solidPresses()}`}</Text>
      <Text testID="liquid-last">{`Last: ${last()}`}</Text>
      <Text testID="liquid-menu-state">{solidMenuOpen() ? "menu open" : "menu closed"}</Text>
      <LiquidButton label="Toggle scheme" glass="off" onPress={() => setColorScheme(colorScheme() === "dark" ? "light" : "dark")} />

      <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
        <LiquidMenu
          testID="liquid-menu"
          open={menuOpen()}
          onOpenChange={(next) => menuOpen.set(next)}
          placement="bottom"
          align="start"
          items={items}
          trigger={<LiquidButton testID="liquid-menu-trigger" label="Actions" icon="ellipsis" />}
        />
        <LiquidMenu
          testID="liquid-menu-plain"
          open={plainOpen()}
          onOpenChange={(next) => plainOpen.set(next)}
          expand={false}
          placement="bottom"
          align="end"
          items={items}
          trigger={<LiquidButton testID="liquid-menu-plain-trigger" label="Plain origin" icon="ellipsis" />}
        />
        <LiquidMenu
          testID="liquid-menu-solid"
          open={solidMenuOpen()}
          onOpenChange={(next) => solidMenuOpen.set(next)}
          glass="off"
          items={solidItems}
          trigger={<LiquidButton testID="liquid-menu-solid-trigger" label="Solid menu" icon="ellipsis" glass="off" />}
        />
        <LiquidMenu
          testID="liquid-menu-web-css"
          webGlass="css"
          open={webMenuOpen()}
          onOpenChange={(next) => webMenuOpen.set(next)}
          items={webItems}
          trigger={<LiquidButton testID="liquid-menu-web-css-trigger" label="Web menu" icon="ellipsis" webGlass="css" />}
        />
      </View>
    </View>
  );
}

mount(LiquidGallery);
