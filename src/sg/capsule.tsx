// The capsule group context: a selected action inside a toolbar pill capsule
// follows the capsule's inner curve.
//
// NativeShell's `toolbarLeading`/`toolbarActions` slots sit in a pill capsule
// (`corners(999)`, 3 pt horizontal / 2 pt vertical padding). A `selected`
// `Btn`/`IconButton` passed in as plain JSX normally wears `selected()` with
// its own `corners(R.control)` 11 pt radius, so the highlight is an 11 pt
// rounded rect floating inside the pill. The capsule wrapper provides this
// context (`CapsuleGroupProvider`); `Btn` and the kit `Button`/`IconButton`
// read `inCapsule()` and replace their radius with `capsuleSelectedRadius()` —
// `concentric(R.pill, CAPSULE_PAD)` (996, a pill) — on every button inside the
// capsule (selected and unselected alike), so the selected pane and the hover
// fill both track the capsule outline instead of an 11 pt rounded rect.
// Outside a capsule (the default `false`) nothing changes.
//
// This module is internal (not exported from the barrel) and has no imports
// from `shell-core`, `ui` or `kit/base`, so the context can be imported from
// all of them without a cycle.

import { context as createContext, type JSX } from "nsh";
import { R } from "./materials";
import { concentric } from "./motion";

/** The capsule's horizontal padding: the inset between the pill's outer edge
 * and a nested selected pane (`concentric(999, 3)`). */
export const CAPSULE_PAD = 3;

/** Whether the current subtree sits inside a pill capsule. Default `false`
 * (outside any capsule, every button keeps its own radius). */
export const CapsuleGroupContext = createContext<boolean>(false);

/** Whether the current subtree is inside a capsule provider. Call inside a
 * style binding (the context read follows the enclosing provider). */
export function inCapsule(): boolean {
  return CapsuleGroupContext();
}

/** The button radius inside a capsule: the pill's inner curve
 * (`concentric(R.pill, CAPSULE_PAD)` = 996, effectively a pill). Applied to
 * every capsule button (selected and unselected) so the selected pane and the
 * hover fill share the pill outline. */
export function capsuleSelectedRadius(): number {
  return concentric(R.pill, CAPSULE_PAD);
}

/** Provide the capsule context to the buttons inside a toolbar capsule.
 * Spread the selected radius with `corners(capsuleSelectedRadius())` in the
 * button style; the provider itself carries no style. */
export function CapsuleGroupProvider(props: { children?: JSX.Element }) {
  return <CapsuleGroupContext.Provider value={true}>{props.children}</CapsuleGroupContext.Provider>;
}
