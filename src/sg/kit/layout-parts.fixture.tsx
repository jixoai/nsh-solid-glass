// Layout companion specimens: ratio box, right-edge drawer and a standalone
// Solid Glass scrollbar over a native Scroll view.

import { mount, Scroll, signal, Text, token, View, type ScrollRef } from "nsh";
import { AspectRatio, Drawer, Scrollbar } from "./layout-parts";
import { Button } from "./base";

const drawerOpen = signal(false);
let scrollRef: ScrollRef | undefined;
let horizontalRef: ScrollRef | undefined;

function Harness() {
  return (
    <View style={{ width: 900, padding: 20, gap: 16, backgroundColor: token("background") }}>
      <View style={{ flexDirection: "row", gap: 16, alignItems: "flex-start" }}>
        <AspectRatio testID="ratio-box" ratio={2} style={{ width: 200 }}>
          <View style={{ flex: 1, backgroundColor: token("card") }}>
            <Text testID="ratio-label">Ratio 2:1</Text>
          </View>
        </AspectRatio>
        <AspectRatio testID="ratio-default" style={{ width: 80 }}>
          <View style={{ flex: 1, backgroundColor: token("panel") }} />
        </AspectRatio>
      </View>

      <Button label="Open drawer" onPress={() => drawerOpen.set(true)} />
      <Text testID="drawer-events">{drawerOpen() ? "open" : "closed"}</Text>
      <Drawer
        open={drawerOpen()}
        onOpenChange={(open) => drawerOpen.set(open)}
        side="right"
        title="Details"
        testID="drawer"
      >
        <Text>Drawer body</Text>
      </Drawer>

      <View style={{ position: "relative", width: 260, height: 120 }}>
        <Scroll
          ref={(view) => (scrollRef = view)}
          scrollbar={false}
          style={{ width: "100%", height: "100%" }}
        >
          <View style={{ gap: 6, padding: 8 }}>
            <Each of={Array.from({ length: 8 })}>
              {(_, index) => (
                <Text testID={`vscroll-row-${index}`} style={{ fontSize: 13, color: token("foreground") }}>
                  Vertical row {index}
                </Text>
              )}
            </Each>
          </View>
        </Scroll>
        <Scrollbar scroll={scrollRef} axis="vertical" accessibilityLabel="Vertical scrollbar" testID="v-scrollbar" />
      </View>

      <View style={{ position: "relative", width: 260, height: 50 }}>
        <Scroll
          ref={(view) => (horizontalRef = view)}
          horizontal
          scrollbar={false}
          style={{ width: "100%", height: "100%" }}
        >
          <View style={{ flexDirection: "row", gap: 10, padding: 8 }}>
            <Each of={Array.from({ length: 10 })}>
              {(_, index) => (
                <Text testID={`hscroll-cell-${index}`} style={{ fontSize: 13, color: token("foreground") }}>
                  Cell {index}
                </Text>
              )}
            </Each>
          </View>
        </Scroll>
        <Scrollbar scroll={horizontalRef} axis="horizontal" accessibilityLabel="Horizontal scrollbar" testID="h-scrollbar" />
      </View>
    </View>
  );
}

mount(Harness);
