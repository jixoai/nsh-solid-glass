// NavPage official back-contract fixture: a two-page kit NavStack driven by
// the native back (`app.back()`), with popOnBack, onBackPress and onDismiss
// readouts. The desktop header carries the app-drawn back control calling
// `state.pop()` (the docs' desktop/web pattern); iOS and Android draw the
// system header instead and ignore `header`. It is a test fixture, not an
// export.

import { mount, signal, Text, View } from "nsh";
import { Button } from "./base";
import { NavPage, NavStack, createNavStack } from "./layout";

const stack = createNavStack(["home", "detail"]);
const allow = signal(true);
const presses = signal(0);
const blocked = signal(0);
const dismisses = signal(0);

function Harness() {
  return (
    <View style={{ flex: 1, padding: 20, gap: 8 }}>
      <Text testID="navpage-routes">{stack.routes().join(",")}</Text>
      <Text testID="navpage-presses">{String(presses())}</Text>
      <Text testID="navpage-blocked">{String(blocked())}</Text>
      <Text testID="navpage-dismisses">{String(dismisses())}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Button testID="navpage-push" label="Push" size="sm" variant="secondary" onPress={() => stack.push(`p${stack.routes().length + 1}`)} />
        <Button testID="navpage-guard" label={allow() ? "Guard" : "Allow"} size="sm" variant="outline" selected={!allow()} onPress={() => allow.set(!allow())} />
      </View>
      <View style={{ height: 220 }}>
        <NavStack state={stack} style={{ flex: 1 }}>
          {(route) => (
            <NavPage
              popOnBack={allow()}
              onBackPress={() => {
                presses.update((n) => n + 1);
                if (!allow()) blocked.update((n) => n + 1);
              }}
              onDismiss={() => dismisses.update((n) => n + 1)}
              header={
                <View style={{ height: 40, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 8 }}>
                  <If when={stack.routes().length > 1}>
                    <Button
                      testID="navpage-back"
                      icon="chevron-left"
                      accessibilityLabel="Back"
                      size="sm"
                      variant="ghost"
                      onPress={() => stack.pop()}
                    />
                  </If>
                  <Text style={{ fontSize: 12.5 }}>{`Page ${route}`}</Text>
                </View>
              }
            >
              <View style={{ flex: 1, padding: 10 }}>
                <Text testID="navpage-page">{`Page ${route}`}</Text>
              </View>
            </NavPage>
          )}
        </NavStack>
      </View>
    </View>
  );
}

mount(() => <Harness />);
