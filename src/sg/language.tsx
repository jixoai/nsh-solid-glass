// The language switch: follow the system, English or Simplified Chinese.
//
// It is self-contained on purpose: the public layer must not assume a consumer
// has the demo's locale files. Labels come from the resolved locale itself, and
// the three choices write through `nsh/i18n`'s `setLocale`. `App.tsx` can seed
// the preference from `?lang=` / `NSH_SG_LOCALE` through
// `applyLocalePreference`.

import { locale, signal, Text, token, View } from "nsh";
import { Popover } from "nsh/base";
import { setLocale } from "nsh/i18n";
import { Icon } from "./Icon";
import { Btn } from "./ui";
import { corners, hovered, popover, selected } from "./materials";
import { motion, MOTION, POPUP_EXIT, POPUP_START, popupMotion } from "./motion";

export type LocalePreference = "system" | "en" | "zh-CN";

/** The preference the switcher shows as selected. Follows the device by default. */
export const localePreference = signal<LocalePreference>("system");

/** Apply a locale preference: `"system"` follows the device again. */
export function applyLocalePreference(preference: LocalePreference) {
  localePreference.set(preference);
  setLocale(preference === "system" ? null : preference);
}

function isZh(): boolean {
  try {
    return (locale() || "").toLowerCase().startsWith("zh");
  } catch {
    return false;
  }
}

function labels() {
  const zh = isZh();
  return {
    title: zh ? "语言" : "Language",
    system: zh ? "跟随系统" : "Follow system",
    en: "English",
    "zh-CN": "简体中文",
  };
}

/** A compact globe button that opens the language menu. */
export function LanguageSwitcher(props: { compact?: boolean }) {
  const open = signal(false);
  const options: LocalePreference[] = ["system", "en", "zh-CN"];

  return (
    <View testID="sg-language" style={{ alignItems: "center", justifyContent: "center" }}>
      <Popover
        open={open()}
        onOpenChange={(event) => open.set(event.open)}
        placement="top"
        align="start"
        offset={6}
        trigger={
          <Btn
            kind="ghost"
            size="sm"
            icon="globe"
            label={props.compact ? undefined : isZh() ? "中文" : "EN"}
            accessibilityLabel={labels().title}
            style={{ ...(props.compact ? { width: 31, height: 31, paddingHorizontal: 0, paddingVertical: 0, ...corners(999) } : {}) }}
          />
        }
        popupStyle={{ ...popover(), padding: 5, minWidth: 190, ...popupMotion() }}
        popupStartingStyle={POPUP_START}
        popupEndingStyle={POPUP_EXIT}
      >
        <View style={{ gap: 2 }}>
          <Text style={{ fontSize: 10.5, fontWeight: "600", letterSpacing: 0.5, color: token("muted-foreground"), paddingHorizontal: 9, paddingTop: 4, paddingBottom: 3 }}>
            {labels().title.toUpperCase()}
          </Text>
          <Each of={options}>
            {(id) => {
              const chosen = () => localePreference() === id();
              return (
                <View
                  testID={`sg-lang-${id()}`}
                  role="button"
                  accessibilityLabel={labels()[id()]}
                  accessibilityState={{ selected: chosen() }}
                  onPress={() => {
                    applyLocalePreference(id());
                    open.set(false);
                  }}
                  hoverStyle={chosen() ? undefined : hovered()}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    height: 32,
                    paddingHorizontal: 9,
                    ...corners(8),
                    ...(chosen() ? selected() : {}),
                    ...motion(MOTION.base),
                  }}
                >
                  <Text style={{ flex: 1, fontSize: 13, fontWeight: chosen() ? "600" : "450", color: token("foreground") }}>{labels()[id()]}</Text>
                  <If when={chosen()}>
                    <Icon name="check" size={13} tint={token("foreground")} stroke={2.6} />
                  </If>
                </View>
              );
            }}
          </Each>
        </View>
      </Popover>
    </View>
  );
}
