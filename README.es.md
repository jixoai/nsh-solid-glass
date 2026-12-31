<div align="center">

# nsh-solid-glass

**Solid Glass — un tema de shadcn/ui — reconstruido como biblioteca nativa de componentes NSH.**

Un tema, **281 componentes · 3 shells de ventana · 22 páginas en vivo**, renderizados con vistas nativas de AppKit / Win32 / GTK / UIKit / Android y WebAssembly. Sin webview, sin maquetas estáticas.

[Demo en vivo](https://nsh-solid-glass.jixoai.com/) · [Descargas](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [Integración](INTEGRATION.md) · [Tema JSON](theme/solid-glass.json)

**Idiomas**  
[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Русский](README.ru.md) · Español · [العربية](README.ar.md) · [Português (Brasil)](README.pt-BR.md) · [Italiano](README.it.md)

NSH 0.11.1 (`9b9260c`) · versión `sg-v2.13.2` · MIT

</div>

## Lenguaje de diseño

| Vista previa de componentes — claro | Controles — claro |
| --- | --- |
| ![Vista previa de componentes, tema claro](docs/screenshots/preview-light.webp) | ![Controles, tema claro](docs/screenshots/controls-light.webp) |
| **Formularios — claro** | **Navegación — claro** |
| ![Formularios, tema claro](docs/screenshots/forms-light.webp) | ![Navegación, tema claro](docs/screenshots/navigation-light.webp) |
| **Desenfoque progresivo — claro** | **NativeShell — claro** |
| ![Desenfoque progresivo, tema claro](docs/screenshots/progressive-blur-light.webp) | ![NativeShell, tema claro](docs/screenshots/native-shell-light.webp) |
| **Superposiciones — oscuro** | **Vista previa de componentes — oscuro** |
| ![Superposiciones, tema oscuro](docs/screenshots/overlays-dark.webp) | ![Vista previa de componentes, tema oscuro](docs/screenshots/preview-dark.webp) |
| **Colecciones — oscuro** | **UnifiedShell — oscuro** |
| ![Colecciones, tema oscuro](docs/screenshots/collections-dark.webp) | ![UnifiedShell, tema oscuro](docs/screenshots/unified-shell-dark.webp) |
| **Elementos de IA — oscuro** | **Efectos — oscuro** |
| ![Elementos de IA, tema oscuro](docs/screenshots/ai-dark.webp) | ![Efectos, tema oscuro](docs/screenshots/effects-dark.webp) |

Cada imagen es una compilación en vivo de este repositorio. **Aviso de capturas obsoletas:** las 12 capturas son anteriores al encabezado unificado de las shells (la marca en la barra superior); deben recapturarse en la próxima versión y no forman parte de este cambio de encabezado.

## Aspectos destacados

- **Materiales nativos, un solo tema.** Los colores provienen de `theme/solid-glass.json` mediante `token()`; las superficies siguen la receta de borde de Solid Glass (borde + línea interior fina + borde exterior + contacto + sombra), nunca un degradado sobre toda la cara. Panel < tarjeta < popover según el grosor.
- **Kit de componentes completo.** 281 componentes públicos en 39 módulos: acciones, visualización, formularios (fecha/hora, selector de color, emoji, OTP, número), navegación, superposiciones, colecciones de datos, barras de herramientas/menús, elementos de IA, efectos, primitivas HUD, piezas de movimiento y controles de Liquid Glass.
- **Tres shells de ventana.** `AppShell` (Glass Shell / Floating Canvas), `NativeShell` (vibrancia nativa, barra lateral agrupada, barra inferior en teléfono) y `UnifiedShell` (barra de herramientas unificada, controles nativos flotantes de ventana).
- **Esquinas continuas y movimiento compartido.** Cada radio lleva `borderCurve: "continuous"` (superelipse); los radios anidados siguen siendo concéntricos. Todos los tiempos y curvas provienen de `MOTION`; los cambios de página usan límites compartidos con un desenfoque de cristal emparejado.
- **Desenfoque progresivo.** Desenfoque de fondo enmascarado en varias capas para encabezados, docks y bordes de la barra lateral, con rampas automáticas según el desplazamiento y un respaldo opaco donde no existe desenfoque de fondo.
- **Honestidad de plataforma.** macOS, Windows, Linux/GTK, iOS, Android y web; GPUI y TUI son objetivos de integración documentados. macOS, Windows y web se midieron en hosts reales; las demás plataformas solo están documentadas. En Windows 11 la demo abre una ventana Mica opaca y enmarcada (`<Window transparent={false} backdrop="window">` con `capabilities.windows: true`), así nsh dibuja sus botones de título nativos y los tres shells tiñen el material de ventana (`windowBackdrop="window"`) sin desenfoque por vista.
- **Interfaz de demo bilingüe.** Cada cadena visible vive en `locales/*.en.yml` y `*.zh-CN.yml`, y se cambia en tiempo de ejecución mediante `nsh/i18n`.
- **Puertas cuantificadas.** 1062 pruebas en 81 archivos más las puertas del repositorio (esquinas, movimiento, i18n, cobertura del kit, contraste, paridad de IA, versión, lint para consumidores, pin de upstream) se ejecutan en CI.

## De un vistazo

| | |
| --- | --- |
| **Componentes** | 281 componentes públicos en 39 módulos · 140 entradas interactivas de Preview |
| **Páginas** | 22 páginas en vivo — Vista previa de componentes es la página de inicio |
| **Shells** | `AppShell` · `NativeShell` · `UnifiedShell` |
| **Pruebas** | 1062 en 81 archivos; `nsh check` · `nsh test` · `nsh build` en CI |
| **Entorno y versión** | nsh 0.11.1 (`9b9260c`) · `sg-v2.13.2` |

## Ejecutarlo

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
```

Requiere la CLI de NSH (`nsh` 0.11.1+). Para consumir el kit, fija este repositorio como submódulo git en `sg-v2.13.2` e importa `src/sg/index.ts`. El contrato completo — diseños, sobrescrituras de tema y marca, inventario de componentes, matriz de plataformas, puertas y notas de migración — está en [INTEGRATION.md](INTEGRATION.md).

- **Docs de agente.** [Skill del consumidor](skills/nsh-solid-glass/SKILL.md) · [llms.txt](llms.txt) · Sitio docs [llms.txt](https://nsh-solid-glass.jixoai.com/llms.txt)

## Enlaces

- [INTEGRATION.md](INTEGRATION.md) — contrato para consumidores
- [Matriz de plataformas](research/platform-matrix-0.10.md)
- [Estándar de icono de app: Vitro (squircle Liquid Glass de macOS)](docs/ICONS.md)
- [Paridad de IA](research/solid-glass-ai-parity.md) · [Efectos](research/reactbits.md) · [Liquid Glass](research/liquid-glass.md)
- [Versiones](https://github.com/jixoai/nsh-solid-glass/releases) · [Demo en vivo](https://nsh-solid-glass.jixoai.com/)

## Atribución

MIT © 2026 jixoai — consulta [LICENSE](LICENSE) y [NOTICE](NOTICE). Tema transcrito de [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass) (MIT); componentes de IA trazados del Solid Glass de upstream en el commit fijado; efectos inspirados en [ReactBits](https://www.reactbits.dev/); patrones de IA inspirados en [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements); entorno de ejecución [longbridge/nsh](https://github.com/longbridge/nsh) (Apache-2.0).
