<div align="center">

# nsh-solid-glass

**Solid Glass — shadcn/ui 테마 — 를 네이티브 NSH 컴포넌트 라이브러리로 재구축했습니다.**

한 가지 질문에 대한 실제 동작하는 종단 간 답: CSS 글래스 테마는 브라우저 엔진 밖에서도 살아남을 수 있는가?
**그렇습니다.** 하나의 테마, **30개 모듈에 걸친 244개 공개 컴포넌트**, **3가지 네이티브 창 셸**, **22개 라이브 페이지**, **113개 인터랙티브 Preview 항목** — 모두 네이티브 AppKit / Win32 / GTK / UIKit / Android 뷰와 WebAssembly로 렌더링됩니다. webview 없음, 스크린샷 없음.

[라이브 데모](https://nsh-solid-glass.jixoai.com/) · [다운로드](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [통합 계약](INTEGRATION.md) · [테마 JSON](theme/solid-glass.json) · [라이선스](LICENSE)

**언어**  
[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · 한국어 · [Français](README.fr.md) · [Deutsch](README.de.md) · [Русский](README.ru.md) · [Español](README.es.md) · [العربية](README.ar.md) · [Português (Brasil)](README.pt-BR.md) · [Italiano](README.it.md)

**런타임** NSH 0.10.1 (`b799cb0`) · **릴리스** sg-v1.8.1 · **라이선스** MIT

</div>

## 스크린샷

| Components Preview — 라이트 | Components Preview — 다크 |
| --- | --- |
| ![Components Preview, 라이트 테마](docs/screenshots/preview-light.png) | ![Components Preview, 다크 테마](docs/screenshots/preview-dark.png) |
| **NativeShell — 라이트** | **UnifiedShell — 다크** |
| ![NativeShell 레이아웃, 라이트 테마](docs/screenshots/native-shell-light.png) | ![UnifiedShell 레이아웃, 다크 테마](docs/screenshots/unified-shell-dark.png) |
| **AI Elements — 라이트** | **Forms — 라이트** |
| ![AI Elements, 라이트 테마](docs/screenshots/ai-light.png) | ![Forms, 라이트 테마](docs/screenshots/forms-light.png) |
| **Effects — 다크** | **Progressive Blur — 다크** |
| ![Effects, 다크 테마](docs/screenshots/effects-dark.png) | ![Progressive Blur, 다크 테마](docs/screenshots/progressive-blur-dark.png) |

모든 이미지는 이 저장소의 라이브 빌드입니다. 어떤 페이지에도 정적 목업은 없습니다.

## 한눈에 보기

| | |
| --- | --- |
| **공개 레이어** | `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`; `src/sg/index.ts`의 단일 배럴 |
| **컴포넌트 키트** | 30개 모듈의 244개 공개 컴포넌트; 모든 export가 라이브 Preview 카탈로그, `INTEGRATION.md` 및 테스트로 커버됨 |
| **라이브 데모** | 22개 페이지; 홈은 **Components Preview**이며 113개 카탈로그 항목, 변형/상태 선택기, 라이트/다크, en/zh-CN 지원 |
| **셸** | `AppShell` (Glass Shell / Floating Canvas), `NativeShell`, `UnifiedShell` |
| **플랫폼** | macOS, Windows, Linux/GTK, iOS, Android, web; GPUI와 TUI는 문서화된 임베드 대상 |
| **검증** | 44개 테스트 파일의 315개 테스트; `nsh check`, `nsh build`, CI 및 정량화된 저장소 게이트 |
| **런타임 및 릴리스** | nsh 0.10.1 (`b799cb0`), 릴리스 `sg-v1.8.1` |

## 왜 존재하는가

Solid Glass는 네 가지 규칙으로 모습이 결정되는 shadcn/ui 테마입니다:

1. **마감은 가장자리에 있다** — 림, 내부 헤어라인, 외곽 에지, 접촉면, 셰이드; 면을 가로지르는 그라디언트는 절대 없다.
2. **무겁게, 공허하지 않게** — 중성 회색; 블러는 뒤의 색을 강조하지 않고 부드럽게 한다.
3. **깊이는 두께다** — panel < card < popover; 두꺼울수록 더 불투명하다.
4. **하나의 상태** — hovered, selected, held-open 모두 같은 작은 투명 유리 조각을 입는다.

NSH는 CSS 형태의 스타일 모델로 네이티브 뷰를 렌더링합니다. 핵심 구성 요소는 모두 존재합니다: `oklch()`, 알파 및 `color-mix()`를 지원하는 토큰 JSON 파싱; inset 림이 있는 다층 `boxShadow`; 마스크된 프로그레시브 블러가 있는 `backdropFilter`; `maskImage`, 그라디언트, 필터, 변환 및 트랜지션; 그리고 슈퍼엘립스 모서리를 위한 `borderCurve: "continuous"`.

재구축해야 했던 것은 **헤드리스 컴포넌트 레이어**입니다: `nsh/base`가 동작을 소유하고 파트를 노출하지만, 모든 색상, 반경, 표면 및 상태 스타일은 앱 소유입니다. 이 저장소가 바로 그 레이어이며, 다른 NSH 앱이 벤더링할 수 있는 버전화된 공개 표면으로 릴리스됩니다.

두 가지 정직한 경계:

- **플랫폼 폴백.** Linux/GTK와 GPUI는 배경 블러를 그리지 않으며, GPUI는 `maskImage`를 떨어뜨립니다; 프로그레시브 블러 스택은 그곳에 명시적인 불투명 틴트(`mode: "fallback"`)를 제공합니다. Android 12+는 시스템 머티리얼을 사용하고 블러 반경을 근사합니다.
- **Electron 셸 API**(트레이, 자동 업데이트, IPC)는 별도 트랙이며 이 스타일 데모의 일부가 아닙니다.

## 구성 요소

- **머티리얼 시스템** — `theme/solid-glass.json`은 `theme/solid-glass.lock.json`의 커밋에서 업스트림 `deeplethe/solid-glass`에서 전사되었습니다; `src/sg/materials.ts`는 모든 표면 레시피(`panel`, `popover`, `control`, `field`, `primary`, `ink`, `well`, `knob`, `selected`, `hovered`, `pressed`, `badge`, `toneInk`, …)와 `corners(radius)`를 노출합니다.
- **모션 시스템** — `src/sg/motion.ts`는 공유 `MOTION` 타이밍/커브, `motion()`, `concentric(outer, inset)`, `popupMotion()`, `blurReveal()`을 보유합니다. 페이지 전환은 nsh 0.10 공유 요소 전환과 14 pt / 14 px / 280 ms 글래스 BlurIn/BlurOut을 사용합니다.
- **완전한 Solid Glass 키트** — 액션, 디스플레이, 폼, 내비게이션, 오버레이, 데이터 컬렉션, 툴바, 메뉴 및 레이아웃 파트:
  - **액션 및 디스플레이:** `Button`, `IconButton`, `Link`, `Toggle`, `ToggleGroup`, `Badge`, `Card`, `Avatar`/`AvatarGroup`, `Skeleton`, `Spinner`, `Alert`, `Empty`, `Table`, `Kbd`, `Separator`.
  - **폼:** `Input`, `Textarea`, `Label`, `FormField`, `Select`, `Combobox`, `Calendar`, `DatePicker`, `TimeField`, `ColorPicker`/`ColorArea`/`ColorSlider`/`ColorField`/`ColorSwatch`/`ColorEyeDropper`, `EmojiPicker`, 그리고 정규화된 `Switch`/`Checkbox`/`Radio`/`RadioGroup`/`NumberInput`/`OtpInput`/`Slider`/`Progress`.
  - **내비게이션 및 오버레이:** `Tabs`, `Segmented`, `PanelTabs`, `Accordion`, `Collapsible`, `Breadcrumb`, `Pagination`, `ScrollArea`, `ResizablePanelGroup`, `Carousel` 계열, `Toolbar` 계열, `MenuBar`/`MenuButton`/`Submenu`, `AspectRatio`, `Drawer`, `Popover`, `Dialog`/`ConfirmDialog`, `DropdownMenu`, `ContextMenu`, `Sheet`, `HoverCard`, `Tooltip`, `Command`, `Toast`.
  - **데이터 컬렉션:** `DataTable`, `Tree`, `Scrollbar`, `TileGrid` — 런타임이 지원하는 곳에서 가상화되며, 토큰에서 테마화되고 키보드와 선택 상태가 유지됩니다.
  - **AI Elements:** `Bubble`, `Message`, `MessageScroller`, `Attachment`, `InputGroup`, `CodeBlock`, `Trace`, `Marker`, `Reasoning`, `Tool`, `ChainOfThought`, `Plan`, `Task`, `Queue`, `Sources`, `InlineCitation`, `Context`, `Confirmation`, `ModelSelector`, `Checkpoint`, `Suggestion`, `StackTrace`, `Subagent`, `Terminal`, `TestResults`, `FileTree`, `PromptInput`, `Chat`, 그리고 `solid-ai.tsx`의 업스트림 Solid Glass 에이전트 표면(`Composer`, `StepGroup`, `DiffView`, `AskCard`, `ContextRing`, `StatusGlyph`, `TurnStatus`, `TaskNotice`, `Tag`, `AgentPanel`, `Questionnaire`).
  - **Effects:** `Aurora`, `Particles`, `BorderBeam`, `CountUp`, `BlurText`, `SpotlightCard` — 네이티브 Canvas/Shader/모션 구현.
  - **모션 조각:** `NumberFlow`, `BlurReveal`, `FluidHighlight`, `MorphSwitch`.
  - **Liquid Glass 컨트롤:** `LiquidButton`, `LiquidMenu`는 nsh가 노출하는 곳(iOS 26+/macOS 27+/Android API 33+)에서 네이티브 `glassEffect`를 사용하고 그 외에는 Solid Glass 컨트롤로 폴백합니다.
- 하나의 내비게이션 계약 위에 **세 가지 창 셸** — [공개 레이어 / 통합](#공개-레이어--통합) 참조.
- **이중 언어 데모 UI** — 모든 표시 문자열은 `nsh/i18n`을 통해 `locales/*.en.yml`과 `*.zh-CN.yml`에 있습니다; `LanguageSwitcher`는 두 셸 모두에 포함됩니다. (`?lang=zh-CN` / `NSH_SG_LOCALE=zh-CN`으로 시작 로케일을 선택합니다.)
- **아이콘** — Lucide만 사용하며, 고정된 `lucide-static@1.61.0`에서 `src/sg/lucide.ts`로 생성됩니다; 앱 아이콘은 `GlassMark`가 인라인 SVG 데이터 URI로 그려 앱 루트 밖의 서브모듈이 깔끔하게 빌드됩니다.

## 공개 레이어 / 통합

공개 레이어는 `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`입니다; `src/sg/index.ts`가 유일한 진입점입니다. `src/pages/**`, `src/shell/**`, `src/preview/**` 및 `App.tsx`는 데모 갤러리 전용입니다.

태그에서 git 서브모듈로 고정하고 얇은 로컬 배럴 하나를 가져오세요:

```sh
git submodule add https://github.com/jixoai/nsh-solid-glass.git vendor/nsh-solid-glass
git -C vendor/nsh-solid-glass checkout sg-v1.8.1
git add .gitmodules vendor/nsh-solid-glass
git commit -m "vendor nsh-solid-glass at sg-v1.8.1"
```

전체 계약 — 레이아웃 선택, 테마/브랜드 오버라이드, 컴포넌트 목록, 플랫폼/TUI 주의사항, 핀 및 마이그레이션 슬라이스 — 은 [INTEGRATION.md](INTEGRATION.md)에 있습니다.

### 세 가지 레이아웃, 하나의 내비게이션 계약

- **`AppShell`** — Glass Shell / Floating Canvas. 전체 너비 `TitleBar`, 아이콘 또는 드로어로 접히는 레일, 프로그레시브 램프가 있는 상태 독, 그리고 선택적 플로팅 캔버스 카드(`floatingCanvas`, `floatingPanels`, `contentMode="fullBleed"`, `topBar`).
- **`NativeShell`** — Native Vibrancy. 사이드바 밴드에 트래픽 라이트가 있는 하나의 통합 vibrancy 크롬, 카운트가 있는 그룹화된 192 pt 사이드바, 접히는 사이드바, 풀 필 툴바 액션, Windows 수평 내비 스트립, More 시트가 있는 폰 하단 바.
- **`UnifiedShell`** — Unified Toolbar. 상단 바 없음; 전체 높이 사이드바(확장 또는 마운트 해제 — 컴팩트 레일은 절대 없음)가 메인 콘텐츠 옆에 있으며, 네이티브 창 컨트롤이 창 가장자리를 소유한 팬 위에 떠 있습니다.

왼쪽 사이드바 레이아웃 모두에서 사이드바/레일은 macOS/Windows/iOS에서 플랫폼 자체 머티리얼이며, web/Linux/Android/터미널에서는 토큰 틴트와 블러가 폴백입니다. 내비 `Scroll`은 사이드바의 상단 가장자리에서 시작하여 오버레이된 브랜드/검색 헤더 아래에 있고, 그에 맞는 스크롤 패딩과 헤더 영역을 덮는 프로그레시브 `sidebarBlur` 상단 램프가 있습니다(Apple의 스크롤 가장자리 관행을 따름). `sidebarBlur="auto"`는 내비가 넘칠 때만 3층 마스크 램프를 마운트합니다; `"always"` / `"off"`는 명시적 모드입니다.

### 연속 곡률과 모션

- **모든 곳에 연속 모서리.** 반경이 있는 모든 뷰는 자체 스타일에 `borderCurve: "continuous"`(`src/sg/materials.ts`의 `...corners(r)`) 또는 모든 `rounded` 클래스에 `corner-squircle`을 포함합니다. 중첩 반경은 `concentric(outer, inset)`을 통해 동심입니다. `scripts/check-corners.mjs`가 추적된 `src/**` 전체에서 이를 강제합니다.
- **하나의 모션 어휘.** 지속 시간과 커브는 `MOTION`에서 나오며; 원시 트랜지션 리터럴은 `motion.ts`와 `page-transition.tsx`에만 국한됩니다; 팝업은 네이티브 시작/종료 스타일을 쌍으로 합니다; 페이지 전환은 공유 바운드와 쌍을 이루는 BlurIn/BlurOut으로 `PageStack`을 통과합니다. `scripts/check-motion.mjs`가 이를 강제합니다.

## 플랫폼 지원

대상 플랫폼은 **모든 NSH 플랫폼**입니다: macOS, Windows, Linux/GTK, iOS, Android, web. GPUI와 TUI는 앱 패키지가 아니라 문서화된 임베드 대상입니다. 머티리얼은 어디서나 동일하며; 각 백엔드는 할 수 있는 것을 그리고 그렇게 말합니다. 플랫폼별 세부사항은 [`research/platform-matrix-0.10.md`](research/platform-matrix-0.10.md)에 있습니다.

| 대상 | 배경 블러 / 머티리얼 | 모서리 | 창 크롬 및 안전 영역 | 상태 |
| --- | --- | --- | --- | --- |
| **macOS 14+** | 정확한 반경의 마스크된 `backdropFilter`; `macos={{ backdrop }}` 시스템 머티리얼; `glassEffect`를 통한 Liquid Glass | 네이티브 연속 | 숨겨진 타이틀 바 + 네이티브 `TitleBar`; `titleBar()`를 통한 트래픽 라이트 공간 | 이 호스트에서 **측정됨** |
| **Web (WASM)** | CSS `backdrop-filter` + `mask-image`; 소스 CSS에 가장 근접 | Chromium이 `corner-shape`를 지원하는 곳에서 연속 | 창 크롬 없음; 앱 바 + 컨테이너 너비; `titleBar()`는 0을 보고 | 이 호스트에서 **측정됨** |
| **Windows 10 1809+ / 11** | 백드롭을 포함한 CSS 필터; `windows={{ backdrop }}`는 투명 창 필요(`nsh.json`에 설정); 같은 반경의 원형 모서리 | 원형 | 숨겨진 타이틀 바 + 네이티브 `TitleBar`; 캡션 버튼 오른쪽; 안전 영역 0 | 문서만 |
| **Linux GTK 4.14+** | **배경 블러 없음**; `maskImage`와 연속 모서리 그려짐; 반응형 불투명 폴백 램프 | 네이티브 연속 | 숨겨진 타이틀 바; GTK 장식 레이아웃이 버튼 배치 | 문서만 |
| **iOS 15+** | 정확한 반경의 마스크 블러; `ios={{ backdropMaterial }}` 시스템 머티리얼; iOS 26+에서 Liquid Glass | 네이티브 연속 | 창 크롬 없음; 앱 바 + `safeAreaInsets().top`; 노치/홈 인셋 | 문서만 |
| **Android 12+** | API 31부터 시스템 머티리얼, 블러 반경 근사; 연속 모서리 | 네이티브 연속 | 앱 바 + 시스템 바 및 컷아웃 인셋 | 문서만 |
| **GPUI embed** | **없음**; `maskImage`와 연속 모서리 제거 | 원형 | 호스트가 창, 크롬, 메뉴 소유 | 임베드 대상 |
| **TUI** | 없음; 셀만 | 그려지지 않음 | 창 크롬 없음; 불투명 폴백 틴트 | 임베드 대상 |

이 호스트에서 검증됨은 스크린샷과 명령이 여기서 실행되었음을 의미합니다: **macOS와 web**. Windows, Linux, iOS, Android는 설치된 0.10.1 타입과 문서를 따르며 검증되었다고 주장하지 않습니다.

## 로컬에서 실행하기

NSH CLI(`nsh` 0.10.1 이상)와 네이티브 macOS 빌드를 위한 Xcode가 필요합니다.

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
nsh package --target web -o .nsh/out              # static site: .nsh/out/NSH Solid Glass/
nsh package --target macos --sign - -o .nsh/out   # ad-hoc signed: .nsh/out/NSH Solid Glass.app
```

web 패키지는 자체 포함 정적 사이트입니다(`index.html`과 콘텐츠 해시 파일, `assets/`). macOS 패키지는 ad-hoc 서명되며 공증되지 않았습니다; Gatekeeper가 첫 실행을 거부하면 우클릭 → **Open**, 또는 실행:

```sh
xattr -dr com.apple.quarantine "NSH Solid Glass.app"
```

Windows와 Linux 패키지는 해당 호스트에서 빌드해야 합니다(`nsh package --target windows` / `--target linux`); 이 macOS 호스트는 크로스 빌드할 수 없습니다.

**데모 전용 실행 스위치**(공개 API 아님):
`NSH_SG_PAGE`, `NSH_SG_APPEARANCE`, `NSH_SG_SHELL=native|unified`, `NSH_SG_RAIL=compact`, `NSH_SG_MOBILE=1`, `NSH_SG_LOCALE=en|zh-CN`;
web 대응: `?page=`, `?appearance=`, `?shell=native|unified`, `?rail=compact`, `?mobile=1`, `?lang=en|zh-CN`; Preview 딥 링크: `?entry=Button&variant=primary&state=default&theme=dark`.

## 검증과 품질 게이트

아래 모든 것은 모든 push/PR에서 로컬 및 GitHub Actions에서 실행됩니다:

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

게이트가 강제하는 내용, 간단히:

- **중립성** — 추적된 경로나 텍스트에 이전 제품 또는 개인 키트 식별자 없음.
- **모서리** — 모든 반경에 연속 곡선; 동심 중첩 반경; `corners(...)`에 원시 산술 없음.
- **아이콘** — macOS 824/1024 인셋의 1024 RGBA 앱 아이콘; 인라인 브랜드 SVG가 `assets/icon.svg`와 바이트 단위 동일; `src/sg/**`에 파일 에셋 import 없음; Lucide 테이블이 고정된 1.61.0과 일치.
- **모션** — `motion.ts`/`page-transition.tsx` 밖에 원시 트랜지션 duration/property/timing 리터럴 없음; 두 레이아웃 모두 `PageStack` 와이어링.
- **i18n** — en/zh-CN 키 및 플레이스홀더 패리티; pages/preview/shell에 맨 JSX 표시 문구 없음.
- **키트 커버리지** — 모든 공개 export가 Preview 카탈로그, `INTEGRATION.md` 및 최소 하나의 테스트에 등장.
- **AI 패리티** — 업스트림 Solid Glass AI 반경, 패딩, 간격, 타입 크기 및 export가 110개 프로브로 고정.
- **대비** — 시맨틱 톤, 브랜드 및 running 잉크가 라이트/다크의 background, card, panel에서 WCAG AA(텍스트 4.5:1, 마크 3:1)를 통과.
- **버전** — `src/sg/version.ts`, `nsh.json` 및 두 셸이 일치(`sg-v1.8.1`).
- **키트 계약** — 진행 클리핑/변환, 반응형 토스트 배치, Dialog 중앙 정렬, Sheet 네이티브 모션, 메뉴 행, Select 캐럿, BorderBeam 원뿔 그라디언트, BlurText/SpotlightCard rAF 루프, 대칭 FluidHighlight 패딩, 테마화된 DataTable 헤더.
- **소비자 린트** — `lint-solid-glass.mjs --root <app>`이 소비자 UI 파일의 원시 `nsh/base` `Select`/`Combobox` import를 Solid Glass 레이어 사용으로 플래그.
- **업스트림 핀** — `theme/solid-glass.json`이 고정된 업스트림 CSS 해시 및 토큰 수와 일치.

## 저장소 구조

| 경로 | 내용 |
| --- | --- |
| `theme/solid-glass.json`, `theme/solid-glass.lock.json` | 업스트림 Solid Glass 토큰 + 해시 핀 및 조정 노트 |
| `src/sg/**` | **공개 레이어**: 머티리얼, 모션, 키트, AI elements, effects, 아이콘, 레이아웃, 프로그레시브 블러, 페이지 전환, 버전 |
| `src/sg/index.ts` | 단일 공개 배럴 |
| `src/preview/**` | Components Preview 매니페스트(113개 항목), 렌더러, 스펙 및 패널 |
| `src/pages/**`, `src/shell/**`, `App.tsx` | 데모 갤러리 및 창 래퍼(공개 버전에 포함되지 않음) |
| `locales/**` | `nsh/i18n` 기반 이중 언어 데모 문구(`en`, `zh-CN`) |
| `scripts/**` | 정량화된 게이트, 아이콘/Lucide 생성기, 캡처 및 Pages 배포 스크립트 |
| `research/**` | 플랫폼 매트릭스, AI 패리티 매트릭스, ReactBits/Liquid Glass 연구 및 아카이브된 프로브 |
| `openspec/**` | 변경 제안, 스펙 및 작업 아카이브 |
| `docs/screenshots/**` | 라이브 빌드에서 캡처한 현재 README 스크린샷 |
| `INTEGRATION.md` | 소비자 계약: 레이아웃, 테마, 브랜드 오버라이드, 목록, 핀, 마이그레이션 노트 |
| `AGENTS.md` | 저장소 제약 및 빌드 게이트 |

## 배포(메인테이너용)

GitHub Pages는 `nsh-solid-glass.jixoai.com`에서 `gh-pages` 브랜치를 제공합니다. `scripts/publish-pages.sh`는 web 패키지를 재빌드하고 체크아웃된 브랜치를 건드리지 않고 임시 worktree에서 해당 브랜치를 업데이트합니다:

```sh
scripts/publish-pages.sh --dry-run   # build, stage, verify; no commit or push
scripts/publish-pages.sh --no-push   # build and commit locally
scripts/publish-pages.sh             # build, commit and push origin gh-pages
```

GitHub Releases는 태그된 커밋에서 빌드된 `nsh-solid-glass-web.zip`(루트의 정적 사이트), `nsh-solid-glass-macos-arm64.zip`(ad-hoc 서명 앱), `SHA256SUMS.txt`를 포함합니다.

## 런타임 및 업스트림 핀

- **NSH 런타임:** 게시된 릴리스인 **0.10.1 (`b799cb0`)**에 고정. `nsh check`, `nsh test`, `nsh build`가 이에 대해 실행됩니다; `scripts/check-nsh-release.mjs`가 새 릴리스를 보고하므로 이동 전에 핀을 재테스트할 수 있습니다. 0.10.1 `nsh/base` 타입 파일은 85개 컴포넌트 export(80개 const JSX 컴포넌트, 4개 함수 JSX 컴포넌트, `AlertDialog` 모듈)를 선언합니다.
- **Solid Glass 테마:** `theme/solid-glass.lock.json`의 커밋에서 [`deeplethe/solid-glass`](https://github.com/deeplethe/solid-glass)에서 전사되었습니다(blob SHA, SHA-256, 바이트/라인 수, 라이선스 및 누락 사항 기록). `src/sg/materials.ts`는 hex 값을 절대 하드코딩하지 않습니다; 색상은 `token()`에서 흐릅니다.
- **테마 핀 업데이트:** `node scripts/check-upstream-pin.mjs --check` 실행 → 토큰 드리프트 검사 → `--update <commit-or-branch>` → `theme/solid-glass.json`을 수동으로 조정(`var()` 해석, lock의 반올림/누락 노트 따르기) → 전체 빌드 게이트 실행 → lock + theme 함께 커밋.

## 출처 표기

- **저장소 라이선스:** MIT, Copyright (c) 2026 jixoai — [LICENSE](LICENSE) 및 [NOTICE](NOTICE) 참조.
- **Solid Glass 테마:** [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass)(MIT). 토큰만 전사; CSS는 배포되거나 import되지 않습니다.
- **Solid Glass agent/AI 컴포넌트:** 고정된 커밋의 업스트림 Solid Glass 자체 MIT agent 컴포넌트에서 추적; `src/sg/kit/ai.tsx` 및 `solid-ai.tsx`에서 원본 nsh TSX로 재구축, 업스트림 소스 복사 없음. 패리티 매트릭스: [`research/solid-glass-ai-parity.md`](research/solid-glass-ai-parity.md).
- **AI Elements:** 패턴 및 명명 영감은 [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements)에서; 모든 컴포넌트는 독립적인 Solid Glass/nsh TSX 구현입니다.
- **Effects:** [ReactBits](https://www.reactbits.dev/)(MIT + Commons Clause v1.0)에서 영감; Canvas, Shader, 모션으로 네이티브 재구현 — 복사된 소스 없음, React/Motion/GSAP/Three 의존성 없음. 매트릭스: [`research/reactbits.md`](research/reactbits.md).
- **Liquid Glass 컨트롤:** 디자인 어휘는 Liquid Glass UI(MIT)와 Glass-HQ(MIT)에서 연구; 네이티브 `glassEffect` API 위의 독립 nsh TSX. 노트: [`research/liquid-glass.md`](research/liquid-glass.md).
- **SmoothUI:** 모션 타이밍 아이디어(ease-out quint, 200–300 ms 범위, blur focus)는 `src/sg/motion.ts`에서 참조.
- **NSH:** [longbridge/nsh](https://github.com/longbridge/nsh), Apache-2.0. Lucide 아이콘 테이블은 이 저장소 자체 스크립트로 고정된 `lucide-static`(ISC)에서 생성됩니다.
