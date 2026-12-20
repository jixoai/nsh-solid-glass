// The Solid Glass carousel kit.
//
// nsh/base's Carousel family is headless: Carousel owns the controlled index,
// looping, axis, swipe/wheel snapping, keyboard handling and focus handoff,
// while CarouselContent, CarouselItem, the previous/next controls and the
// pagination expose only parts. This module dresses those parts once from the
// theme tokens, the shared materials and the motion vocabulary, so a consumer
// composes a styled carousel instead of restyling every control by hand.
//
// The rules kept here, as everywhere in the kit:
// - colours come from `token()` (no hex), surfaces from `../materials`;
// - every radius is a superellipse through `corners()`, nested dots through
//   `concentric()`; every radius-derived style spreads `corners()` directly;
// - every state change carries `motion()`;
// - labels are props with overridable English defaults, never i18n imports.

import { token, type ViewStyle } from "nsh";
import {
  Carousel as BaseCarousel,
  CarouselContent as BaseCarouselContent,
  CarouselItem as BaseCarouselItem,
  CarouselNext as BaseCarouselNext,
  CarouselPagination as BaseCarouselPagination,
  CarouselPaginationItem as BaseCarouselPaginationItem,
  CarouselPrevious as BaseCarouselPrevious,
  type CarouselContentProps as BaseCarouselContentProps,
  type CarouselItemProps as BaseCarouselItemProps,
  type CarouselNextProps as BaseCarouselNextProps,
  type CarouselPaginationItemProps as BaseCarouselPaginationItemProps,
  type CarouselPaginationProps as BaseCarouselPaginationProps,
  type CarouselPreviousProps as BaseCarouselPreviousProps,
  type CarouselProps as BaseCarouselProps,
} from "nsh/base";
import { Icon } from "../Icon";
import { control, corners, hovered, panel, pressed, R, selected, well } from "../materials";
import { concentric, MOTION, motion } from "../motion";

// ---------------------------------------------------------------------------
// Shared pieces
// ---------------------------------------------------------------------------

/** The keyboard ring: an outline, so it never replaces a surface's shadow. */
const focusRing = (): ViewStyle => ({ outlineWidth: 2, outlineColor: token("focus-line"), outlineOffset: 1 });

/** A faded surface while a control has no press (first/last slide, or a past-last dot). */
const disabledFade: ViewStyle = { opacity: 0.4 };

/** The press of a small control: it sits down a hair and dims. */
const pressDown = (): ViewStyle => ({
  opacity: 0.82,
  scale: 0.97,
  ...motion(MOTION.fast, MOTION.float, "opacity, transform"),
});

/** The transition every interactive surface in the carousel carries. */
const interactive = () => motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity, transform");

/** A round clear-glass control, matching the kit's icon buttons. */
function controlSurface(): ViewStyle {
  return {
    ...control(),
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    ...corners(R.pill),
    ...interactive(),
  };
}

// ---------------------------------------------------------------------------
// Carousel, CarouselContent and CarouselItem
// ---------------------------------------------------------------------------

/** What `Carousel` takes: every base prop, including the controlled `index`. */
export type CarouselProps = BaseCarouselProps;

/**
 * The root of the Solid Glass carousel. It adds the default gap and a
 * positioned root for absolutely placed controls; `index`, `looping`, `axis`,
 * swipe, wheel, keyboard and focus behaviour stay with the native carousel.
 */
export function Carousel(props: CarouselProps) {
  return (
    <BaseCarousel
      {...props}
      accessibilityLabel={props.accessibilityLabel ?? "Carousel"}
      style={[{ position: "relative", gap: 10 }, props.style ?? {}]}
    />
  );
}

/** What `CarouselContent` takes: every base content prop. */
export type CarouselContentProps = BaseCarouselContentProps;

/**
 * The clipped viewport around the slides. It keeps the native scroll view's
 * snapping and hides overflowing slides behind a continuous-corner clip; the
 * size and track layout remain the caller's `style`/`class`.
 */
export function CarouselContent(props: CarouselContentProps) {
  return (
    <BaseCarouselContent
      {...props}
      style={[
        {
          ...corners(R.card),
          overflow: "hidden",
          ...motion(MOTION.slow, MOTION.ease, "backgroundColor, boxShadow"),
        },
        props.style ?? {},
      ]}
    />
  );
}

/** What `CarouselItem` takes: every base slide prop. */
export type CarouselItemProps = BaseCarouselItemProps;

/**
 * One slide as a Solid Glass panel: the card surface, continuous corners and
 * an overflow clip for its content. Sizing along the axis stays the caller's
 * `style`/`class` (full width, a basis share, a fixed height).
 */
export function CarouselItem(props: CarouselItemProps) {
  return (
    <BaseCarouselItem
      {...props}
      style={[
        {
          ...panel(),
          overflow: "hidden",
        },
        props.style ?? {},
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Previous / Next controls
// ---------------------------------------------------------------------------

/** What `CarouselPrevious` takes: every base prop; the label is overridable. */
export type CarouselPreviousProps = BaseCarouselPreviousProps;

/**
 * The previous-slide button: a round clear-glass SG control with the shared
 * hover, press, focus-visible and disabled treatments. The native control
 * owns the disabled state at the first slide (unless looping) and the press.
 */
export function CarouselPrevious(props: CarouselPreviousProps) {
  return (
    <BaseCarouselPrevious
      {...props}
      accessibilityLabel={props.accessibilityLabel ?? "Previous slide"}
      hoverStyle={[hovered(), props.hoverStyle]}
      activeStyle={[pressDown(), props.activeStyle]}
      disabledStyle={[disabledFade, props.disabledStyle]}
      focusVisibleStyle={[focusRing(), props.focusVisibleStyle]}
      style={[controlSurface(), props.style ?? {}]}
    >
      {props.children ?? <Icon name="chevron-left" size={15} tint={token("foreground")} />}
    </BaseCarouselPrevious>
  );
}

/** What `CarouselNext` takes: every base prop; the label is overridable. */
export type CarouselNextProps = BaseCarouselNextProps;

/**
 * The next-slide button, the same round glass control as the previous one.
 * The native control owns the disabled state at the last slide (unless
 * looping) and the press.
 */
export function CarouselNext(props: CarouselNextProps) {
  return (
    <BaseCarouselNext
      {...props}
      accessibilityLabel={props.accessibilityLabel ?? "Next slide"}
      hoverStyle={[hovered(), props.hoverStyle]}
      activeStyle={[pressDown(), props.activeStyle]}
      disabledStyle={[disabledFade, props.disabledStyle]}
      focusVisibleStyle={[focusRing(), props.focusVisibleStyle]}
      style={[controlSurface(), props.style ?? {}]}
    >
      {props.children ?? <Icon name="chevron-right" size={15} tint={token("foreground")} />}
    </BaseCarouselNext>
  );
}

// ---------------------------------------------------------------------------
// Pagination
// ---------------------------------------------------------------------------

/** The track around the pagination dots: a recessed, rounded control well. */
function paginationSurface(): ViewStyle {
  return {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    padding: 3,
    alignSelf: "center",
    ...well(),
    ...corners(R.control),
    ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
  };
}

/** What `CarouselPagination` takes: every base prop; the label is overridable. */
export type CarouselPaginationProps = BaseCarouselPaginationProps;

/**
 * The pagination group: a small recessed track that holds the dot items.
 * A caller passing `indicatorStyle`/`indicatorClass` still gets the native
 * travelling indicator on top of the items' selected glass dot.
 */
export function CarouselPagination(props: CarouselPaginationProps) {
  return (
    <BaseCarouselPagination
      {...props}
      accessibilityLabel={props.accessibilityLabel ?? "Choose a slide"}
      style={[paginationSurface(), props.style ?? {}]}
    />
  );
}

// ---------------------------------------------------------------------------
// PaginationItem
// ---------------------------------------------------------------------------

/** A dot: 8 pt, concentric with the 11 pt track inset by its 3 pt padding. */
const DOT_RADIUS = concentric(R.control, 3);

/** The resting dot: muted border ink on a round, continuous-corner target. */
function dotSurface(): ViewStyle {
  return {
    width: 8,
    height: 8,
    padding: 0,
    ...corners(DOT_RADIUS),
    backgroundColor: token("border"),
    ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity, transform"),
  };
}

/** The hover pane under the pointer. */
function dotHover(): ViewStyle {
  return {
    ...hovered(),
    ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
  };
}

/** The selected dot wears the one Solid Glass selected state. */
function dotSelected(): ViewStyle {
  return {
    ...selected(),
    ...corners(DOT_RADIUS),
    opacity: 1,
  };
}

/** What `CarouselPaginationItem` takes: every base prop; the label defaults to the slide. */
export type CarouselPaginationItemProps = BaseCarouselPaginationItemProps;

/**
 * One pagination item: a small clear-glass dot that selects its slide. The
 * native item reports `selected` to screen readers and applies the selected
 * pane while its slide shows; hover, active, focus-visible and disabled states
 * use the kit's shared treatments. The accessible label defaults to the
 * one-based slide number and is overridable.
 */
export function CarouselPaginationItem(props: CarouselPaginationItemProps) {
  return (
    <BaseCarouselPaginationItem
      {...props}
      accessibilityLabel={props.accessibilityLabel ?? `Slide ${props.index + 1}`}
      hoverStyle={[dotHover(), props.hoverStyle]}
      activeStyle={[pressed, props.activeStyle]}
      disabledStyle={[disabledFade, props.disabledStyle]}
      focusVisibleStyle={[focusRing(), props.focusVisibleStyle]}
      selectedStyle={[dotSelected(), props.selectedStyle]}
      style={[dotSurface(), props.style ?? {}]}
    />
  );
}
