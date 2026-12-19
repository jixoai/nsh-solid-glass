import { mount } from "nsh";
import { ImmersiveHarness } from "./layout-immersive-shared";

function Harness() {
  return <ImmersiveHarness placement="center" />;
}

mount(Harness);
