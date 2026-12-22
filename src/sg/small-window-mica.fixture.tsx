// SmallWindow on the Windows 11 Mica path (`windowBackdrop="window"`): the
// window's own material is behind the surface, the 0.86 wash paints over it
// and nsh draws the native captions (titleBar().right 138). Test fixture, not an export.

import { mount, Text, token } from "nsh";
import { SmallWindow } from "./small-window";

function Harness() {
  return (
    <SmallWindow variant="top" testID="sw" title="Solid Glass" kindLabel="Sign in" windowBackdrop="window" footer={<Text testID="sw-footer">Footer</Text>}>
      <Text testID="small-window-copy" style={{ fontSize: 13, color: token("foreground") }}>
        Body
      </Text>
    </SmallWindow>
  );
}

mount(Harness);
