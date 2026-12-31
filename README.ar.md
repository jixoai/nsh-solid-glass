<div align="center">

# nsh-solid-glass

**Solid Glass — سمة shadcn/ui — أُعيد بناؤها كمكتبة مكوّنات NSH أصلية.**

سمة واحدة، **281 مكوّنًا · 3 أغلفة نوافذ · 22 صفحة حيّة**، تُعرض باستخدام واجهات AppKit / Win32 / GTK / UIKit / Android الأصلية وWebAssembly. بلا webview، بلا محاكاة ثابتة.

[عرض حيّ](https://nsh-solid-glass.jixoai.com/) · [التنزيلات](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [التكامل](INTEGRATION.md) · [ملف JSON للسمة](theme/solid-glass.json)

**اللغات**  
[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Русский](README.ru.md) · [Español](README.es.md) · العربية · [Português (Brasil)](README.pt-BR.md) · [Italiano](README.it.md)

NSH 0.11.1 (`9b9260c`) · الإصدار `sg-v2.13.2` · MIT

</div>

## لغة التصميم

| Components Preview — فاتح | Controls — فاتح |
| --- | --- |
| ![Components Preview، السمة الفاتحة](docs/screenshots/preview-light.webp) | ![Controls، السمة الفاتحة](docs/screenshots/controls-light.webp) |
| **Forms — فاتح** | **Navigation — فاتح** |
| ![Forms، السمة الفاتحة](docs/screenshots/forms-light.webp) | ![Navigation، السمة الفاتحة](docs/screenshots/navigation-light.webp) |
| **Progressive Blur — فاتح** | **NativeShell — فاتح** |
| ![Progressive Blur، السمة الفاتحة](docs/screenshots/progressive-blur-light.webp) | ![NativeShell، السمة الفاتحة](docs/screenshots/native-shell-light.webp) |
| **Overlays — داكن** | **Components Preview — داكن** |
| ![Overlays، السمة الداكنة](docs/screenshots/overlays-dark.webp) | ![Components Preview، السمة الداكنة](docs/screenshots/preview-dark.webp) |
| **Collections — داكن** | **UnifiedShell — داكن** |
| ![Collections، السمة الداكنة](docs/screenshots/collections-dark.webp) | ![UnifiedShell، السمة الداكنة](docs/screenshots/unified-shell-dark.webp) |
| **AI Elements — داكن** | **Effects — داكن** |
| ![AI Elements، السمة الداكنة](docs/screenshots/ai-dark.webp) | ![Effects، السمة الداكنة](docs/screenshots/effects-dark.webp) |

كل صورة مأخوذة من بناء حيّ لهذا المستودع. **تنبيه صور قديمة:** اللقطات الاثنتا عشرة تسبق رأس الواجهة الموحّد (الشعار في الشريط العلوي)؛ يلزم إعادة التقاطها عند الإصدار التالي وليست جزءًا من تغيير الرأس الحالي.

## أبرز الميزات

- **مواد أصلية، سمة واحدة.** تأتي الألوان من `theme/solid-glass.json` عبر `token()`؛ وتتبع الأسطح وصفة الحافة في Solid Glass (إطار + خط شعري داخلي + حافة خارجية + تلامس + ظل)، ولا تدرّج عبر السطح. الترتيب حسب السماكة: Panel < card < popover.
- **مجموعة مكوّنات كاملة.** 281 مكوّنًا عامًا في 39 وحدة: إجراءات، عرض، نماذج (تاريخ/وقت، منتقي ألوان، إيموجي، OTP، رقم)، تنقّل، طبقات تراكب، مجموعات بيانات، أشرطة أدوات/قوائم، AI Elements، تأثيرات، بدائل HUD الصوتية، قطع حركة، وعناصر تحكّم Liquid Glass.
- **ثلاثة أغلفة نوافذ.** `AppShell` (Glass Shell / Floating Canvas)، و`NativeShell` (شفافية أصلية، شريط جانبي مجمّع، شريط سفلي للهاتف) و`UnifiedShell` (شريط أدوات موحّد، عناصر تحكّم أصلية عائمة للنوافذ).
- **زوايا متصلة وحركة موحّدة.** كل نصف قطر يحمل `borderCurve: "continuous"` (فائق البيضوية)؛ وتبقى أنصاف الأقطار المتداخلة متحدة المركز. كل المدد والمنحنيات من `MOTION`؛ وتبديل الصفحات يستخدم حدودًا مشتركة مع ضباب زجاجي مزدوج.
- **ضباب متدرّج.** ضباب خلفية متعدد الطبقات بقناع للرؤوس وشريط الإرساء وحواف الأشرطة الجانبية، مع منحدرات تلقائية واعية بالتمرير، وبديل معتم حيث لا يوجد ضباب خلفية.
- **أمانة المنصات.** macOS، وWindows، وLinux/GTK، وiOS، وAndroid، والويب؛ وGPUI وTUI هدفا تضمين موثّقان. تم قياس macOS وWindows والويب على أجهزة حقيقية؛ والمنصات الأخرى موثّقة فقط. على Windows 11 يفتح العرض نافذة Mica معتمة ومؤطرة (`<Window transparent={false} backdrop="window">` مع `capabilities.windows: true`)، فيرسم nsh أزراره الأصلية ويصبغ الأصداف الثلاثة مادة النافذة (`windowBackdrop="window"`) دون تمويه لكل عرض.
- **واجهة عرض ثنائية اللغة.** كل نص مرئي يعيش في `locales/*.en.yml` و`*.zh-CN.yml`، ويُبدّل وقت التشغيل عبر `nsh/i18n`.
- **بوابات كمّية.** 1062 اختبارًا في 81 ملفًا، إضافةً إلى بوابات المستودع (الزوايا، الحركة، i18n، تغطية المجموعة، التباين، تكافؤ AI، الإصدار، lint المستهلك، تثبيت المنبع) تعمل في CI.

## لمحة سريعة

| | |
| --- | --- |
| **المكوّنات** | 281 مكوّنًا عامًا في 39 وحدة · 140 مدخلًا تفاعليًا في Preview |
| **الصفحات** | 22 صفحة حيّة — الصفحة الرئيسية هي Components Preview |
| **الأغلفة** | `AppShell` · `NativeShell` · `UnifiedShell` |
| **الاختبارات** | 1062 في 81 ملفًا؛ `nsh check` · `nsh test` · `nsh build` في CI |
| **وقت التشغيل والإصدار** | nsh 0.11.1 (`9b9260c`) · `sg-v2.13.2` |

## تشغيله

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
```

يتطلب NSH CLI (`nsh` 0.11.1+). لاستخدام المجموعة، ثبّت هذا المستودع كوحدة git فرعية عند `sg-v2.13.2` واستورد `src/sg/index.ts`. العقد الكامل — التخطيطات، وتجاوزات السمة والعلامة التجارية، وجرد المكوّنات، ومصفوفة المنصات، والبوابات، وملاحظات الترحيل — في [INTEGRATION.md](INTEGRATION.md).

- **مستندات الوكلاء.** [مهارة المستهلك](skills/nsh-solid-glass/SKILL.md) · [llms.txt](llms.txt) · موقع المستندات [llms.txt](https://nsh-solid-glass.jixoai.com/llms.txt)

## روابط

- [INTEGRATION.md](INTEGRATION.md) — عقد المستهلك
- [مصفوفة المنصات](research/platform-matrix-0.10.md)
- [معيار أيقونة التطبيق: Vitro (Liquid Glass بشكل squircle على macOS)](docs/ICONS.md)
- [تكافؤ AI](research/solid-glass-ai-parity.md) · [Effects](research/reactbits.md) · [Liquid Glass](research/liquid-glass.md)
- [الإصدارات](https://github.com/jixoai/nsh-solid-glass/releases) · [العرض الحيّ](https://nsh-solid-glass.jixoai.com/)

## الإسناد

MIT © 2026 jixoai — راجع [LICENSE](LICENSE) و[NOTICE](NOTICE). نُسخت السمة من [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass) (MIT)؛ ومكوّنات AI مستنسخة من Solid Glass المنبع عند الالتزام المثبّت؛ والتأثيرات مستوحاة من [ReactBits](https://www.reactbits.dev/)؛ وأنماط AI مستوحاة من [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements)؛ ووقت التشغيل [longbridge/nsh](https://github.com/longbridge/nsh) (Apache-2.0).
