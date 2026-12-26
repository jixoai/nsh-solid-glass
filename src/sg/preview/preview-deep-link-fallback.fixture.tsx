// Deep-link fallback fixture: every query value is invalid (`entry=Nope`,
// `variant=nope`, `state=nope`, `theme=neon`). The panel must fall back to the
// first entry's first variant and default state, and ignore the stray theme.

import { colorScheme, mount, setColorScheme, Text, token, UrlScheme, View } from "nsh";
import { PreviewPanel, type PreviewCatalogEntry, type PreviewRenderer } from "../preview";

function Card(props: { variantId: string; state: string }) {
  return (
    <View testID="fb-card" style={{ width: 220, padding: 12, backgroundColor: token("card") }}>
      <Text style={{ fontSize: 13, color: token("foreground") }}>{`Card · ${props.variantId} · ${props.state}`}</Text>
    </View>
  );
}

const entries: readonly PreviewCatalogEntry[] = [
  {
    id: "RevenueCard",
    name: "Revenue card",
    category: "billing",
    summary: "A private card.",
    covers: ["RevenueCard"],
    variants: [
      { id: "full", label: "Full card" },
      { id: "compact", label: "Compact card" },
    ],
    states: ["default", "empty"],
  },
];

const renderers: Readonly<Record<string, PreviewRenderer>> = { RevenueCard: Card };

try {
  UrlScheme.setUrl("https://showcase.test/?entry=Nope&variant=nope&state=nope&theme=neon");
  // The import order above runs at module load; also reset explicitly through
  // the fixture mount is unnecessary because `url()` is read at panel mount.
} catch {
  // no address in this realm
}

function FallbackFixture() {
  // Start from an explicit light scheme; a stray `theme=neon` must not change
  // it (only `light` and `dark` are honoured).
  setColorScheme("light");
  return (
    <View style={{ width: 1000, padding: 12, gap: 8 }}>
      <Text testID="fb-scheme">{colorScheme()}</Text>
      <PreviewPanel testID="fb" entries={entries} renderers={renderers} />
    </View>
  );
}

mount(FallbackFixture);
