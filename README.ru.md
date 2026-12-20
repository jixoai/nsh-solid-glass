<div align="center">

# nsh-solid-glass

**Solid Glass — тема shadcn/ui — полностью пересобрана как нативная библиотека компонентов NSH.**

Живой сквозной ответ на один вопрос: может ли CSS-стеклянная тема выжить вне браузерного движка?
**Да.** Одна тема, **244 публичных компонента в 30 модулях**, **3 нативные оконные оболочки**, **22 живые страницы**, **113 интерактивных записи Preview** — отрисованные нативными представлениями AppKit / Win32 / GTK / UIKit / Android и WebAssembly. Без webview, без скриншотов.

[Живая демоверсия](https://nsh-solid-glass.jixoai.com/) · [Загрузки](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [Контракт интеграции](INTEGRATION.md) · [JSON темы](theme/solid-glass.json) · [Лицензия](LICENSE)

**Языки**  
[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · Русский · [Español](README.es.md) · [العربية](README.ar.md) · [Português (Brasil)](README.pt-BR.md) · [Italiano](README.it.md)

**Среда выполнения** NSH 0.10.1 (`b799cb0`) · **Релиз** sg-v1.8.1 · **Лицензия** MIT

</div>

## Скриншоты

| Components Preview — светлая | Components Preview — тёмная |
| --- | --- |
| ![Components Preview, светлая тема](docs/screenshots/preview-light.png) | ![Components Preview, тёмная тема](docs/screenshots/preview-dark.png) |
| **NativeShell — светлая** | **UnifiedShell — тёмная** |
| ![Раскладка NativeShell, светлая тема](docs/screenshots/native-shell-light.png) | ![Раскладка UnifiedShell, тёмная тема](docs/screenshots/unified-shell-dark.png) |
| **AI Elements — светлая** | **Forms — светлая** |
| ![AI Elements, светлая тема](docs/screenshots/ai-light.png) | ![Forms, светлая тема](docs/screenshots/forms-light.png) |
| **Effects — тёмная** | **Progressive Blur — тёмная** |
| ![Effects, тёмная тема](docs/screenshots/effects-dark.png) | ![Progressive Blur, тёмная тема](docs/screenshots/progressive-blur-dark.png) |

Каждое изображение — это живая сборка этого репозитория. Ничто ни на одной странице не является статической заглушкой.

## Кратко

| | |
| --- | --- |
| **Публичный слой** | `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`; единственный barrel по пути `src/sg/index.ts` |
| **Набор компонентов** | 244 публичных компонента в 30 модулях; каждый экспорт покрыт живым каталогом Preview, `INTEGRATION.md` и тестами |
| **Живая демоверсия** | 22 страницы; **Components Preview** — стартовая страница с 113 записями каталога, выбором вариантов/состояний, светлой/тёмной темой, en/zh-CN |
| **Оболочки** | `AppShell` (Glass Shell / Floating Canvas), `NativeShell`, `UnifiedShell` |
| **Платформы** | macOS, Windows, Linux/GTK, iOS, Android, web; GPUI и TUI — документированные цели встраивания |
| **Проверка** | 315 тестов в 44 тестовых файлах; `nsh check`, `nsh build`, CI и количественные шлюзы репозитория |
| **Среда и релиз** | nsh 0.10.1 (`b799cb0`), релиз `sg-v1.8.1` |

## Зачем это

Solid Glass — тема shadcn/ui, чей облик основан на четырёх правилах:

1. **Отделка — на кромке** — ободок, внутренняя тонкая линия, внешняя кромка, контакт и тень; никогда не градиент по всей поверхности.
2. **Тяжело, а не воздушно** — нейтрально-серый; размытие смягчает то, что позади, не усиливая его цвет.
3. **Глубина — это толщина** — panel < card < popover; более толстые поверхности более непрозрачны.
4. **Одно состояние** — наведение, выделение и удержание открытым носят одну и ту же небольшую пластинку чистого стекла.

NSH отрисовывает нативные представления с моделью стилей в духе CSS. Все несущие ингредиенты уже есть: разбор JSON-токенов с `oklch()`, альфой и `color-mix()`; многослойный `boxShadow` с внутренними кромками; `backdropFilter` с маскированным прогрессивным размытием; `maskImage`, градиенты, фильтры, трансформации и переходы; и `borderCurve: "continuous"` для суперэллиптических скруглений.

Пересобрать пришлось **безголовый слой компонентов**: `nsh/base` владеет поведением и предоставляет части, а каждый цвет, радиус, поверхность и стиль состояния принадлежит приложению. Этот репозиторий и есть такой слой, выпущенный как версионированная публичная поверхность, которую другие приложения на NSH могут вендорить.

Две честные границы:

- **Платформенный фолбэк.** Linux/GTK и GPUI не рисуют размытие фона, а GPUI отбрасывает `maskImage`; там стек прогрессивного размытия поставляет явный непрозрачный оттенок (`mode: "fallback"`). Android 12+ использует системный материал и приближает радиус размытия.
- **API оболочки Electron** (трей, автообновление, IPC) — отдельная тема, не часть этой демонстрации стиля.

## Что внутри

- **Система материалов** — `theme/solid-glass.json` перенесён из upstream `deeplethe/solid-glass` на коммите в `theme/solid-glass.lock.json`; `src/sg/materials.ts` предоставляет каждый рецепт поверхности (`panel`, `popover`, `control`, `field`, `primary`, `ink`, `well`, `knob`, `selected`, `hovered`, `pressed`, `badge`, `toneInk`, …) и `corners(radius)`.
- **Система движения** — `src/sg/motion.ts` хранит общие тайминги/кривые `MOTION`, `motion()`, `concentric(outer, inset)`, `popupMotion()` и `blurReveal()`. Переключение страниц использует общие переходы элементов nsh 0.10 плюс стеклянный BlurIn/BlurOut 14 pt / 14 px / 280 ms.
- **Полный набор Solid Glass** — действия, отображение, формы, навигация, оверлеи, наборы данных, панели инструментов, меню и части раскладки:
  - **Действия и отображение:** `Button`, `IconButton`, `Link`, `Toggle`, `ToggleGroup`, `Badge`, `Card`, `Avatar`/`AvatarGroup`, `Skeleton`, `Spinner`, `Alert`, `Empty`, `Table`, `Kbd`, `Separator`.
  - **Формы:** `Input`, `Textarea`, `Label`, `FormField`, `Select`, `Combobox`, `Calendar`, `DatePicker`, `TimeField`, `ColorPicker`/`ColorArea`/`ColorSlider`/`ColorField`/`ColorSwatch`/`ColorEyeDropper`, `EmojiPicker`, плюс нормализованные `Switch`/`Checkbox`/`Radio`/`RadioGroup`/`NumberInput`/`OtpInput`/`Slider`/`Progress`.
  - **Навигация и оверлеи:** `Tabs`, `Segmented`, `PanelTabs`, `Accordion`, `Collapsible`, `Breadcrumb`, `Pagination`, `ScrollArea`, `ResizablePanelGroup`, семейство `Carousel`, семейство `Toolbar`, `MenuBar`/`MenuButton`/`Submenu`, `AspectRatio`, `Drawer`, `Popover`, `Dialog`/`ConfirmDialog`, `DropdownMenu`, `ContextMenu`, `Sheet`, `HoverCard`, `Tooltip`, `Command`, `Toast`.
  - **Наборы данных:** `DataTable`, `Tree`, `Scrollbar`, `TileGrid` — виртуализация там, где среда выполнения её поддерживает, тематизация из токенов, клавиатура и выбор сохранены.
  - **AI Elements:** `Bubble`, `Message`, `MessageScroller`, `Attachment`, `InputGroup`, `CodeBlock`, `Trace`, `Marker`, `Reasoning`, `Tool`, `ChainOfThought`, `Plan`, `Task`, `Queue`, `Sources`, `InlineCitation`, `Context`, `Confirmation`, `ModelSelector`, `Checkpoint`, `Suggestion`, `StackTrace`, `Subagent`, `Terminal`, `TestResults`, `FileTree`, `PromptInput`, `Chat`, плюс агентские поверхности upstream Solid Glass в `solid-ai.tsx` (`Composer`, `StepGroup`, `DiffView`, `AskCard`, `ContextRing`, `StatusGlyph`, `TurnStatus`, `TaskNotice`, `Tag`, `AgentPanel`, `Questionnaire`).
  - **Эффекты:** `Aurora`, `Particles`, `BorderBeam`, `CountUp`, `BlurText`, `SpotlightCard` — нативные реализации на Canvas/Shader/motion.
  - **Элементы движения:** `NumberFlow`, `BlurReveal`, `FluidHighlight`, `MorphSwitch`.
  - **Элементы Liquid Glass:** `LiquidButton`, `LiquidMenu` используют нативный `glassEffect`, где nsh его предоставляет (iOS 26+/macOS 27+/Android API 33+), и в остальных случаях откатываются к элементам Solid Glass.
- **Три оконные оболочки** на одном контракте навигации — см. [Публичный слой / интеграция](#публичный-слой--интеграция).
- **Двуязычный интерфейс демо** — каждая видимая строка живёт в `locales/*.en.yml` и `*.zh-CN.yml` через `nsh/i18n`; `LanguageSwitcher` входит в обе оболочки. (`?lang=zh-CN` / `NSH_SG_LOCALE=zh-CN` выбирает локаль при запуске.)
- **Иконки** — только Lucide, сгенерированные из закреплённого `lucide-static@1.61.0` в `src/sg/lucide.ts`; иконка приложения рисуется `GlassMark` из inline SVG data URI, чтобы подмодули вне корня приложения собирались чисто.

## Публичный слой / интеграция

Публичный слой — это `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`; `src/sg/index.ts` — его единственная точка входа. `src/pages/**`, `src/shell/**`, `src/preview/**` и `App.tsx` — только демо-галерея.

Закрепите его как git-подмодуль на теге и импортируйте один тонкий локальный barrel:

```sh
git submodule add https://github.com/jixoai/nsh-solid-glass.git vendor/nsh-solid-glass
git -C vendor/nsh-solid-glass checkout sg-v1.8.1
git add .gitmodules vendor/nsh-solid-glass
git commit -m "vendor nsh-solid-glass at sg-v1.8.1"
```

Полный контракт — выбор раскладки, переопределения темы/бренда, инвентарь компонентов, оговорки по платформам/TUI, пины и срезы миграции — находится в [INTEGRATION.md](INTEGRATION.md).

### Три раскладки, один контракт навигации

- **`AppShell`** — Glass Shell / Floating Canvas. `TitleBar` на всю ширину, рейка, сворачивающаяся в иконки или выдвижное меню, статус-док с прогрессивным градиентом и опциональная карточка плавающего холста (`floatingCanvas`, `floatingPanels`, `contentMode="fullBleed"`, `topBar`).
- **`NativeShell`** — Native Vibrancy. Единый вибрантный хром с traffic lights в полосе сайдбара, сгруппированный сайдбар шириной 192 pt со счётчиками, сворачиваемый сайдбар, действия панели инструментов в виде полных пилюль, горизонтальная навигационная полоса Windows, нижняя панель телефона с листом More.
- **`UnifiedShell`** — Unified Toolbar. Без верхней полосы; сайдбар во всю высоту (развёрнут или полностью демонтирован — никогда не компактная рейка) рядом с основным содержимым, нативные оконные элементы управления плавают поверх панели, владеющей краем окна.

В обеих раскладках с левым сайдбаром сайдбар/рейка — это собственный материал платформы на macOS/Windows/iOS, а тоновая заливка и размытие — фолбэк на web/Linux/Android/терминале. Навигационный `Scroll` начинается от верхнего края сайдбара под наложенным заголовком бренда/поиска, с согласованным отступом прокрутки и прогрессивной верхней рампой `sidebarBlur`, закрывающей область заголовка (по практике Apple для краёв прокрутки). `sidebarBlur="auto"` монтирует трёхслойные маскированные рампы только пока навигация переполнена; `"always"` / `"off"` — явные режимы.

### Непрерывные скругления и движение

- **Непрерывные скругления везде.** Каждое представление с радиусом несёт `borderCurve: "continuous"` в собственном стиле (`...corners(r)` из `src/sg/materials.ts`) или `corner-squircle` на каждом классе `rounded`. Вложенные радиусы концентричны через `concentric(outer, inset)`. `scripts/check-corners.mjs` проверяет это по всем отслеживаемым `src/**`.
- **Один словарь движения.** Длительности и кривые берутся из `MOTION`; сырые литералы переходов ограничены `motion.ts` и `page-transition.tsx`; поповеры парят нативные стартовые/завершающие стили; переключение страниц идёт через `PageStack` с общими границами и парными BlurIn/BlurOut. `scripts/check-motion.mjs` проверяет это.

## Поддержка платформ

Целевые платформы — **все платформы NSH**: macOS, Windows, Linux/GTK, iOS, Android и web. GPUI и TUI — документированные цели встраивания, а не пакеты приложений. Материал везде один; каждый бэкенд рисует то, что умеет, и сообщает об этом. Детали по платформам — в [`research/platform-matrix-0.10.md`](research/platform-matrix-0.10.md).

| Цель | Размытие фона / материал | Скругления | Оконный хром и безопасные зоны | Статус |
| --- | --- | --- | --- | --- |
| **macOS 14+** | маскированный `backdropFilter` с точным радиусом; системный материал `macos={{ backdrop }}`; Liquid Glass через `glassEffect` | нативные непрерывные | скрытая строка заголовка + нативный `TitleBar`; место под traffic lights через `titleBar()` | **измерено** на этом хосте |
| **Web (WASM)** | CSS `backdrop-filter` + `mask-image`; ближе всего к исходному CSS | непрерывные там, где Chromium поддерживает `corner-shape` | без оконного хрома; панель приложения + ширина контейнера; `titleBar()` возвращает 0 | **измерено** на этом хосте |
| **Windows 10 1809+ / 11** | CSS-фильтры, включая backdrop; `windows={{ backdrop }}` требует прозрачного окна (задано в `nsh.json`); круглые скругления того же радиуса | круглые | скрытая строка заголовка + нативный `TitleBar`; кнопки окна справа; безопасные зоны 0 | только задокументировано |
| **Linux GTK 4.14+** | **без размытия фона**; `maskImage` и непрерывные скругления рисуются; адаптивная непрозрачная ramp-заглушка | нативные непрерывные | скрытая строка заголовка; раскладка декораций GTK размещает кнопки | только задокументировано |
| **iOS 15+** | маскированное размытие с точным радиусом; системный материал `ios={{ backdropMaterial }}`; Liquid Glass на iOS 26+ | нативные непрерывные | без оконного хрома; панель приложения + `safeAreaInsets().top`; отступы под вырез/домой | только задокументировано |
| **Android 12+** | системный материал с API 31, радиус размытия приближён; непрерывные скругления | нативные непрерывные | панель приложения + отступы системных полос и вырезов | только задокументировано |
| **GPUI-встраивание** | **нет**; `maskImage` и непрерывные скругления отбрасываются | круглые | хост владеет окном, хромом и меню | цель встраивания |
| **TUI** | нет; только ячейки | не рисуются | без оконного хрома; непрозрачный оттенок фолбэка | цель встраивания |

«Проверено на этом хосте» означает, что скриншоты и команды запускались здесь: **macOS и web**. Windows, Linux, iOS и Android следуют установленным типам и документации 0.10.1 и не заявляются как проверенные.

## Запуск локально

Требуется NSH CLI (`nsh` 0.10.1 или новее) и Xcode для нативных сборок macOS.

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
nsh package --target web -o .nsh/out              # static site: .nsh/out/NSH Solid Glass/
nsh package --target macos --sign - -o .nsh/out   # ad-hoc signed: .nsh/out/NSH Solid Glass.app
```

Веб-пакет — автономный статический сайт (`index.html` плюс файлы с content-хэшами и `assets/`). Пакет macOS подписан ad-hoc и не нотаризован; если Gatekeeper отказывает при первом запуске, правый клик → **Открыть**, или выполните:

```sh
xattr -dr com.apple.quarantine "NSH Solid Glass.app"
```

Пакеты Windows и Linux должны собираться на этих хостах (`nsh package --target windows` / `--target linux`); этот хост macOS не может их кросс-собрать.

**Переключатели запуска только для демо** (не публичный API):
`NSH_SG_PAGE`, `NSH_SG_APPEARANCE`, `NSH_SG_SHELL=native|unified`, `NSH_SG_RAIL=compact`, `NSH_SG_MOBILE=1`, `NSH_SG_LOCALE=en|zh-CN`;
веб-эквиваленты: `?page=`, `?appearance=`, `?shell=native|unified`, `?rail=compact`, `?mobile=1`, `?lang=en|zh-CN`; deep links Preview: `?entry=Button&variant=primary&state=default&theme=dark`.

## Проверка и шлюзы качества

Всё ниже запускается локально и в GitHub Actions на каждый push/PR:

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

Что именно требуют шлюзы, кратко:

- **Нейтральность** — никаких идентификаторов прежних продуктов или приватных наборов в отслеживаемых путях и текстах.
- **Скругления** — непрерывная кривая на каждом радиусе; концентрические вложенные радиусы; никакой сырой арифметики в `corners(...)`.
- **Иконки** — 1024 RGBA иконки приложения с отступом macOS 824/1024; inline-бренд SVG побайтово совпадает с `assets/icon.svg`; никаких импортов файловых ассетов в `src/sg/**`; таблица Lucide соответствует закреплённой 1.61.0.
- **Движение** — никаких сырых литералов duration/property/timing переходов вне `motion.ts`/`page-transition.tsx`; подключение `PageStack` в обеих раскладках.
- **i18n** — паритет ключей и плейсхолдеров en/zh-CN; никакого голого видимого JSX-текста в pages/preview/shell.
- **Покрытие набора** — каждый публичный экспорт присутствует в каталоге Preview, `INTEGRATION.md` и хотя бы одном тесте.
- **AI-паритет** — радиусы, отступы, зазоры, размеры шрифтов и экспорты AI-компонентов upstream Solid Glass закреплены на 110 зондах.
- **Контраст** — семантические тоновые, брендовые и running-чернила проходят WCAG AA (4.5:1 текст, 3:1 маркеры) в светлой/тёмной теме на background, card и panel.
- **Версия** — `src/sg/version.ts`, `nsh.json` и обе оболочки согласованы (`sg-v1.8.1`).
- **Контракты набора** — клип/трансформ Progress, реактивное размещение Toast, центрирование Dialog, нативное движение Sheet, строки меню, каретка Select, конический градиент BorderBeam, rAF-циклы BlurText/SpotlightCard, симметричные отступы FluidHighlight, тематизированный заголовок DataTable.
- **Линт потребителя** — `lint-solid-glass.mjs --root <app>` отмечает сырые импорты `nsh/base` `Select`/`Combobox` в UI-файлах потребителя в пользу слоя Solid Glass.
- **Upstream-пин** — `theme/solid-glass.json` соответствует закреплённому хэшу upstream CSS и счётчикам токенов.

## Карта репозитория

| Путь | Что это |
| --- | --- |
| `theme/solid-glass.json`, `theme/solid-glass.lock.json` | Токены upstream Solid Glass + хэш-пин и заметки о сверке |
| `src/sg/**` | **Публичный слой**: материалы, движение, набор, AI elements, эффекты, иконки, раскладки, прогрессивное размытие, переход страниц, версия |
| `src/sg/index.ts` | Единственный публичный barrel |
| `src/preview/**` | Манифест Components Preview (113 записей), рендереры, спецификации и панель |
| `src/pages/**`, `src/shell/**`, `App.tsx` | Демо-галерея и обёртки окон (не часть публичной версии) |
| `locales/**` | Двуязычные тексты демо (`en`, `zh-CN`) через `nsh/i18n` |
| `scripts/**` | Количественные шлюзы, генераторы иконок/Lucide, скрипты съёмки и публикации Pages |
| `research/**` | Матрица платформ, матрица AI-паритета, исследования ReactBits/Liquid Glass и архивные зонды |
| `openspec/**` | Предложения изменений, спецификации и архивы задач |
| `docs/screenshots/**` | Актуальные скриншоты README, снятые с живой сборки |
| `INTEGRATION.md` | Контракт потребителя: раскладки, темизация, переопределения бренда, инвентарь, пины, заметки о миграции |
| `AGENTS.md` | Ограничения репозитория и build-шлюз |

## Публикация (мейнтейнеры)

GitHub Pages отдаёт ветку `gh-pages` по адресу `nsh-solid-glass.jixoai.com`. `scripts/publish-pages.sh` пересобирает веб-пакет и обновляет эту ветку во временном worktree, не трогая вашу выкачанную ветку:

```sh
scripts/publish-pages.sh --dry-run   # build, stage, verify; no commit or push
scripts/publish-pages.sh --no-push   # build and commit locally
scripts/publish-pages.sh             # build, commit and push origin gh-pages
```

GitHub Releases несут `nsh-solid-glass-web.zip` (статический сайт в корне архива), `nsh-solid-glass-macos-arm64.zip` (приложение, подписанное ad-hoc) и `SHA256SUMS.txt`, собранные из тегированного коммита.

## Версии среды выполнения и upstream-пины

- **Среда выполнения NSH:** закреплена на **0.10.1 (`b799cb0`)**, опубликованном релизе. `nsh check`, `nsh test` и `nsh build` работают против неё; `scripts/check-nsh-release.mjs` сообщает о более новых релизах, чтобы пин можно было перепроверить перед переходом. Файл типов `nsh/base` версии 0.10.1 объявляет 85 экспортов компонентов (80 const JSX-компонентов, 4 функциональных JSX-компонента и модуль `AlertDialog`).
- **Тема Solid Glass:** перенесена из [`deeplethe/solid-glass`](https://github.com/deeplethe/solid-glass) на коммите в `theme/solid-glass.lock.json` (записаны blob SHA, SHA-256, число байт/строк, лицензия и пропуски). `src/sg/materials.ts` никогда не зашивает hex-значения; цвета идут из `token()`.
- **Обновление пина темы:** выполните `node scripts/check-upstream-pin.mjs --check` → изучите дрейф токенов → `--update <commit-or-branch>` → сверьте `theme/solid-glass.json` вручную (разрешите `var()`, следуйте заметкам о округлении/пропусках в lock) → запустите полный build-шлюз → закоммитьте lock + тему вместе.

## Атрибуция

- **Лицензия репозитория:** MIT, Copyright (c) 2026 jixoai — см. [LICENSE](LICENSE) и [NOTICE](NOTICE).
- **Тема Solid Glass:** [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass) (MIT). Токены перенесены; никакой CSS не поставляется и не импортируется.
- **Агентские/AI-компоненты Solid Glass:** выведены из собственных MIT-агентских компонентов upstream Solid Glass на закреплённом коммите; пересобраны как оригинальный nsh TSX в `src/sg/kit/ai.tsx` и `solid-ai.tsx`, исходный код upstream не копировался. Матрица паритета: [`research/solid-glass-ai-parity.md`](research/solid-glass-ai-parity.md).
- **AI Elements:** вдохновение паттернами и именованием от [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements); каждый компонент — независимая реализация Solid Glass/nsh TSX.
- **Эффекты:** вдохновлены [ReactBits](https://www.reactbits.dev/) (MIT + Commons Clause v1.0); переписаны нативно на Canvas, Shader и motion — исходный код не копировался, зависимостей от React/Motion/GSAP/Three нет. Матрица: [`research/reactbits.md`](research/reactbits.md).
- **Элементы Liquid Glass:** дизайнерский словарь изучен по Liquid Glass UI (MIT) и Glass-HQ (MIT); независимый nsh TSX на нативном API `glassEffect`. Заметки: [`research/liquid-glass.md`](research/liquid-glass.md).
- **SmoothUI:** идеи таймингов движения (ease-out quint, диапазон 200–300 ms, фокус размытия) упомянуты в `src/sg/motion.ts`.
- **NSH:** [longbridge/nsh](https://github.com/longbridge/nsh), Apache-2.0. Таблица иконок Lucide генерируется из закреплённого `lucide-static` (ISC) собственным скриптом этого репозитория.
