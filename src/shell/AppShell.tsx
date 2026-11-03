import { type JSX, Scroll, setColorScheme, colorScheme, signal, Text, token, View } from "nsh";
import { Icon, type IconName } from "../sg/Icon";
import { Btn, Chip, control, Kbd } from "../sg/ui";
import { R } from "../sg/materials";
import { nav } from "../pages/registry";

/** The window chrome of the demo: a glass rail, a glass header, one scroll. */
export function AppShell() {
  const open = signal(true);
  const page = () => nav.page();

  const navItem = (item: { id: string; title: string; icon: IconName }) => {
    const active = () => page().id === item.id;
    return (
      <Btn
        kind="ghost"
        selected={active()}
        onPress={() => nav.go(item.id)}
        accessibilityLabel={item.title}
        style={{ width: "100%", justifyContent: "flex-start", gap: 9, paddingHorizontal: 9, paddingVertical: 7, borderRadius: 8 }}
      >
        <Icon name={item.icon} size={15} tint={active() ? token("foreground") : token("muted-foreground")} />
        <Text style={{ fontSize: 13, fontWeight: active() ? "600" : "450", color: active() ? token("foreground") : token("muted-foreground") }}>{item.title}</Text>
      </Btn>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: token("background") }}>
      {/* Ambient light: three radial pools, as the theme's body paints. */}
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundImage: `radial-gradient(ellipse 70rem 46rem at 8% 0%, ${token("light-1")}, transparent 62%)` }} />
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundImage: `radial-gradient(ellipse 56rem 40rem at 96% 2%, ${token("light-2")}, transparent 60%)` }} />
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundImage: `radial-gradient(ellipse 70rem 50rem at 52% 100%, ${token("light-3")}, transparent 62%)` }} />

      <View style={{ flex: 1, flexDirection: "row" }}>
        {/* The rail: a pane standing on its edge, lit along the side facing the page. */}
        <View
          style={{
            width: open() ? 232 : 62,
            padding: 12,
            gap: 4,
            backgroundColor: token("sidebar"),
            backdropFilter: "blur(26px) saturate(180%)",
            boxShadow: `inset -1px 0 0 ${token("sidebar-border")}, inset 0 1px 0 ${token("glass-inner")}`,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 7, paddingTop: 6, paddingBottom: 12 }}>
            <View style={{ width: 26, height: 26, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: token("primary"), boxShadow: `inset 0 1px 0 ${token("primary-rim")}, inset 0 -1px 0 ${token("primary-under")}` }}>
              <Text style={{ fontSize: 13, fontWeight: "800", color: token("primary-foreground") }}>F</Text>
            </View>
            <If when={open()}>
              <View style={{ gap: 0 }}>
                <Text style={{ fontSize: 13, fontWeight: "700", color: token("foreground") }}>FDE2E Center</Text>
                <Text style={{ fontSize: 10, color: token("muted-foreground") }}>Solid Glass · NSH DEMO</Text>
              </View>
            </If>
          </View>

          <Scroll style={{ flex: 1 }}>
            <View style={{ gap: 14, paddingBottom: 12 }}>
              <Each of={nav.groupList()}>
                {(group) => (
                  <View style={{ gap: 2 }}>
                    <If when={open()}>
                      <Text style={{ fontSize: 10, fontWeight: "600", letterSpacing: 0.6, color: token("muted-foreground"), paddingHorizontal: 9, paddingBottom: 4 }}>
                        {group().toUpperCase()}
                      </Text>
                    </If>
                    <Each of={nav.itemsOf(group())}>{(item) => navItem(item())}</Each>
                  </View>
                )}
              </Each>
            </View>
          </Scroll>

          <View style={{ gap: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: token("border") }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 4 }}>
              <Btn kind="ghost" size="sm" icon="panel-left" onPress={() => open.update((v) => !v)} label={open() ? "Collapse" : ""} />
              <If when={open()}>
                <Btn kind="ghost" size="sm" icon={colorScheme() === "dark" ? "sun" : "moon"} label={colorScheme() === "dark" ? "Light" : "Dark"} onPress={() => setColorScheme(colorScheme() === "dark" ? "light" : "dark")} />
              </If>
            </View>
          </View>
        </View>

        {/* The page column. */}
        <View style={{ flex: 1 }}>
          <View
            style={{
              height: 56,
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              paddingHorizontal: 22,
              backgroundColor: token("panel"),
              backdropFilter: "blur(26px) saturate(180%)",
              boxShadow: `inset 0 -1px 0 ${token("border")}, inset 0 1px 0 ${token("glass-inner")}`,
            }}
          >
            <View style={{ gap: 1, flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: "600", color: token("foreground") }}>{page().title}</Text>
              <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{page().detail}</Text>
            </View>
            <Chip label="NSH 0.3.0" tone="outline" />
            <Chip label={colorScheme()} tone="secondary" />
            <Kbd label="⌘K" />
          </View>

          <Scroll style={{ flex: 1 }}>
            <View style={{ paddingHorizontal: 26, paddingTop: 24, paddingBottom: 56, alignItems: "center" }}>
              <View style={{ width: "100%", maxWidth: 1120 }}>{page().render()}</View>
            </View>
          </Scroll>
        </View>
      </View>
    </View>
  );
}
