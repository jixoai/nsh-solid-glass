// Demo-only lazy loading plumbing shared by the page registry and the
// Components Preview registry.
//
// Each registry maps its entries to dynamic `import()` modules; this module
// wraps a loader in a resource that starts the import on first render (or on
// an intent preload), caches the resolved value, retries after a failed import,
// and renders the Solid Glass loading pane while pending. The pane is shared by
// both registries: kit `Spinner` (lg, 22 pt) + a localized label passed by the
// caller, a polite status role, a delayed reveal so an instant load never
// flashes, and reduced-motion static display.
//
// Not part of the public layer (`src/sg/index.ts`): the demo only.

import { effect, reduceMotion, signal, Text, token, View, type JSX } from "nsh";
import { Spinner } from "./sg/kit/base";
import { corners, R } from "./sg/materials";
import { MOTION, motion } from "./sg/motion";

/** How long a pending load waits before the loading pane fades in, in ms: an
 * instant (native or preloaded) import never flashes the pane. */
export const LOADING_REVEAL_DELAY = 140;

/** The default testID prefix of the page loading pane. */
export const PAGE_LOADING_TESTID = "sg-page-loading";

/** The default testID prefix of the preview specimen loading pane. */
export const PREVIEW_LOADING_TESTID = "preview-loading";

export type LazyResource<T> = {
  /** Starts the import (or returns the cached value); never rejects: a failure
   * resets the in-flight state so the next render/intent retries. */
  preload: () => Promise<T | undefined>;
  /** First-render hook: starts the import, or retries it after a failure. */
  start: () => void;
  /** The loaded value, or undefined while pending. */
  peek: () => T | undefined;
  /** Reactive: true once the value is loaded. */
  ready: () => boolean;
  /** Reactive: the last failure message, or "". */
  error: () => string;
  /** Forgets the value and failure (used by tests). */
  reset: () => void;
};

/** One import resource: idempotent in-flight sharing, cached resolved value,
 * failure reset for retry. */
export function createLazyResource<T>(load: () => Promise<T>): LazyResource<T> {
  let value: T | undefined;
  let inflight: Promise<T | undefined> | undefined;
  const ready = signal(false);
  const failure = signal("");
  const preload = (): Promise<T | undefined> => {
    if (value !== undefined) return Promise.resolve(value);
    if (inflight) return inflight;
    const attempt = load().then(
      (loaded) => {
        value = loaded;
        inflight = undefined;
        failure.set("");
        ready.set(true);
        return loaded;
      },
      (error) => {
        inflight = undefined;
        failure.set(String(error));
        return undefined;
      },
    );
    inflight = attempt;
    return attempt;
  };
  return {
    preload,
    start: () => {
      void preload();
    },
    peek: () => value,
    ready: () => ready(),
    error: () => failure(),
    reset: () => {
      value = undefined;
      inflight = undefined;
      failure.set("");
      ready.set(false);
    },
  };
}

export type LazyLoadingProps = {
  /** The localized label of the pane (read inside JSX, so language switches
   * follow). */
  label: () => string;
  /** Test id prefix: the wrapper is `${testID}`, the label `${testID}-label`,
   * the spinner `${testID}-spinner`. */
  testID?: string;
  /** Reveal delay in ms; defaults to LOADING_REVEAL_DELAY. */
  delay?: number;
  style?: object;
};

function reduced(): boolean {
  try {
    return Boolean(reduceMotion());
  } catch {
    return false;
  }
}

/**
 * The Solid Glass loading pane: kit `Spinner` (lg, 22 pt) + the localized
 * label, a polite `status` live region, a delayed fade-in so a fast load never
 * flashes, and reduced-motion static display (shown at once, no delay timer).
 */
export function LazyLoading(props: LazyLoadingProps) {
  const prefix = () => props.testID ?? PAGE_LOADING_TESTID;
  const shown = signal(reduced());
  effect(() => {
    if (shown()) return;
    if (reduced()) {
      shown.set(true);
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      timer = setTimeout(() => shown.set(true), props.delay ?? LOADING_REVEAL_DELAY);
    } catch {
      shown.set(true);
    }
    return () => {
      if (timer !== undefined) clearTimeout(timer);
    };
  });
  return (
    <View
      testID={prefix()}
      role="status"
      accessibilityLabel={props.label()}
      accessibilityLiveRegion="polite"
      style={[
        {
          width: "100%",
          minHeight: 220,
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
          padding: 24,
          boxSizing: "border-box",
          backgroundColor: token("background"),
          ...corners(R.card),
          boxShadow: `inset 0 1px 0 ${token("glass-rim")}, 0 0 0 1px ${token("border")}`,
        },
        { opacity: shown() ? 1 : 0, ...motion(MOTION.base, MOTION.ease, "opacity") },
        props.style ?? {},
      ]}
    >
      <Spinner testID={`${prefix()}-spinner`} size="lg" decorative tint={token("muted-foreground")} />
      <Text testID={`${prefix()}-label`} style={{ fontSize: 12.5, color: token("muted-foreground") }}>{props.label()}</Text>
    </View>
  );
}

export type LazyOptions = {
  /** The localized label shown in the loading pane. */
  label: () => string;
  /** The loading pane's test id prefix; defaults to `sg-page-loading`. */
  testID?: string;
  /** Override the reveal delay in ms. */
  delay?: number;
};

/**
 * A lazy page/panel renderer without props: returns a stable function that
 * starts `resource` on first render, shows the Solid Glass loading pane until
 * the import resolves, then renders `select(loaded)`. The loaded value is
 * cached, so a second render (including PageStack's outgoing clone) is
 * instant.
 */
export function lazyView<T>(resource: LazyResource<T>, select: (value: T) => JSX.Element, options: LazyOptions): () => JSX.Element {
  const prefix = () => options.testID ?? PAGE_LOADING_TESTID;
  const Content = () => select(resource.peek() as T);
  return function LazyView() {
    resource.start();
    return (
      <If when={resource.ready()} else={<LazyLoading label={options.label} testID={prefix()} delay={options.delay} />}>
        <Content />
      </If>
    );
  };
}

/**
 * A lazy component that takes props (the preview specimens): one stable
 * function per entry id; starts `resource` on first render, shows the loading
 * pane until the group import resolves, then calls `select(loaded, props)`.
 * Props are read by the resolved specimen at mount, and the preview panel
 * remounts the wrapper per scenario as before.
 */
export function lazyComponent<T, P>(
  resource: LazyResource<T>,
  select: (value: T, props: P) => JSX.Element,
  options: LazyOptions,
): (props: P) => JSX.Element {
  const prefix = () => options.testID ?? PAGE_LOADING_TESTID;
  return function Lazy(props: P) {
    resource.start();
    function Loaded() {
      return select(resource.peek() as T, props);
    }
    return (
      <If when={resource.ready()} else={<LazyLoading label={options.label} testID={prefix()} delay={options.delay} />}>
        <Loaded />
      </If>
    );
  };
}
