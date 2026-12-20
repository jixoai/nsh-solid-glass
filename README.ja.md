<div align="center">

# nsh-solid-glass

**Solid Glass — shadcn/ui テーマ — をネイティブ NSH コンポーネントライブラリとして再構築。**

ひとつの問いへの、ライブでエンドツーエンドの答え：CSS のガラステーマはブラウザエンジンの外でも成立するのか？
**はい。** 1 つのテーマ、**30 モジュールにまたがる 244 の公開コンポーネント**、**3 つのネイティブウィンドウシェル**、**22 のライブページ**、**113 のインタラクティブな Preview エントリー** —— すべてネイティブの AppKit / Win32 / GTK / UIKit / Android ビューと WebAssembly でレンダリング。webview なし、スクリーンショットなし。

[ライブデモ](https://nsh-solid-glass.jixoai.com/) · [ダウンロード](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [統合契約](INTEGRATION.md) · [テーマ JSON](theme/solid-glass.json) · [ライセンス](LICENSE)

**言語**  
[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · 日本語 · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Русский](README.ru.md) · [Español](README.es.md) · [العربية](README.ar.md) · [Português (Brasil)](README.pt-BR.md) · [Italiano](README.it.md)

**ランタイム** NSH 0.10.1 (`b799cb0`) · **リリース** sg-v1.8.1 · **ライセンス** MIT

</div>

## スクリーンショット

| Components Preview — ライト | Components Preview — ダーク |
| --- | --- |
| ![Components Preview、ライトテーマ](docs/screenshots/preview-light.png) | ![Components Preview、ダークテーマ](docs/screenshots/preview-dark.png) |
| **NativeShell — ライト** | **UnifiedShell — ダーク** |
| ![NativeShell レイアウト、ライトテーマ](docs/screenshots/native-shell-light.png) | ![UnifiedShell レイアウト、ダークテーマ](docs/screenshots/unified-shell-dark.png) |
| **AI Elements — ライト** | **Forms — ライト** |
| ![AI Elements、ライトテーマ](docs/screenshots/ai-light.png) | ![Forms、ライトテーマ](docs/screenshots/forms-light.png) |
| **Effects — ダーク** | **Progressive Blur — ダーク** |
| ![Effects、ダークテーマ](docs/screenshots/effects-dark.png) | ![Progressive Blur、ダークテーマ](docs/screenshots/progressive-blur-dark.png) |

画像はすべて本リポジトリのライブビルドによるものです。どのページにも静的なモックはありません。

## 概要

| | |
| --- | --- |
| **公開レイヤー** | `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`；単一のバレルは `src/sg/index.ts` |
| **コンポーネントキット** | 30 モジュールの 244 公開コンポーネント；すべてのエクスポートをライブ Preview カタログ、`INTEGRATION.md`、テストでカバー |
| **ライブデモ** | 22 ページ；ホームは **Components Preview** で 113 カタログエントリー、バリアント/ステートピッカー、ライト/ダーク、en/zh-CN |
| **シェル** | `AppShell`（Glass Shell / Floating Canvas）、`NativeShell`、`UnifiedShell` |
| **プラットフォーム** | macOS、Windows、Linux/GTK、iOS、Android、web；GPUI と TUI はドキュメント化された埋め込みターゲット |
| **検証** | 44 テストファイルに 315 テスト；`nsh check`、`nsh build`、CI、そして定量化されたリポジトリゲート |
| **ランタイムとリリース** | nsh 0.10.1 (`b799cb0`)、リリース `sg-v1.8.1` |

## なぜ存在するか

Solid Glass は shadcn/ui テーマであり、その見た目は 4 つのルールに由来する：

1. **フィニッシュはエッジに** —— リム、内側のヘアライン、外縁、コンタクト、シェード；面全体にグラデーションを敷くことはない。
2. **軽やかではなく重厚** —— ニュートラルグレー；ブラーは背後のものをやわらげるだけで、色味を強調しない。
3. **深さは厚み** —— panel < card < popover；厚い表面ほど不透明。
4. **ひとつのステート** —— ホバー、選択、ホールドオープンは同じ小さな透明ガラスの板をまとう。

NSH は CSS ライクなスタイルモデルでネイティブビューをレンダリングする。要となる要素はすべて揃っている：`oklch()`、alpha、`color-mix()` を含む token JSON 解析；inset リム付きの多層 `boxShadow`；マスク付きプログレッシブブラーを伴う `backdropFilter`；`maskImage`、グラデーション、フィルター、トランスフォーム、トランジション；そして超楕円角丸のための `borderCurve: "continuous"`。

再構築が必要だったのは**ヘッドレスコンポーネントレイヤー**だ：`nsh/base` が振る舞いを担いパーツを公開し、色・角丸・表面・ステートのスタイルはすべてアプリ側が持つ。本リポジトリがそのレイヤーであり、他の NSH アプリがベンダーできるバージョン付きの公開サーフェスとしてリリースされている。

正直な 2 つの境界：

- **プラットフォームフォールバック。** Linux/GTK と GPUI は背景ブラーを描画せず、GPUI は `maskImage` も破棄する；プログレッシブブラースタックはそこに明示的な不透明ティントを用意する（`mode: "fallback"`）。Android 12+ はシステムマテリアルを使い、ブラー半径を近似する。
- **Electron シェル API**（トレイ、自動更新、IPC）は別トラックであり、このスタイルデモの一部ではない。

## 中身

- **マテリアルシステム** —— `theme/solid-glass.json` は上流 `deeplethe/solid-glass` から `theme/solid-glass.lock.json` のコミットで転記；`src/sg/materials.ts` がすべてのサーフェスレシピ（`panel`、`popover`、`control`、`field`、`primary`、`ink`、`well`、`knob`、`selected`、`hovered`、`pressed`、`badge`、`toneInk`…）と `corners(radius)` を公開。
- **モーションシステム** —— `src/sg/motion.ts` に共有の `MOTION` タイミング/カーブ、`motion()`、`concentric(outer, inset)`、`popupMotion()`、`blurReveal()`。ページ切替は nsh 0.10 の共有要素トランジションと 14 pt / 14 px / 280 ms のガラス BlurIn/BlurOut を使用。
- **完全な Solid Glass キット** —— アクション、表示、フォーム、ナビゲーション、オーバーレイ、データコレクション、ツールバー、メニュー、レイアウトパーツ：
  - **アクションと表示：** `Button`、`IconButton`、`Link`、`Toggle`、`ToggleGroup`、`Badge`、`Card`、`Avatar`/`AvatarGroup`、`Skeleton`、`Spinner`、`Alert`、`Empty`、`Table`、`Kbd`、`Separator`。
  - **フォーム：** `Input`、`Textarea`、`Label`、`FormField`、`Select`、`Combobox`、`Calendar`、`DatePicker`、`TimeField`、`ColorPicker`/`ColorArea`/`ColorSlider`/`ColorField`/`ColorSwatch`/`ColorEyeDropper`、`EmojiPicker`、さらに正規化された `Switch`/`Checkbox`/`Radio`/`RadioGroup`/`NumberInput`/`OtpInput`/`Slider`/`Progress`。
  - **ナビゲーションとオーバーレイ：** `Tabs`、`Segmented`、`PanelTabs`、`Accordion`、`Collapsible`、`Breadcrumb`、`Pagination`、`ScrollArea`、`ResizablePanelGroup`、`Carousel` ファミリー、`Toolbar` ファミリー、`MenuBar`/`MenuButton`/`Submenu`、`AspectRatio`、`Drawer`、`Popover`、`Dialog`/`ConfirmDialog`、`DropdownMenu`、`ContextMenu`、`Sheet`、`HoverCard`、`Tooltip`、`Command`、`Toast`。
  - **データコレクション：** `DataTable`、`Tree`、`Scrollbar`、`TileGrid` —— ランタイムが対応する箇所では仮想化され、token でテーマ化、キーボードと選択はそのまま。
  - **AI Elements：** `Bubble`、`Message`、`MessageScroller`、`Attachment`、`InputGroup`、`CodeBlock`、`Trace`、`Marker`、`Reasoning`、`Tool`、`ChainOfThought`、`Plan`、`Task`、`Queue`、`Sources`、`InlineCitation`、`Context`、`Confirmation`、`ModelSelector`、`Checkpoint`、`Suggestion`、`StackTrace`、`Subagent`、`Terminal`、`TestResults`、`FileTree`、`PromptInput`、`Chat`、さらに `solid-ai.tsx` の上流 Solid Glass エージェントサーフェス（`Composer`、`StepGroup`、`DiffView`、`AskCard`、`ContextRing`、`StatusGlyph`、`TurnStatus`、`TaskNotice`、`Tag`、`AgentPanel`、`Questionnaire`）。
  - **Effects：** `Aurora`、`Particles`、`BorderBeam`、`CountUp`、`BlurText`、`SpotlightCard` —— ネイティブ Canvas/Shader/モーション実装。
  - **モーションパーツ：** `NumberFlow`、`BlurReveal`、`FluidHighlight`、`MorphSwitch`。
  - **Liquid Glass コントロール：** `LiquidButton`、`LiquidMenu` は nsh が公開する箇所（iOS 26+/macOS 27+/Android API 33+）ではネイティブ `glassEffect` を使用し、それ以外では Solid Glass コントロールにフォールバックする。
- **3 つのウィンドウシェル**、ひとつのナビゲーション契約 —— 下記を参照。
- **バイリンガルデモ UI** —— 表示されるすべての文字列は `nsh/i18n` を通じて `locales/*.en.yml` と `*.zh-CN.yml` に存在；`LanguageSwitcher` は両シェルの一部。（`?lang=zh-CN` / `NSH_SG_LOCALE=zh-CN` で起動ロケールを選択。）
- **アイコン** —— Lucide のみ。固定の `lucide-static@1.61.0` から `src/sg/lucide.ts` へ生成；アプリアイコンは `GlassMark` がインライン SVG data URI から描き、アプリルート外の submodule でもクリーンにビルドできる。

## 公開レイヤー / 統合

公開レイヤーは `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`；`src/sg/index.ts` が唯一のエントリー。`src/pages/**`、`src/shell/**`、`src/preview/**`、`App.tsx` はデモギャラリー専用。

タグで git submodule として固定し、薄いローカルバレルをひとつインポートする：

```sh
git submodule add https://github.com/jixoai/nsh-solid-glass.git vendor/nsh-solid-glass
git -C vendor/nsh-solid-glass checkout sg-v1.8.1
git add .gitmodules vendor/nsh-solid-glass
git commit -m "vendor nsh-solid-glass at sg-v1.8.1"
```

完全な契約 —— レイアウト選択、テーマ/ブランドのオーバーライド、コンポーネント一覧、プラットフォーム/TUI の注意点、ピン、移行スライス —— は [INTEGRATION.md](INTEGRATION.md)。

### 3 つのレイアウト、1 つのナビゲーション契約

- **`AppShell`** —— Glass Shell / Floating Canvas。全幅の `TitleBar`、アイコンまたはドロワーに折りたためるレール、プログレッシブランプ付きのステータスドック、オプトインのフローティングキャンバスカード（`floatingCanvas`、`floatingPanels`、`contentMode="fullBleed"`、`topBar`）。
- **`NativeShell`** —— Native Vibrancy。サイドバーバンドに信号機ボタンを備えた統一 vibrancy クローム、カウント付き 192 pt のグループ化サイドバー、折りたたみサイドバー、フルピルのツールバーアクション、Windows の水平ナビストリップ、More シート付きのスマホ下部バー。
- **`UnifiedShell`** —— Unified Toolbar。トップバーなし；全高サイドバー（展開または完全アンマウント —— コンパクトレールには決してならない）とメインコンテンツが並び、ネイティブウィンドウコントロールがウィンドウのエッジを持つ側のペインに浮かぶ。

左サイドバーの 2 レイアウトでは、サイドバー/レールは macOS/Windows/iOS ではプラットフォーム自身のマテリアルであり、web/Linux/Android/ターミナルでは token ティントとブラーがフォールバックとなる。ナビの `Scroll` はオーバーレイされたブランド/検索ヘッダーの下、サイドバーの上端から始まり、対応するスクロールパディングと、ヘッダー領域を覆うトップのプログレッシブ `sidebarBlur` ランプを持つ（Apple のスクロールエッジの作法に倣う）。`sidebarBlur="auto"` はナビがオーバーフローしている間だけ 3 層のマスク付きランプをマウントする；`"always"` / `"off"` は明示的なモード。

### 連続角丸とモーション

- **すべての場所で連続角丸。** 半径を持つすべてのビューが自身のスタイルに `borderCurve: "continuous"` を持つ（`src/sg/materials.ts` の `...corners(r)`）か、すべての `rounded` クラスに `corner-squircle` を付ける。ネストした半径は `concentric(outer, inset)` で同心となる。`scripts/check-corners.mjs` が追跡対象の `src/**` 全体でこれを強制する。
- **ひとつのモーション語彙。** 継続時間とカーブは `MOTION` から；生のトランジションリテラルは `motion.ts` と `page-transition.tsx` に限定；ポップアップはネイティブの開始/終了スタイルを対にし、ページ切替は `PageStack` の共有境界と対の BlurIn/BlurOut を通る。`scripts/check-motion.mjs` が強制する。

## プラットフォームサポート

対象は**すべての NSH プラットフォーム**：macOS、Windows、Linux/GTK、iOS、Android、web。GPUI と TUI はドキュメント化された埋め込みターゲットであり、アプリパッケージではない。マテリアルはどこでも同じで、各バックエンドは描けるものを描き、そう明示する。プラットフォームごとの詳細は [`research/platform-matrix-0.10.md`](research/platform-matrix-0.10.md)。

| ターゲット | 背景ブラー / マテリアル | 角丸 | ウィンドウクロームとセーフエリア | ステータス |
| --- | --- | --- | --- | --- |
| **macOS 14+** | 正確な半径のマスク付き `backdropFilter`；`macos={{ backdrop }}` システムマテリアル；`glassEffect` による Liquid Glass | ネイティブ連続 | 非表示タイトルバー + ネイティブ `TitleBar`；`titleBar()` による信号機用スペース | **このホストで実測** |
| **Web (WASM)** | CSS `backdrop-filter` + `mask-image`；ソース CSS に最も近い | Chromium が `corner-shape` をサポートする箇所で連続 | ウィンドウクロームなし；アプリバー + コンテナ幅；`titleBar()` は 0 を返す | **このホストで実測** |
| **Windows 10 1809+ / 11** | backdrop を含む CSS フィルター；`windows={{ backdrop }}` は透明ウィンドウが必要（`nsh.json` で設定済み）；同じ半径の円形角丸 | 円形 | 非表示タイトルバー + ネイティブ `TitleBar`；キャプションボタンは右；セーフエリア 0 | ドキュメントのみ |
| **Linux GTK 4.14+** | **背景ブラーなし**；`maskImage` と連続角丸は描画；レスポンシブな不透明フォールバックランプ | ネイティブ連続 | 非表示タイトルバー；GTK の装飾レイアウトがボタンを配置 | ドキュメントのみ |
| **iOS 15+** | 正確な半径のマスク付きブラー；`ios={{ backdropMaterial }}` システムマテリアル；iOS 26+ で Liquid Glass | ネイティブ連続 | ウィンドウクロームなし；アプリバー + `safeAreaInsets().top`；ノッチ/ホームインセット | ドキュメントのみ |
| **Android 12+** | API 31 以降のシステムマテリアル、ブラー半径は近似；連続角丸 | ネイティブ連続 | アプリバー + システムバーとカットアウトのインセット | ドキュメントのみ |
| **GPUI 埋め込み** | **なし**；`maskImage` と連続角丸は破棄 | 円形 | ホストがウィンドウ、クローム、メニューを所有 | 埋め込みターゲット |
| **TUI** | なし；セルのみ | 描画なし | ウィンドウクロームなし；不透明フォールバックティント | 埋め込みターゲット |

このホストで実測とは、スクリーンショットとコマンドをここで実行したという意味：**macOS と web**。Windows、Linux、iOS、Android はインストール済みの 0.10.1 の型とドキュメントに従っており、検証済みとは主張しない。

## ローカルで実行

NSH CLI（`nsh` 0.10.1 以降）と、ネイティブ macOS ビルド用の Xcode が必要。

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
nsh package --target web -o .nsh/out              # static site: .nsh/out/NSH Solid Glass/
nsh package --target macos --sign - -o .nsh/out   # ad-hoc signed: .nsh/out/NSH Solid Glass.app
```

web パッケージは自己完結した静的サイト（`index.html`、内容ハッシュ付きファイル、`assets/`）。macOS パッケージは ad-hoc 署名で公証なし。Gatekeeper が初回起動を拒否した場合は、右クリック → **開く**、または：

```sh
xattr -dr com.apple.quarantine "NSH Solid Glass.app"
```

Windows と Linux のパッケージは各ホストでビルドする必要がある（`nsh package --target windows` / `--target linux`）。この macOS ホストではクロスビルドできない。

**デモ専用の起動スイッチ**（公開 API ではない）：
`NSH_SG_PAGE`、`NSH_SG_APPEARANCE`、`NSH_SG_SHELL=native|unified`、`NSH_SG_RAIL=compact`、`NSH_SG_MOBILE=1`、`NSH_SG_LOCALE=en|zh-CN`；
web の相当パラメーター：`?page=`、`?appearance=`、`?shell=native|unified`、`?rail=compact`、`?mobile=1`、`?lang=en|zh-CN`；Preview のディープリンク：`?entry=Button&variant=primary&state=default&theme=dark`。

## 検証と品質ゲート

以下はすべて push/PR ごとにローカルと GitHub Actions で実行される：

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

ゲートが強制する内容（要約）：

- **中立性** —— 追跡パスとテキストに旧製品やプライベートキットの識別子が含まれない。
- **角丸** —— すべての半径で連続カーブ；ネスト半径は同心；`corners(...)` 内の生の算術なし。
- **アイコン** —— macOS 824/1024 インセット付き 1024 RGBA アプリアイコン；インラインのブランド SVG は `assets/icon.svg` とバイト一致；`src/sg/**` にファイルアセットのインポートなし；Lucide テーブルは固定の 1.61.0 と一致。
- **モーション** —— `motion.ts`/`page-transition.tsx` の外に生のトランジションの duration/property/timing リテラルなし；両レイアウトに `PageStack` 配線。
- **i18n** —— en/zh-CN のキーとプレースホルダーの一致；pages/preview/shell に素の表示 JSX コピーなし。
- **キットカバレッジ** —— すべての公開エクスポートが Preview カタログ、`INTEGRATION.md`、少なくとも 1 つのテストに出現。
- **AI パリティ** —— 上流 Solid Glass AI の半径、パディング、間隔、文字サイズ、エクスポートは 110 プローブに固定。
- **コントラスト** —— セマンティックトーン、ブランド、実行中インクがライト/ダークの background、card、panel 上で WCAG AA（テキスト 4.5:1、マーク 3:1）を満たす。
- **バージョン** —— `src/sg/version.ts`、`nsh.json`、両シェルが一致（`sg-v1.8.1`）。
- **キット契約** —— プログレスクリッピング/トランスフォーム、リアクティブな Toast 配置、Dialog の中央寄せ、Sheet のネイティブモーション、メニュー行、Select キャレット、BorderBeam のコニックグラデーション、BlurText/SpotlightCard の rAF ループ、対称な FluidHighlight パディング、テーマ化された DataTable ヘッダー。
- **コンシューマー lint** —— `lint-solid-glass.mjs --root <app>` がコンシューマー UI ファイルでの生の `nsh/base` `Select`/`Combobox` インポートをフラグし、Solid Glass レイヤーを推奨する。
- **上流ピン** —— `theme/solid-glass.json` が固定した上流 CSS ハッシュと token 数に一致。

## リポジトリマップ

| パス | 内容 |
| --- | --- |
| `theme/solid-glass.json`、`theme/solid-glass.lock.json` | 上流 Solid Glass token + ハッシュピンと調停メモ |
| `src/sg/**` | **公開レイヤー**：マテリアル、モーション、キット、AI 要素、エフェクト、アイコン、レイアウト、プログレッシブブラー、ページトランジション、バージョン |
| `src/sg/index.ts` | 唯一の公開バレル |
| `src/preview/**` | Components Preview マニフェスト（113 エントリー）、レンダラー、スペック、パネル |
| `src/pages/**`、`src/shell/**`、`App.tsx` | デモギャラリーとウィンドウラッパー（公開版には含まれない） |
| `locales/**` | `nsh/i18n` によるバイリンガルデモコピー（`en`、`zh-CN`） |
| `scripts/**` | 定量ゲート、アイコン/Lucide 生成器、キャプチャと Pages 公開スクリプト |
| `research/**` | プラットフォームマトリクス、AI パリティマトリクス、ReactBits/Liquid Glass 研究、アーカイブ済みプローブ |
| `openspec/**` | 変更提案、スペック、タスクアーカイブ |
| `docs/screenshots/**` | 現在の README スクリーンショット、ライブビルドから取得 |
| `INTEGRATION.md` | コンシューマー契約：レイアウト、テーマ、ブランドオーバーライド、一覧、ピン、移行メモ |
| `AGENTS.md` | リポジトリの制約とビルドゲート |

## 公開（メンテナー向け）

GitHub Pages は `nsh-solid-glass.jixoai.com` で `gh-pages` ブランチを配信する。`scripts/publish-pages.sh` は web パッケージを再ビルドし、チェックアウト中のブランチに触れずに一時 worktree でそのブランチを更新する：

```sh
scripts/publish-pages.sh --dry-run   # build, stage, verify; no commit or push
scripts/publish-pages.sh --no-push   # build and commit locally
scripts/publish-pages.sh             # build, commit and push origin gh-pages
```

GitHub Releases には `nsh-solid-glass-web.zip`（ルートに静的サイト）、`nsh-solid-glass-macos-arm64.zip`（ad-hoc 署名アプリ）、`SHA256SUMS.txt` が含まれ、タグ付きコミットからビルドされる。

## ランタイムと上流ピン

- **NSH ランタイム：** **0.10.1 (`b799cb0`)** に固定。公開リリース。`nsh check`、`nsh test`、`nsh build` はこれに対して実行される；`scripts/check-nsh-release.mjs` は新しいリリースを報告するため、ピンを移す前に再テストできる。0.10.1 の `nsh/base` 型ファイルは 85 のコンポーネントエクスポートを宣言する（80 の const JSX コンポーネント、4 の関数 JSX コンポーネント、`AlertDialog` モジュール）。
- **Solid Glass テーマ：** [`deeplethe/solid-glass`](https://github.com/deeplethe/solid-glass) から `theme/solid-glass.lock.json` のコミットで転記（blob SHA、SHA-256、バイト/行数、ライセンス、省略点を記録）。`src/sg/materials.ts` は hex 値をハードコードせず、色はすべて `token()` から流れる。
- **テーマピンの更新：** `node scripts/check-upstream-pin.mjs --check` → token のドリフトを確認 → `--update <commit-or-branch>` → `theme/solid-glass.json` を手動で調停（`var()` を解決し、lock の丸め/省略メモに従う）→ フルビルドゲートを実行 → lock とテーマを一緒にコミット。

## 帰属

- **リポジトリライセンス：** MIT、Copyright (c) 2026 jixoai —— [LICENSE](LICENSE) と [NOTICE](NOTICE) を参照。
- **Solid Glass テーマ：** [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass)（MIT）。token を転記したもので、CSS は同梱もインポートもされない。
- **Solid Glass agent/AI コンポーネント：** 固定コミットの上流 Solid Glass 自身の MIT agent コンポーネントをトレースし、`src/sg/kit/ai.tsx` と `solid-ai.tsx` でオリジナルの nsh TSX として再構築。上流ソースのコピーなし。パリティマトリクス：[`research/solid-glass-ai-parity.md`](research/solid-glass-ai-parity.md)。
- **AI Elements：** パターンと命名は [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements) から着想；各コンポーネントは独立した Solid Glass/nsh TSX 実装。
- **Effects：** [ReactBits](https://www.reactbits.dev/)（MIT + Commons Clause v1.0）から着想；Canvas、Shader、モーションでネイティブに再実装 —— ソースコピーなし、React/Motion/GSAP/Three 依存なし。マトリクス：[`research/reactbits.md`](research/reactbits.md)。
- **Liquid Glass コントロール：** デザイン語彙は Liquid Glass UI（MIT）と Glass-HQ（MIT）から研究；ネイティブ `glassEffect` API 上の独立した nsh TSX。メモ：[`research/liquid-glass.md`](research/liquid-glass.md)。
- **SmoothUI：** モーションタイミングのアイデア（ease-out quint、200–300 ms レンジ、blur focus）を `src/sg/motion.ts` で参照。
- **NSH：** [longbridge/nsh](https://github.com/longbridge/nsh)、Apache-2.0。Lucide アイコンテーブルは本リポジトリ独自のスクリプトで固定の `lucide-static`（ISC）から生成。
