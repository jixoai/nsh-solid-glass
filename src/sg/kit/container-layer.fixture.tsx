// Container-layer fixture: `Dialog`/`ConfirmDialog`/`Sheet` with `layer="container"`
// render inside the positioned canvas box, land focus on their first control
// and cancel on Escape. It is a test fixture, not an export.

import { mount, signal, Text, token, View } from "nsh";
import { AlertDialog, Dialog, Sheet } from "./overlays";

const dialogOpen = signal(false);
const confirmOpen = signal(false);
const sheetOpen = signal(false);
const last = signal("none");

function Harness() {
  return (
    <View style={{ flex: 1, backgroundColor: token("background"), padding: 16, gap: 12 }}>
      <Text testID="container-state">{`dialog=${dialogOpen()} confirm=${confirmOpen()} sheet=${sheetOpen()} last=${last()}`}</Text>
      <View role="button" testID="container-open-dialog" accessibilityLabel="Open scoped dialog" onPress={() => dialogOpen.set(true)}>
        <Text style={{ fontSize: 12, color: token("foreground") }}>Open scoped dialog</Text>
      </View>
      <View role="button" testID="container-open-confirm" accessibilityLabel="Open scoped confirm" onPress={() => confirmOpen.set(true)}>
        <Text style={{ fontSize: 12, color: token("foreground") }}>Open scoped confirm</Text>
      </View>
      <View role="button" testID="container-open-sheet" accessibilityLabel="Open scoped sheet" onPress={() => sheetOpen.set(true)}>
        <Text style={{ fontSize: 12, color: token("foreground") }}>Open scoped sheet</Text>
      </View>
      <View testID="container-canvas" style={{ position: "relative", width: 420, height: 320, overflow: "hidden", backgroundColor: token("field") }}>
        <Dialog
          open={dialogOpen()}
          onOpenChange={(open) => dialogOpen.set(open)}
          title="Scoped dialog"
          description="Inside the positioned canvas."
          icon="info"
          layer="container"
          testID="container-dialog"
          footer={
            <View role="button" testID="container-dialog-ack" accessibilityLabel="Acknowledge" onPress={() => { last.set("ack"); dialogOpen.set(false); }}>
              <Text style={{ fontSize: 12, color: token("foreground") }}>Acknowledge</Text>
            </View>
          }
        >
          <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>Scoped dialog body</Text>
        </Dialog>
        <AlertDialog
          open={confirmOpen()}
          onOpenChange={(open) => confirmOpen.set(open)}
          title="Scoped confirm?"
          description="Inside the positioned canvas."
          confirmLabel="Remove"
          cancelLabel="Keep"
          layer="container"
          testID="container-confirm"
          onConfirm={() => { last.set("confirmed"); confirmOpen.set(false); }}
          onCancel={() => { last.set("cancelled"); confirmOpen.set(false); }}
        />
        <Sheet
          open={sheetOpen()}
          onOpenChange={(open) => sheetOpen.set(open)}
          side="right"
          width={220}
          title="Scoped sheet"
          closeLabel="Close scoped sheet"
          layer="container"
          testID="container-sheet"
          footer={
            <View role="button" testID="container-sheet-apply" accessibilityLabel="Apply" onPress={() => sheetOpen.set(false)}>
              <Text style={{ fontSize: 12, color: token("foreground") }}>Apply</Text>
            </View>
          }
        >
          <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>Scoped sheet body</Text>
        </Sheet>
      </View>
    </View>
  );
}

mount(Harness);
