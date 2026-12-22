// SmallWindow, bottom variant: the opaque face card inset 4 pt top/sides and
// the exposed bottom glass action band. No window controls anywhere at the
// top (no close, no captions, no grabber). Test fixture, not an export.

import { mount, Text, token, View } from "nsh";
import { SmallWindow } from "./small-window";
import { Button } from "./kit/base";

function Harness() {
  return (
    <SmallWindow
      variant="bottom"
      testID="sw"
      title="Solid Glass"
      kindLabel="Confirm"
      footer={
        <>
          <Button testID="sw-cancel" label="Cancel" variant="ghost" size="sm" onPress={() => {}} />
          <View style={{ flex: 1 }} />
          <Button testID="sw-confirm" label="Confirm" variant="primary" size="sm" onPress={() => {}} />
        </>
      }
    >
      <Text testID="small-window-copy" style={{ fontSize: 13, lineHeight: 20, color: token("foreground") }}>
        Discard the draft?
      </Text>
    </SmallWindow>
  );
}

mount(Harness);
