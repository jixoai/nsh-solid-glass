import type { IconName } from "../../sg/Icon";

export type Kind = "app" | "plugin" | "tool" | "library";

export type ComponentItem = {
  id: string;
  name: string;
  kind: Kind;
  icon: IconName;
  categories: string[];
  description: string;
  version: string;
  latest: string;
  installed: boolean;
  online: boolean;
  size: string;
  publisher: string;
};

export const kindLabel: Record<Kind, string> = {
  app: "应用",
  plugin: "插件",
  tool: "工具",
  library: "库",
};

export const components: ComponentItem[] = [
  {
    id: "bu-bridge",
    name: "Browser Bridge",
    kind: "plugin",
    icon: "globe",
    categories: ["浏览器协作", "插件"],
    description: "多控浏览器桥插件——按管理权角色协作控制本机浏览器，受管于全局组件目录，更新在应用内执行。",
    version: "0.4.2",
    latest: "0.4.2",
    installed: true,
    online: true,
    size: "12.4 MB",
    publisher: "Glassworks",
  },
  {
    id: "omni",
    name: "Omni Studio",
    kind: "app",
    icon: "sparkles",
    categories: ["桌面应用", "语音智能体"],
    description: "桌面应用——只读检测已装版本并引导其自带更新器，不代写安装目录。",
    version: "1.9.0",
    latest: "2.0.0",
    installed: true,
    online: true,
    size: "184 MB",
    publisher: "Glassworks",
  },
  {
    id: "demo-tool",
    name: "Demo Tool",
    kind: "tool",
    icon: "blocks",
    categories: ["演示工具"],
    description: "并发取证演示插件——本地回环多源通道，验证失败批次不误报完成。",
    version: "",
    latest: "0.1.0",
    installed: false,
    online: true,
    size: "3.1 MB",
    publisher: "Glassworks",
  },
  {
    id: "cua",
    name: "Computer Use Agent",
    kind: "tool",
    icon: "user-plus",
    categories: ["工具"],
    description: "Computer Use Agent 执行核（占位登记，未上线）。",
    version: "",
    latest: "—",
    installed: false,
    online: false,
    size: "—",
    publisher: "Glassworks",
  },
  {
    id: "failing-tool",
    name: "Failing Tool",
    kind: "tool",
    icon: "triangle-alert",
    categories: ["演示工具"],
    description: "失败分片取证用插件——第 1 分片恒 500，验证失败批次不误报完成角标。",
    version: "",
    latest: "0.1.0",
    installed: false,
    online: true,
    size: "2.8 MB",
    publisher: "Glassworks",
  },
  {
    id: "revive-tool",
    name: "Revive Tool",
    kind: "tool",
    icon: "refresh-cw",
    categories: ["演示工具"],
    description: "角标复活周期取证插件——第二轮全完成后续勾必须再现。",
    version: "0.3.0",
    latest: "0.3.1",
    installed: true,
    online: true,
    size: "4.6 MB",
    publisher: "Glassworks",
  },
];

export const categories = ["全部", "浏览器协作", "插件", "演示工具", "桌面应用", "语音智能体"];

export type DownloadItem = {
  id: string;
  name: string;
  version: string;
  progress: number;
  state: "downloading" | "verifying" | "installing" | "done" | "failed" | "paused";
  size: string;
  speed: string;
  error?: string;
};

export const downloads: DownloadItem[] = [
  { id: "omni", name: "Omni Studio", version: "2.0.0", progress: 64, state: "downloading", size: "184 MB", speed: "6.2 MB/s" },
  { id: "bu", name: "Browser Bridge", version: "0.4.2", progress: 100, state: "verifying", size: "12.4 MB", speed: "—" },
  { id: "revive", name: "Revive Tool", version: "0.3.1", progress: 100, state: "done", size: "4.6 MB", speed: "—" },
  { id: "failing", name: "Failing Tool", version: "0.1.0", progress: 12, state: "failed", size: "2.8 MB", speed: "—", error: "分片 1/8 返回 500；已保留断点，可重试。" },
];
