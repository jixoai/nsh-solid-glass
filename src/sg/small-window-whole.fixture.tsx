// SmallWindow, whole variant: the whole-window material carries the content
// (no face card), the top band keeps the native controls and the footer band
// sits on the glass. Test fixture, not an export.

import { mount, Text, token, View } from "nsh";
import { SmallWindow } from "./small-window";
import { Button } from "./kit/base";

function Harness() {
  return (
    <SmallWindow
      variant="whole"
      testID="sw"
      title="Solid Glass"
      kindLabel="AI Live"
      footer={
        <>
          <Button testID="sw-pause" label="Pause" variant="secondary" size="sm" onPress={() => {}} />
          <View style={{ flex: 1 }} />
          <Button testID="sw-restart" label="Restart" variant="ghost" size="sm" onPress={() => {}} />
        </>
      }
    >
      <Text testID="small-window-copy" style={{ fontSize: 13, lineHeight: 20, color: token("foreground") }}>
        Listening · live transcript
      </Text>
    </SmallWindow>
  );
}

mount(Harness);
