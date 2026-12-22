// SmallWindow, top variant: the 44 pt top glass band, face card body and
// footer. `small-window.test.tsx` opens this entry across platforms to prove
// the native control reserves, the face card and the footer band.
// Test fixture, not an export.

import { mount, Text, token, View } from "nsh";
import { SmallWindow } from "./small-window";
import { Button } from "./kit/base";

function Body() {
  return (
    <Text testID="small-window-copy" style={{ fontSize: 13, lineHeight: 20, color: token("foreground") }}>
      Sign in to continue
    </Text>
  );
}

function Harness() {
  return (
    <SmallWindow
      variant="top"
      testID="sw"
      title="Solid Glass"
      kindLabel="Sign in"
      footer={
        <Button testID="sw-submit" label="Sign in" variant="primary" size="sm" onPress={() => {}} />
      }
    >
      <Body />
    </SmallWindow>
  );
}

mount(Harness);
