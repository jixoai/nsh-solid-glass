import { Text, token, View } from "nsh";
import { Chip, Demo, Divider, Pane, Panel, Section } from "../sg/ui";
import { corners } from "../sg/materials";

const scale: [string, number, string][] = [
  ["Display", 34, "800 · tracking -0.8"],
  ["Page title", 24, "750 · tracking -0.4"],
  ["Section", 18, "650"],
  ["Card title", 15, "600"],
  ["Body", 13.5, "450 · line 20"],
  ["Caption", 11.5, "450"],
];

export function TextPage() {
  return (
    <View style={{ gap: 26 }}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>Text & Type</Text>
        <Text style={{ fontSize: 13.5, color: token("muted-foreground") }}>One type scale, the system sans, and the theme's colour roles. CJK and Latin share the same rhythm.</Text>
      </View>

      <Section title="Scale" detail="Sizes are points. The desktop tier is smaller than a touch tier by design.">
        <Pane style={{ padding: 20, gap: 14 }}>
          <Each of={scale}>
            {(row) => (
              <View style={{ flexDirection: "row", alignItems: "baseline", gap: 16 }}>
                <Text style={{ width: 110, fontSize: 11.5, color: token("muted-foreground") }}>{row()[0]}</Text>
                <Text style={{ flex: 1, fontSize: row()[1], fontWeight: row()[0] === "Body" || row()[0] === "Caption" ? "450" : row()[0] === "Section" ? "650" : row()[0] === "Card title" ? "600" : "750", letterSpacing: row()[0] === "Display" ? -0.8 : row()[0] === "Page title" ? -0.4 : 0, color: token("foreground") }}>
                  {row()[0] === "Display" ? "Solid Glass, at home" : row()[0] === "Page title" ? "组件与材料" : row()[0] === "Section" ? "A section heading" : row()[0] === "Card title" ? "Card title" : row()[0] === "Body" ? "正文：半透明玻璃上的文字仍然清晰，字重与行高保持一致。" : "11.5 pt caption · 辅助说明"}
                </Text>
                <Text style={{ width: 130, fontSize: 10.5, color: token("muted-foreground") }}>{row()[2]}</Text>
              </View>
            )}
          </Each>
        </Pane>
      </Section>

      <Section title="Colour roles" detail="Every colour is a theme token; no page hard-codes a grey.">
        <View style={{ flexDirection: "row", gap: 14, flexWrap: "wrap" }}>
          <Demo title="Foreground" detail="token: foreground" style={{ flexBasis: "30%", flexGrow: 1 }}>
            <Text style={{ fontSize: 14, color: token("foreground") }}>Primary reading text on a pane.</Text>
            <Text style={{ fontSize: 12, color: token("muted-foreground") }}>Secondary text, hints and metadata.</Text>
            <Text style={{ fontSize: 12, color: token("link") }}>Links use the link token.</Text>
          </Demo>
          <Demo title="Semantic" detail="status-*, success, destructive" style={{ flexBasis: "30%", flexGrow: 1 }}>
            <Text style={{ fontSize: 13, color: token("success") }}>success · signed and verified</Text>
            <Text style={{ fontSize: 13, color: token("status-interrupted") }}>warning · interrupted</Text>
            <Text style={{ fontSize: 13, color: token("destructive") }}>destructive · failed batch</Text>
          </Demo>
          <Demo title="Brand" detail="brand, brand-muted" style={{ flexBasis: "30%", flexGrow: 1 }}>
            <Text style={{ fontSize: 13, color: token("brand") }}>A brand-tinted label</Text>
            <View style={{ backgroundColor: token("brand-muted"), ...corners(6), paddingHorizontal: 8, paddingVertical: 4, alignSelf: "flex-start" }}>
              <Text style={{ fontSize: 12, color: token("brand") }}>brand-muted chip</Text>
            </View>
          </Demo>
        </View>
      </Section>

      <Section title="Truncation and wrapping" detail="numberOfLines and textOverflow are native style keys.">
        <Panel style={{ padding: 18, gap: 10 }}>
          <Text style={{ fontSize: 13, color: token("foreground"), numberOfLines: 1, textOverflow: "ellipsis" }}>
            一行截断：浏览器桥 多控浏览器桥插件——按管理权角色协作控制本机浏览器，受管于全局组件目录。
          </Text>
          <Text style={{ fontSize: 13, lineHeight: 20, color: token("muted-foreground"), numberOfLines: 2, textOverflow: "ellipsis" }}>
            两行截断：Omni Studio 桌面应用只读检测已装版本并引导其自带更新器；应用不代写安装目录，也不接管更新过程。失败批次保留断点，签名校验在安装前执行。
          </Text>
          <Divider />
          <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>CJK + Latin mixed: 半透明 pane 上的 13.5 pt 正文，行高 20 pt，字重 450。</Text>
        </Panel>
      </Section>

      <Section title="Code and monospace" detail="The theme sets font-mono; code blocks are panes with a hairline.">
        <Pane style={{ padding: 16, gap: 6 }}>
          <Text style={{ fontFamily: "monospace", fontSize: 12, lineHeight: 19, color: token("muted-foreground") }}>
            {"const pane = () => ({\n  backgroundColor: token(\"card\"),\n  backdropFilter: \"blur(26px) saturate(180%)\",\n  boxShadow: `inset 0 1px 0 ${token(\"glass-rim\")}, 0 0 0 1px ${token(\"glass-edge\")}`,\n});"}
          </Text>
          <View style={{ flexDirection: "row", gap: 6 }}>
            <Chip label="monospace" tone="outline" />
            <Chip label="token-driven" />
          </View>
        </Pane>
      </Section>
    </View>
  );
}
