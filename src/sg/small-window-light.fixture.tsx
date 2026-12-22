// SmallWindow in the light scheme: the macOS 26 Liquid Glass wash is 0.56
// light (0.66 dark). Headless opens in dark, so this fixture switches the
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
