// The ModelSelector slots/renderOption/controlled-open fixture that
// `model-selector-slots.test.tsx` drives: a controlled selector with external
// open toggles, a slotted selector with a host row content that reads the
// reactive option state, an empty-model selector and a default selector whose
// effort row stays as before. Signals live inside the mounted component so
// every `open` in a test starts fresh. It is a test fixture, not an export.

import { mount, signal, Text, token, View } from "nsh";
import { ModelSelector, type ModelOption } from "./ai";

const MODELS: ModelOption[] = [
  { id: "session-a", title: "Session A", detail: "Read-only session", icon: "sparkles" },
  { id: "locked-c", title: "Locked C", detail: "Unavailable here", icon: "atom", disabled: true },
  { id: "tenant-b", title: "Tenant B", detail: "Tenant default", icon: "activity" },
];

function Action(props: { testID: string; label: string; onPress: () => void }) {
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.label}
      onPress={props.onPress}
      style={{ alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 4, backgroundColor: token("glass-state") }}
    >
      <Text style={{ fontSize: 11, color: token("foreground") }}>{props.label}</Text>
    </View>
  );
}

function Harness() {
  const open = signal(false);
  const picked = signal("session-a");
  const effort = signal("low");
  const events = signal<string[]>([]);
  const focus = signal("none");

  const slotsOpen = signal(false);
  const slotsPick = signal("session-a");
  const slotsEffort = signal("low");
  const slotsEvents = signal<string[]>([]);
  const noteVisible = signal(true);
  const headerLabel = signal("Scope: session");

  const log = (entry: string) => events.update((list) => [...list, entry]);
  const slotsLog = (entry: string) => slotsEvents.update((list) => [...list, entry]);

  return (
    <View style={{ width: 760, padding: 16, gap: 18, backgroundColor: token("background") }}>
      <Text testID="ms-events">{`events=${events().join(",")} model=${picked()} effort=${effort()}`}</Text>
      <Text testID="ms-slots-events">{`slots-events=${slotsEvents().join(",")} pick=${slotsPick()} effort=${slotsEffort()}`}</Text>
      <Text testID="ms-focus">{`Focus: ${focus()}`}</Text>

      <View testID="ms-controlled-section" onFocusIn={() => focus.set("controlled")} style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
        <ModelSelector
          testID="ms-controlled"
          label="Controlled model"
          models={MODELS}
          value={picked()}
          onChange={(id) => {
            picked.set(id);
            log(`model:${id}`);
          }}
          efforts={["low", "high"]}
          effort={effort()}
          onEffortChange={(next) => {
            effort.set(next);
            log(`effort:${next}`);
          }}
          effortLabel="Effort"
          effortLabels={{ low: "Low", high: "High" }}
          open={open()}
          onOpenChange={(next) => {
            open.set(next);
            log(`open:${next}`);
          }}
        />
        <Action testID="ms-open-external" label="Open externally" onPress={() => open.set(true)} />
        <Action testID="ms-close-external" label="Close externally" onPress={() => open.set(false)} />
      </View>

      <View testID="ms-slots-section" onFocusIn={() => focus.set("slots")} style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
        <ModelSelector
          testID="ms-slots"
          label="Slotted model"
          models={MODELS}
          value={slotsPick()}
          onChange={(id) => {
            slotsPick.set(id);
            slotsLog(`model:${id}`);
          }}
          efforts={["low", "high"]}
          effort={slotsEffort()}
          onEffortChange={(next) => {
            slotsEffort.set(next);
            slotsLog(`effort:${next}`);
          }}
          effortLabel="Effort"
          effortLabels={{ low: "Low", high: "High" }}
          open={slotsOpen()}
          onOpenChange={(next) => {
            slotsOpen.set(next);
            slotsLog(`open:${next}`);
          }}
          slots={{
            header: (
              <Text testID="ms-header" style={{ fontSize: 10.5, color: token("muted-foreground") }}>
                {headerLabel()}
              </Text>
            ),
            note: (
              <If when={noteVisible()}>
                <Text testID="ms-note" style={{ fontSize: 10.5, color: token("muted-foreground") }}>
                  Registry synced
                </Text>
              </If>
            ),
            footer: (
              <View style={{ gap: 6, paddingTop: 4 }}>
                <Text testID="ms-footer" style={{ fontSize: 10.5, color: token("muted-foreground") }}>{`footer:${slotsPick()}`}</Text>
                <Action
                  testID="ms-set-tenant"
                  label="Toggle tenant model"
                  onPress={() => {
                    const next = slotsPick() === "tenant-b" ? "session-a" : "tenant-b";
                    slotsPick.set(next);
                    slotsLog(`external:${next}`);
                  }}
                />
                <Action testID="ms-hide-note" label="Hide note" onPress={() => noteVisible.set(!noteVisible())} />
                <Action testID="ms-swap-header" label="Swap header" onPress={() => headerLabel.set(headerLabel() === "Scope: session" ? "Scope: tenant" : "Scope: session")} />
              </View>
            ),
          }}
          renderOption={(option, state) => (
            <View style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Text style={{ flex: 1, fontSize: 11.5, fontWeight: "500", color: token("popover-foreground") }}>
                {`${option.title}${state.selected() ? " (selected)" : ""}`}
              </Text>
              <If when={state.active()}>
                <Text testID={`ms-active-${option.id}`} style={{ fontSize: 9.5, color: token("muted-foreground") }}>
                  focus
                </Text>
              </If>
              <If when={!state.disabled}>
                <Text testID={`ms-enabled-${option.id}`} style={{ fontSize: 9.5, color: token("muted-foreground") }}>
                  ready
                </Text>
              </If>
            </View>
          )}
        />
      </View>

      <ModelSelector
        testID="ms-empty"
        label="Empty model"
        models={[]}
        efforts={[]}
        slots={{ empty: <Text testID="ms-empty-slot" style={{ fontSize: 11, color: token("muted-foreground") }}>No models registered</Text> }}
      />

      <ModelSelector
        testID="ms-nonempty-slot"
        label="Non-empty with empty slot"
        models={MODELS}
        value="session-a"
        efforts={[]}
        slots={{ empty: <Text testID="ms-nonempty-empty-slot" style={{ fontSize: 11, color: token("muted-foreground") }}>No models registered</Text> }}
      />
    </View>
  );
}

mount(Harness);
