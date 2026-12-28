// A route change as a glass panel: paired BlurIn and BlurOut.
//
// Both public layouts render their page through `PageStack`. A navigation
// swaps the live page in the same update — so its title, text and controls are
// there at once — while nsh pairs the leaving and entering wrappers through
// `sharedBounds` / `sharedTransition` (a bounds morph and content crossfade
// over PAGE_SHARED). On top of that, both pages resolve over the same
// PAGE_MOTION_MS 280 ms balanced window: the new page focuses in from a 14 pt
// blur, 14 pt of travel and a 0.992 scale, while a short-lived, non-interactive
// clone of the leaving page stays on screen and defocuses out above it (14 pt
// blur, travel and 0.996 scale), so the old page is visibly paired with the new
// one instead of vanishing. The direction alternates each navigation: "down"
// enters from above and leaves downwards, "up" the other way, as
// fadeInDown/fadeOutDown and fadeInUp/fadeOutUp do.
//
// Pages that want a content-specific shared element can mark matching views on
// both pages with the same `sharedBounds` id; nsh pairs leaving and entering
// views in the keyed swap while the separate outgoing clone carries the
// visible BlurOut. A generic layout cannot infer which elements on two
// arbitrary pages correspond, so the wrapper pairing above is the shell's own
// shared element.
//
// The outgoing clone is a fresh `renderPage(previous)` instance: nsh 0.11.1
// has no live-tree snapshot, so the clone's component state starts fresh and
// its mount effects run once more for the ~280 ms exit; the live page is
// authoritative as soon as the swap commits. In classic scroll mode the
// layout passes its outer content scroll offset as `scrollY`; PageStack latches
// it at the start of the navigation and offsets the clone from the top by that
// amount so the leaving page stays visually where it was while the outer Scroll
// jumps to its top. A page that owns its own scroll (fill mode) starts the
// clone at that page's top.
//
// Reduced motion skips the clone and the timers entirely: the new page is
// placed, and the caller resets the scroll, at once. The effect tracks
// `reduceMotion()`, so switching it on mid-transition clears the timers and
// settles entering/outgoing at once. (nsh 0.11.1's test API exposes
// `reducedMotion` only at `open()`, so the settle rules live in the pure
// `settleSelection()` helper for unit tests.)

import { effect, reduceMotion, signal, untracked, View, type JSX } from "nsh";
import { MOTION, motion } from "./motion";
import { PageGroundProvider } from "./ground";

/** How long the entering panel takes to resolve, in ms. */
export const PAGE_MOTION_MS = 280;

/** How long the leaving clone takes to defocus, in ms. Paired with the
 * entering page's PAGE_MOTION_MS so both halves of the crossfade stay legible. */
export const PAGE_EXIT_MS = PAGE_MOTION_MS;

/** How far a page travels, in points, and how far it blurs. */
export const PAGE_TRAVEL = 14;
export const PAGE_BLUR = 14;

/** The shared-bounds crossfade runs over the same 280 ms balanced window as
 * the paired BlurIn/BlurOut, so the old wrapper is gone when the incoming page
 * lands. */
export const PAGE_SHARED = { type: "bezier" as const, duration: PAGE_MOTION_MS, bezier: [0.645, 0.045, 0.355, 1] as [number, number, number, number] };

/** The direction of one navigation: "down" enters from above, "up" from below. */
export type PageDirection = "down" | "up";

/** The next navigation runs the other way, so two in a row read as a rhythm. */
export function nextDirection(direction: PageDirection): PageDirection {
  return direction === "down" ? "up" : "down";
}

/** The style of a page wrapper in one phase of the transition. */
export function pageMotion(direction: PageDirection, phase: "rest" | "enter" | "exit") {
  if (phase === "rest") {
    return {
      opacity: 1,
      filter: "blur(0px)",
      translate: [0, 0] as [number, number],
      scale: 1,
      ...motion(PAGE_MOTION_MS, MOTION.move, "opacity, filter, transform"),
    };
  }
  const down = direction === "down";
  if (phase === "enter") {
    // fadeInDown starts above and moves down into place; fadeInUp the reverse.
    return {
      opacity: 0,
      filter: `blur(${PAGE_BLUR}px)`,
      translate: [0, down ? -PAGE_TRAVEL : PAGE_TRAVEL] as [number, number],
      scale: 0.992,
      ...motion(PAGE_MOTION_MS, MOTION.move, "opacity, filter, transform"),
    };
  }
  // fadeOutDown leaves downwards; fadeOutUp the reverse.
  return {
    opacity: 0,
    filter: `blur(${PAGE_BLUR}px)`,
    translate: [0, down ? PAGE_TRAVEL : -PAGE_TRAVEL] as [number, number],
    scale: 0.996,
    ...motion(PAGE_EXIT_MS, MOTION.move, "opacity, filter, transform"),
  };
}

/** The outgoing clone's top offset: the leaving page's outer scroll offset,
 * negated so the clone stays anchored where the page sat while the layout
 * resets the outer scroll to its top (the Scroll clips what is above the
 * viewport, as it did before the swap). */
export function cloneTop(scrollY: number) {
  const offset = Number.isFinite(scrollY) ? Math.max(0, scrollY) : 0;
  return offset === 0 ? 0 : -offset;
}

/** Where the reduced-motion settle puts the page selection: the id shown, the
 * next alternating direction and whether the route changed. Used by
 * `PageStack`'s `reduceMotion()` branch and unit-tested outside an app. */
export function settleSelection(id: string, last: string, direction: PageDirection) {
  if (id === last) return { last, direction, changed: false };
  return { last: id, direction: nextDirection(direction), changed: true };
}

/** What `PageStack` takes. */
export type PageStackProps = {
  /** The route id the caller is on. */
  activeId: string;
  /** Renders a page by id. With it, the leaving page is cloned for the BlurOut;
   * without it, the new content simply resolves in. The clone is a fresh
   * instance: nsh has no live-tree snapshot, so its state starts fresh and its
   * mount effects run once more for the ~280 ms exit. */
  renderPage?: (id: string) => JSX.Element;
  /** The page fallback for callers that pass only one rendered page. */
  children?: JSX.Element;
  /** The stack's test id. Default `sg-page-stack`. */
  testID?: string;
  /** Fill the caller's height instead of sizing to the page's content. The
   * stack, the page wrapper and the shared page view take `flex: 1`, so a page
   * can own its scrolling columns (a layout's fill content mode, e.g. `contentMode: "fill"`). Default
   * false: the stack stays as tall as its page, inside the layout's `Scroll`. */
  fill?: boolean;
  /** The outer content `Scroll`'s vertical offset in points, read when a
   * navigation starts (classic scroll mode). The layout resets that scroll to
   * its top; the outgoing clone is offset back by the latched amount so the
   * leaving page stays visually where it was for the exit. Omit it (or pass 0)
   * in fill mode, where pages own their scroll and the clone starts at its
   * top. Changes after the navigation starts are ignored. */
  scrollY?: number;
  /** The layers painted behind the page content (the floating canvas's `card`
   * fill), provided to every rendered page — the live page and the outgoing
   * clone — through `PageGroundProvider`. Omitted: the bare background. */
  ground?: () => readonly string[];
};

/**
 * The page body of a layout, with the shared-element pairing and the
 * BlurIn/BlurOut around it. Put it inside the layout's scrolling content
 * column; the layout owns the scroll reset and passes its offset as `scrollY`
 * so the outgoing clone keeps its visual anchor.
 */
export function PageStack(props: PageStackProps) {
  const shown = signal(props.activeId);
  const outgoing = signal<string | null>(null);
  const outgoingY = signal(0);
  const leaving = signal(false);
  const entering = signal(false);
  const animating = signal(false);
  const direction = signal<PageDirection>("up");
  const stretch = () => props.fill === true;

  // Plain variables: reading a signal inside the effect would make its own
  // writes re-run it and cancel the timers just started.
  let last = props.activeId;
  let currentDirection: PageDirection = "up";
  let timers: ReturnType<typeof setTimeout>[] = [];
  const clearTimers = () => {
    for (const timer of timers) clearTimeout(timer);
    timers = [];
  };
  // A style change in the same tick as the mount is not painted before the
  // next one, so the transition never starts. A short delay lets the initial
  // look commit (two display frames at 60 Hz).
  const afterPaint = (fn: () => void) => {
    timers.push(setTimeout(fn, 32));
  };

  effect(() => {
    const id = props.activeId;
    // The reduced-motion setting is tracked: turning it on mid-transition must
    // settle the page at once instead of leaving entering/outgoing set.
    if (reduceMotion()) {
      clearTimers();
      const settled = settleSelection(id, last, currentDirection);
      last = settled.last;
      if (settled.changed) {
        currentDirection = settled.direction;
        direction.set(currentDirection);
        shown.set(id);
      }
      entering.set(false);
      animating.set(false);
      leaving.set(false);
      outgoing.set(null);
      outgoingY.set(0);
      return clearTimers;
    }
    if (id === last) return;
    const previous = last;
    last = id;
    currentDirection = nextDirection(currentDirection);
    direction.set(currentDirection);
    shown.set(id);
    // Latch the outer scroll offset without subscribing this effect to it:
    // the layout's reset to 0 right after the swap must not restart the
    // transition (and would otherwise re-run the effect).
    const offset = untracked(() => props.scrollY ?? 0);
    outgoingY.set(offset);
    clearTimers();

    // The entering wrapper mounts in its blurred look; after the first paint
    // it resolves. The leaving clone mounts at rest, then defocuses out above
    // it, and is removed once its exit has run.
    entering.set(true);
    animating.set(false);
    if (props.renderPage) {
      outgoing.set(previous);
      leaving.set(false);
    }
    afterPaint(() => {
      animating.set(true);
      entering.set(false);
      if (!props.renderPage) return;
      leaving.set(true);
      timers.push(
        setTimeout(() => {
          outgoing.set(null);
          leaving.set(false);
          outgoingY.set(0);
        }, PAGE_EXIT_MS),
      );
    });
    return clearTimers;
  });

  // Both the live page(s) and the outgoing clone go through the same ground
  // provider: `renderPage` returns the page element, which is a child of the
  // provider here, so `pageGround()` reads the shell's layers inside every
  // rendered page (a provider mounted as `children` beside a `renderPage` is
  // ignored by PageStack and would be dead code).
  // The child is a lazy function: nsh evaluates a JSX element created in this
  // function body in the surrounding context, but a function child inside the
  // provider runs under the provider's context (measured: an eager page element
  // reads pageGround() as [] while `() => render(...)` reads the layers).
  const groundWrapped = (id: string): JSX.Element => {
    if (!props.ground) return props.renderPage ? props.renderPage(id) : props.children;
    return (
      <PageGroundProvider layers={props.ground}>
        {() => (props.renderPage ? props.renderPage(id) : props.children)}
      </PageGroundProvider>
    );
  };
  // A fresh array per read so Each sees the old key leave and the new arrive.
  const shownPages = () => [shown()];

  return (
    <View testID={props.testID ?? "sg-page-stack"} style={{ position: "relative", width: "100%", ...(stretch() ? { flex: 1, minHeight: 0 } : {}) }}>
      <View
        testID="sg-page"
        style={{
          opacity: entering() ? 0 : 1,
          filter: entering() ? `blur(${PAGE_BLUR}px)` : "blur(0px)",
          translate: [0, entering() ? (direction() === "down" ? -PAGE_TRAVEL : PAGE_TRAVEL) : 0],
          scale: entering() ? 0.992 : 1,
          ...(stretch() ? { flex: 1, minHeight: 0 } : {}),
          ...(animating()
            ? { transitionProperty: "opacity, filter, transform", transitionDuration: PAGE_MOTION_MS, transitionTimingFunction: MOTION.move }
            : {}),
        }}
      >
        {/* A keyed Each releases the old page row and inserts the new one in
            the same commit: nsh pairs the two `sharedBounds="sg-page"` views
            into one glass panel that morphs its bounds and crossfades its
            content. A persistent View would carry the prop but never pair. */}
        <Each of={shownPages()} key={(id: string) => id}>
          {(id) => (
            <View testID="sg-page-shared" sharedBounds="sg-page" sharedTransition={PAGE_SHARED} style={{ width: "100%", ...(stretch() ? { flex: 1, minHeight: 0 } : {}) }}>
              {groundWrapped(id())}
            </View>
          )}
        </Each>
      </View>

      <If when={props.renderPage !== undefined && outgoing() !== null}>
        <View
          testID="sg-page-outgoing"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            position: "absolute",
            // Anchored to the leaving page's outer scroll offset: the layout
            // resets the outer Scroll to its top in the same tick, and the
            // clone stays visually where the page was (the Scroll clips above
            // the viewport) while the entering page starts at the top.
            top: cloneTop(outgoingY()),
            left: 0,
            right: 0,
            // In fill mode the leaving clone covers the same column height as
            // the entering page; in scroll mode it keeps its natural height.
            ...(stretch() ? { bottom: 0 } : {}),
            pointerEvents: "none",
            zIndex: 1,
            ...pageMotion(currentDirection, leaving() ? "exit" : "rest"),
          }}
        >
          {outgoing() !== null ? groundWrapped(outgoing() as string) : null}
        </View>
      </If>
    </View>
  );
}
