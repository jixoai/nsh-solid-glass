// Late-settle deep-link fixture: the address is installed a moment after the
// module first runs (the web host's ordering). The panel mounts at its default
// selection and applies the query in its post-mount re-read.

import { colorScheme, mount, Text, token, UrlScheme, View } from "nsh";
import { PreviewPanel, type PreviewCatalogEntry, type PreviewRenderer } from "../preview";

function Feed(props: { variantId: string; state: string }) {
  return (
    <View testID="late-feed" style={{ width: 220, padding: 12, backgroundColor: token("card") }}>
      <Text style={{ fontSize: 13, color: token("foreground") }}>{`Feed · ${props.variantId} · ${props.state}`}</Text>
    </View>
  );
}

function Card(props: { variantId: string; state: string }) {
  return (
    <View testID="late-card" style={{ width: 220, padding: 12, backgroundColor: token("card") }}>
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
  {
    id: "RecentActivity",
    name: "Recent activity",
    category: "billing",
    summary: "A private feed.",
    covers: ["RecentActivity"],
    variants: [{ id: "full", label: "Full feed" }],
    states: ["default"],
  },
];

const renderers: Readonly<Record<string, PreviewRenderer>> = { RevenueCard: Card, RecentActivity: Feed };

// The address starts at a harmless base (no selection params) so the panel's
// mount-time read lands on the first entry; the real query is installed in a
// timer, before the panel's own post-mount re-read applies it.
try {
  UrlScheme.setUrl("https://showcase.test/");
  setTimeout(() => {
    UrlScheme.setUrl("https://showcase.test/?entry=RecentActivity&variant=full&state=error&theme=dark");
  }, 0);
} catch {
  // no timers in this realm
}

function LateFixture() {
  return (
    <View style={{ width: 1000, padding: 12, gap: 8 }}>
      <Text testID="late-scheme">{colorScheme()}</Text>
      <PreviewPanel testID="late" entries={entries} renderers={renderers} />
    </View>
  );
}

mount(LateFixture);
