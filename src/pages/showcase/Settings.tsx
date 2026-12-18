import { colorScheme, setColorScheme, signal, Text, token, View } from "nsh";
import { Radio, RadioGroup, Switch } from "nsh/base";
import { Icon } from "../../sg/Icon";
import { Btn, Chip, Divider, Dot, Field, Pane, Panel, Row, Section } from "../../sg/ui";
import { field, ink, knob, R, selected, well } from "../../sg/materials";

function Toggle(props: { on: boolean; set: (v: boolean) => void; label: string }) {
  return (
    <Switch
      checked={props.on}
      onChange={({ checked }) => props.set(checked)}
      accessibilityLabel={props.label}
      trackStyle={{
        width: 34,
        height: 20,
        borderRadius: 10,
        padding: 2,
        borderWidth: 1,
        borderColor: props.on ? token("primary-edge") : token("field-edge"),
        backgroundColor: props.on ? token("primary") : token("field"),
        boxShadow: props.on ? `inset 0 1px 0 ${token("primary-rim")}, inset 0 -1px 0 ${token("primary-under")}` : `inset 0 1px 2px ${token("well-shade")}`,
      }}
      thumbStyle={{ width: 14, height: 14, borderRadius: 7, ...knob(), translate: [props.on ? 13 : 0, 0] }}
    />
  );
}

export function SettingsPage() {
  const autostart = signal(true);
  const minimized = signal(true);
  const telemetry = signal(false);
  const channel = signal("stable");
  const root = signal("~/Library/Application Support/FDE2E/center");
  const saved = signal(false);

  return (
    <View style={{ gap: 16 }}>
      <View style={{ gap: 4 }}>
        <Text style={{ fontSize: 24, fontWeight: "750", letterSpacing: -0.4, color: token("foreground") }}>设置</Text>
        <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>本机中心的行为、数据与更新策略。改动即时生效。</Text>
      </View>

      <View style={{ flexDirection: "row", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
        <View style={{ flex: 1, minWidth: 420, gap: 14 }}>
          <Pane style={{ padding: 18, gap: 4 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingBottom: 6 }}>
              <Icon name="sun" size={16} tint={token("foreground")} />
              <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>外观</Text>
              <View style={{ flex: 1 }} />
              <Chip label={colorScheme()} tone="outline" />
            </View>
            <Row first label="跟随系统" detail="在浅色与深色之间自动切换">
              <Btn kind="secondary" size="sm" label={colorScheme() === "dark" ? "切到浅色" : "切到深色"} onPress={() => setColorScheme(colorScheme() === "dark" ? "light" : "dark")} />
            </Row>
            <Row label="界面材质" detail="Solid Glass · 半透明玻璃（本 demo 固定）">
              <Chip label="glass 26px" />
            </Row>
          </Pane>

          <Pane style={{ padding: 18, gap: 4 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingBottom: 6 }}>
              <Icon name="sunrise" size={16} tint={token("foreground")} />
              <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>启动</Text>
            </View>
            <Row first label="开机自动启动" detail="登录后在托盘常驻，不打开主窗">
              <Toggle on={autostart()} set={autostart.set} label="开机自动启动" />
            </Row>
            <Row label="启动时最小化" detail="只显示托盘图标，需要时再展开">
              <Toggle on={minimized()} set={minimized.set} label="启动时最小化" />
            </Row>
          </Pane>

          <Pane style={{ padding: 18, gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Icon name="refresh-cw" size={16} tint={token("foreground")} />
              <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>更新通道</Text>
            </View>
            <RadioGroup style={{ gap: 4 }}>
              <Each of={[["stable", "稳定版", "只接收已签名的正式构建"], ["beta", "测试版", "提前试用，可能包含回归"], ["nightly", "每夜版", "CI 最新构建，仅开发者"]]}>
                {(row) => (
                  <Radio checked={channel() === row()[0]} onChange={() => channel.set(row()[0])} accessibilityLabel={row()[1]} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 7 }}>
                    <View style={{ width: 17, height: 17, borderRadius: 999, alignItems: "center", justifyContent: "center", ...(channel() === row()[0] ? ink() : field()) }}>
                      <If when={channel() === row()[0]}>
                        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: token("primary-foreground") }} />
                      </If>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13.5, fontWeight: "500", color: token("foreground") }}>{row()[1]}</Text>
                      <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{row()[2]}</Text>
                    </View>
                  </Radio>
                )}
              </Each>
            </RadioGroup>
            <Divider />
            <Row first label="匿名使用统计" detail="只上报组件安装结果，不含路径与账号">
              <Toggle on={telemetry()} set={telemetry.set} label="匿名使用统计" />
            </Row>
          </Pane>
        </View>

        <View style={{ width: 360, gap: 14 }}>
          <Panel style={{ padding: 18, gap: 10 }}>
            <Text style={{ fontSize: 15, fontWeight: "600", color: token("foreground") }}>数据目录</Text>
            <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}>组件描述符、下载缓存与审计日志都在这里。迁移时整目录搬走即可。</Text>
            <Field value={root()} onChange={(v) => root.set(v)} placeholder="data root" icon="folder-input" />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Btn kind="secondary" size="sm" label="选择目录" icon="folder-input" />
              <Btn kind="ghost" size="sm" label="在访达中显示" icon="external-link" />
            </View>
          </Panel>

          <Panel style={{ padding: 18, gap: 10 }}>
            <Text style={{ fontSize: 15, fontWeight: "600", color: token("foreground") }}>诊断</Text>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 12, color: token("muted-foreground") }}>Center 版本</Text>
              <Text style={{ fontSize: 12, color: token("foreground") }}>0.1.12</Text>
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 12, color: token("muted-foreground") }}>运行平台</Text>
              <Text style={{ fontSize: 12, color: token("foreground") }}>macOS arm64 · AppKit</Text>
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 12, color: token("muted-foreground") }}>目录同步</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Dot tone="ok" />
                <Text style={{ fontSize: 12, color: token("foreground") }}>刚刚</Text>
              </View>
            </View>
            <Divider />
            <Btn kind="secondary" size="sm" label="打开日志" icon="file-text" />
            <Btn kind="ghost" size="sm" label="导出诊断包" icon="upload" />
          </Panel>

          <View style={{ flexDirection: "row", gap: 8 }}>
            <Btn kind="primary" label={saved() ? "已保存" : "保存设置"} icon="check" onPress={() => saved.set(true)} />
            <Btn kind="ghost" label="重置" onPress={() => saved.set(false)} />
          </View>
        </View>
      </View>

      <Section title="材料一致性" detail="Settings is a panel column; rows are hairlines; toggles keep their border.">
        <Panel style={{ padding: 14, flexDirection: "row", gap: 10, alignItems: "center" }}>
          <Chip label="panel" tone="outline" />
          <Text style={{ fontSize: 12, color: token("muted-foreground") }}>No new surfaces were invented for this screen: the same three thicknesses and one selected state.</Text>
        </Panel>
      </Section>
    </View>
  );
}
