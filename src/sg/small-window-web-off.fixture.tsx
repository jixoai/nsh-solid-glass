// SmallWindow on web with `webGlass="off"`: the explicit opaque fallback
// (token background, no backdrop blur, no glass). Test fixture, not an export.

import { mount, Text, token } from "nsh";
import { SmallWindow } from "./small-window";

function Harness() {
  return (
    <SmallWindow variant="top" testID="sw" title="Solid Glass" kindLabel="Sign in" webGlass="off" footer={<Text testID="sw-footer">Footer</Text>}>
      <Text testID="small-window-copy" style={{ fontSize: 13, color: token("foreground") }}>
        Body
      </Text>
    </SmallWindow>
  );
}

mount(Harness);
