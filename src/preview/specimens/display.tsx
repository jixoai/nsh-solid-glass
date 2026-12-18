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
import { corners, R } from "../../sg/materials";
import { LiveNote, type PreviewRenderer, type PreviewRendererProps } from "./shared";

function BadgeSpecimen(props: PreviewRendererProps): JSX.Element {
  const tone = props.variantId === "default" || props.variantId === "outline" || props.variantId === "destructive" ? props.variantId : "secondary";
  const label =
    tone === "default"
      ? t("preview.spec.badge.signed")
      : tone === "destructive"
        ? t("preview.spec.badge.failed")
        : tone === "outline"
          ? t("preview.spec.badge.preview")
          : t("preview.spec.badge.stable");
  return (
    <View style={{ gap: 14, alignItems: "flex-start" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <Badge label={label} tone={tone} />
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

export const displayRenderers: Readonly<Record<string, PreviewRenderer>> = {
  Badge: BadgeSpecimen,
  Card: CardSpecimen,
  Table: TableSpecimen,
  Avatar: AvatarSpecimen,
  Separator: SeparatorSpecimen,
  Loading: LoadingSpecimen,
};
