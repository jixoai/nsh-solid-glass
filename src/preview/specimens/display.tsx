// Display specimens: labels, surfaces, rows, identity and loading.

import { type JSX, signal, Text, token, View } from "nsh";
import { t } from "nsh/i18n";
import {
  Avatar,
  AvatarGroup,
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  GradientText,
  Kbd,
  Separator,
  Skeleton,
  Spinner,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../sg/kit/base";
import { Btn, Chip } from "../../sg/ui";
import { Icon } from "../../sg/Icon";
import { Item, ItemGroup, ItemSeparator, Status, type StatusTone } from "../../sg/kit/consumer";
import { TileGrid, type TileGridItem, type TileGridMetrics } from "../../sg/kit/grid";
import { ChartStatCard, buildUsageSeriesWindow, type ChartStatCardLabels, type UsageSeriesBucket } from "../../sg/kit/stats";
import { corners, R, selected, well } from "../../sg/materials";
import { LiveNote, type PreviewRenderer, type PreviewRendererProps } from "./shared";

function BadgeSpecimen(props: PreviewRendererProps): JSX.Element {
  const tones = ["default", "secondary", "outline", "destructive", "success", "warning", "info"] as const;
  const tone = tones.find((candidate) => candidate === props.variantId) ?? "secondary";
  const label =
    tone === "default"
      ? t("preview.spec.badge.signed")
      : tone === "destructive"
        ? t("preview.spec.badge.failed")
        : tone === "info"
          ? t("preview.spec.badge.info")
          : tone === "outline"
          ? t("preview.spec.badge.preview")
          : tone === "success"
            ? t("preview.spec.badge.success")
            : tone === "warning"
              ? t("preview.spec.badge.warning")
              : t("preview.spec.badge.stable");
  return (
    <View style={{ gap: 14, alignItems: "flex-start" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <Badge label={label} tone={tone} testID="preview-badge" />
        <Chip label={t("preview.spec.badge.runtimeGap")} tone="outline" />
      </View>
      <LiveNote text={t("preview.spec.badge.note")} />
    </View>
  );
}

function CardSpecimen(props: PreviewRendererProps): JSX.Element {
  const selected = props.variantId === "selected";
  return (
    <Card selected={selected} style={{ width: "100%", maxWidth: 420 }}>
      <CardHeader action={<Badge label={t("catalog.spec.card.live")} tone="success" />}>
        <CardTitle>{t("catalog.spec.card.title")}</CardTitle>
        <CardDescription>{t("catalog.spec.card.description")}</CardDescription>
      </CardHeader>
      <CardContent>
        <Text style={{ fontSize: 12.5, lineHeight: 18, color: token("muted-foreground") }}>{t("catalog.spec.card.body")}</Text>
      </CardContent>
      <CardFooter>
        <Btn label={t("catalog.spec.card.open")} kind="secondary" size="sm" />
      </CardFooter>
      <View style={{ paddingHorizontal: 16 }}>
        <LiveNote text={t("catalog.spec.card.note")} />
      </View>
    </Card>
  );
}

function TableSpecimen(props: PreviewRendererProps): JSX.Element {
  const selected = signal("");
  const empty = props.state === "empty";
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <Table accessibilityLabel={t("catalog.spec.table.caption")} scrollable={false}>
        <TableCaption>{t("catalog.spec.table.caption")}</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>{t("catalog.spec.table.name")}</TableHead>
            <TableHead flex={0.6}>{t("catalog.spec.table.status")}</TableHead>
            <TableHead flex={0.8}>{t("catalog.spec.table.owner")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <If when={!empty}>
            <TableRow onPress={() => selected.set(t("catalog.spec.table.alpha"))} selected={selected() === t("catalog.spec.table.alpha")} accessibilityLabel={t("catalog.spec.table.alpha")}>
              <TableCell>{t("catalog.spec.table.alpha")}</TableCell>
              <TableCell>{t("catalog.spec.table.draft")}</TableCell>
              <TableCell>{t("catalog.spec.avatar.ada")}</TableCell>
            </TableRow>
            <TableRow onPress={() => selected.set(t("catalog.spec.table.beta"))} selected={selected() === t("catalog.spec.table.beta")} accessibilityLabel={t("catalog.spec.table.beta")}>
              <TableCell>{t("catalog.spec.table.beta")}</TableCell>
              <TableCell>{t("catalog.spec.table.live")}</TableCell>
              <TableCell>{t("catalog.spec.avatar.grace")}</TableCell>
            </TableRow>
          </If>
          <If when={empty}>
            <TableRow>
              <TableCell>
                <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>{t("catalog.spec.common.empty")}</Text>
              </TableCell>
            </TableRow>
          </If>
        </TableBody>
      </Table>
      <LiveNote text={t("catalog.spec.table.note", { value: selected() || t("catalog.spec.table.none") })} />
    </View>
  );
}

function AvatarSpecimen(): JSX.Element {
  return (
    <View style={{ gap: 14, alignItems: "flex-start" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <Avatar name={t("catalog.spec.avatar.ada")} size="xl" ring />
        <Avatar name={t("catalog.spec.avatar.grace")} size="lg" />
        <Avatar name={t("catalog.spec.avatar.alan")} size="md" />
        <Avatar name={t("catalog.spec.avatar.katherine")} size="sm" />
      </View>
      <AvatarGroup
        people={[
          { name: t("catalog.spec.avatar.ada") },
          { name: t("catalog.spec.avatar.grace") },
          { name: t("catalog.spec.avatar.alan") },
          { name: t("catalog.spec.avatar.katherine") },
        ]}
        max={3}
        total={8}
        accessibilityLabel={t("catalog.spec.avatar.group")}
      />
      <LiveNote text={t("catalog.spec.avatar.note")} />
    </View>
  );
}

function SeparatorSpecimen(): JSX.Element {
  return (
    <View style={{ gap: 14, alignItems: "stretch" }}>
      <Separator label={t("catalog.spec.separator.label")} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, height: 26 }}>
        <Text style={{ fontSize: 12.5, color: token("foreground") }}>{t("catalog.spec.separator.note")}</Text>
        <Separator orientation="vertical" />
        <Kbd label="⌘K" />
      </View>
      <LiveNote text={t("catalog.spec.separator.note")} />
    </View>
  );
}

function GradientTextSpecimen(props: PreviewRendererProps): JSX.Element {
  const tones = ["brand", "signal", "foreground", "shimmer"] as const;
  const tone = tones.find((candidate) => candidate === props.variantId) ?? "brand";
  return (
    <View style={{ gap: 14, alignItems: "flex-start", width: "100%" }}>
      <GradientText testID="preview-gradient-text" tone={tone} fontSize={30} lineHeight={38} fontWeight="600">
        {t("catalog.spec.gradientText.sample")}
      </GradientText>
      <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>{t("catalog.spec.gradientText.note")}</Text>
      <LiveNote text={t("catalog.spec.gradientText.live")} />
    </View>
  );
}

function LoadingSpecimen(props: PreviewRendererProps): JSX.Element {
  const spinner = props.variantId === "spinner" || props.state === "loading";
  return (
    <View style={{ gap: 14, alignItems: "flex-start", width: "100%", maxWidth: 360 }}>
      {spinner ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Spinner accessibilityLabel={t("catalog.spec.loading.note")} />
          <Text style={{ fontSize: 13, color: token("foreground") }}>{t("catalog.spec.loading.note")}</Text>
        </View>
      ) : (
        <View style={{ gap: 8, width: "100%" }}>
          <Skeleton width={180} height={12} />
          <Skeleton width={"100%"} height={10} />
          <Skeleton width={"82%"} height={10} />
          <View style={{ flexDirection: "row", gap: 8, alignItems: "center", marginTop: 4 }}>
            <Skeleton width={32} height={32} radius={16} />
            <View style={{ gap: 6, flex: 1 }}>
              <Skeleton width={"40%"} height={10} />
              <Skeleton width={"65%"} height={10} />
            </View>
          </View>
        </View>
      )}
      <LiveNote text={t("catalog.spec.loading.note")} />
      <View style={{ ...corners(R.control), padding: 10, backgroundColor: token("hover-faint"), width: "100%" }}>
        <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("catalog.spec.loading.note")}</Text>
      </View>
    </View>
  );
}

const tileItems: readonly TileGridItem[] = [
  { id: "a", colSpan: 2 },
  { id: "b", rowSpan: 2 },
  { id: "c" },
  { id: "d" },
  { id: "e" },
  { id: "f" },
  { id: "g" },
];

const emptyTileMetrics: TileGridMetrics = { width: 0, height: 0, columns: 0, rows: 0, gap: 0, rects: {} };

function TileGridSpecimen(props: PreviewRendererProps): JSX.Element {
  const empty = props.state === "empty";
  const fixed = props.variantId === "fixed";
  const metrics = signal<TileGridMetrics>(emptyTileMetrics);
  const items = (): readonly TileGridItem[] => (empty ? [] : tileItems);
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <TileGrid
        items={items()}
        columns={fixed ? 3 : undefined}
        minColumnWidth={150}
        maxColumns={4}
        gap={10}
        rowHeight={fixed ? 84 : 96}
        selectedId={empty ? undefined : "d"}
        onMetricsChange={(next) => metrics.set(next)}
        renderCell={(item, ctx) => (
          <View
            style={{
              flexGrow: 1,
              padding: 10,
              gap: 3,
              ...corners(R.control),
              ...well(),
              ...(ctx.selected ? selected() : { backgroundColor: token("hover-faint"), boxShadow: `inset 0 0 0 1px ${token("border")}` }),
            }}
          >
            <Text style={{ fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>
              {t("catalog.spec.tileGrid.cell", { index: String(ctx.index + 1) })}
            </Text>
            <Text style={{ fontSize: 11, color: token("muted-foreground") }}>
              {`${Math.round(ctx.rect.width)} × ${Math.round(ctx.rect.height)}`}
            </Text>
          </View>
        )}
        overlay={(next) => {
          const a = next.rects.a;
          const b = next.rects.b;
          if (!a || !b) return <View />;
          const x1 = a.x + a.width / 2;
          const y1 = a.y + a.height / 2;
          const x2 = b.x + b.width / 2;
          const y2 = b.y + b.height / 2;
          return (
            <View style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }}>
              <View
                style={{
                  position: "absolute",
                  left: Math.min(x1, x2),
                  top: y1 - 1,
                  width: Math.abs(x2 - x1),
                  height: 2,
                  backgroundColor: token("brand"),
                  opacity: 0.5,
                }}
              />
              <View
                style={{
                  position: "absolute",
                  left: x2 - 1,
                  top: Math.min(y1, y2),
                  width: 2,
                  height: Math.abs(y2 - y1),
                  backgroundColor: token("brand"),
                  opacity: 0.5,
                }}
              />
              <View
                style={{
                  position: "absolute",
                  left: x1 - 3,
                  top: y1 - 3,
                  width: 6,
                  height: 6,
                  ...corners(R.pill),
                  backgroundColor: token("brand"),
                }}
              />
              <View
                style={{
                  position: "absolute",
                  left: x2 - 3,
                  top: y2 - 3,
                  width: 6,
                  height: 6,
                  ...corners(R.pill),
                  backgroundColor: token("brand"),
                }}
              />
            </View>
          );
        }}
        accessibilityLabel={t("catalog.entry.TileGrid.name")}
        testID="preview-tile-grid"
      />
      <LiveNote
        text={
          empty
            ? t("catalog.spec.tileGrid.emptyNote")
            : t("catalog.spec.tileGrid.note", {
                columns: String(metrics().columns),
                rows: String(metrics().rows),
                cells: String(items().length),
              })
        }
      />
    </View>
  );
}

function ItemSpecimen(props: PreviewRendererProps): JSX.Element {
  const presses = signal(0);
  const disabled = props.state === "disabled";
  const grouped = props.variantId === "group";
  const selected = props.variantId === "selected";
  const leading = props.variantId === "leading";
  const rows = (
    <>
      <Item
        testID="preview-item"
        title={leading ? t("catalog.spec.item.leadingTitle") : t("catalog.spec.item.overview")}
        description={leading ? t("catalog.spec.item.leadingDetail") : t("catalog.spec.item.overviewDetail")}
        icon={leading ? undefined : "layers"}
        leading={
          leading ? (
            <View
              testID="preview-item-leading"
              style={{
                width: 28,
                height: 28,
                alignItems: "center",
                justifyContent: "center",
                ...corners(11),
                backgroundColor: token("glass-state"),
                boxShadow: `inset 0 0 0 1px ${token("glass-state-edge")}`,
              }}
            >
              <Icon name="sparkles" size={14} tint={token("foreground")} />
            </View>
          ) : undefined
        }
        selected={selected}
        disabled={disabled}
        onPress={() => presses.set(presses() + 1)}
      />
      <ItemSeparator />
      <Item
        testID="preview-item-metrics"
        title={t("catalog.spec.item.metrics")}
        description={t("catalog.spec.item.metricsDetail")}
        icon="activity"
        trailing={<Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("catalog.spec.item.live")}</Text>}
        onPress={() => presses.set(presses() + 1)}
      />
      <Item
        testID="preview-item-disabled"
        title={t("catalog.spec.item.billing")}
        description={t("catalog.spec.item.billingDetail")}
        icon="circle-check"
        disabled
      />
    </>
  );
  return (
    <View style={{ gap: 12, width: "100%", maxWidth: 420 }}>
      <If
        when={grouped}
        else={
          <View testID="preview-item-list" role="group" style={{ flexDirection: "column", gap: 2 }}>
            {rows}
          </View>
        }
      >
        <ItemGroup testID="preview-item-group" title={t("catalog.spec.item.groupTitle")}>
          {rows}
        </ItemGroup>
      </If>
      <LiveNote text={disabled ? t("catalog.spec.common.disabled") : presses() > 0 ? t("catalog.spec.item.press", { count: String(presses()) }) : t("catalog.spec.item.note")} />
    </View>
  );
}

function StatusSpecimen(props: PreviewRendererProps): JSX.Element {
  const tone = (["ok", "warn", "bad", "muted", "busy"] as const).find((candidate) => candidate === props.variantId) ?? "muted";
  const label = () =>
    tone === "ok"
      ? t("catalog.spec.status.ok")
      : tone === "warn"
        ? t("catalog.spec.status.warn")
        : tone === "bad"
          ? t("catalog.spec.status.bad")
          : tone === "busy"
            ? t("catalog.spec.status.busy")
            : t("catalog.spec.status.muted");
  const detail = () =>
    tone === "ok"
      ? t("catalog.spec.status.okDetail")
      : tone === "warn"
        ? t("catalog.spec.status.warnDetail")
        : tone === "bad"
          ? t("catalog.spec.status.badDetail")
          : tone === "busy"
            ? t("catalog.spec.status.busyDetail")
            : undefined;
  return (
    <View style={{ gap: 12, alignItems: "flex-start" }}>
      <Status testID="preview-status" label={label()} detail={detail()} tone={tone as StatusTone} />
      <LiveNote text={t("catalog.spec.status.note")} />
    </View>
  );
}

// The traceable stats card specimen: the window is built from a day-bucketed
// backend series (as a consumer would from `GET .../usage?bucket=day`), the
// headline value and summary are sums of the same points, and the empty state
// is an all-zero window showing the empty hint instead of a 0% chart.
const STATS_NOW = new Date(Date.UTC(2026, 11, 30, 12, 0, 0));
const STATS_WEEK: UsageSeriesBucket[] = [
  { day: "2026-12-24", total: 4, delivered: 4, failed: 0, segments: 8 },
  { day: "2026-12-25", total: 6, delivered: 5, failed: 1, segments: 10 },
  { day: "2026-12-27", total: 3, delivered: 3, failed: 0, segments: 6 },
  { day: "2026-12-29", total: 12, delivered: 11, failed: 0, deliveryFailed: 1, segments: 22 },
  { day: "2026-12-30", total: 12, delivered: 12, failed: 0, segments: 24 },
];
const STATS_SPARSE: UsageSeriesBucket[] = [
  { day: "2026-12-25", total: 6, delivered: 5, failed: 1, segments: 10 },
  { day: "2026-12-30", total: 12, delivered: 12, failed: 0, segments: 24 },
];
const STATS_ZERO: UsageSeriesBucket[] = [];

function ChartStatCardSpecimen(props: PreviewRendererProps): JSX.Element {
  const empty = props.state === "empty";
  const sparse = props.variantId === "sparse";
  // The variant only chooses which backend series the host asked for; the
  // empty state is an all-zero window over the same 7 UTC days.
  const points = buildUsageSeriesWindow(empty ? STATS_ZERO : sparse ? STATS_SPARSE : STATS_WEEK, 7, STATS_NOW) ?? [];
  const total = points.reduce((acc, point) => acc + point.total, 0);
  const delivered = points.reduce((acc, point) => acc + point.delivered, 0);
  const failed = points.reduce((acc, point) => acc + point.failed, 0);
  const segments = points.reduce((acc, point) => acc + point.segments, 0);
  const rate = total > 0 ? ((delivered / total) * 100).toFixed(1) : t("catalog.spec.stats.na");
  const labels = (): Partial<ChartStatCardLabels> => ({
    detail: t("catalog.spec.stats.detail"),
    accessibleHint: t("catalog.spec.stats.accessibleHint"),
    miniChart: (label) => t("catalog.spec.stats.miniChart", { label }),
    detailChart: (label) => t("catalog.spec.stats.detailChart", { label }),
    table: t("catalog.spec.stats.table"),
    day: t("catalog.spec.stats.day"),
    total: t("catalog.spec.stats.total"),
    delivered: t("catalog.spec.stats.delivered"),
    failed: t("catalog.spec.stats.failed"),
    segments: t("catalog.spec.stats.segments"),
    deliveredLegend: t("catalog.spec.stats.delivered"),
    failedLegend: t("catalog.spec.stats.failed"),
    emptyHint: t("catalog.spec.stats.emptyHint"),
    close: t("catalog.spec.stats.close"),
  });
  return (
    <View style={{ gap: 12, width: "100%", maxWidth: 360, alignItems: "flex-start" }}>
      <ChartStatCard
        testID="preview-chart-stat-card"
        label={t("catalog.spec.stats.label")}
        value={empty ? t("catalog.spec.stats.na") : total}
        sub={
          t("catalog.spec.stats.sub", {
            rate: total > 0 ? t("catalog.spec.stats.rateFormat", { value: rate }) : t("catalog.spec.stats.na"),
            delivered: String(delivered),
            failed: String(failed),
            segments: String(segments),
          })
        }
        points={points}
        detailSummary={t("catalog.spec.stats.summary", {
          total: String(total),
          delivered: String(delivered),
          failed: String(failed),
          segments: String(segments),
        })}
        labels={labels()}
      />
      <LiveNote text={empty ? t("catalog.spec.stats.emptyNote") : sparse ? t("catalog.spec.stats.sparseNote") : t("catalog.spec.stats.note")} />
    </View>
  );
}

export const displayRenderers: Readonly<Record<string, PreviewRenderer>> = {
  Badge: BadgeSpecimen,
  Card: CardSpecimen,
  ChartStatCard: ChartStatCardSpecimen,
  Table: TableSpecimen,
  Avatar: AvatarSpecimen,
  Separator: SeparatorSpecimen,
  GradientText: GradientTextSpecimen,
  Loading: LoadingSpecimen,
  TileGrid: TileGridSpecimen,
  Item: ItemSpecimen,
  Status: StatusSpecimen,
};
