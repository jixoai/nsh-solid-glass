import { mount, View, token } from "nsh";
import { ToastCard, ToastViewport, type ToastPlacement } from "./overlays";

const placements: readonly ToastPlacement[] = ["topLeft", "topCenter", "topRight", "bottomLeft", "bottomCenter", "bottomRight", "leftCenter", "rightCenter"];

function Harness() {
  return (
    <View style={{ padding: 16, flexDirection: "row", flexWrap: "wrap", gap: 10, backgroundColor: token("background") }}>
      <Each of={[...placements]}>
        {(placement) => (
          <View testID={`box-${placement()}`} style={{ position: "relative", width: 280, height: 120, overflow: "hidden", backgroundColor: token("field") }}>
            <ToastViewport placement={placement()} width={200} style={{ padding: 8 }}>
              <ToastCard title={`Toast ${placement()}`} description="Placement probe" closeLabel="Dismiss toast" onClose={() => {}} testID={`toast-${placement()}`} />
            </ToastViewport>
          </View>
        )}
      </Each>
    </View>
  );
}

mount(Harness);
