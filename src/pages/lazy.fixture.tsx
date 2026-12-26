// Deterministic lazy loading fixture (a test fixture, not an export):
//
//   1. A page-like lazy view over a controllable deferred resource: shows the
//      Solid Glass loading pane (kit Spinner + label, role status polite)
//      until resolved, then the loaded content; a cached second view of the
//      same resource renders at once.
//   2. A failing resource: a rejected import leaves the loading pane and the
//      next Retry resolves (the resource resets after failure).
//   3. A view with the default reveal delay (no reduced motion): the pane is
//      present but opacity 0 until the delay elapses, then fades in.
//
// The real page registry is not mounted here; the App tests open the demo.

import { mount, signal, Text, token, View } from "nsh";
import type { JSX } from "nsh";
import { Btn } from "../sg/ui";
import { createLazyResource, lazyView } from "../lazy";

type Comp = () => JSX.Element;

// 1. Deferred success resource.
let succeed: ((value: Comp) => void) | undefined;
let succeedAttempts = 0;
const attempts = signal(0);
const delayed = createLazyResource<Comp>(() => {
  succeedAttempts += 1;
  attempts.set(succeedAttempts);
  return new Promise<Comp>((resolve) => {
    succeed = resolve;
  });
});
const ReadyContent = () => <Text testID="lazy-page-content">Loaded page {attempts()}</Text>;
const LazyPage = lazyView(delayed, () => <ReadyContent />, { label: () => "Loading test page", testID: "sg-page-loading" });

// A second view over the same resource, mounted after the first resolves:
// the cached value renders with no loading pane.
const cached = signal(false);
const LazyPageCached = lazyView(delayed, () => <Text testID="lazy-page-cached">Cached page {attempts()}</Text>, { label: () => "Loading test page", testID: "sg-page-loading-cached" });

// 2. Failing-then-succeeding resource.
let failReject: ((error: Error) => void) | undefined;
let failResolve: ((value: Comp) => void) | undefined;
let failAttempts = 0;
const failCount = signal(0);
const flaky = createLazyResource<Comp>(() => {
  failAttempts += 1;
  failCount.set(failAttempts);
  return new Promise<Comp>((resolve, reject) => {
    failReject = reject;
    failResolve = resolve;
  });
});
const FlakyContent = () => <Text testID="lazy-flaky-content">Recovered after {failCount()}</Text>;
const LazyFlaky = lazyView(flaky, () => <FlakyContent />, {
  label: () => "Loading flaky page",
  errorLabel: () => "Could not load this page.",
  retryLabel: () => "Retry",
  testID: "sg-page-loading-flaky",
});

// 3. Default delay view (no reduced motion): starts at opacity 0.
let delayedResolve: ((value: Comp) => void) | undefined;
const slow = createLazyResource<Comp>(() => new Promise<Comp>((resolve) => (delayedResolve = resolve)));
const SlowContent = () => <Text testID="lazy-slow-content">Slow page</Text>;
const LazySlow = lazyView(slow, () => <SlowContent />, { label: () => "Loading slow page", testID: "sg-page-loading-slow" });

// 4. Synchronous-throw resource: the loader throws synchronously on the first
// attempt (a bundler runtime error); the retry returns a deferred promise and
// resolves. The pane must enter the error face instead of throwing.
let throwOnce = true;
let syncResolve: ((value: Comp) => void) | undefined;
const syncThrow = createLazyResource<Comp>(() => {
  if (throwOnce) {
    throwOnce = false;
    throw new Error("sync boom");
  }
  return new Promise<Comp>((resolve) => (syncResolve = resolve));
});
const SyncContent = () => <Text testID="lazy-sync-content">Sync page</Text>;
const LazySync = lazyView(syncThrow, () => <SyncContent />, {
  label: () => "Loading sync page",
  errorLabel: () => "Could not load this page.",
  retryLabel: () => "Retry",
  testID: "sg-page-loading-sync",
});

function Harness() {
  return (
    <View style={{ width: 900, padding: 20, gap: 12, backgroundColor: token("background") }}>
      <LazyPage />
      <If when={cached()}>
        <LazyPageCached />
      </If>
      <Btn label="Resolve page" onPress={() => succeed?.(ReadyContent)} />
      <Btn label="Mount cached view" onPress={() => cached.set(true)} />
      <LazyFlaky />
      <Btn label="Fail flaky" onPress={() => failReject?.(new Error("offline"))} />
      <Btn label="Retry flaky" onPress={() => flaky.start()} />
      <Btn label="Recover flaky" onPress={() => failResolve?.(FlakyContent)} />
      <LazySlow />
      <Btn label="Resolve slow" onPress={() => delayedResolve?.(SlowContent)} />
      <LazySync />
      <Btn label="Resolve sync" onPress={() => syncResolve?.(SyncContent)} />
    </View>
  );
}

mount(Harness);
