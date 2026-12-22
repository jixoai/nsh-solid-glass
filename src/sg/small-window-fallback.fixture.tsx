// SmallWindow with `nativeGlass={false}` (the GPUI/embed escape hatch): the
// opaque token background fallback, no backdrop blur, no glassEffect.
// Test fixture, not an export.

import { mount, Text, token } from "nsh";
import { SmallWindow } from "./small-window";

function Harness() {
  return (
    <SmallWindow variant="top" testID="sw" title="Solid Glass" kindLabel="Sign in" nativeGlass={false} footer={<Text testID="sw-footer">Footer</Text>}>
      <Text testID="small-window-copy" style={{ fontSize: 13, color: token("foreground") }}>
        Body
      </Text>
    </SmallWindow>
  );
}

mount(Harness);
