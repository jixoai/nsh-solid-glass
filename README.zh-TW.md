<div align="center">

# nsh-solid-glass

**Solid Glass — 一套 shadcn/ui 主題 — 以原生 NSH 元件庫的形式完整重建。**

一個即時、端對端的回答，回應一個問題：CSS 玻璃主題能否在瀏覽器引擎之外存續？
**可以。** 一套主題、**30 個模組中的 244 個公開元件**、**3 種原生視窗外殼**、**22 個即時頁面**、**113 個互動式 Preview 條目** —— 由原生 AppKit / Win32 / GTK / UIKit / Android 檢視與 WebAssembly 渲染。沒有 webview，沒有截圖。

[線上展示](https://nsh-solid-glass.jixoai.com/) · [下載](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [整合契約](INTEGRATION.md) · [主題 JSON](theme/solid-glass.json) · [授權](LICENSE)

**語言**  
[English](README.md) · [简体中文](README.zh-CN.md) · 繁體中文 · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Русский](README.ru.md) · [Español](README.es.md) · [العربية](README.ar.md) · [Português (Brasil)](README.pt-BR.md) · [Italiano](README.it.md)

**執行時** NSH 0.10.1 (`b799cb0`) · **版本** sg-v1.8.1 · **授權** MIT

</div>

## 截圖

| Components Preview — 淺色 | Components Preview — 深色 |
| --- | --- |
| ![Components Preview，淺色主題](docs/screenshots/preview-light.png) | ![Components Preview，深色主題](docs/screenshots/preview-dark.png) |
| **NativeShell — 淺色** | **UnifiedShell — 深色** |
| ![NativeShell 版面，淺色主題](docs/screenshots/native-shell-light.png) | ![UnifiedShell 版面，深色主題](docs/screenshots/unified-shell-dark.png) |
| **AI Elements — 淺色** | **Forms — 淺色** |
| ![AI Elements，淺色主題](docs/screenshots/ai-light.png) | ![Forms，淺色主題](docs/screenshots/forms-light.png) |
| **Effects — 深色** | **Progressive Blur — 深色** |
| ![Effects，深色主題](docs/screenshots/effects-dark.png) | ![Progressive Blur，深色主題](docs/screenshots/progressive-blur-dark.png) |

每張圖片都來自本倉庫的即時建置。任何頁面上都沒有靜態假控制項。

## 快速總覽

| | |
| --- | --- |
| **公開層** | `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`；唯一入口位於 `src/sg/index.ts` |
| **元件庫** | 30 個模組中的 244 個公開元件；每個匯出都由即時 Preview 目錄、`INTEGRATION.md` 與測試涵蓋 |
| **即時展示** | 22 個頁面；**Components Preview** 為首頁，提供 113 個目錄條目、變體/狀態選擇器、淺色/深色、en/zh-CN |
| **外殼** | `AppShell`（Glass Shell / Floating Canvas）、`NativeShell`、`UnifiedShell` |
| **平台** | macOS、Windows、Linux/GTK、iOS、Android、Web；GPUI 與 TUI 為文件化的嵌入目標 |
| **驗證** | 44 個測試檔案中的 315 個測試；`nsh check`、`nsh build`、CI 與量化倉庫門禁 |
| **執行時與版本** | nsh 0.10.1 (`b799cb0`)，版本 `sg-v1.8.1` |

## 為何存在

Solid Glass 是一套 shadcn/ui 主題，其外觀源自四條規則：

1. **完成面在邊緣** —— 邊緣高光、內側細線、外緣、接觸陰影與暗部；絕不在表面上鋪漸層。
2. **厚重而非輕盈** —— 中性灰；模糊柔化背後的內容，但不增強其色彩。
3. **深度即厚度** —— panel < card < popover；越厚的表面越不透明。
4. **單一狀態** —— 懸停、選取與保持展開時，都使用同一小片清澈玻璃。

NSH 以類 CSS 的樣式模型渲染原生檢視。所有關鍵要素都已具備：支援 `oklch()`、alpha 與 `color-mix()` 的 token JSON 解析；含 inset 邊緣光的多層 `boxShadow`；搭配遮罩式漸進模糊的 `backdropFilter`；`maskImage`、漸層、濾鏡、變形與過場；以及用於超橢圓圓角的 `borderCurve: "continuous"`。

需要重建的是**無頭元件層**：`nsh/base` 負責行為並暴露部件，而每個色彩、圓角、表面與狀態樣式都由應用程式擁有。本倉庫就是這一層，並以附版本號的公開介面發佈，供其他 NSH 應用程式以 vendor 方式引入。

兩條誠實的界線：

- **平台回退。** Linux/GTK 與 GPUI 不繪製背景模糊，GPUI 還會捨棄 `maskImage`；漸進模糊堆疊在這些平台提供明確的不透明底色（`mode: "fallback"`）。Android 12+ 使用系統質感並近似模糊半徑。
- **Electron 外殼 API**（系統匣、自動更新、IPC）是另一條路線，不屬於此樣式示範。

## 內容一覽

- **質感系統** —— `theme/solid-glass.json` 轉錄自上游 `deeplethe/solid-glass`（提交見 `theme/solid-glass.lock.json`）；`src/sg/materials.ts` 提供每個表面配方（`panel`、`popover`、`control`、`field`、`primary`、`ink`、`well`、`knob`、`selected`、`hovered`、`pressed`、`badge`、`toneInk`…）與 `corners(radius)`。
- **動態系統** —— `src/sg/motion.ts` 存放共用的 `MOTION` 時長/曲線、`motion()`、`concentric(outer, inset)`、`popupMotion()` 與 `blurReveal()`。頁面切換使用 nsh 0.10 的共享元素過場，加上 14 pt / 14 px / 280 ms 的玻璃 BlurIn/BlurOut。
- **完整的 Solid Glass 元件庫** —— 操作、展示、表單、導覽、覆蓋層、資料集合、工具列、選單與版面元件：
  - **操作與展示：** `Button`、`IconButton`、`Link`、`Toggle`、`ToggleGroup`、`Badge`、`Card`、`Avatar`/`AvatarGroup`、`Skeleton`、`Spinner`、`Alert`、`Empty`、`Table`、`Kbd`、`Separator`。
  - **表單：** `Input`、`Textarea`、`Label`、`FormField`、`Select`、`Combobox`、`Calendar`、`DatePicker`、`TimeField`、`ColorPicker`/`ColorArea`/`ColorSlider`/`ColorField`/`ColorSwatch`/`ColorEyeDropper`、`EmojiPicker`，以及正規化後的 `Switch`/`Checkbox`/`Radio`/`RadioGroup`/`NumberInput`/`OtpInput`/`Slider`/`Progress`。
  - **導覽與覆蓋層：** `Tabs`、`Segmented`、`PanelTabs`、`Accordion`、`Collapsible`、`Breadcrumb`、`Pagination`、`ScrollArea`、`ResizablePanelGroup`、`Carousel` 系列、`Toolbar` 系列、`MenuBar`/`MenuButton`/`Submenu`、`AspectRatio`、`Drawer`、`Popover`、`Dialog`/`ConfirmDialog`、`DropdownMenu`、`ContextMenu`、`Sheet`、`HoverCard`、`Tooltip`、`Command`、`Toast`。
  - **資料集合：** `DataTable`、`Tree`、`Scrollbar`、`TileGrid` —— 在執行時支援之處予以虛擬化、以 token 為主題，鍵盤與選取行為保持完整。
  - **AI Elements：** `Bubble`、`Message`、`MessageScroller`、`Attachment`、`InputGroup`、`CodeBlock`、`Trace`、`Marker`、`Reasoning`、`Tool`、`ChainOfThought`、`Plan`、`Task`、`Queue`、`Sources`、`InlineCitation`、`Context`、`Confirmation`、`ModelSelector`、`Checkpoint`、`Suggestion`、`StackTrace`、`Subagent`、`Terminal`、`TestResults`、`FileTree`、`PromptInput`、`Chat`，以及 `solid-ai.tsx` 中溯源自上游 Solid Glass 的 agent 介面（`Composer`、`StepGroup`、`DiffView`、`AskCard`、`ContextRing`、`StatusGlyph`、`TurnStatus`、`TaskNotice`、`Tag`、`AgentPanel`、`Questionnaire`）。
  - **Effects：** `Aurora`、`Particles`、`BorderBeam`、`CountUp`、`BlurText`、`SpotlightCard` —— 原生 Canvas/Shader/動態實作。
  - **動態元件：** `NumberFlow`、`BlurReveal`、`FluidHighlight`、`MorphSwitch`。
  - **Liquid Glass 控制項：** `LiquidButton`、`LiquidMenu` 在 nsh 暴露原生 `glassEffect` 的地方（iOS 26+/macOS 27+/Android API 33+）使用該原生效果，其餘地方則回退為 Solid Glass 控制項。
- **三種視窗外殼**，共用一套導覽契約 —— 見下文。
- **雙語示範介面** —— 每個可見字串都透過 `nsh/i18n` 存放在 `locales/*.en.yml` 與 `*.zh-CN.yml`；`LanguageSwitcher` 是兩個外殼的一部分。（`?lang=zh-CN` / `NSH_SG_LOCALE=zh-CN` 可選擇啟動語系。）
- **圖示** —— 僅使用 Lucide，由固定版本 `lucide-static@1.61.0` 產生至 `src/sg/lucide.ts`；應用程式圖示由 `GlassMark` 以內嵌 SVG data URI 繪製，使位於 app 根目錄之外的 submodule 也能乾淨建置。

## 公開層 / 整合

公開層是 `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`；`src/sg/index.ts` 是其唯一入口。`src/pages/**`、`src/shell/**`、`src/preview/**` 與 `App.tsx` 僅供示範陳列館使用。

將它固定為某個 tag 的 git submodule，並匯入一個精簡的本機 barrel：

```sh
git submodule add https://github.com/jixoai/nsh-solid-glass.git vendor/nsh-solid-glass
git -C vendor/nsh-solid-glass checkout sg-v1.8.1
git add .gitmodules vendor/nsh-solid-glass
git commit -m "vendor nsh-solid-glass at sg-v1.8.1"
```

完整契約 —— 版面選擇、主題/品牌覆寫、元件清單、平台/TUI 注意事項、版本固定與遷移切片 —— 見 [INTEGRATION.md](INTEGRATION.md)。

### 三種版面，一套導覽契約

- **`AppShell`** —— Glass Shell / Floating Canvas。全寬 `TitleBar`、可收合成圖示或抽屜的軌道、帶漸進漸層的狀態列塢，以及可選的浮動畫布卡片（`floatingCanvas`、`floatingPanels`、`contentMode="fullBleed"`、`topBar`）。
- **`NativeShell`** —— Native Vibrancy。統一的 vibrancy 外框、側邊欄帶中的紅綠燈按鈕、含計數的 192 pt 分組側邊欄、可收合側邊欄、膠囊狀工具列動作、Windows 水平導覽列、手機底部列與 More 面板。
- **`UnifiedShell`** —— Unified Toolbar。沒有頂欄；全高側邊欄（展開或完全卸載 —— 絕不縮成精簡軌道）緊鄰主要內容，原生視窗控制項浮在擁有視窗邊緣的那一側面板上。

在兩種左側邊欄版面中，側邊欄/軌道在 macOS/Windows/iOS 上使用平台自身的質感，而在 web/Linux/Android/終端機上則以 token 色調加上模糊作為回退。導覽 `Scroll` 從側邊欄頂緣開始，位於覆蓋其上的品牌/搜尋標頭之下，並有對應的捲動內距，以及覆蓋標頭區域的漸進 `sidebarBlur` 頂端漸層（遵循 Apple 的捲動邊緣做法）。`sidebarBlur="auto"` 僅在導覽內容溢出時掛載三層遮罩漸層；`"always"` / `"off"` 為明確模式。

### 連續圓角與動態

- **處處連續圓角。** 每個帶圓角的檢視都在自身樣式中帶有 `borderCurve: "continuous"`（來自 `src/sg/materials.ts` 的 `...corners(r)`），或每個 `rounded` class 都帶有 `corner-squircle`。巢狀圓角透過 `concentric(outer, inset)` 保持同心。`scripts/check-corners.mjs` 會在受追蹤的 `src/**` 範圍內強制執行這項規則。
- **一套動態語彙。** 時長與曲線來自 `MOTION`；原始過場字面值僅限於 `motion.ts` 與 `page-transition.tsx`；彈出層成對使用原生起始/結束樣式；頁面切換經由 `PageStack`，帶共享邊界與成對的 BlurIn/BlurOut。`scripts/check-motion.mjs` 負責強制執行。

## 平台支援

目標平台為**所有 NSH 平台**：macOS、Windows、Linux/GTK、iOS、Android 與 Web。GPUI 與 TUI 是文件化的嵌入目標，不是應用程式封裝目標。質感在各平台都相同；每個後端繪製自己所能呈現的內容，並如實說明。逐平台細節見 [`research/platform-matrix-0.10.md`](research/platform-matrix-0.10.md)。

| 目標平台 | 背景模糊 / 質感 | 圓角 | 視窗外框與安全區 | 狀態 |
| --- | --- | --- | --- | --- |
| **macOS 14+** | 精確半徑的遮罩 `backdropFilter`；`macos={{ backdrop }}` 系統質感；透過 `glassEffect` 使用 Liquid Glass | 原生連續 | 隱藏標題列 + 原生 `TitleBar`；透過 `titleBar()` 預留紅綠燈空間 | **本機實測** |
| **Web (WASM)** | CSS `backdrop-filter` + `mask-image`；最接近來源 CSS | 在 Chromium 支援 `corner-shape` 之處為連續 | 無視窗外框；應用程式列 + 容器寬度；`titleBar()` 回報 0 | **本機實測** |
| **Windows 10 1809+ / 11** | 含 backdrop 的 CSS 濾鏡；`windows={{ backdrop }}` 需要透明視窗（已於 `nsh.json` 設定）；相同半徑的圓形圓角 | 圓形 | 隱藏標題列 + 原生 `TitleBar`；標題按鈕在右側；安全區為 0 | 僅文件說明 |
| **Linux GTK 4.14+** | **無背景模糊**；繪製 `maskImage` 與連續圓角；響應式不透明回退漸層 | 原生連續 | 隱藏標題列；GTK 裝飾版面決定按鈕位置 | 僅文件說明 |
| **iOS 15+** | 精確半徑的遮罩模糊；`ios={{ backdropMaterial }}` 系統質感；iOS 26+ 使用 Liquid Glass | 原生連續 | 無視窗外框；應用程式列 + `safeAreaInsets().top`；瀏海/主畫面安全區 | 僅文件說明 |
| **Android 12+** | 自 API 31 起的系統質感，模糊半徑為近似值；連續圓角 | 原生連續 | 應用程式列 + 系統列與挖孔安全區 | 僅文件說明 |
| **GPUI 嵌入** | **無**；捨棄 `maskImage` 與連續圓角 | 圓形 | 宿主擁有視窗、外框與選單 | 嵌入目標 |
| **TUI** | 無；僅有儲存格 | 不繪製 | 無視窗外框；不透明回退色調 | 嵌入目標 |

「本機實測」表示截圖與命令皆在此主機上執行：**macOS 與 web**。Windows、Linux、iOS 與 Android 依循已安裝的 0.10.1 型別與文件，不宣稱已驗證。

## 本機執行

需要 NSH CLI（`nsh` 0.10.1 或更新版本）以及原生 macOS 建置所需的 Xcode。

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
nsh package --target web -o .nsh/out              # static site: .nsh/out/NSH Solid Glass/
nsh package --target macos --sign - -o .nsh/out   # ad-hoc signed: .nsh/out/NSH Solid Glass.app
```

Web 封裝是自包含的靜態網站（`index.html` 加上內容雜湊檔案與 `assets/`）。macOS 封裝為 ad-hoc 簽署且未公證；若 Gatekeeper 拒絕首次啟動，請按右鍵 → **開啟**，或執行：

```sh
xattr -dr com.apple.quarantine "NSH Solid Glass.app"
```

Windows 與 Linux 封裝必須在對應主機上建置（`nsh package --target windows` / `--target linux`）；此 macOS 主機無法交叉建置。

**示範專用啟動開關**（非公開 API）：
`NSH_SG_PAGE`、`NSH_SG_APPEARANCE`、`NSH_SG_SHELL=native|unified`、`NSH_SG_RAIL=compact`、`NSH_SG_MOBILE=1`、`NSH_SG_LOCALE=en|zh-CN`；
web 對應參數：`?page=`、`?appearance=`、`?shell=native|unified`、`?rail=compact`、`?mobile=1`、`?lang=en|zh-CN`；Preview 深層連結：`?entry=Button&variant=primary&state=default&theme=dark`。

## 驗證與品質門禁

以下所有內容在每次 push/PR 時於本機與 GitHub Actions 執行：

```sh
nsh check
nsh test                 # 315 tests in 44 files
nsh build
node scripts/check-neutrality.mjs
node scripts/lint-solid-glass.mjs --root . --self-test
node scripts/check-corners.mjs
node scripts/check-icon.mjs --self-test
node scripts/gen-icon-data.mjs --check
node scripts/gen-lucide.mjs --check
node scripts/check-motion.mjs
node scripts/check-i18n.mjs
node scripts/check-version.mjs --self-test
node scripts/check-kit-contracts.mjs --self-test
node scripts/check-kit-coverage.mjs --self-test
node scripts/check-ai-parity.mjs --self-test
node scripts/check-contrast.mjs --self-test
node scripts/check-upstream-pin.mjs --check
```

各門禁強制執行的項目簡述：

- **中立性** —— 受追蹤的路徑或文字中不得出現前產品或私有 kit 的識別名稱。
- **圓角** —— 每個圓角都是連續曲線；巢狀圓角保持同心；`corners(...)` 內不得有手寫算術。
- **圖示** —— 1024 RGBA 應用程式圖示，含 macOS 824/1024 內縮；內嵌品牌 SVG 與 `assets/icon.svg` 位元組完全相同；`src/sg/**` 不得匯入檔案資源；Lucide 表與固定的 1.61.0 版本相符。
- **動態** —— `motion.ts`/`page-transition.tsx` 之外不得有原始過場時長/屬性/時間函數字面值；兩種版面都正確接上 `PageStack`。
- **i18n** —— en/zh-CN 鍵值與佔位符一致；pages/preview/shell 中沒有裸露的可見 JSX 文案。
- **元件庫涵蓋率** —— 每個公開匯出都出現在 Preview 目錄、`INTEGRATION.md` 與至少一個測試中。
- **AI 一致性** —— 上游 Solid Glass AI 的半徑、內距、間距、字級與匯出維持固定於 110 項探針。
- **對比度** —— 語意色調、品牌與執行中墨色在淺/深色下的 background、card 與 panel 上符合 WCAG AA（文字 4.5:1，標記 3:1）。
- **版本** —— `src/sg/version.ts`、`nsh.json` 與兩種外殼一致（`sg-v1.8.1`）。
- **元件庫契約** —— 進度裁剪/變形、Toast 位置響應式、Dialog 置中、Sheet 原生動態、選單列、Select 箭頭、BorderBeam 圓錐漸層、BlurText/SpotlightCard rAF 迴圈、對稱的 FluidHighlight 內距、主題化的 DataTable 表頭。
- **消費端 lint** —— `lint-solid-glass.mjs --root <app>` 標記消費端 UI 檔案中直接匯入 `nsh/base` 的 `Select`/`Combobox`，建議改用 Solid Glass 層。
- **上游 pin** —— `theme/solid-glass.json` 與固定的上游 CSS 雜湊及 token 數量相符。

## 倉庫結構

| 路徑 | 內容 |
| --- | --- |
| `theme/solid-glass.json`、`theme/solid-glass.lock.json` | 上游 Solid Glass token + 雜湊 pin 與對帳備註 |
| `src/sg/**` | **公開層**：質感、動態、元件庫、AI 元件、Effects、圖示、版面、漸進模糊、頁面過場、版本 |
| `src/sg/index.ts` | 唯一的公開 barrel |
| `src/preview/**` | Components Preview 清單（113 條目）、渲染器、規格與面板 |
| `src/pages/**`、`src/shell/**`、`App.tsx` | 示範陳列館與視窗包裝（不屬於公開版） |
| `locales/**` | 雙語示範文案（`en`、`zh-CN`），透過 `nsh/i18n` |
| `scripts/**` | 量化門禁、圖示/Lucide 產生器、截圖與 Pages 發布腳本 |
| `research/**` | 平台矩陣、AI 一致性矩陣、ReactBits/Liquid Glass 研究與歸檔探針 |
| `openspec/**` | 變更提案、規格與任務歸檔 |
| `docs/screenshots/**` | 目前的 README 截圖，來自即時建置 |
| `INTEGRATION.md` | 消費端契約：版面、主題、品牌覆寫、清單、版本固定、遷移備註 |
| `AGENTS.md` | 倉庫限制與建置門禁 |

## 發布（維護者）

GitHub Pages 在 `nsh-solid-glass.jixoai.com` 提供 `gh-pages` 分支。`scripts/publish-pages.sh` 會重新建置 web 封裝，並在暫存 worktree 中更新該分支，不會動到你目前簽出的分支：

```sh
scripts/publish-pages.sh --dry-run   # build, stage, verify; no commit or push
scripts/publish-pages.sh --no-push   # build and commit locally
scripts/publish-pages.sh             # build, commit and push origin gh-pages
```

GitHub Releases 附帶 `nsh-solid-glass-web.zip`（靜態網站位於根目錄）、`nsh-solid-glass-macos-arm64.zip`（ad-hoc 簽署的應用程式）與 `SHA256SUMS.txt`，由帶 tag 的提交建置而成。

## 執行時與上游 pin

- **NSH 執行時：** 固定為 **0.10.1 (`b799cb0`)**，即已發佈的版本。`nsh check`、`nsh test` 與 `nsh build` 都針對它執行；`scripts/check-nsh-release.mjs` 會回報較新的版本，以便在移動 pin 前重新測試。0.10.1 的 `nsh/base` 型別檔宣告 85 個元件匯出（80 個 const JSX 元件、4 個函式 JSX 元件與 `AlertDialog` 模組）。
- **Solid Glass 主題：** 轉錄自 [`deeplethe/solid-glass`](https://github.com/deeplethe/solid-glass)，提交見 `theme/solid-glass.lock.json`（記錄 blob SHA、SHA-256、位元組/行數、授權與省略項目）。`src/sg/materials.ts` 絕不寫死 hex 值；色彩全部來自 `token()`。
- **更新主題 pin：** 執行 `node scripts/check-upstream-pin.mjs --check` → 檢查 token 漂移 → `--update <commit-or-branch>` → 手動調和 `theme/solid-glass.json`（解析 `var()`、遵循 lock 的取整/省略說明）→ 執行完整建置門禁 → 一起提交 lock 與 theme。

## 致謝與歸屬

- **倉庫授權：** MIT，Copyright (c) 2026 jixoai —— 見 [LICENSE](LICENSE) 與 [NOTICE](NOTICE)。
- **Solid Glass 主題：** [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass)（MIT）。僅轉錄 token；不隨附或匯入任何 CSS。
- **Solid Glass agent/AI 元件：** 溯源自固定提交之上游 Solid Glass 的 MIT agent 元件；以原創 nsh TSX 重建於 `src/sg/kit/ai.tsx` 與 `solid-ai.tsx`，未複製上游原始碼。一致性矩陣：[`research/solid-glass-ai-parity.md`](research/solid-glass-ai-parity.md)。
- **AI Elements：** 模式與命名靈感來自 [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements)；每個元件都是獨立的 Solid Glass/nsh TSX 實作。
- **Effects：** 靈感來自 [ReactBits](https://www.reactbits.dev/)（MIT + Commons Clause v1.0）；以 Canvas、Shader 與動態原生重新實作 —— 未複製原始碼，無 React/Motion/GSAP/Three 相依性。矩陣：[`research/reactbits.md`](research/reactbits.md)。
- **Liquid Glass 控制項：** 設計語彙習自 Liquid Glass UI（MIT）與 Glass-HQ（MIT）；以原生 `glassEffect` API 上的獨立 nsh TSX 實作。備註：[`research/liquid-glass.md`](research/liquid-glass.md)。
- **SmoothUI：** 動態時間構想（ease-out quint、200–300 ms 範圍、blur focus）參考於 `src/sg/motion.ts`。
- **NSH：** [longbridge/nsh](https://github.com/longbridge/nsh)，Apache-2.0。Lucide 圖示表由本倉庫自己的腳本從固定版本 `lucide-static`（ISC）產生。
