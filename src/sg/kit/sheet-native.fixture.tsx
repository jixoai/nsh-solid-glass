// The Sheet's native Dialog layer and window-inset fixture (issue #167): a
// fullscreen sheet, a right drawer, a top panel and an uncontrolled
// defaultOpen sheet, each with a state readout so `sheet-native.test.tsx`
// can prove the panel clears the desktop title-bar band, keeps the safe area
// off the desktops, stays anchored at its edge and closes from its own
// control. It is a test fixture, not an export.

import { mount, signal, Text, token, View } from "nsh";
import { Btn } from "../ui";
import { Sheet } from "./overlays";

const events = signal<string[]>([]);
const add = (entry: string) => events.update((entries) => [...entries, entry]);

const fullOpen = signal(false);
const rightOpen = signal(false);
const topOpen = signal(false);
const autoOpen = signal(false);

function Harness() {
  return (
    <View style={{ flex: 1, backgroundColor: token("background"), padding: 12, gap: 8 }}>
      <Text testID="sheet-events">{events().join(",") || "none"}</Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Btn label="Open fullscreen" testID="open-full" onPress={() => fullOpen.set(true)} />
        <Btn label="Open right" testID="open-right" onPress={() => rightOpen.set(true)} />
        <Btn label="Open top" testID="open-top" onPress={() => topOpen.set(true)} />
        <Btn label="Open auto" testID="open-auto" onPress={() => autoOpen.set(true)} />
      </View>

      <Sheet
        open={fullOpen()}
        onOpenChange={(open) => {
          fullOpen.set(open);
          add(`full:${open}`);
        }}
        side="right"
        fullscreen
        title="Workspace settings"
        description="The panel fills the window."
        icon="settings"
        closeLabel="Close workspace"
        testID="sheet-full"
        footer={<Btn label="Apply workspace" testID="full-apply" onPress={() => fullOpen.set(false)} />}
      >
        <View testID="sheet-full-content">
          <Text style={{ fontSize: 13, color: token("popover-foreground") }}>Full body content</Text>
        </View>
      </Sheet>

      <Sheet
        open={rightOpen()}
        onOpenChange={(open) => {
          rightOpen.set(open);
          add(`right:${open}`);
        }}
        side="right"
        width={360}
        grabber
        title="Details"
        description="A side panel."
        closeLabel="Close details"
        testID="sheet-right"
        footer={<Btn label="Save details" testID="right-save" onPress={() => rightOpen.set(false)} />}
      >
        <Text style={{ fontSize: 13, color: token("popover-foreground") }}>Right body content</Text>
      </Sheet>

      <Sheet
        open={topOpen()}
        onOpenChange={(open) => {
          topOpen.set(open);
          add(`top:${open}`);
        }}
        side="top"
        title="Top panel"
        closeLabel="Close top"
        testID="sheet-top"
      >
        <Text style={{ fontSize: 13, color: token("popover-foreground") }}>Top body content</Text>
      </Sheet>

      <If when={autoOpen()}>
        <Sheet
          defaultOpen
          title="Auto sheet"
          closeLabel="Close auto"
          testID="sheet-auto"
          onOpenChange={(open) => add(`auto:${open}`)}
        >
          <Text style={{ fontSize: 13, color: token("popover-foreground") }}>Auto body content</Text>
        </Sheet>
      </If>
    </View>
  );
}

mount(Harness);
