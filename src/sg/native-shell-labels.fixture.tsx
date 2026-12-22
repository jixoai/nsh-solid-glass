// Localization fixture for the NativeShell's own chrome labels.

import { mount } from "nsh";
import { Text } from "nsh";
import type { ShellItem } from "./layout";
import { NativeShell } from "./native-shell";

const items: ShellItem[] = [
  { id: "inbox", title: "收件箱", icon: "inbox", group: "邮箱", count: 2 },
  { id: "sent", title: "已发送", icon: "send", group: "邮箱" },
];

function Harness() {
  return (
    <NativeShell
      items={items}
      activeId="inbox"
      onNavigate={() => {}}
      brand={{ name: "北风", glyph: "北" }}
      labels={{
        collapseSidebar: "收起侧边栏",
        expandSidebar: "展开侧边栏",
        minimizeWindow: "最小化窗口",
        maximizeWindow: "最大化窗口",
        restoreWindow: "还原窗口",
        closeWindow: "关闭窗口",
      }}
    >
      <Text>内容</Text>
    </NativeShell>
  );
}

mount(Harness);
