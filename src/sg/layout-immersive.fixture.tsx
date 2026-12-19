import { mount } from "nsh";
import { ImmersiveHarness } from "./layout-immersive-shared";

function Harness() {
  return <ImmersiveHarness />;
}

mount(Harness);
