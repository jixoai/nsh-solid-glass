<div align="center">

# nsh-solid-glass

**Solid Glass — un tema de shadcn/ui — reconstruido como una biblioteca nativa de componentes NSH.**

Una respuesta en vivo y de extremo a extremo a una pregunta: ¿puede un tema CSS de vidrio sobrevivir fuera de un motor de navegador?
**Sí.** Un tema, **244 componentes públicos en 30 módulos**, **3 shells de ventana nativos**, **22 páginas en vivo**, **113 entradas interactivas de Preview** — renderizadas por vistas nativas de AppKit / Win32 / GTK / UIKit / Android y WebAssembly. Sin webview, sin capturas de pantalla.

[Demo en vivo](https://nsh-solid-glass.jixoai.com/) · [Descargas](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [Contrato de integración](INTEGRATION.md) · [JSON del tema](theme/solid-glass.json) · [Licencia](LICENSE)

**Idiomas**  
[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Русский](README.ru.md) · Español · [العربية](README.ar.md) · [Português (Brasil)](README.pt-BR.md) · [Italiano](README.it.md)

**Runtime** NSH 0.10.1 (`b799cb0`) · **Release** sg-v1.8.1 · **Licencia** MIT

</div>

## Capturas de pantalla

| Components Preview — claro | Components Preview — oscuro |
| --- | --- |
| ![Components Preview, tema claro](docs/screenshots/preview-light.png) | ![Components Preview, tema oscuro](docs/screenshots/preview-dark.png) |
| **NativeShell — claro** | **UnifiedShell — oscuro** |
| ![Diseño NativeShell, tema claro](docs/screenshots/native-shell-light.png) | ![Diseño UnifiedShell, tema oscuro](docs/screenshots/unified-shell-dark.png) |
| **AI Elements — claro** | **Forms — claro** |
| ![AI Elements, tema claro](docs/screenshots/ai-light.png) | ![Forms, tema claro](docs/screenshots/forms-light.png) |
| **Effects — oscuro** | **Progressive Blur — oscuro** |
| ![Effects, tema oscuro](docs/screenshots/effects-dark.png) | ![Progressive Blur, tema oscuro](docs/screenshots/progressive-blur-dark.png) |

Cada imagen es una compilación en vivo de este repositorio. Nada en ninguna página es una maqueta estática.

## De un vistazo

| | |
| --- | --- |
| **Capa pública** | `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`; un único barrel en `src/sg/index.ts` |
| **Kit de componentes** | 244 componentes públicos en 30 módulos; cada exportación está cubierta por el catálogo Preview en vivo, `INTEGRATION.md` y las pruebas |
| **Demo en vivo** | 22 páginas; **Components Preview** es la página de inicio con 113 entradas de catálogo, selectores de variante/estado, claro/oscuro, en/zh-CN |
| **Shells** | `AppShell` (Glass Shell / Floating Canvas), `NativeShell`, `UnifiedShell` |
| **Plataformas** | macOS, Windows, Linux/GTK, iOS, Android, web; GPUI y TUI como destinos de incrustación documentados |
| **Verificación** | 315 pruebas en 44 archivos de prueba; `nsh check`, `nsh build`, CI y gates cuantificados del repositorio |
| **Runtime y release** | nsh 0.10.1 (`b799cb0`), release `sg-v1.8.1` |

## Por qué existe esto

Solid Glass es un tema de shadcn/ui cuyo aspecto nace de cuatro reglas:

1. **El acabado está en el borde** — bisel, línea fina interior, borde exterior, contacto y sombra; nunca un degradado sobre una cara.
2. **Pesado, no etéreo** — gris neutro; el desenfoque suaviza lo que hay detrás sin potenciar su color.
3. **La profundidad es grosor** — panel < card < popover; las superficies más gruesas son más opacas.
4. **Un solo estado** — hover, seleccionado y mantenido abierto llevan la misma pequeña lámina de vidrio transparente.

NSH renderiza vistas nativas con un modelo de estilos con forma de CSS. Todos los ingredientes básicos existen: análisis de JSON de tokens con `oklch()`, alfa y `color-mix()`; `boxShadow` multicapa con biseles internos; `backdropFilter` con desenfoque progresivo enmascarado; `maskImage`, degradados, filtros, transformaciones y transiciones; y `borderCurve: "continuous"` para esquinas superelípticas.

Lo que hubo que reconstruir es la **capa de componentes headless**: `nsh/base` posee el comportamiento y expone partes, mientras que cada color, radio, superficie y estilo de estado es propiedad de la aplicación. Este repositorio es esa capa, publicada como una superficie pública versionada que otras apps NSH pueden vendorizar.

Dos límites honestos:

- **Fallback de plataforma.** Linux/GTK y GPUI no dibujan desenfoque de fondo, y GPUI descarta `maskImage`; el stack de desenfoque progresivo incluye allí un tinte opaco explícito (`mode: "fallback"`). Android 12+ usa el material del sistema y aproxima el radio del desenfoque.
- **Las APIs del shell de Electron** (bandeja, actualización automática, IPC) son una línea separada, no forman parte de esta demo de estilo.

## Qué contiene

- **Sistema de materiales** — `theme/solid-glass.json` transcrito desde el upstream `deeplethe/solid-glass` en el commit de `theme/solid-glass.lock.json`; `src/sg/materials.ts` expone cada receta de superficie (`panel`, `popover`, `control`, `field`, `primary`, `ink`, `well`, `knob`, `selected`, `hovered`, `pressed`, `badge`, `toneInk`, …) y `corners(radius)`.
- **Sistema de movimiento** — `src/sg/motion.ts` contiene los tiempos/curvas compartidos de `MOTION`, `motion()`, `concentric(outer, inset)`, `popupMotion()` y `blurReveal()`. Los cambios de página usan transiciones de elementos compartidos de nsh 0.10 más un BlurIn/BlurOut de vidrio de 14 pt / 14 px / 280 ms.
- **Kit Solid Glass completo** — acciones, visualización, formularios, navegación, overlays, colecciones de datos, barras de herramientas, menús y partes de diseño:
  - **Acciones y visualización:** `Button`, `IconButton`, `Link`, `Toggle`, `ToggleGroup`, `Badge`, `Card`, `Avatar`/`AvatarGroup`, `Skeleton`, `Spinner`, `Alert`, `Empty`, `Table`, `Kbd`, `Separator`.
  - **Formularios:** `Input`, `Textarea`, `Label`, `FormField`, `Select`, `Combobox`, `Calendar`, `DatePicker`, `TimeField`, `ColorPicker`/`ColorArea`/`ColorSlider`/`ColorField`/`ColorSwatch`/`ColorEyeDropper`, `EmojiPicker`, más `Switch`/`Checkbox`/`Radio`/`RadioGroup`/`NumberInput`/`OtpInput`/`Slider`/`Progress` normalizados.
  - **Navegación y overlays:** `Tabs`, `Segmented`, `PanelTabs`, `Accordion`, `Collapsible`, `Breadcrumb`, `Pagination`, `ScrollArea`, `ResizablePanelGroup`, familia `Carousel`, familia `Toolbar`, `MenuBar`/`MenuButton`/`Submenu`, `AspectRatio`, `Drawer`, `Popover`, `Dialog`/`ConfirmDialog`, `DropdownMenu`, `ContextMenu`, `Sheet`, `HoverCard`, `Tooltip`, `Command`, `Toast`.
  - **Colecciones de datos:** `DataTable`, `Tree`, `Scrollbar`, `TileGrid` — virtualizadas donde el runtime lo admite, con temas de los tokens, teclado y selección intactos.
  - **AI Elements:** `Bubble`, `Message`, `MessageScroller`, `Attachment`, `InputGroup`, `CodeBlock`, `Trace`, `Marker`, `Reasoning`, `Tool`, `ChainOfThought`, `Plan`, `Task`, `Queue`, `Sources`, `InlineCitation`, `Context`, `Confirmation`, `ModelSelector`, `Checkpoint`, `Suggestion`, `StackTrace`, `Subagent`, `Terminal`, `TestResults`, `FileTree`, `PromptInput`, `Chat`, más las superficies de agente del upstream Solid Glass en `solid-ai.tsx` (`Composer`, `StepGroup`, `DiffView`, `AskCard`, `ContextRing`, `StatusGlyph`, `TurnStatus`, `TaskNotice`, `Tag`, `AgentPanel`, `Questionnaire`).
  - **Efectos:** `Aurora`, `Particles`, `BorderBeam`, `CountUp`, `BlurText`, `SpotlightCard` — implementaciones nativas con Canvas/Shader/motion.
  - **Piezas de movimiento:** `NumberFlow`, `BlurReveal`, `FluidHighlight`, `MorphSwitch`.
  - **Controles Liquid Glass:** `LiquidButton`, `LiquidMenu` usan el `glassEffect` nativo donde nsh lo expone (iOS 26+/macOS 27+/Android API 33+) y recurren a controles Solid Glass en el resto.
- **Tres shells de ventana** sobre un contrato de navegación — ver [Capa pública / integración](#capa-pública--integración).
- **UI de demo bilingüe** — cada cadena visible vive en `locales/*.en.yml` y `*.zh-CN.yml` mediante `nsh/i18n`; `LanguageSwitcher` forma parte de ambos shells. (`?lang=zh-CN` / `NSH_SG_LOCALE=zh-CN` selecciona un idioma de lanzamiento.)
- **Iconos** — solo Lucide, generados desde el fijado `lucide-static@1.61.0` en `src/sg/lucide.ts`; el icono de la app lo dibuja `GlassMark` desde un data URI SVG inline para que los submódulos fuera de la raíz de la app compilen sin problemas.

## Capa pública / integración

La capa pública es `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`; `src/sg/index.ts` es su única entrada. `src/pages/**`, `src/shell/**`, `src/preview/**` y `App.tsx` son solo la galería de demo.

Fíjala como submódulo git en una etiqueta e importa un único barrel local delgado:

```sh
git submodule add https://github.com/jixoai/nsh-solid-glass.git vendor/nsh-solid-glass
git -C vendor/nsh-solid-glass checkout sg-v1.8.1
git add .gitmodules vendor/nsh-solid-glass
git commit -m "vendor nsh-solid-glass at sg-v1.8.1"
```

El contrato completo — elección de diseño, sobrescrituras de tema/marca, inventario de componentes, advertencias de plataforma/TUI, pines y slices de migración — está en [INTEGRATION.md](INTEGRATION.md).

### Tres diseños, un contrato de navegación

- **`AppShell`** — Glass Shell / Floating Canvas. `TitleBar` a ancho completo, una barra lateral que se pliega a iconos o a un cajón, un dock de estado con una rampa progresiva y una tarjeta opcional de lienzo flotante (`floatingCanvas`, `floatingPanels`, `contentMode="fullBleed"`, `topBar`).
- **`NativeShell`** — Native Vibrancy. Un cromo de vibrancia unificado con traffic lights en la banda de la barra lateral, barra lateral agrupada de 192 pt con contadores, barra lateral plegable, acciones de barra de herramientas en píldora completa, tira de navegación horizontal de Windows, barra inferior de teléfono con hoja More.
- **`UnifiedShell`** — Unified Toolbar. Sin barra superior; barra lateral de altura completa (expandida o desmontada — nunca una barra compacta) junto al contenido principal, controles de ventana nativos flotando sobre el panel que posee el borde de la ventana.

En ambos diseños con barra lateral a la izquierda, la barra lateral/riel es el material propio de la plataforma en macOS/Windows/iOS, con el tinte de token y el desenfoque como fallback en web/Linux/Android/terminal. El `Scroll` de navegación empieza en el borde superior de la barra lateral bajo una cabecera superpuesta de marca/búsqueda, con relleno de scroll a juego y una rampa superior de `sidebarBlur` progresiva que cubre el área de la cabecera (siguiendo la práctica de borde de scroll de Apple). `sidebarBlur="auto"` monta rampas enmascaradas de tres capas solo mientras la navegación desborda; `"always"` / `"off"` son modos explícitos.

### Esquinas continuas y movimiento

- **Esquinas continuas en todas partes.** Cada vista con radio lleva `borderCurve: "continuous"` en su propio estilo (`...corners(r)` de `src/sg/materials.ts`) o `corner-squircle` en cada clase `rounded`. Los radios anidados son concéntricos mediante `concentric(outer, inset)`. `scripts/check-corners.mjs` lo hace cumplir en todo `src/**` rastreado.
- **Un vocabulario de movimiento.** Las duraciones y curvas vienen de `MOTION`; los literales de transición crudos están confinados a `motion.ts` y `page-transition.tsx`; los popups emparejan estilos nativos de inicio/fin; los cambios de página pasan por `PageStack` con límites compartidos y BlurIn/BlurOut emparejados. `scripts/check-motion.mjs` lo hace cumplir.

## Soporte de plataformas

Las plataformas objetivo son **todas las plataformas NSH**: macOS, Windows, Linux/GTK, iOS, Android y web. GPUI y TUI son destinos de incrustación documentados, no paquetes de aplicación. El material es el mismo en todas partes; cada backend dibuja lo que puede y lo dice. El detalle por plataforma está en [`research/platform-matrix-0.10.md`](research/platform-matrix-0.10.md).

| Objetivo | Desenfoque de fondo / material | Esquinas | Cromo de ventana y áreas seguras | Estado |
| --- | --- | --- | --- | --- |
| **macOS 14+** | `backdropFilter` enmascarado con radio exacto; material del sistema `macos={{ backdrop }}`; Liquid Glass vía `glassEffect` | continuas nativas | barra de título oculta + `TitleBar` nativa; espacio para traffic lights vía `titleBar()` | **medido** en este host |
| **Web (WASM)** | CSS `backdrop-filter` + `mask-image`; lo más cercano al CSS original | continuas donde Chromium admite `corner-shape` | sin cromo de ventana; barra de app + ancho de contenedor; `titleBar()` informa 0 | **medido** en este host |
| **Windows 10 1809+ / 11** | filtros CSS incluido backdrop; `windows={{ backdrop }}` necesita una ventana transparente (definida en `nsh.json`); esquinas circulares del mismo radio | circulares | barra de título oculta + `TitleBar` nativa; botones de título a la derecha; áreas seguras 0 | solo documentado |
| **Linux GTK 4.14+** | **sin desenfoque de fondo**; `maskImage` y esquinas continuas dibujadas; rampa de fallback opaca adaptable | continuas nativas | barra de título oculta; el diseño de decoraciones de GTK coloca los botones | solo documentado |
| **iOS 15+** | desenfoque enmascarado con radio exacto; material del sistema `ios={{ backdropMaterial }}`; Liquid Glass en iOS 26+ | continuas nativas | sin cromo de ventana; barra de app + `safeAreaInsets().top`; insets de notch/home | solo documentado |
| **Android 12+** | material del sistema desde API 31, radio de desenfoque aproximado; esquinas continuas | continuas nativas | barra de app + insets de barra del sistema y recorte | solo documentado |
| **Incrustación GPUI** | **ninguno**; `maskImage` y esquinas continuas descartadas | circulares | el host posee la ventana, el cromo y los menús | destino de incrustación |
| **TUI** | ninguno; solo celdas | no dibujadas | sin cromo de ventana; tinte de fallback opaco | destino de incrustación |

«Verificado en este host» significa que las capturas y los comandos se ejecutaron aquí: **macOS y web**. Windows, Linux, iOS y Android siguen los tipos y la documentación instalados de 0.10.1 y no se afirman como verificados.

## Ejecutarlo localmente

Requiere la CLI de NSH (`nsh` 0.10.1 o posterior) y Xcode para compilaciones nativas de macOS.

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
nsh package --target web -o .nsh/out              # static site: .nsh/out/NSH Solid Glass/
nsh package --target macos --sign - -o .nsh/out   # ad-hoc signed: .nsh/out/NSH Solid Glass.app
```

El paquete web es un sitio estático autocontenido (`index.html` más archivos con hash de contenido y `assets/`). El paquete de macOS está firmado ad-hoc y no notarizado; si Gatekeeper rechaza el primer arranque, clic derecho → **Abrir**, o ejecuta:

```sh
xattr -dr com.apple.quarantine "NSH Solid Glass.app"
```

Los paquetes de Windows y Linux deben compilarse en esos hosts (`nsh package --target windows` / `--target linux`); este host macOS no puede compilarlos de forma cruzada.

**Interruptores de lanzamiento solo para la demo** (no API pública):
`NSH_SG_PAGE`, `NSH_SG_APPEARANCE`, `NSH_SG_SHELL=native|unified`, `NSH_SG_RAIL=compact`, `NSH_SG_MOBILE=1`, `NSH_SG_LOCALE=en|zh-CN`;
equivalentes web: `?page=`, `?appearance=`, `?shell=native|unified`, `?rail=compact`, `?mobile=1`, `?lang=en|zh-CN`; enlaces profundos de Preview: `?entry=Button&variant=primary&state=default&theme=dark`.

## Verificación y gates de calidad

Todo lo siguiente se ejecuta localmente y en GitHub Actions en cada push/PR:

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

Qué hacen cumplir los gates, en breve:

- **Neutralidad** — sin identificadores de productos previos ni kits privados en rutas o textos rastreados.
- **Esquinas** — curva continua en cada radio; radios anidados concéntricos; sin aritmética cruda en `corners(...)`.
- **Iconos** — iconos de app RGBA de 1024 con inset macOS 824/1024; SVG de marca inline idéntico byte a byte a `assets/icon.svg`; sin importaciones de assets de archivo en `src/sg/**`; la tabla Lucide coincide con el fijado 1.61.0.
- **Movimiento** — sin literales crudos de duración/propiedad/timing de transición fuera de `motion.ts`/`page-transition.tsx`; conexión de `PageStack` en ambos diseños.
- **i18n** — paridad de claves y marcadores en/zh-CN; sin texto JSX visible desnudo en pages/preview/shell.
- **Cobertura del kit** — cada exportación pública aparece en el catálogo Preview, `INTEGRATION.md` y al menos una prueba.
- **Paridad AI** — radios, rellenos, huecos, tamaños de tipo y exportaciones de AI del upstream Solid Glass siguen fijados en 110 sondas.
- **Contraste** — las tintas semánticas de tono, marca y running superan WCAG AA (4.5:1 texto, 3:1 marcas) en claro/oscuro sobre background, card y panel.
- **Versión** — `src/sg/version.ts`, `nsh.json` y ambos shells concuerdan (`sg-v1.8.1`).
- **Contratos del kit** — recorte/transformación de Progress, colocación reactiva de Toast, centrado de Dialog, movimiento nativo de Sheet, filas de menú, caret de Select, gradiente cónico de BorderBeam, bucles rAF de BlurText/SpotlightCard, relleno simétrico de FluidHighlight, cabecera temática de DataTable.
- **Lint de consumidor** — `lint-solid-glass.mjs --root <app>` marca importaciones crudas de `nsh/base` `Select`/`Combobox` en archivos UI del consumidor a favor de la capa Solid Glass.
- **Pin de upstream** — `theme/solid-glass.json` coincide con el hash CSS del upstream fijado y los recuentos de tokens.

## Mapa del repositorio

| Ruta | Qué es |
| --- | --- |
| `theme/solid-glass.json`, `theme/solid-glass.lock.json` | Tokens del upstream Solid Glass + pin de hash y notas de reconciliación |
| `src/sg/**` | **Capa pública**: materiales, movimiento, kit, AI elements, efectos, iconos, diseños, desenfoque progresivo, transición de página, versión |
| `src/sg/index.ts` | El único barrel público |
| `src/preview/**` | Manifiesto de Components Preview (113 entradas), renderizadores, specs y panel |
| `src/pages/**`, `src/shell/**`, `App.tsx` | Galería de demo y envoltorios de ventana (no forman parte de la versión pública) |
| `locales/**` | Textos bilingües de la demo (`en`, `zh-CN`) mediante `nsh/i18n` |
| `scripts/**` | Gates cuantificados, generadores de iconos/Lucide, scripts de captura y publicación de Pages |
| `research/**` | Matriz de plataformas, matriz de paridad AI, investigación ReactBits/Liquid Glass y sondas archivadas |
| `openspec/**` | Propuestas de cambio, specs y archivos de tareas |
| `docs/screenshots/**` | Capturas actuales del README, tomadas de una compilación en vivo |
| `INTEGRATION.md` | Contrato del consumidor: diseños, temas, sobrescrituras de marca, inventario, pines, notas de migración |
| `AGENTS.md` | Restricciones del repositorio y gate de compilación |

## Publicación (mantenedores)

GitHub Pages sirve la rama `gh-pages` en `nsh-solid-glass.jixoai.com`. `scripts/publish-pages.sh` reconstruye el paquete web y actualiza esa rama en un worktree temporal sin tocar tu rama con checkout:

```sh
scripts/publish-pages.sh --dry-run   # build, stage, verify; no commit or push
scripts/publish-pages.sh --no-push   # build and commit locally
scripts/publish-pages.sh             # build, commit and push origin gh-pages
```

GitHub Releases llevan `nsh-solid-glass-web.zip` (sitio estático en su raíz), `nsh-solid-glass-macos-arm64.zip` (app firmada ad-hoc) y `SHA256SUMS.txt`, compilados desde el commit etiquetado.

## Pines de runtime y upstream

- **Runtime NSH:** fijado en **0.10.1 (`b799cb0`)**, el release publicado. `nsh check`, `nsh test` y `nsh build` se ejecutan contra él; `scripts/check-nsh-release.mjs` informa de releases más nuevos para que el pin pueda volver a probarse antes de moverse. El archivo de tipos `nsh/base` de 0.10.1 declara 85 exportaciones de componentes (80 componentes JSX const, 4 componentes JSX de función y el módulo `AlertDialog`).
- **Tema Solid Glass:** transcrito desde [`deeplethe/solid-glass`](https://github.com/deeplethe/solid-glass) en el commit de `theme/solid-glass.lock.json` (blob SHA, SHA-256, recuentos de bytes/líneas, licencia y omisiones registrados). `src/sg/materials.ts` nunca codifica valores hex; los colores fluyen de `token()`.
- **Actualizar el pin del tema:** ejecuta `node scripts/check-upstream-pin.mjs --check` → inspecciona la deriva de tokens → `--update <commit-or-branch>` → reconcilia `theme/solid-glass.json` a mano (resuelve `var()`, sigue las notas de redondeo/omisión del lock) → ejecuta el gate de compilación completo → confirma lock + tema juntos.

## Atribución

- **Licencia del repositorio:** MIT, Copyright (c) 2026 jixoai — ver [LICENSE](LICENSE) y [NOTICE](NOTICE).
- **Tema Solid Glass:** [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass) (MIT). Tokens transcritos; no se distribuye ni importa CSS.
- **Componentes de agente/AI de Solid Glass:** trazados desde los propios componentes de agente MIT del upstream Solid Glass en el commit fijado; reconstruidos como TSX de nsh original en `src/sg/kit/ai.tsx` y `solid-ai.tsx`, sin copiar código fuente del upstream. Matriz de paridad: [`research/solid-glass-ai-parity.md`](research/solid-glass-ai-parity.md).
- **AI Elements:** inspiración de patrones y nomenclatura en [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements); cada componente es una implementación independiente en TSX de Solid Glass/nsh.
- **Efectos:** inspirados por [ReactBits](https://www.reactbits.dev/) (MIT + Commons Clause v1.0); reimplementados de forma nativa con Canvas, Shader y motion — sin código copiado, sin dependencia de React/Motion/GSAP/Three. Matriz: [`research/reactbits.md`](research/reactbits.md).
- **Controles Liquid Glass:** vocabulario de diseño estudiado en Liquid Glass UI (MIT) y Glass-HQ (MIT); TSX de nsh independiente sobre la API nativa `glassEffect`. Notas: [`research/liquid-glass.md`](research/liquid-glass.md).
- **SmoothUI:** ideas de timing de movimiento (ease-out quint, rango de 200–300 ms, foco de desenfoque) referenciadas en `src/sg/motion.ts`.
- **NSH:** [longbridge/nsh](https://github.com/longbridge/nsh), Apache-2.0. La tabla de iconos Lucide se genera desde el fijado `lucide-static` (ISC) mediante el propio script de este repositorio.
