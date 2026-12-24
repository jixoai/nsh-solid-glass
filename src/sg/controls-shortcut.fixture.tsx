// The shortcut recorder's live fixture: a controlled recorder, an empty one,
// the plain alias, a disabled one, a defaultValue one and a muted text
// reference, each interaction written into plain text so a test reads what a
// person sees. The base records keystrokes where the headless engine delivers
// raw key input (the desktops' Linux platform); the display form is checked
// on macOS too.

import { mount, signal, Text, token, View } from "nsh";
import { GlassField, GlassShortcutInput } from "./controls";
import { ShortcutInput } from "./kit/base";

const live = signal("ctrl+shift+t");
const empty = signal("");
const alias = signal("");
const initial = signal("");
const events = signal<string[]>([]);

const log = (name: string, value?: string) => events.update((list) => [...list, value === undefined ? name : `${name}:${value}`]);

function Harness() {
  return (
    <View style={{ width: 520, padding: 20, gap: 12, backgroundColor: token("background") }}>
      <GlassShortcutInput
        testID="shortcut-live"
        value={live()}
        placeholder="Record shortcut"
        accessibilityLabel="Toggle theme shortcut"
        onChange={(value) => {
          live.set(value);
          log("change", value);
        }}
        onFocus={() => log("focus")}
        onBlur={() => log("blur")}
      />
      <GlassShortcutInput
        testID="shortcut-empty"
        value={empty()}
        placeholder="Record shortcut"
        accessibilityLabel="Empty shortcut"
        onChange={(value) => {
          empty.set(value);
          log("empty-change", value);
        }}
      />
      <ShortcutInput
        testID="shortcut-plain"
        value="ctrl+shift+t"
        onChange={() => undefined}
      />
      <GlassShortcutInput
        testID="shortcut-placeholder"
        value={empty()}
        placeholder="Press keys"
        onChange={(value) => empty.set(value)}
      />
      <GlassShortcutInput
        testID="shortcut-disabled"
        value="mod+k"
        placeholder="Record shortcut"
        disabled
        accessibilityLabel="Disabled shortcut"
        onChange={(value) => log("disabled-change", value)}
        onFocus={() => log("disabled-focus")}
      />
      <GlassShortcutInput
        testID="shortcut-default"
        defaultValue="mod+k"
        placeholder="Record shortcut"
        accessibilityLabel="Default shortcut"
        onChange={(value) => log("default-change", value)}
      />
      <ShortcutInput
        testID="shortcut-alias"
        value={alias()}
        placeholder="Record shortcut"
        accessibilityLabel="Alias shortcut"
        onChange={(value) => {
          alias.set(value);
          log("alias-change", value);
        }}
      />
      <GlassField value="" onChange={() => undefined} accessibilityLabel="Other field" />
      <Text testID="shortcut-value">{`Value: ${live()}`}</Text>
      <Text testID="shortcut-empty-value">{`Empty: ${empty() || "none"}`}</Text>
      <Text testID="shortcut-alias-value">{`Alias: ${alias() || "none"}`}</Text>
      <Text testID="shortcut-default-value">{`Default: ${initial() || "none"}`}</Text>
      <Text testID="shortcut-events">{`Events: ${events().join(",")}`}</Text>
      <Text testID="shortcut-muted-ref" style={{ fontSize: 11.5, color: token("muted-foreground") }}>
        Muted ref
      </Text>
    </View>
  );
}

mount(Harness);
