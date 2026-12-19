# reactbits-effects 增量

## ADDED Requirements

### Requirement: ReactBits 灵感跨平台特效

`src/sg` MUST 提供经 nsh Canvas/Shader/原生 View 实现的 ReactBits 灵感特效集（至少 Aurora、Particles、BorderBeam、CountUp、BlurText、SpotlightCard），全部遵守主题令牌、圆角/动效约束与 reduced-motion，并为无 Shader/无 Canvas/无鼠标平台提供静态或 Canvas 回退；不得引入 React/Motion/GSAP/Three.js。

#### Scenario: 特效跨平台可用

- **WHEN** 在 web 与 macOS 打开 Effects 页并切换主题/语言/暂停，或在文档中列出的受限后端运行
- **THEN** Aurora 使用 Shader 并在无 Shader 后端回退为 Canvas/不透明渐变；Particles/BorderBeam 在 Canvas 绘制；CountUp/BlurText/SpotlightCard 在无动画/无悬停时保持可读静态结果

### Requirement: 归属与文档

ReactBits 灵感来源 MUST 在 `research/reactbits.md`、README 与源码注释中标注（MIT + Commons Clause；仅借鉴思想，原生重写，不复制源码），并记录各特效的平台限制。

#### Scenario: 归属信息可查

- **WHEN** 打开 `research/reactbits.md` 或 README 的 Effects 章节
- **THEN** 明确列出 ReactBits 来源链接、许可证（MIT + Commons Clause）、原生重写声明与平台回退矩阵
