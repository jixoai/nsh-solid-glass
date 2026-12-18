import type { JSX } from "nsh";
import { ComponentsPreviewPanel } from "../preview/ComponentsPreviewPanel";

/** The Components Preview route: a thin page wrapper so the panel itself stays
 * importable on its own (no nav, no shell, no page registry dependency). */
export function ComponentsPreviewPage(): JSX.Element {
  return <ComponentsPreviewPanel />;
}
