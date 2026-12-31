<div align="center">

# nsh-solid-glass

**Solid Glass —— 一套 shadcn/ui 主題 —— 以原生 NSH 元件庫的形式完整重建。**

一套主題、**281 個元件 · 3 種視窗外殼 · 22 個即時頁面**，由原生 AppKit / Win32 / GTK / UIKit / Android 檢視與 WebAssembly 渲染。沒有 webview，沒有靜態假控制項。

[線上展示](https://nsh-solid-glass.jixoai.com/) · [下載](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [整合契約](INTEGRATION.md) · [主題 JSON](theme/solid-glass.json)

**語言**  
[English](README.md) · [简体中文](README.zh-CN.md) · 繁體中文 · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Русский](README.ru.md) · [Español](README.es.md) · [العربية](README.ar.md) · [Português (Brasil)](README.pt-BR.md) · [Italiano](README.it.md)

NSH 0.11.1 (`9b9260c`) · 版本 `sg-v2.13.2` · MIT

</div>

## 設計語言

| Components Preview — 淺色 | Controls — 淺色 |
| --- | --- |
| ![Components Preview，淺色主題](docs/screenshots/preview-light.webp) | ![Controls，淺色主題](docs/screenshots/controls-light.webp) |
| **Forms — 淺色** | **Navigation — 淺色** |
| ![Forms，淺色主題](docs/screenshots/forms-light.webp) | ![Navigation，淺色主題](docs/screenshots/navigation-light.webp) |
| **Progressive Blur — 淺色** | **NativeShell — 淺色** |
| ![Progressive Blur，淺色主題](docs/screenshots/progressive-blur-light.webp) | ![NativeShell，淺色主題](docs/screenshots/native-shell-light.webp) |
| **Overlays — 深色** | **Components Preview — 深色** |
| ![Overlays，深色主題](docs/screenshots/overlays-dark.webp) | ![Components Preview，深色主題](docs/screenshots/preview-dark.webp) |
| **Collections — 深色** | **UnifiedShell — 深色** |
| ![Collections，深色主題](docs/screenshots/collections-dark.webp) | ![UnifiedShell，深色主題](docs/screenshots/unified-shell-dark.webp) |
| **AI Elements — 深色** | **Effects — 深色** |
| ![AI Elements，深色主題](docs/screenshots/ai-dark.webp) | ![Effects，深色主題](docs/screenshots/effects-dark.webp) |

每張圖片都來自本倉庫的即時建置。 **過期截圖說明：** 這 12 張截圖早於統一外殼頂部（品牌移入頂列）；需要在下一個版本重新擷取，不屬於本次頂部改動。

## 亮點

- **原生材質，一套主題。** 顏色全部經 `token()` 來自 `theme/solid-glass.json`；表面遵循 Solid Glass 邊緣配方（邊緣高光 + 內側細線 + 外緣 + 接觸陰影 + 暗部），絕不在表面上鋪漸層。依厚度分層：panel < card < popover。
- **完整元件庫。** 39 個模組、281 個公開元件：操作、展示、表單（日期時間、取色器、Emoji、OTP、數值）、導覽、覆蓋層、資料集合、工具列/選單、AI Elements、Effects、語音 HUD、動效件與 Liquid Glass 控制項。
- **三種視窗外殼。** `AppShell`（Glass Shell / Floating Canvas）、`NativeShell`（原生 vibrancy、分組側欄、手機底欄）與 `UnifiedShell`（統一工具列、懸浮原生視窗控制項）。
- **連續圓角與統一動效。** 每個圓角都帶有 `borderCurve: "continuous"`（超橢圓）；巢狀圓角保持同心。所有時長與曲線來自 `MOTION`；頁面切換使用共享邊界與成對玻璃模糊。
- **漸進式模糊。** 多層遮罩背景模糊，用於標頭、Dock 與側欄邊緣；隨捲動自動顯隱，沒有背景模糊的平台使用不透明回退。
- **平台如實呈現。** macOS、Windows、Linux/GTK、iOS、Android 與 Web；GPUI、TUI 為文件化的嵌入目標。macOS、Windows 與 Web 已在真實主機實測，其他平台僅有文件說明。在 Windows 11 上，演示以不透明具邊框的雲母（Mica）視窗開啟（`<Window transparent={false} backdrop="window">` 與 `capabilities.windows: true`），由 nsh 繪製原生視窗按鈕，三個外殼統一以 `windowBackdrop="window"` 在視窗材質上著色，不掛每視圖模糊。
- **雙語示範介面。** 所有可見文案位於 `locales/*.en.yml` 與 `*.zh-CN.yml`，執行時經 `nsh/i18n` 切換。
- **量化門禁。** 81 個測試檔案、1070 個測試，加上倉庫門禁（圓角、動效、i18n、元件覆蓋、對比度、AI 一致性、版本、消費方 lint、上游 pin）在 CI 執行。

## 速覽

| | |
| --- | --- |
| **元件** | 39 個模組、281 個公開元件 · 140 個互動式 Preview 條目 |
| **頁面** | 22 個即時頁面 —— 首頁為 Components Preview |
| **外殼** | `AppShell` · `NativeShell` · `UnifiedShell` |
| **測試** | 81 個檔案、1070 個測試；CI 執行 `nsh check` · `nsh test` · `nsh build` |
| **執行時與版本** | nsh 0.11.1 (`9b9260c`) · `sg-v2.13.2` |

## 執行

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
```

需要 NSH CLI（`nsh` 0.11.1+）。作為庫使用時，把本倉庫固定在 `sg-v2.13.2` 的 git submodule，並引入 `src/sg/index.ts`。完整契約（版面、主題與品牌覆蓋、元件清單、平台矩陣、門禁與遷移說明）見 [INTEGRATION.md](INTEGRATION.md)。

- **Agent 文件。** [消費方 skill](skills/nsh-solid-glass/SKILL.md) · [llms.txt](llms.txt) · 文件站 [llms.txt](https://nsh-solid-glass.jixoai.com/llms.txt)

## 連結

- [INTEGRATION.md](INTEGRATION.md) —— 消費方契約
- [平台矩陣](research/platform-matrix-0.10.md)
- [應用圖示標準：Vitro（macOS 超橢圓圓角玻璃質感）](docs/ICONS.md)
- [AI 一致性](research/solid-glass-ai-parity.md) · [Effects](research/reactbits.md) · [Liquid Glass](research/liquid-glass.md)
- [發佈](https://github.com/jixoai/nsh-solid-glass/releases) · [線上展示](https://nsh-solid-glass.jixoai.com/)

## 歸屬

MIT © 2026 jixoai —— 見 [LICENSE](LICENSE) 與 [NOTICE](NOTICE)。主題轉錄自 [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass)（MIT）；AI 元件追溯自固定提交的上游 Solid Glass；Effects 受 [ReactBits](https://www.reactbits.dev/) 啟發；AI 模式受 [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements) 啟發；執行時為 [longbridge/nsh](https://github.com/longbridge/nsh)（Apache-2.0）。
