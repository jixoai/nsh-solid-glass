// Entry-intent fixture for the public PreviewPanel: logs `onEntryIntent`
// calls (rail hover, keyboard focus and selection change) so a test can prove
// the optional prop reaches the host and that omitting it leaves the panel
// unchanged. A test fixture, not an export.

import { mount, signal, Text, token, View } from "nsh";
import { PreviewPanel, type PreviewCatalogEntry, type PreviewRenderer } from "../preview";

function Alpha(props: { variantId: string; state: string }) {
  return (
    <View testID="intent-alpha" style={{ width: 200, padding: 12, backgroundColor: token("card") }}>
      <Text style={{ color: token("foreground") }}>{`Alpha · ${props.variantId} · ${props.state}`}</Text>
    </View>
  );
}

function Beta(props: { variantId: string; state: string }) {
  return (
    <View testID="intent-beta" style={{ width: 200, padding: 12, backgroundColor: token("card") }}>
      <Text style={{ color: token("foreground") }}>{`Beta · ${props.variantId} · ${props.state}`}</Text>
    </View>
  );
}

const entries: readonly PreviewCatalogEntry[] = [
  { id: "Alpha", name: "Alpha widget", category: "one", variants: [{ id: "default", label: "Default" }], states: ["default"] },
  { id: "Beta", name: "Beta widget", category: "one", variants: [{ id: "default", label: "Default" }], states: ["default"] },
];
const renderers: Readonly<Record<string, PreviewRenderer>> = { Alpha, Beta };
const intents = signal<string[]>([]);
const withIntent = signal(true);

function IntentFixture() {
  return (
    <View style={{ width: 1000, padding: 12, gap: 8 }}>
      <Text testID="intent-log">{intents().join(",")}</Text>
      <View role="button" testID="intent-toggle" accessibilityLabel="Toggle intent callback" onPress={() => withIntent.set(!withIntent())}>
        <Text style={{ color: token("foreground") }}>Toggle intent callback</Text>
      </View>
      <PreviewPanel
        testID="pi"
        entries={entries}
        renderers={renderers}
        categories={[{ id: "one", label: "Widgets", icon: "activity" }]}
        onEntryIntent={withIntent() ? (id) => intents.update((list) => [...list, id]) : undefined}
      />
    </View>
  );
}

mount(IntentFixture);
