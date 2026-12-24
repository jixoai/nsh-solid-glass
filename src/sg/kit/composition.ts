// IME composition gate for the composer inputs: Composer (solid-ai.tsx) and
// PromptInput (ai.tsx).
//
// Measured on nsh 0.11.0 (02c8f4f), headless:
// - `app.compose(selector, "ni")` fires `onCompositionChange({ composing:
//   true, text: "ni" })`; `onChange` and `onSubmit` do not fire and the
//   value is unchanged.
// - A keyboard Enter during an active composition is consumed natively by
//   the input as the IME's commit gesture: the composition ends, the
//   composed text reaches `onChange`, and `onSubmit` does NOT fire.
// - A programmatic submit (`app.submit`, the return key's `submitBehavior`)
//   during a composition ends the composition synchronously and THEN fires
//   `onSubmit` with the value already committed — so a submit arriving now
//   is in the same turn as `onCompositionChange(false)`.
// - A press of an app-drawn send control during a composition leaves the
//   composition open and fires `onSubmit` synchronously.
//
// So nsh suppresses Enter-to-send natively, but NOT a programmatic submit
// or a send-button press while composing. This gate keeps `onSubmit` from
// firing for a turn that includes a composition end: the end event clears
// the exposed `composing` state immediately and defers the submit gate to
// the next macrotask, so the submit callback in the same turn still sees
// `blocked() === true`, while a later send after the commit works normally.

import { cleanup, signal, type Accessor } from "nsh";

export interface CompositionGate {
  /** True while an input method is composing. */
  composing: Accessor<boolean>;
  /** Composing, or a composition that ended in the same turn: a submit now
   *  belongs to the IME gesture, not a send. */
  blocked: Accessor<boolean>;
  /** Boolean handler for kit props that report the flag (`InputGroupInput`,
   *  `InputGroupTextarea`, `ComposerProps.onCompositionChange`). */
  handler: (composing: boolean) => void;
  /** Raw `nsh/base` `Input.onCompositionChange` event handler. */
  eventHandler: (event: { composing: boolean; text: string }) => void;
}

/** Gate a composer's submit path on nsh's IME composition events. Call it in
 * the component body; it registers its own timer cleanup. */
export function compositionGate(onChange?: (composing: boolean) => void): CompositionGate {
  const active = signal(false);
  let pendingEnd = false;
  let endTimer: ReturnType<typeof setTimeout> | null = null;
  const cancelEnd = () => {
    if (endTimer !== null) {
      clearTimeout(endTimer);
      endTimer = null;
    }
    pendingEnd = false;
  };
  cleanup(cancelEnd);
  const setActive = (next: boolean) => {
    if (active() === next) return;
    active.set(next);
    onChange?.(next);
  };
  const handler = (composing: boolean) => {
    if (composing) {
      cancelEnd();
      setActive(true);
      return;
    }
    if (!active()) return;
    // Report the end immediately; keep the submit gate for this turn only.
    pendingEnd = true;
    if (endTimer !== null) clearTimeout(endTimer);
    endTimer = setTimeout(() => {
      endTimer = null;
      pendingEnd = false;
    }, 0);
    setActive(false);
  };
  return {
    composing: () => active(),
    blocked: () => active() || pendingEnd,
    handler,
    eventHandler: (event) => handler(event.composing),
  };
}
