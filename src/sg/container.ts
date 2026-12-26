// Container queries for the demo layer.
//
// nsh 0.11.1 has no CSS `@container` style prop, so a component answers its
// own width instead of the window's: attach `onLayout`, keep the measured
// width in a signal, and branch on it where the styles are read. The result is
// a real container query — the same component laid out in a 240 pt card and a
// 900 pt column adapts independently, even in one wide window.
//
// Call once per component body (the body runs once in nsh); read `width()`,
// `narrow()` or `atLeast()` inside JSX style expressions so the values follow
// a resize. This is an internal helper shared by `Section` in the public kit
// and the demo pages; it is intentionally not exported from `src/sg/index.ts`.

import { type Accessor, signal } from "nsh";

export type ContainerQuery = {
  /** The container's measured width in points (0 until its first layout). */
  readonly width: Accessor<number>;
  /** Attach to the measured `View`'s `onLayout`. */
  readonly onLayout: (event: { bounds: { size: { width: number } } }) => void;
  /** Whether the container is narrower than `breakpoint`. A width of 0 (no
   * layout yet) is treated as wide so the first frame keeps the desktop shape
   * instead of flashing the compact one. */
  narrow: (breakpoint?: number) => boolean;
  /** Whether the container is at least `breakpoint` wide. */
  atLeast: (breakpoint: number) => boolean;
};

/** Measure a container's own width. */
export function containerQuery(initialWidth = 0): ContainerQuery {
  const width = signal(initialWidth);
  return {
    width,
    onLayout: ({ bounds }) => {
      const next = bounds.size.width;
      if (Math.abs(next - width()) > 0.5) width.set(next);
    },
    narrow: (breakpoint = 640) => width() > 0 && width() < breakpoint,
    atLeast: (breakpoint: number) => width() >= breakpoint,
  };
}

/** A row that becomes a column below `breakpoint`; `gap` stays the same. */
export function responsiveRow(query: ContainerQuery, breakpoint = 640): object {
  return {
    flexDirection: query.narrow(breakpoint) ? "column" : "row",
    alignItems: query.narrow(breakpoint) ? "stretch" : "flex-start",
  };
}

/** Fill the container's width while it is narrow. */
export function fullWhenNarrow(query: ContainerQuery, breakpoint = 640): object {
  return query.narrow(breakpoint) ? { width: "100%", minWidth: 0, flexBasis: "auto" } : {};
}

/** Drop a fixed minimum width once the container cannot hold it. */
export function fluidMinWidth(query: ContainerQuery, breakpoint = 640, minWidth = 0): object {
  return query.narrow(breakpoint) ? { minWidth, flexBasis: "auto" } : {};
}
