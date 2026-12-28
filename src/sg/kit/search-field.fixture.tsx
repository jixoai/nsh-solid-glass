// The SearchField's live gallery `search-field.test.tsx` drives: a controlled
// search, an uncontrolled one with a defaultValue, a disabled field, a busy
// field, a custom-labelled textbox-role small field and an empty field. Each
// interaction writes plain text the test reads off the app.

import { mount, signal, Text, token, View, type JSX } from "nsh";
import { SearchField } from "./consumer";

const query = signal("");
const submitted = signal("none");
const events = signal("none");
const uncontrolled = signal("pressed");
const focusState = signal("none");

function Section(props: { title: string; children?: JSX.Element; width?: number }) {
  return (
    <View style={{ width: props.width ?? 360, gap: 8 }}>
      <Text style={{ fontSize: 11, fontWeight: "600", letterSpacing: 0.5, color: token("muted-foreground") }}>{props.title}</Text>
      {props.children}
    </View>
  );
}

function Harness() {
  return (
    <View style={{ width: 860, padding: 16, gap: 20, backgroundColor: token("background") }}>
      <Section title="CONTROLLED">
        <SearchField
          testID="search-controlled"
          value={query()}
          onChange={(next) => {
            query.set(next);
            events.set(`change:${next}`);
          }}
          onSubmit={(text) => submitted.set(text)}
          placeholder="Search files"
          accessibilityLabel="Search files"
          onFocus={() => focusState.set("focused")}
          onBlur={() => focusState.set("blurred")}
        />
        <Text testID="search-readout" style={{ fontSize: 11.5, color: token("muted-foreground") }}>{`Query: ${query() || "empty"}`}</Text>
        <Text testID="search-submit-readout" style={{ fontSize: 11.5, color: token("muted-foreground") }}>{`Submitted: ${submitted()}`}</Text>
        <Text testID="search-events-readout" style={{ fontSize: 11.5, color: token("muted-foreground") }}>{`Events: ${events()}`}</Text>
        <Text testID="search-focus-readout" style={{ fontSize: 11.5, color: token("muted-foreground") }}>{`Focus: ${focusState()}`}</Text>
      </Section>
      <Section title="UNCONTROLLED">
        <SearchField
          testID="search-uncontrolled"
          defaultValue="logs"
          onChange={(next) => uncontrolled.set(next || "empty")}
          placeholder="Filter events"
        />
        <Text testID="search-uncontrolled-readout" style={{ fontSize: 11.5, color: token("muted-foreground") }}>{`Uncontrolled: ${uncontrolled()}`}</Text>
      </Section>
      <Section title="STATES">
        <SearchField testID="search-empty" value="" onChange={() => undefined} placeholder="Nothing typed" />
        <SearchField testID="search-disabled" value="locked" onChange={() => undefined} disabled placeholder="Disabled" />
        <SearchField testID="search-loading" value="deploy" onChange={() => undefined} loading placeholder="Searching" />
        <SearchField testID="search-empty-placeholder" value="" onChange={() => undefined} placeholder="" />
        <SearchField testID="search-blank-placeholder" value="" onChange={() => undefined} placeholder="   " />
        <SearchField testID="search-blank-label" value="" onChange={() => undefined} accessibilityLabel="   " placeholder="Filter rows" />
        <SearchField testID="search-padded-label" value="" onChange={() => undefined} accessibilityLabel="  Search files  " placeholder="Ignored" />
        <SearchField testID="search-padded-placeholder" value="" onChange={() => undefined} placeholder="  Find  " />
        <SearchField
          testID="search-custom"
          value=""
          defaultValue=""
          onChange={() => undefined}
          size="sm"
          role="textbox"
          clearable={false}
          labels={{ clear: "Effacer", loading: "Recherche" }}
          placeholder="Filter rows"
          accessibilityLabel="Filter rows"
        />
      </Section>
    </View>
  );
}

mount(Harness);
