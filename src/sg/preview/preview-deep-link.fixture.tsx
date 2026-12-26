// Deep-link fixture: the host address already carries a full scenario when the
// panel mounts (`?entry=RecentActivity&variant=full&state=error&theme=dark`).
// `error` is a real state id RecentActivity does not declare, so the panel must
// keep it selected and explain it instead of falling back to `default`; the
// `dark` theme must be applied to the app. The fixture also prints the live
// scheme so the test can read it back.

import { colorScheme, mount, Text, token, UrlScheme, View } from "nsh";
import { PreviewPanel, type PreviewCatalogEntry, type PreviewRenderer } from "../preview";

function Feed(props: { variantId: string; state: string }) {
  return (
    <View testID="dl-feed" style={{ width: 220, padding: 12, backgroundColor: token("card") }}>
      <Text style={{ fontSize: 13, color: token("foreground") }}>{`Feed · ${props.variantId} · ${props.state}`}</Text>
    </View>
  );
}

function Card(props: { variantId: string; state: string }) {
  return (
    <View testID="dl-card" style={{ width: 220, padding: 12, backgroundColor: token("card") }}>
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

try {
  UrlScheme.setUrl("https://showcase.test/?entry=RecentActivity&variant=full&state=error&theme=dark");
} catch {
  // a realm without an address: the fallback keeps the defaults
}

function DeepLinkFixture() {
  return (
    <View style={{ width: 1000, padding: 12, gap: 8 }}>
      <Text testID="dl-scheme">{colorScheme()}</Text>
      <PreviewPanel
        testID="dl"
        entries={entries}
        renderers={renderers}
        categories={[{ id: "billing", label: "Billing widgets", icon: "activity" }]}
      />
    </View>
  );
}

mount(DeepLinkFixture);
