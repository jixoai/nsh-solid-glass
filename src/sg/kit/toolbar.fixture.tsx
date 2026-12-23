// The smallest consumer of the toolbar kit: a horizontal bar, a vertical bar,
// a dropdown menu with a Solid Glass submenu, a native MenuButton and the
// platform MenuBar. `toolbar.test.tsx` drives real presses through this entry.
// It is a test fixture, not an export.

import { mount, signal, Text, token, View, type JSX } from "nsh";
import { Button } from "./base";
import { DropdownMenu, MenuItem } from "./overlays";
import { MenuBar, MenuButton, Submenu, Toolbar, ToolbarGroup, ToolbarSeparator, type MenuButtonItem } from "./toolbar";
import { Icon } from "../Icon";
import { control, corners, hovered, R } from "../materials";
import { concentric, MOTION, motion } from "../motion";

const presses = signal(0);
const last = signal("none");
const choice = signal("none");
const menuOpen = signal(false);
const submenuOpen = signal(false);

const exportLabel = signal("Export");
const exportItems = signal<MenuButtonItem[]>([
  { id: "pdf", label: "PDF" },
  { id: "png", label: "PNG", disabled: true },
]);
const extraToolbar = signal(false);

/** A plain trigger with the kit's control surface; a Menu attaches its press. */
function Trigger(props: { label: string; testID: string }) {
  return (
    <View
      role="button"
      focusable
      testID={props.testID}
      accessibilityLabel={props.label}
      hoverStyle={hovered()}
      style={{
        ...control(),
        flexDirection: "row",
        alignItems: "center",
        gap: 7,
        height: 34,
        paddingHorizontal: 12,
        alignSelf: "flex-start",
      }}
    >
      <Icon name="ellipsis" size={15} tint={token("muted-foreground")} />
      <Text style={{ fontSize: 13, color: token("foreground") }}>{props.label}</Text>
    </View>
  );
}

/** A child row of the submenu, in the same glass row shape as the kit's rows. */
function Row(props: { label: string; onSelect: () => void }) {
  return (
    <MenuItem
      onSelect={props.onSelect}
      hoverStyle={hovered()}
      focusStyle={hovered()}
      style={{
        height: 32,
        paddingHorizontal: 8,
        ...corners(concentric(R.card, 5)),
        ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
      }}
    >
      <Text style={{ flex: 1, fontSize: 13, color: token("foreground") }}>{props.label}</Text>
    </MenuItem>
  );
}

function Harness(): JSX.Element {
  return (
    <View style={{ flex: 1, backgroundColor: token("background"), padding: 16, gap: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Text testID="toolbar-presses" style={{ fontSize: 13, color: token("foreground") }}>
          Presses: {presses()}
        </Text>
        <Text testID="toolbar-choice" style={{ fontSize: 13, color: token("muted-foreground") }}>
          Choice: {choice()}
        </Text>
        <Text testID="toolbar-last" style={{ fontSize: 13, color: token("muted-foreground") }}>
          Last: {last()}
        </Text>
      </View>

      <Toolbar accessibilityLabel="Formatting" testID="toolbar">
        <ToolbarGroup accessibilityLabel="History" testID="toolbar-group">
          <Button label="Undo" icon="undo-2" size="sm" variant="ghost" onPress={() => { last.set("undo"); presses.set(presses() + 1); }} />
          <Button label="Redo" icon="redo-2" size="sm" variant="ghost" disabled onPress={() => { last.set("redo"); presses.set(presses() + 1); }} />
        </ToolbarGroup>
        <ToolbarSeparator testID="toolbar-separator" />
        <Button label="Bold" icon="bold" size="sm" variant="ghost" onPress={() => { last.set("bold"); presses.set(presses() + 1); }} />
        <If when={extraToolbar()}>
          <Button label="Strike" icon="strikethrough" size="sm" variant="ghost" onPress={() => { last.set("strike"); presses.set(presses() + 1); }} />
        </If>
      </Toolbar>

      <Toolbar axis="vertical" accessibilityLabel="Tools" testID="toolbar-vertical">
        <ToolbarGroup axis="vertical" accessibilityLabel="Zoom" testID="toolbar-vertical-group">
          <Button label="Zoom in" icon="plus" size="sm" variant="ghost" onPress={() => presses.set(presses() + 1)} />
        </ToolbarGroup>
        <ToolbarSeparator orientation="horizontal" testID="toolbar-vertical-separator" />
        <Button label="Zoom out" icon="minus" size="sm" variant="ghost" onPress={() => presses.set(presses() + 1)} />
      </Toolbar>

      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
        <DropdownMenu
          open={menuOpen()}
          onOpenChange={(open) => menuOpen.set(open)}
          trigger={<Trigger label="Open actions" testID="toolbar-menu-trigger" />}
          placement="bottom"
          align="start"
          offset={6}
        >
          <Row label="Rename" onSelect={() => choice.set("renamed")} />
          <Submenu
            label="Share"
            icon="share-2"
            open={submenuOpen()}
            onOpenChange={({ open }) => submenuOpen.set(open)}
          >
            <Row label="Copy link" onSelect={() => choice.set("copy-link")} />
            <Row label="Email" onSelect={() => choice.set("email")} />
          </Submenu>
        </DropdownMenu>

        <MenuButton
          label={exportLabel()}
          icon="download"
          testID="toolbar-menubutton"
          items={exportItems()}
          onSelect={({ id }) => choice.set(id)}
        />
        <Button label="Swap export menu" size="sm" variant="outline" onPress={() => {
          exportLabel.set("Share");
          exportItems.set([{ id: "share", label: "Share" }, { id: "zip", label: "ZIP", disabled: true }]);
        }} />
        <Button label="Add toolbar item" size="sm" variant="outline" onPress={() => extraToolbar.set(!extraToolbar())} />
      </View>

      <MenuBar testID="toolbar-menubar" />
    </View>
  );
}

mount(Harness);
