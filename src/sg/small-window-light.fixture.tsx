// SmallWindow in the light scheme: the floating-canvas material carries no
// app wash in either scheme; this fixture opens in light so the root's fill
// and edges are checked there. Headless opens in dark, so it switches the
// scheme at mount. Test fixture, not an export.

import { mount, setColorScheme, Text, token } from "nsh";
import { SmallWindow } from "./small-window";

setColorScheme("light");

function Harness() {
  return (
    <SmallWindow variant="top" testID="sw" title="Solid Glass" kindLabel="Sign in" footer={<Text testID="sw-footer">Footer</Text>}>
      <Text testID="small-window-copy" style={{ fontSize: 13, color: token("foreground") }}>
        Body
      </Text>
    </SmallWindow>
  );
}

mount(Harness);
