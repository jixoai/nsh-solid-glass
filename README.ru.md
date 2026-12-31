<div align="center">

# nsh-solid-glass

**Solid Glass — тема shadcn/ui — пересобранная как нативная библиотека компонентов NSH.**

Одна тема, **281 компонента · 3 оконных шелла · 22 живые страницы**, отрисованные нативными представлениями AppKit / Win32 / GTK / UIKit / Android и WebAssembly. Без webview, без статичных макетов.

[Живая демо-версия](https://nsh-solid-glass.jixoai.com/) · [Загрузки](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [Интеграция](INTEGRATION.md) · [Тема JSON](theme/solid-glass.json)

**Языки**  
[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · Русский · [Español](README.es.md) · [العربية](README.ar.md) · [Português (Brasil)](README.pt-BR.md) · [Italiano](README.it.md)

NSH 0.11.1 (`9b9260c`) · релиз `sg-v2.13.2` · MIT

</div>

## Язык дизайна

| Превью компонентов — светлая | Элементы управления — светлая |
| --- | --- |
| ![Превью компонентов, светлая тема](docs/screenshots/preview-light.webp) | ![Элементы управления, светлая тема](docs/screenshots/controls-light.webp) |
| **Формы — светлая** | **Навигация — светлая** |
| ![Формы, светлая тема](docs/screenshots/forms-light.webp) | ![Навигация, светлая тема](docs/screenshots/navigation-light.webp) |
| **Прогрессивное размытие — светлая** | **NativeShell — светлая** |
| ![Прогрессивное размытие, светлая тема](docs/screenshots/progressive-blur-light.webp) | ![NativeShell, светлая тема](docs/screenshots/native-shell-light.webp) |
| **Оверлеи — тёмная** | **Превью компонентов — тёмная** |
| ![Оверлеи, тёмная тема](docs/screenshots/overlays-dark.webp) | ![Превью компонентов, тёмная тема](docs/screenshots/preview-dark.webp) |
| **Коллекции — тёмная** | **UnifiedShell — тёмная** |
| ![Коллекции, тёмная тема](docs/screenshots/collections-dark.webp) | ![UnifiedShell, тёмная тема](docs/screenshots/unified-shell-dark.webp) |
| **AI-элементы — тёмная** | **Эффекты — тёмная** |
| ![AI-элементы, тёмная тема](docs/screenshots/ai-dark.webp) | ![Эффекты, тёмная тема](docs/screenshots/effects-dark.webp) |

Каждое изображение — живая сборка этого репозитория. **Примечание об устаревших скриншотах:** 12 скриншотов относятся ко времени до единого заголовка оболочек (бренд в верхней панели); их нужно переснять в следующем релизе, и они не входят в это изменение заголовка.

## Основные возможности

- **Нативные материалы, одна тема.** Цвета берутся из `theme/solid-glass.json` через `token()`; поверхности следуют рецепту края Solid Glass (ободок + внутренняя волосяная линия + внешний край + контакт + тень), никогда не градиент по всей грани. Панель < карточка < поповер по толщине.
- **Полный набор компонентов.** 281 публичных компонента в 39 модулях: действия, отображение, формы (дата/время, выбор цвета, эмодзи, OTP, число), навигация, оверлеи, коллекции данных, панели инструментов/меню, AI-элементы, эффекты, HUD-примитивы, элементы анимации и элементы управления Liquid Glass.
- **Три оконных шелла.** `AppShell` (Glass Shell / Floating Canvas), `NativeShell` (нативная вибрация, сгруппированная боковая панель, нижняя панель на телефоне) и `UnifiedShell` (единая панель инструментов, плавающие нативные элементы управления окном).
- **Непрерывные скругления и общая анимация.** Каждый радиус несёт `borderCurve: "continuous"` (суперэллипс); вложенные радиусы остаются концентрическими. Все тайминги и кривые берутся из `MOTION`; переключение страниц использует общие границы (shared bounds) с парным стеклянным размытием.
- **Прогрессивное размытие.** Многослойное маскированное размытие фона для заголовков, доков и краёв боковой панели, с автоматическими скролл-зависимыми рампами и непрозрачным фолбэком там, где размытия фона нет.
- **Честность по платформам.** macOS, Windows, Linux/GTK, iOS, Android и web; GPUI и TUI — документированные цели встраивания. macOS, Windows и web измерены на реальных хостах; остальные платформы только описаны. В Windows 11 демо открывает непрозрачное окно Mica в рамке (`<Window transparent={false} backdrop="window">` с `capabilities.windows: true`): nsh рисует собственные кнопки заголовка, а все три оболочки заливают материал окна (`windowBackdrop="window"`) без размытия на представление.
- **Двуязычный демо-интерфейс.** Каждая видимая строка хранится в `locales/*.en.yml` и `*.zh-CN.yml` и переключается во время выполнения через `nsh/i18n`.
- **Измеримые гейты.** 1062 тест в 81 файлах плюс репозиторные гейты (скругления, анимация, i18n, покрытие кита, контраст, паритет AI, версия, consumer-линт, upstream-pin) запускаются в CI.

## Кратко

| | |
| --- | --- |
| **Компоненты** | 281 публичных компонента в 39 модулях · 140 интерактивных записей Preview |
| **Страницы** | 22 живые страницы — превью компонентов является главной |
| **Шеллы** | `AppShell` · `NativeShell` · `UnifiedShell` |
| **Тесты** | 1062 в 81 файлах; `nsh check` · `nsh test` · `nsh build` в CI |
| **Среда выполнения и релиз** | nsh 0.11.1 (`9b9260c`) · `sg-v2.13.2` |

## Запуск

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
```

Требуется NSH CLI (`nsh` 0.11.1+). Чтобы использовать кит, закрепите этот репозиторий как git-сабмодуль на `sg-v2.13.2` и импортируйте `src/sg/index.ts`. Полный контракт — раскладки, переопределения темы и бренда, инвентарь компонентов, матрица платформ, гейты и заметки по миграции — находится в [INTEGRATION.md](INTEGRATION.md).

- **Документация для агентов.** [Skill для потребителей](skills/nsh-solid-glass/SKILL.md) · [llms.txt](llms.txt) · Сайт документации [llms.txt](https://nsh-solid-glass.jixoai.com/llms.txt)

## Ссылки

- [INTEGRATION.md](INTEGRATION.md) — контракт для потребителей
- [Матрица платформ](research/platform-matrix-0.10.md)
- [Стандарт иконки приложения: Vitro (squircle Liquid Glass для macOS)](docs/ICONS.md)
- [Паритет AI](research/solid-glass-ai-parity.md) · [Эффекты](research/reactbits.md) · [Liquid Glass](research/liquid-glass.md)
- [Релизы](https://github.com/jixoai/nsh-solid-glass/releases) · [Живая демо-версия](https://nsh-solid-glass.jixoai.com/)

## Атрибуция

MIT © 2026 jixoai — см. [LICENSE](LICENSE) и [NOTICE](NOTICE). Тема перенесена из [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass) (MIT); AI-компоненты повторяют upstream Solid Glass на закреплённом коммите; эффекты вдохновлены [ReactBits](https://www.reactbits.dev/); AI-паттерны вдохновлены [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements); среда выполнения [longbridge/nsh](https://github.com/longbridge/nsh) (Apache-2.0).
