<div align="center">

# nsh-solid-glass

**Solid Glass(shadcn/ui 테마)를 네이티브 NSH 컴포넌트 라이브러리로 재구축했습니다.**

하나의 테마, **281개 컴포넌트 · 3개 창 셸 · 22개 라이브 페이지** — 네이티브 AppKit / Win32 / GTK / UIKit / Android 뷰와 WebAssembly로 렌더링합니다. webview 없음, 정적 목업 없음.

[라이브 데모](https://nsh-solid-glass.jixoai.com/) · [다운로드](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [통합](INTEGRATION.md) · [테마 JSON](theme/solid-glass.json)

**언어**  
[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · 한국어 · [Français](README.fr.md) · [Deutsch](README.de.md) · [Русский](README.ru.md) · [Español](README.es.md) · [العربية](README.ar.md) · [Português (Brasil)](README.pt-BR.md) · [Italiano](README.it.md)

NSH 0.11.1 (`9b9260c`) · 릴리스 `sg-v2.13.2` · MIT

</div>

## 디자인 언어

| Components Preview — 라이트 | Controls — 라이트 |
| --- | --- |
| ![Components Preview, 라이트 테마](docs/screenshots/preview-light.webp) | ![Controls, 라이트 테마](docs/screenshots/controls-light.webp) |
| **Forms — 라이트** | **Navigation — 라이트** |
| ![Forms, 라이트 테마](docs/screenshots/forms-light.webp) | ![Navigation, 라이트 테마](docs/screenshots/navigation-light.webp) |
| **Progressive Blur — 라이트** | **NativeShell — 라이트** |
| ![Progressive Blur, 라이트 테마](docs/screenshots/progressive-blur-light.webp) | ![NativeShell, 라이트 테마](docs/screenshots/native-shell-light.webp) |
| **Overlays — 다크** | **Components Preview — 다크** |
| ![Overlays, 다크 테마](docs/screenshots/overlays-dark.webp) | ![Components Preview, 다크 테마](docs/screenshots/preview-dark.webp) |
| **Collections — 다크** | **UnifiedShell — 다크** |
| ![Collections, 다크 테마](docs/screenshots/collections-dark.webp) | ![UnifiedShell, 다크 테마](docs/screenshots/unified-shell-dark.webp) |
| **AI Elements — 다크** | **Effects — 다크** |
| ![AI Elements, 다크 테마](docs/screenshots/ai-dark.webp) | ![Effects, 다크 테마](docs/screenshots/effects-dark.webp) |

모든 이미지는 이 저장소의 라이브 빌드입니다. **오래된 스크린샷 주의:** 12개 스크린샷은 통합 셸 헤더(상단 바의 브랜드) 이전 것입니다. 다음 릴리스에서 다시 캡처해야 하며 이번 헤더 변경에는 포함되지 않습니다.

## 하이라이트

- **네이티브 머티리얼, 하나의 테마.** 색상은 `theme/solid-glass.json`에서 `token()`을 통해 가져오며; 표면은 Solid Glass 엣지 레시피(림 + 내부 헤어라인 + 외곽 에지 + 접촉면 + 셰이드)를 따르고, 면을 가로지르는 그라디언트는 결코 없습니다. 두께는 Panel < Card < Popover 순입니다.
- **완벽한 컴포넌트 키트.** 39개 모듈의 281개 공개 컴포넌트: 액션, 디스플레이, 폼(날짜/시간, 컬러 피커, 이모지, OTP, 숫자), 내비게이션, 오버레이, 데이터 컬렉션, 툴바/메뉴, AI Elements, 효과, HUD 프리미티브, 모션 조각, Liquid Glass 컨트롤.
- **세 가지 창 셸.** `AppShell` (Glass Shell / Floating Canvas), `NativeShell` (네이티브 바이브런시, 그룹화된 사이드바, 폰 하단 바), `UnifiedShell` (통합 툴바, 플로팅 네이티브 창 컨트롤).
- **연속 곡률 모서리와 공유 모션.** 모든 반경은 `borderCurve: "continuous"`(초타원)를 가지며; 중첩 반경은 동심을 유지합니다. 모든 타이밍과 곡선은 `MOTION`에서 오며, 페이지 전환은 짝지어진 글래스 블러와 공유 경계를 사용합니다.
- **프로그레시브 블러.** 헤더, 독, 사이드바 가장자리를 위한 다층 마스크 백드롭 블러로, 스크롤 인식 자동 램프와 백드롭 블러가 없는 곳의 불투명 폴백을 제공합니다.
- **플랫폼에 정직합니다.** macOS, Windows, Linux/GTK, iOS, Android, web; GPUI와 TUI는 문서화된 임베드 대상입니다. macOS, Windows, web은 실제 호스트에서 측정되었고, 다른 플랫폼은 문서화만 되어 있습니다. Windows 11에서는 데모가 불투명 테두리 있는 Mica 창(`<Window transparent={false} backdrop="window">`과 `capabilities.windows: true`)을 열어 nsh가 네이티브 캡션 버튼을 그리고, 세 셸 모두 `windowBackdrop="window"`로 창 재질을 칠하며 뷰별 블러를 걸지 않습니다.
- **이중 언어 데모 UI.** 모든 표시 문자열은 `locales/*.en.yml`과 `*.zh-CN.yml`에 있으며, `nsh/i18n`을 통해 런타임에 전환됩니다.
- **정량화된 게이트.** 81개 파일의 1070개 테스트와 저장소 게이트(모서리, 모션, i18n, 키트 커버리지, 대비, AI 패리티, 버전, 소비자 린트, 업스트림 핀)가 CI에서 실행됩니다.

## 한눈에 보기

| | |
| --- | --- |
| **컴포넌트** | 39개 모듈의 281개 공개 컴포넌트 · 140개 인터랙티브 Preview 항목 |
| **페이지** | 22개 라이브 페이지 — Components Preview가 홈 |
| **셸** | `AppShell` · `NativeShell` · `UnifiedShell` |
| **테스트** | 81개 파일의 1070개; CI에서 `nsh check` · `nsh test` · `nsh build` |
| **런타임 및 릴리스** | nsh 0.11.1 (`9b9260c`) · `sg-v2.13.2` |

## 실행하기

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
```

NSH CLI (`nsh` 0.11.1+)가 필요합니다. 키트를 사용하려면 이 저장소를 `sg-v2.13.2`에서 git 서브모듈로 고정하고 `src/sg/index.ts`를 임포트하세요. 전체 계약 — 레이아웃, 테마 및 브랜드 오버라이드, 컴포넌트 인벤토리, 플랫폼 매트릭스, 게이트 및 마이그레이션 노트 — 은 [INTEGRATION.md](INTEGRATION.md)에 있습니다.

- **에이전트 문서.** [소비자 skill](skills/nsh-solid-glass/SKILL.md) · [llms.txt](llms.txt) · 문서 사이트 [llms.txt](https://nsh-solid-glass.jixoai.com/llms.txt)

## 링크

- [INTEGRATION.md](INTEGRATION.md) — 소비자 계약
- [플랫폼 매트릭스](research/platform-matrix-0.10.md)
- [앱 아이콘 표준: Vitro (macOS 스쿼클 Liquid Glass)](docs/ICONS.md)
- [AI 패리티](research/solid-glass-ai-parity.md) · [효과](research/reactbits.md) · [Liquid Glass](research/liquid-glass.md)
- [릴리스](https://github.com/jixoai/nsh-solid-glass/releases) · [라이브 데모](https://nsh-solid-glass.jixoai.com/)

## 크레딧

MIT © 2026 jixoai — [LICENSE](LICENSE)와 [NOTICE](NOTICE)를 참고하세요. 테마는 [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass) (MIT)에서 필사되었고; AI 컴포넌트는 고정된 커밋의 업스트림 Solid Glass에서 추적되었으며; 효과는 [ReactBits](https://www.reactbits.dev/)에서 영감을 받았습니다; AI 패턴은 [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements)에서 영감을 받았습니다; 런타임은 [longbridge/nsh](https://github.com/longbridge/nsh) (Apache-2.0)입니다.
