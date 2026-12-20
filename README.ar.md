<div align="center">

# nsh-solid-glass

**Solid Glass — سمة shadcn/ui — أُعيد بناؤها كمكتبة مكوّنات NSH أصلية.**

إجابة حية وشاملة من البداية إلى النهاية على سؤال واحد: هل تستطيع سمة زجاجية مبنية بـ CSS أن تنجو خارج محرك متصفح؟
**نعم.** سمة واحدة، **244 مكوّنًا عامًا عبر 30 وحدة**، **3 أغلفة نوافذ أصلية**، **22 صفحة حية**، **113 مدخلًا تفاعليًا في Preview** — تُعرض بواجهات AppKit / Win32 / GTK / UIKit / Android الأصلية وWebAssembly. دون webview، ودون لقطات شاشة.

[العرض الحي](https://nsh-solid-glass.jixoai.com/) · [التنزيلات](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [عقد التكامل](INTEGRATION.md) · [سمة JSON](theme/solid-glass.json) · [الترخيص](LICENSE)

**اللغات**  
[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Русский](README.ru.md) · [Español](README.es.md) · العربية · [Português (Brasil)](README.pt-BR.md) · [Italiano](README.it.md)

**وقت التشغيل** NSH 0.10.1 (`b799cb0`) · **الإصدار** sg-v1.8.1 · **الترخيص** MIT

</div>

## لقطات الشاشة

| Components Preview — فاتح | Components Preview — داكن |
| --- | --- |
| ![Components Preview، السمة الفاتحة](docs/screenshots/preview-light.png) | ![Components Preview، السمة الداكنة](docs/screenshots/preview-dark.png) |
| **NativeShell — فاتح** | **UnifiedShell — داكن** |
| ![تخطيط NativeShell، السمة الفاتحة](docs/screenshots/native-shell-light.png) | ![تخطيط UnifiedShell، السمة الداكنة](docs/screenshots/unified-shell-dark.png) |
| **AI Elements — فاتح** | **Forms — فاتح** |
| ![AI Elements، السمة الفاتحة](docs/screenshots/ai-light.png) | ![Forms، السمة الفاتحة](docs/screenshots/forms-light.png) |
| **Effects — داكن** | **Progressive Blur — داكن** |
| ![Effects، السمة الداكنة](docs/screenshots/effects-dark.png) | ![Progressive Blur، السمة الداكنة](docs/screenshots/progressive-blur-dark.png) |

كل صورة هي بناء حي لهذا المستودع. لا شيء في أي صفحة هو محاكاة ثابتة.

## نظرة سريعة

| | |
| --- | --- |
| **الطبقة العامة** | `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`؛ نقطة تصدير واحدة في `src/sg/index.ts` |
| **مجموعة المكوّنات** | 244 مكوّنًا عامًا في 30 وحدة؛ كل تصدير مغطى بفهرس Preview الحي و`INTEGRATION.md` والاختبارات |
| **العرض الحي** | 22 صفحة؛ **Components Preview** هي الصفحة الرئيسية وفيها 113 مدخلًا للفهرس، ومحددات المتغيرات/الحالات، والوضع الفاتح/الداكن، وen/zh-CN |
| **الأغلفة** | `AppShell` (Glass Shell / Floating Canvas)، `NativeShell`، `UnifiedShell` |
| **المنصات** | macOS، Windows، Linux/GTK، iOS، Android، web؛ وGPUI وTUI كأهداف تضمين موثّقة |
| **التحقق** | 315 اختبارًا في 44 ملف اختبار؛ `nsh check`، و`nsh build`، وCI، وبوابات المستودع المكمّمة |
| **وقت التشغيل والإصدار** | nsh 0.10.1 (`b799cb0`)، الإصدار `sg-v1.8.1` |

## لماذا يوجد هذا

Solid Glass هي سمة shadcn/ui يستمد مظهرها من أربع قواعد:

1. **الصقل عند الحافة** — إطار، وشعرة داخلية، وحافة خارجية، وتلامس وظل؛ وليس تدرجًا عبر السطح أبدًا.
2. **ثقيلة لا هوائية** — رمادي محايد؛ التمويه يخفّف ما وراءه دون تضخيم لونه.
3. **العمق هو السماكة** — panel < card < popover؛ والأسطح الأكثر سماكة أكثر عتمة.
4. **حالة واحدة** — المرور فوق العنصر، والتحديد، والإبقاء مفتوحًا جميعها ترتدي نفس اللوحة الصغيرة من الزجاج الشفاف.

يعرض NSH واجهات أصلية بنموذج أنماط على شكل CSS. كل المكوّنات الأساسية موجودة: تحليل JSON للرموز مع `oklch()`، والألفا و`color-mix()`؛ و`boxShadow` متعدد الطبقات مع أطر inset؛ و`backdropFilter` مع تمويه تدريجي مقنّع؛ و`maskImage` والتدرجات والمرشحات والتحويلات والانتقالات؛ و`borderCurve: "continuous"` للزوايا الفائقة البيضوية.

الذي كان لا بد من إعادة بنائه هو **طبقة المكوّنات بلا رأس (headless)**: `nsh/base` يملك السلوك ويعرض الأجزاء، بينما كل لون ونصف قطر وسطح ونمط حالة مملوك للتطبيق. هذا المستودع هو تلك الطبقة، وتُصدر كواجهة عامة ذات إصدارات يمكن لتطبيقات NSH الأخرى تضمينها.

حدّان صريحان:

- **التراجع على المنصات.** Linux/GTK وGPUI لا يرسمان تمويه الخلفية، وGPUI يُسقط `maskImage`؛ وتشحن حزمة التمويه التدريجي تلوينًا صريحًا غير شفاف هناك (`mode: "fallback"`). ويستخدم Android 12+ المواد النظامية ويقرّب نصف قطر التمويه.
- **واجهات أغلفة Electron** (tray، والتحديث التلقائي، وIPC) مسار منفصل، وليست جزءًا من عرض الأنماط هذا.

## ما في الداخل

- **نظام المواد** — `theme/solid-glass.json` منسوخ من `deeplethe/solid-glass` الأصلي عند الإيداع المذكور في `theme/solid-glass.lock.json`؛ و`src/sg/materials.ts` يعرض كل وصفة سطح (`panel`، `popover`، `control`، `field`، `primary`، `ink`، `well`، `knob`، `selected`، `hovered`، `pressed`، `badge`، `toneInk`، …) و`corners(radius)`.
- **نظام الحركة** — `src/sg/motion.ts` يحتفظ بتوقيتات/منحنيات `MOTION` المشتركة، و`motion()`، و`concentric(outer, inset)`، و`popupMotion()`، و`blurReveal()`. تستخدم تنقلات الصفحات انتقالات العنصر المشترك في nsh 0.10 إضافةً إلى BlurIn/BlurOut زجاجي بمقدار 14 pt / 14 px / 280 ms.
- **مجموعة Solid Glass الكاملة** — الإجراءات، والعرض، والنماذج، والتنقل، والطبقات العائمة، والمجموعات البيانية، وأشرطة الأدوات، والقوائم، وأجزاء التخطيط:
  - **الإجراءات والعرض:** `Button`، `IconButton`، `Link`، `Toggle`، `ToggleGroup`، `Badge`، `Card`، `Avatar`/`AvatarGroup`، `Skeleton`، `Spinner`، `Alert`، `Empty`، `Table`، `Kbd`، `Separator`.
  - **النماذج:** `Input`، `Textarea`، `Label`، `FormField`، `Select`، `Combobox`، `Calendar`، `DatePicker`، `TimeField`، `ColorPicker`/`ColorArea`/`ColorSlider`/`ColorField`/`ColorSwatch`/`ColorEyeDropper`، `EmojiPicker`، إضافةً إلى `Switch`/`Checkbox`/`Radio`/`RadioGroup`/`NumberInput`/`OtpInput`/`Slider`/`Progress` الموحّدة.
  - **التنقل والطبقات العائمة:** `Tabs`، `Segmented`، `PanelTabs`، `Accordion`، `Collapsible`، `Breadcrumb`، `Pagination`، `ScrollArea`، `ResizablePanelGroup`، عائلة `Carousel`، عائلة `Toolbar`، `MenuBar`/`MenuButton`/`Submenu`، `AspectRatio`، `Drawer`، `Popover`، `Dialog`/`ConfirmDialog`، `DropdownMenu`، `ContextMenu`، `Sheet`، `HoverCard`، `Tooltip`، `Command`، `Toast`.
  - **المجموعات البيانية:** `DataTable`، `Tree`، `Scrollbar`، `TileGrid` — افتراضية حيث يدعمها وقت التشغيل، ومُسمّاة من الرموز، ولوحة المفاتيح والتحديد سليمان.
  - **عناصر الذكاء الاصطناعي (AI Elements):** `Bubble`، `Message`، `MessageScroller`، `Attachment`، `InputGroup`، `CodeBlock`، `Trace`، `Marker`، `Reasoning`، `Tool`، `ChainOfThought`، `Plan`، `Task`، `Queue`، `Sources`، `InlineCitation`، `Context`، `Confirmation`، `ModelSelector`، `Checkpoint`، `Suggestion`، `StackTrace`، `Subagent`، `Terminal`، `TestResults`، `FileTree`، `PromptInput`، `Chat`، إضافةً إلى أسطح وكيل Solid Glass الأصلية في `solid-ai.tsx` (`Composer`، `StepGroup`، `DiffView`، `AskCard`، `ContextRing`، `StatusGlyph`، `TurnStatus`، `TaskNotice`، `Tag`، `AgentPanel`، `Questionnaire`).
  - **المؤثرات:** `Aurora`، `Particles`، `BorderBeam`، `CountUp`، `BlurText`، `SpotlightCard` — تطبيقات أصلية بـ Canvas/Shader/الحركة.
  - **قطع الحركة:** `NumberFlow`، `BlurReveal`، `FluidHighlight`، `MorphSwitch`.
  - **عناصر تحكم Liquid Glass:** `LiquidButton`، `LiquidMenu` تستخدمان `glassEffect` الأصلي حيث يعرضه nsh (iOS 26+/macOS 27+/Android API 33+) وترجعان إلى عناصر تحكم Solid Glass في غير ذلك.
- **ثلاثة أغلفة نوافذ** على عقد تنقّل واحد — راجع [الطبقة العامة / التكامل](#الطبقة-العامة--التكامل).
- **واجهة عرض ثنائية اللغة** — كل نص مرئي يعيش في `locales/*.en.yml` و`*.zh-CN.yml` عبر `nsh/i18n`؛ و`LanguageSwitcher` جزء من كلا الغلافين. (`?lang=zh-CN` / `NSH_SG_LOCALE=zh-CN` يختار لغة الإطلاق.)
- **الأيقونات** — Lucide فقط، مولّدة من `lucide-static@1.61.0` المثبّتة إلى `src/sg/lucide.ts`؛ وأيقونة التطبيق ترسمها `GlassMark` من URI بيانات SVG مضمّن حتى تبني الوحدات الفرعية خارج جذر التطبيق بنظافة.

## الطبقة العامة / التكامل

الطبقة العامة هي `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`؛ و`src/sg/index.ts` هو مدخلها الوحيد. `src/pages/**`، و`src/shell/**`، و`src/preview/**` و`App.tsx` هي معرض العرض التوضيحي فقط.

ثبّتها كوحدة فرعية git عند وسم، واستورد ملف تصدير محليًا رفيعًا واحدًا:

```sh
git submodule add https://github.com/jixoai/nsh-solid-glass.git vendor/nsh-solid-glass
git -C vendor/nsh-solid-glass checkout sg-v1.8.1
git add .gitmodules vendor/nsh-solid-glass
git commit -m "vendor nsh-solid-glass at sg-v1.8.1"
```

العقد الكامل — اختيار التخطيط، وتجاوزات السمة/العلامة التجارية، وجرد المكوّنات، وتحذيرات المنصات/TUI، والتثبيتات، وشرائح الترحيل — هو [INTEGRATION.md](INTEGRATION.md).

### ثلاثة تخطيطات، عقد تنقّل واحد

- **`AppShell`** — Glass Shell / Floating Canvas. شريط `TitleBar` بعرض كامل، وذراع تنهار إلى أيقونات أو درج، ومرسى حالة برصف تدريجي، وبطاقة لوحة عائمة اختيارية (`floatingCanvas`، `floatingPanels`، `contentMode="fullBleed"`، `topBar`).
- **`NativeShell`** — Native Vibrancy. إطار واحد موحّد بنضارة مع أضواء حركة المرور في نطاق الشريط الجانبي، وشريط جانبي مجمّع بعرض 192 pt مع أعداد، وشريط جانبي قابل للطي، وإجراءات شريط أدوات بشكل كبسولة كاملة، وشريط تنقّل أفقي على Windows، وشريط سفلي للهاتف مع لوحة More.
- **`UnifiedShell`** — Unified Toolbar. لا شريط علوي؛ شريط جانبي بكامل الارتفاع (موسّع أو غير مثبّت — وليس ذراعًا مضغوطًا أبدًا) بجانب المحتوى الرئيسي، وعناصر تحكم النافذة الأصلية تطفو فوق اللوحة التي تملك حافة النافذة.

في كلا تخطيطي الشريط الجانبي الأيسر، يكون الشريط الجانبي/الذراع من مواد المنصة نفسها على macOS/Windows/iOS، مع تلوين الرموز والتمويه كتراجع على web/Linux/Android/terminal. يبدأ `Scroll` للتنقل عند الحافة العليا للشريط الجانبي تحت رأس علامة تجارية/بحث متراكب، مع حشو تمرير مطابق ومرصف تدريجي `sidebarBlur` علوي يغطي مساحة الرأس (اتفاقًا مع ممارسة Apple لحافة التمرير). `sidebarBlur="auto"` يثبّت مرصفات مقنّعة ثلاثية الطبقات فقط بينما يتجاوز التنقل المساحة؛ و`"always"` / `"off"` وضعان صريحان.

### زوايا متصلة وحركة

- **زوايا متصلة في كل مكان.** كل عرض له نصف قطر يحمل `borderCurve: "continuous"` في نمطه الخاص (`...corners(r)` من `src/sg/materials.ts`) أو `corner-squircle` على كل صنف `rounded`. نصف القطر المتداخلة متحدة المركز عبر `concentric(outer, inset)`. يفرض `scripts/check-corners.mjs` ذلك عبر `src/**` المتتبعة.
- **مفردات حركة واحدة.** المدد والمنحنيات تأتي من `MOTION`؛ وحروف الانتقال الخام محصورة في `motion.ts` و`page-transition.tsx`؛ وتقترن النوافذ المنبثقة بأنماط بدء/انتهاء أصلية؛ وتنتقل الصفحات عبر `PageStack` بحدود مشتركة وBlurIn/BlurOut متزاوجين. يفرض ذلك `scripts/check-motion.mjs`.

## دعم المنصات

المنصات المستهدفة هي **كل منصات NSH**: macOS، وWindows، وLinux/GTK، وiOS، وAndroid، وweb. GPUI وTUI أهداف تضمين موثّقة، وليست حزم تطبيقات. المادة هي نفسها في كل مكان؛ وكل خلفية ترسم ما تستطيعه وتقول ذلك. التفاصيل لكل منصة في [`research/platform-matrix-0.10.md`](research/platform-matrix-0.10.md).

| الهدف | تمويه الخلفية / المادة | الزوايا | إطار النافذة والمناطق الآمنة | الحالة |
| --- | --- | --- | --- | --- |
| **macOS 14+** | `backdropFilter` مقنّع بنصف القطر الدقيق؛ مواد نظامية `macos={{ backdrop }}`؛ Liquid Glass عبر `glassEffect` | متصلة أصلية | شريط عنوان مخفي + `TitleBar` أصلي؛ مساحة أضواء المرور عبر `titleBar()` | **مقيس** على هذا المضيف |
| **Web (WASM)** | `backdrop-filter` بـ CSS + `mask-image`؛ الأقرب إلى CSS المصدر | متصلة حيث يدعم Chromium `corner-shape` | لا إطار نافذة؛ شريط التطبيق + عرض الحاوية؛ `titleBar()` يُرجع 0 | **مقيس** على هذا المضيف |
| **Windows 10 1809+ / 11** | مرشحات CSS بما فيها الخلفية؛ `windows={{ backdrop }}` يحتاج نافذة شفافة (مضبوطة في `nsh.json`)؛ زوايا دائرية بنفس نصف القطر | دائرية | شريط عنوان مخفي + `TitleBar` أصلي؛ أزرار التسمية يمينًا؛ مناطق آمنة 0 | موثّق فقط |
| **Linux GTK 4.14+** | **دون تمويه خلفية**؛ `maskImage` وزوايا متصلة تُرسم؛ مرصف تراجع غير شفاف متجاوب | متصلة أصلية | شريط عنوان مخفي؛ تخطيط زخرفة GTK يضع الأزرار | موثّق فقط |
| **iOS 15+** | تمويه مقنّع بنصف القطر الدقيق؛ مواد نظامية `ios={{ backdropMaterial }}`؛ Liquid Glass على iOS 26+ | متصلة أصلية | لا إطار نافذة؛ شريط التطبيق + `safeAreaInsets().top`؛ حشوات notch/home | موثّق فقط |
| **Android 12+** | مواد نظامية من API 31، ونصف قطر التمويه مقيّد تقريبيًا؛ زوايا متصلة | متصلة أصلية | شريط التطبيق + حشوات أشرطة النظام والقطع | موثّق فقط |
| **GPUI embed** | **لا شيء**؛ `maskImage` والزوايا المتصلة تُسقط | دائرية | المضيف يملك النافذة والإطار والقوائم | هدف تضمين |
| **TUI** | لا شيء؛ خلايا فقط | غير مرسومة | لا إطار نافذة؛ تلوين تراجع غير شفاف | هدف تضمين |

المُتحقَّق منه على هذا المضيف يعني أن لقطات الشاشة والأوامر شُغّلت هنا: **macOS وweb**. تتبع Windows وLinux وiOS وAndroid أنواع ووثائق 0.10.1 المثبّتة ولا يُدّعى أنها متحقق منها.

## تشغيله محليًا

يتطلب NSH CLI (`nsh` 0.10.1 أو أحدث) وXcode لبناءات macOS الأصلية.

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
nsh package --target web -o .nsh/out              # static site: .nsh/out/NSH Solid Glass/
nsh package --target macos --sign - -o .nsh/out   # ad-hoc signed: .nsh/out/NSH Solid Glass.app
```

حزمة web هي موقع ثابت مكتفٍ ذاتيًا (`index.html` مع ملفات ذات تجزئة محتوى و`assets/`). حزمة macOS موقّعة بإجراء ad-hoc وغير موثّقة؛ إذا رفض Gatekeeper التشغيل الأول، فانقر بزر الفأرة الأيمن ← **فتح**، أو شغّل:

```sh
xattr -dr com.apple.quarantine "NSH Solid Glass.app"
```

يجب بناء حزم Windows وLinux على تلك المضيفات (`nsh package --target windows` / `--target linux`)؛ هذا المضيف macOS لا يستطيع البناء المتقاطع لها.

**مفاتيح إطلاق خاصة بالعرض فقط** (ليست API عامة):
`NSH_SG_PAGE`، `NSH_SG_APPEARANCE`، `NSH_SG_SHELL=native|unified`، `NSH_SG_RAIL=compact`، `NSH_SG_MOBILE=1`، `NSH_SG_LOCALE=en|zh-CN`;
مكافئات web: `?page=`، `?appearance=`، `?shell=native|unified`، `?rail=compact`، `?mobile=1`، `?lang=en|zh-CN`; روابط Preview العميقة: `?entry=Button&variant=primary&state=default&theme=dark`.

## التحقق وبوابات الجودة

كل ما يلي يعمل محليًا وفي GitHub Actions عند كل دفعة/طلب سحب:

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

ما تفرضه البوابات، باختصار:

- **الحياد** — لا معرّفات لمنتج سابق أو مجموعة خاصة في المسارات أو النصوص المتتبعة.
- **الزوايا** — منحنى متصل على كل نصف قطر؛ أنصاف قطر متداخلة متحدة المركز؛ لا حساب خام داخل `corners(...)`.
- **الأيقونات** — أيقونات تطبيق 1024 RGBA مع inset على macOS 824/1024؛ SVG العلامة التجارية المضمّن مطابق بالبايت لـ `assets/icon.svg`؛ لا استيرادات أصول ملفات في `src/sg/**`؛ جدول Lucide يطابق 1.61.0 المثبّتة.
- **الحركة** — لا حروف مدة/خاصية/توقيت انتقال خام خارج `motion.ts`/`page-transition.tsx`؛ توصيل `PageStack` في كلا التخطيطين.
- **i18n** — تكافؤ المفاتيح والعناصر النائبة en/zh-CN؛ لا نص JSX مرئي عارٍ في pages/preview/shell.
- **تغطية المجموعة** — كل تصدير عام يظهر في فهرس Preview و`INTEGRATION.md` وفي اختبار واحد على الأقل.
- **تكافؤ AI** — أنصاف أقطار وحشوات وفجوات وأحجام الخطوط وتصديرات AI الخاصة بـ Solid Glass الأصلي تبقى مثبّتة عند 110 فحوص.
- **التباين** — حِبر النغمة الدلالية والعلامة التجارية والتشغيل يجتاز WCAG AA (نص 4.5:1، علامات 3:1) في الفاتح/الداكن على الخلفية والبطاقة واللوحة.
- **الإصدار** — `src/sg/version.ts` و`nsh.json` وكلا الغلافين متوافقون (`sg-v1.8.1`).
- **عقود المجموعة** — قص/تحويل شريط التقدم، موضع toast المتجاوب، تمركز Dialog، حركة Sheet الأصلية، صفوف القوائم، سهم Select، تدرج BorderBeam المخروطي، حلقات rAF لـ BlurText/SpotlightCard، حشو FluidHighlight المتماثل، رأس DataTable المُسمّى.
- **لينت المستهلك** — `lint-solid-glass.mjs --root <app>` يبلّغ عن استيرادات `Select`/`Combobox` الخام من `nsh/base` في ملفات واجهة المستهلك لصالح طبقة Solid Glass.
- **تثبيت المنبع** — `theme/solid-glass.json` يطابق تجزئة CSS للمنبع المثبّت وأعداد الرموز.

## خريطة المستودع

| المسار | ما هو |
| --- | --- |
| `theme/solid-glass.json`, `theme/solid-glass.lock.json` | رموز Solid Glass الأصلية + تثبيت التجزئة وملاحظات المطابقة |
| `src/sg/**` | **الطبقة العامة**: المواد، الحركة، المجموعة، عناصر AI، المؤثرات، الأيقونات، التخطيطات، التمويه التدريجي، انتقال الصفحة، الإصدار |
| `src/sg/index.ts` | نقطة التصدير العامة الوحيدة |
| `src/preview/**` | فهرس Components Preview (113 مدخلًا)، والعرضون، والمواصفات، واللوحة |
| `src/pages/**`, `src/shell/**`, `App.tsx` | معرض العرض التوضيحي وأغلفة النوافذ (ليست جزءًا من الإصدار العام) |
| `locales/**` | نصوص العرض ثنائية اللغة (`en`، `zh-CN`) عبر `nsh/i18n` |
| `scripts/**` | بوابات مكمّمة، ومولّدات الأيقونات/Lucide، وسكربتات الالتقاط ونشر Pages |
| `research/**` | مصفوفة المنصات، ومصفوفة تكافؤ AI، وأبحاث ReactBits/Liquid Glass والفحوص المؤرشفة |
| `openspec/**` | مقترحات التغيير والمواصفات وأرشيف المهام |
| `docs/screenshots/**` | لقطات README الحالية، ملتقطة من بناء حي |
| `INTEGRATION.md` | عقد المستهلك: التخطيطات، والسمات، وتجاوزات العلامة التجارية، والجرد، والتثبيتات، وملاحظات الترحيل |
| `AGENTS.md` | قيود المستودع وبوابة البناء |

## النشر (للمشرفين)

يخدم GitHub Pages فرع `gh-pages` على `nsh-solid-glass.jixoai.com`. يعيد `scripts/publish-pages.sh` بناء حزمة web ويحدّث ذلك الفرع في worktree مؤقت دون لمس الفرع المخرج لديك:

```sh
scripts/publish-pages.sh --dry-run   # build, stage, verify; no commit or push
scripts/publish-pages.sh --no-push   # build and commit locally
scripts/publish-pages.sh             # build, commit and push origin gh-pages
```

تحمل إصدارات GitHub `nsh-solid-glass-web.zip` (موقع ثابت في جذره)، و`nsh-solid-glass-macos-arm64.zip` (تطبيق موقّع ad-hoc) و`SHA256SUMS.txt`، مبنية من الإيداع الموسوم.

## تثبيتات وقت التشغيل والمنبع الأصلي

- **وقت تشغيل NSH:** مثبّت على **0.10.1 (`b799cb0`)**، الإصدار المنشور. تُشغّل `nsh check` و`nsh test` و`nsh build` مقابله؛ ويبلّغ `scripts/check-nsh-release.mjs` عن الإصدارات الأحدث حتى يمكن إعادة اختبار التثبيت قبل الانتقال. ملف أنواع `nsh/base` في 0.10.1 يعلن 85 تصدير مكوّن (80 مكوّن JSX ثابت، و4 مكوّنات JSX دالة، ووحدة `AlertDialog`).
- **سمة Solid Glass:** منسوخة من [`deeplethe/solid-glass`](https://github.com/deeplethe/solid-glass) عند الإيداع في `theme/solid-glass.lock.json` (تجزئة blob، وSHA-256، وأعداد البايتات/الأسطر، والترخيص، والحذف مسجّلة). `src/sg/materials.ts` لا يثبّت قيم hex أبدًا؛ والألوان تتدفق من `token()`.
- **تحديث تثبيت السمة:** شغّل `node scripts/check-upstream-pin.mjs --check` ← افحص انحراف الرموز ← `--update <commit-or-branch>` ← طابق `theme/solid-glass.json` يدويًا (حلّ `var()`، واتبع ملاحظات التدوير/الحذف في القفل) ← شغّل بوابة البناء الكاملة ← أودع القفل + السمة معًا.

## الإسناد

- **ترخيص المستودع:** MIT، حقوق النشر (c) 2026 jixoai — راجع [LICENSE](LICENSE) و[NOTICE](NOTICE).
- **سمة Solid Glass:** [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass) (MIT). الرموز منسوخة؛ ولا يُشحن أي CSS أو يُستورد.
- **مكوّنات وكيل/AI في Solid Glass:** مستنسخة من مكوّنات وكيل MIT الخاصة بـ Solid Glass الأصلي عند الإيداع المثبّت؛ أعيد بناؤها كـ nsh TSX أصلي في `src/sg/kit/ai.tsx` و`solid-ai.tsx`، دون نسخ أي مصدر من المنبع. مصفوفة التكافؤ: [`research/solid-glass-ai-parity.md`](research/solid-glass-ai-parity.md).
- **AI Elements:** إلهام النمط والتسمية من [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements)؛ كل مكوّن هو تطبيق Solid Glass/nsh TSX مستقل.
- **المؤثرات:** مستوحاة من [ReactBits](https://www.reactbits.dev/) (MIT + Commons Clause v1.0)؛ أعيد تنفيذها أصليًا بـ Canvas وShader والحركة — دون نسخ مصدر، ودون تبعية React/Motion/GSAP/Three. المصفوفة: [`research/reactbits.md`](research/reactbits.md).
- **عناصر تحكم Liquid Glass:** مفردات التصميم مدروسة من Liquid Glass UI (MIT) وGlass-HQ (MIT)؛ nsh TSX مستقل على API `glassEffect` الأصلي. الملاحظات: [`research/liquid-glass.md`](research/liquid-glass.md).
- **SmoothUI:** أفكار توقيت الحركة (ease-out quint، نطاق 200–300 ms، تركيز التمويه) المشار إليها في `src/sg/motion.ts`.
- **NSH:** [longbridge/nsh](https://github.com/longbridge/nsh)، Apache-2.0. جدول أيقونات Lucide مولّد من `lucide-static` المثبّتة (ISC) بواسطة سكربت هذا المستودع نفسه.
