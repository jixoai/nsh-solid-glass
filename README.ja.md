<div align="center">

# nsh-solid-glass

**Solid Glass — shadcn/ui テーマ — をネイティブ NSH コンポーネントライブラリとして再構築。**

1 つのテーマ、**281 コンポーネント · 3 つのウィンドウシェル · 22 のライブページ**、ネイティブの AppKit / Win32 / GTK / UIKit / Android ビューと WebAssembly でレンダリング。webview なし、静的なモックなし。

[ライブデモ](https://nsh-solid-glass.jixoai.com/) · [ダウンロード](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [統合契約](INTEGRATION.md) · [テーマ JSON](theme/solid-glass.json)

**言語**  
[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · 日本語 · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Русский](README.ru.md) · [Español](README.es.md) · [العربية](README.ar.md) · [Português (Brasil)](README.pt-BR.md) · [Italiano](README.it.md)

NSH 0.11.1 (`9b9260c`) · リリース `sg-v2.13.2` · MIT

</div>

## デザイン言語

| Components Preview — ライト | Controls — ライト |
| --- | --- |
| ![Components Preview、ライトテーマ](docs/screenshots/preview-light.webp) | ![Controls、ライトテーマ](docs/screenshots/controls-light.webp) |
| **Forms — ライト** | **Navigation — ライト** |
| ![Forms、ライトテーマ](docs/screenshots/forms-light.webp) | ![Navigation、ライトテーマ](docs/screenshots/navigation-light.webp) |
| **Progressive Blur — ライト** | **NativeShell — ライト** |
| ![Progressive Blur、ライトテーマ](docs/screenshots/progressive-blur-light.webp) | ![NativeShell、ライトテーマ](docs/screenshots/native-shell-light.webp) |
| **Overlays — ダーク** | **Components Preview — ダーク** |
| ![Overlays、ダークテーマ](docs/screenshots/overlays-dark.webp) | ![Components Preview、ダークテーマ](docs/screenshots/preview-dark.webp) |
| **Collections — ダーク** | **UnifiedShell — ダーク** |
| ![Collections、ダークテーマ](docs/screenshots/collections-dark.webp) | ![UnifiedShell、ダークテーマ](docs/screenshots/unified-shell-dark.webp) |
| **AI Elements — ダーク** | **Effects — ダーク** |
| ![AI Elements、ダークテーマ](docs/screenshots/ai-dark.webp) | ![Effects、ダークテーマ](docs/screenshots/effects-dark.webp) |

画像はすべて本リポジトリのライブビルドによるものです。 **古いスクリーンショットに関する注記:** 12 枚のスクリーンショットは統一シェルヘッダー（トップバーにブランド）より前のものです。次のリリース時に撮り直す必要があり、今回のヘッダー変更には含まれません。

## ハイライト

- **ネイティブマテリアル、ひとつのテーマ。** 色はすべて `token()` を通じて `theme/solid-glass.json` から取得。サーフェスは Solid Glass のエッジレシピ（リム + 内側のヘアライン + 外縁 + コンタクト + シェード）に従い、面全体にグラデーションを敷くことはない。厚みで panel < card < popover。
- **完全なコンポーネントキット。** 39 モジュールに 281 の公開コンポーネント：アクション、表示、フォーム（日付/時刻、カラーピッカー、絵文字、OTP、数値）、ナビゲーション、オーバーレイ、データコレクション、ツールバー/メニュー、AI Elements、Effects、HUD プリミティブ、モーションパーツ、Liquid Glass コントロール。
- **3 つのウィンドウシェル。** `AppShell`（Glass Shell / Floating Canvas）、`NativeShell`（ネイティブ vibrancy、グループ化サイドバー、モバイル用ボトムバー）、`UnifiedShell`（統一ツールバー、フローティングのネイティブウィンドウコントロール）。
- **連続角丸と共通モーション。** すべての角丸に `borderCurve: "continuous"`（超楕円）を備える。ネストした角丸は同心を保つ。タイミングとカーブはすべて `MOTION` から。ページ切替は共有バウンズと対になるガラスブラーを使用。
- **プログレッシブブラー。** ヘッダー、ドック、サイドバー端のための多層マスク付き背景ブラー。スクロールに応じた自動ランプと、背景ブラーが存在しない環境での不透明フォールバックを備える。
- **プラットフォームに誠実。** macOS、Windows、Linux/GTK、iOS、Android、web。GPUI と TUI はドキュメント化された埋め込みターゲット。macOS、Windows、web は実機で実測、その他のプラットフォームはドキュメントのみ。 Windows 11 では、デモは不透明で枠付きの Mica ウィンドウ（`<Window transparent={false} backdrop="window">` と `capabilities.windows: true`）を開き、nsh がネイティブのキャプションボタンを描画し、3 つのシェルすべてが `windowBackdrop="window"` でウィンドウ材質を着色して、ビューごとのブラーを張りません。
- **バイリンガルデモ UI。** 表示されるすべての文字列は `locales/*.en.yml` と `*.zh-CN.yml` に存在し、`nsh/i18n` で実行時に切り替え。
- **定量化されたゲート。** 81 ファイルに 1070 テスト、加えてリポジトリゲート（角丸、モーション、i18n、キットカバレッジ、コントラスト、AI パリティ、バージョン、コンシューマー lint、上流 pin）が CI で実行。

## 概要

| | |
| --- | --- |
| **コンポーネント** | 39 モジュールに 281 の公開コンポーネント · 140 のインタラクティブな Preview エントリー |
| **ページ** | 22 のライブページ — ホームは Components Preview |
| **シェル** | `AppShell` · `NativeShell` · `UnifiedShell` |
| **テスト** | 81 ファイルに 1070 テスト；CI で `nsh check` · `nsh test` · `nsh build` |
| **ランタイムとリリース** | nsh 0.11.1 (`9b9260c`) · `sg-v2.13.2` |

## 実行

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
```

NSH CLI（`nsh` 0.11.1+）が必要。キットを利用するには、このリポジトリを `sg-v2.13.2` の git submodule として固定し、`src/sg/index.ts` をインポートする。完全な契約——レイアウト、テーマとブランドの上書き、コンポーネント一覧、プラットフォームマトリクス、ゲート、移行ノート——は [INTEGRATION.md](INTEGRATION.md) にある。

- **エージェント向けドキュメント。** [コンシューマー skill](skills/nsh-solid-glass/SKILL.md) · [llms.txt](llms.txt) · ドキュメントサイト [llms.txt](https://nsh-solid-glass.jixoai.com/llms.txt)

## リンク

- [INTEGRATION.md](INTEGRATION.md) — コンシューマー契約
- [プラットフォームマトリクス](research/platform-matrix-0.10.md)
- [アプリアイコン標準：Vitro（macOS の超楕円角丸 Liquid Glass）](docs/ICONS.md)
- [AI パリティ](research/solid-glass-ai-parity.md) · [Effects](research/reactbits.md) · [Liquid Glass](research/liquid-glass.md)
- [リリース](https://github.com/jixoai/nsh-solid-glass/releases) · [ライブデモ](https://nsh-solid-glass.jixoai.com/)

## 帰属

MIT © 2026 jixoai — [LICENSE](LICENSE) と [NOTICE](NOTICE) を参照。テーマは [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass)（MIT）から転記；AI コンポーネントは固定コミットの上流 Solid Glass からトレース；Effects は [ReactBits](https://www.reactbits.dev/) にインスパイア；AI パターンは [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements) にインスパイア；ランタイムは [longbridge/nsh](https://github.com/longbridge/nsh)（Apache-2.0）。
