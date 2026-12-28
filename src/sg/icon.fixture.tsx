import { mount, token, View } from "nsh";
import { Icon, type IconName } from "./Icon";

// One real Icon per consumer-facing name. Icon.test.tsx opens this fixture so
// every new drawing runs through the Canvas path headless.

const names: IconName[] = [
  "alert",
  "arrow-up-right",
  "bot",
  "brain",
  "chevron-down",
  "chevron-up",
  "command",
  "dots",
  "external",
  "eye",
  "eye-off",
  "file",
  "filter",
  "github",
  "key",
  "keyboard",
  "log-out",
  "message",
  "monitor",
  "panel",
  "paperclip",
  "refresh",
  "shield",
  "spark",
  "square",
  "stop",
  "terminal",
  "tool",
  "users",
  "volume",
  "volume-off",
  "wifi",
  "wifi-off",
];

function Harness() {
  return (
    <View style={{ width: 320, flexDirection: "row", flexWrap: "wrap", gap: 8, padding: 16, backgroundColor: token("background") }}>
      <Each of={names} key={(name) => name}>
        {(name) => {
          const icon = name();
          return (
            <View testID={`icon-${icon}`} style={{ width: 20, height: 20 }}>
              <Icon name={icon} size={20} tint={token("foreground")} />
            </View>
          );
        }}
      </Each>
    </View>
  );
}

mount(Harness);
