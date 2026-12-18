// Standalone mount for the preview package.
//
// `nsh test src/preview` treats a directory as an app root only when it has an
// App.tsx; this file is that root, and it also makes the panel runnable on its
// own (`nsh run src/preview/App.tsx --target web`). The production app mounts
// the panel through src/pages/ComponentsPreview.tsx; neither entry imports the
// other.
import { mount } from "nsh";
import { ComponentsPreviewPanel } from "./ComponentsPreviewPanel";

mount(ComponentsPreviewPanel);
