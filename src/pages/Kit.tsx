import { type JSX, signal, Text, token, View } from "nsh";
import { t, type TranslationKey } from "nsh/i18n";
import {
  Accordion,
  Alert,
  Avatar,
  AvatarGroup,
  Badge,
  BlurReveal,
  Breadcrumb,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
  Collapsible,
  Combobox,
  Command,
  ConfirmDialog,
  ContextMenu,
  Demo,
  Dialog,
  DropdownMenu,
  Empty,
  FluidHighlight,
  FormField,
  HoverCard,
  IconButton,
  Input,
  Kbd,
  Label,
  Link,
  MorphSwitch,
  NumberFlow,
  NumberInput,
  OtpInput,
  Pagination,
  Pane,
  Popover,
  Progress,
  Radio,
  RadioGroup,
  ResizablePanel,
  ResizablePanelGroup,
  ScrollArea,
  Section,
  Segmented,
  Select,
  Separator,
  Sheet,
  Skeleton,
  Slider,
  Spinner,
  Switch,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  Textarea,
  ToastCard,
  ToastViewport,
  ToggleGroup,
  Tooltip,
  corners,
  type AccordionEntry,
  type CommandAction,
  type FluidItem,
  type IconName,
  type MenuAction,
  type NavItem,
  type SelectItem,
} from "../sg";

/** Translate with percent parameters; the keys and their names are checked by nsh. */
const tr = (key: TranslationKey, params?: Record<string, string | number>) => t(key, (params ?? {}) as never);

const regionItems = (): SelectItem[] => [
  { value: "us", title: t("kit.forms.regionUS"), detail: t("kit.forms.regionUSDetail") },
  { value: "eu", title: t("kit.forms.regionEU"), detail: t("kit.forms.regionEUDetail") },
  { value: "ap", title: t("kit.forms.regionAP"), detail: t("kit.forms.regionAPDetail") },
];

const tagItems = (): SelectItem[] => [
  { value: "design", title: t("kit.forms.tagDesign"), detail: t("kit.forms.tagDesignDetail") },
  { value: "engineering", title: t("kit.forms.tagEngineering"), detail: t("kit.forms.tagEngineeringDetail") },
  { value: "operations", title: t("kit.forms.tagOperations"), detail: t("kit.forms.tagOperationsDetail") },
];

const digestRows: [string, TranslationKey, TranslationKey][] = [
  ["daily", "kit.forms.digestDaily", "kit.forms.digestDailyDetail"],
  ["weekly", "kit.forms.digestWeekly", "kit.forms.digestWeeklyDetail"],
  ["monthly", "kit.forms.digestMonthly", "kit.forms.digestMonthlyDetail"],
];

const scrollRows: TranslationKey[] = [
  "kit.navigation.scrollItemButton",
  "kit.navigation.scrollItemCard",
  "kit.navigation.scrollItemDialog",
  "kit.navigation.scrollItemTabs",
  "kit.navigation.scrollItemSelect",
  "kit.navigation.scrollItemSheet",
  "kit.navigation.scrollItemToast",
  "kit.navigation.scrollItemTable",
];

const fluidItems = (): FluidItem[] => [
  { id: "daily", label: t("kit.motion.fluidDaily"), icon: "sunrise" },
  { id: "weekly", label: t("kit.motion.fluidWeekly"), icon: "calendar-days" },
  { id: "monthly", label: t("kit.motion.fluidMonthly"), icon: "clock" },
];

const viewOptions = (): { value: string; label: string; icon: IconName }[] => [
  { value: "list", label: t("kit.actions.list"), icon: "list" },
  { value: "grid", label: t("kit.actions.grid"), icon: "table" },
  { value: "gallery", label: t("kit.actions.gallery"), icon: "images" },
];

const personRows = (): { name: string }[] => [
  { name: t("kit.display.personAda") },
  { name: t("kit.display.personGrace") },
  { name: t("kit.display.personAlan") },
  { name: t("kit.display.personKatherine") },
];

/** One compact cell of the overlay grid: its name, live state and trigger. */
function OverlayCell(props: { title: string; open: boolean; children?: JSX.Element }) {
  return (
    <Pane style={{ flex: 1, minWidth: 240, padding: 14, gap: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text style={{ flex: 1, fontSize: 13, fontWeight: "600", color: token("card-foreground") }}>{props.title}</Text>
        <Badge size="sm" tone={props.open ? "success" : "secondary"} label={props.open ? t("kit.overlays.open") : t("kit.overlays.closed")} />
      </View>
      {props.children}
    </Pane>
  );
}

export function KitPage() {
  // Actions.
  const saves = signal(0);
  const pinnedAction = signal(false);
  const starred = signal(false);
  const currentView = signal("list");
  const lastPress = signal<TranslationKey | null>(null);

  // Display.
  const retries = signal(0);
  const selectedRow = signal<TranslationKey | null>(null);

  // Forms.
  const name = signal("");
  const email = signal("a");
  const notes = signal("");
  const query = signal("");
  const region = signal<string | null>("us");
  const tags = signal<string[]>([]);
  const notifications = signal(true);
  const pinnedBuild = signal(false);
  const digest = signal("weekly");
  const quantity = signal(3);
  const code = signal("");
  const volume = signal(64);
  const readiness = signal(62);

  // Navigation.
  const pillTab = signal("overview");
  const underlineTab = signal("activity");
  const segment = signal("week");
  const sections = signal<string[]>(["install"]);
  const advanced = signal(false);
  const location = signal("card");
  const page = signal(3);
  const split = signal(140);

  // Overlays.
  const popoverOpen = signal(false);
  const dialogOpen = signal(false);
  const confirmOpen = signal(false);
  const confirmResult = signal<TranslationKey | null>(null);
  const menuOpen = signal(false);
  const menuResult = signal<TranslationKey | null>(null);
  const contextOpen = signal(false);
  const contextResult = signal<TranslationKey | null>(null);
  const sheetOpen = signal(false);
  const hoverOpen = signal(false);
  const tooltipOpen = signal(false);
  const commandResult = signal<TranslationKey | null>(null);
  const toastShown = signal(false);
  const toastResult = signal<TranslationKey | null>(null);

  // Motion.
  const score = signal(41);
  const revealed = signal(true);
  const fluid = signal("weekly");
  const morph = signal(false);
  let revealTimer: ReturnType<typeof setTimeout> | undefined;

  const replayReveal = () => {
    revealed.set(false);
    if (revealTimer) clearTimeout(revealTimer);
    revealTimer = setTimeout(() => revealed.set(true), 80);
  };

  const tabItems = (): NavItem[] => [
    { id: "overview", label: t("kit.navigation.tabOverview"), icon: "blocks" },
    { id: "activity", label: t("kit.navigation.tabActivity"), icon: "activity" },
    { id: "settings", label: t("kit.navigation.tabSettings"), icon: "settings" },
  ];

  const segItems = (): NavItem[] => [
    { id: "day", label: t("kit.navigation.segDay") },
    { id: "week", label: t("kit.navigation.segWeek") },
    { id: "month", label: t("kit.navigation.segMonth") },
  ];

  const accordionItems = (): AccordionEntry[] => [
    {
      value: "install",
      title: t("kit.navigation.accInstallTitle"),
      description: t("kit.navigation.accInstallDetail"),
      icon: "download",
      content: <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("kit.navigation.accInstallBody")}</Text>,
    },
    {
      value: "theme",
      title: t("kit.navigation.accThemeTitle"),
      description: t("kit.navigation.accThemeDetail"),
      icon: "palette",
      content: <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("kit.navigation.accThemeBody")}</Text>,
    },
    {
      value: "platforms",
      title: t("kit.navigation.accPlatformTitle"),
      description: t("kit.navigation.accPlatformDetail"),
      icon: "globe",
      content: <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("kit.navigation.accPlatformBody")}</Text>,
    },
  ];

  const menuItems = (): MenuAction[] => [
    { id: "rename", label: t("kit.overlays.menuRename"), icon: "pencil", shortcut: "mod+r", onSelect: () => menuResult.set("kit.overlays.menuRename") },
    { id: "duplicate", label: t("kit.overlays.menuDuplicate"), icon: "copy", onSelect: () => menuResult.set("kit.overlays.menuDuplicate") },
    { id: "star", label: t("kit.overlays.menuStar"), icon: "star", separatorBefore: true, onSelect: () => menuResult.set("kit.overlays.menuStar") },
    { id: "remove", label: t("kit.overlays.menuRemove"), icon: "trash", destructive: true, separatorBefore: true, onSelect: () => menuResult.set("kit.overlays.menuRemove") },
  ];

  const contextItems = (): MenuAction[] => [
    { id: "copy", label: t("kit.overlays.contextCopy"), icon: "copy", onSelect: () => contextResult.set("kit.overlays.contextCopy") },
    { id: "paste", label: t("kit.overlays.contextPaste"), icon: "clipboard-paste", onSelect: () => contextResult.set("kit.overlays.contextPaste") },
    { id: "clear", label: t("kit.overlays.contextClear"), icon: "x", destructive: true, separatorBefore: true, onSelect: () => contextResult.set("kit.overlays.contextClear") },
  ];

  const commandItems = (): CommandAction[] => [
    { id: "install", label: t("kit.overlays.cmdInstall"), group: t("kit.overlays.cmdGroupActions"), icon: "download", keywords: ["add", "component"], onSelect: () => commandResult.set("kit.overlays.cmdInstall") },
    { id: "settings", label: t("kit.overlays.cmdSettings"), group: t("kit.overlays.cmdGroupNavigate"), icon: "settings", keywords: ["preferences"], shortcut: "mod+,", onSelect: () => commandResult.set("kit.overlays.cmdSettings") },
    { id: "keys", label: t("kit.overlays.cmdKeys"), group: t("kit.overlays.cmdGroupHelp"), icon: "text-cursor-input", shortcut: "mod+/", onSelect: () => commandResult.set("kit.overlays.cmdKeys") },
  ];

  const selectedTab = () => tabItems().find((item) => item.id === pillTab())?.label ?? "";
  const selectedSegment = () => segItems().find((item) => item.id === segment())?.label ?? "";
  const selectedFluid = () => fluidItems().find((item) => item.id === fluid())?.label ?? "";
  const selectedRegion = () => regionItems().find((item) => item.value === region())?.title ?? "";
  const selectedTags = () => tagItems().filter((item) => tags().includes(item.value)).map((item) => item.title).join(", ");
  const lastAction = (key: TranslationKey | null) => (key ? t(key) : t("kit.overlays.nothing"));
  const pressesLabel = () => tr("kit.actions.presses", { count: saves() });
  const rowAccessibilityLabel = (name: string) => tr("kit.display.rowLabel", { name });

  return (
    <View style={{ gap: 26 }}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>{t("kit.title")}</Text>
        <Text style={{ fontSize: 13.5, color: token("muted-foreground") }}>{t("kit.intro")}</Text>
      </View>

      {/* ---------------------------------------------------------------- */}
      <Section title={t("kit.actions.title")} detail={t("kit.actions.detail")}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14, alignItems: "flex-start" }}>
          <Demo title={t("kit.actions.buttonsTitle")} detail={t("kit.actions.buttonsDetail")} style={{ flex: 2, minWidth: 420 }} right={<Badge label={pressesLabel()} />}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 9, flexWrap: "wrap" }}>
              <Button variant="primary" label={t("kit.actions.save")} icon="download" onPress={() => saves.set(saves() + 1)} />
              <Button variant="secondary" label={t("kit.actions.preview")} icon="play" onPress={() => lastPress.set("kit.actions.preview")} />
              <Button variant="outline" label={t("kit.actions.outline")} icon="circle-check" onPress={() => lastPress.set("kit.actions.outline")} />
              <Button variant="ghost" label={t("kit.actions.ghost")} icon="ellipsis" onPress={() => lastPress.set("kit.actions.ghost")} />
              <Button variant="destructive" label={t("kit.actions.remove")} icon="trash" onPress={() => lastPress.set("kit.actions.remove")} />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 9, flexWrap: "wrap" }}>
              <Button size="sm" variant="secondary" label={t("kit.actions.small")} onPress={() => lastPress.set("kit.actions.small")} />
              <Button size="md" variant="secondary" label={t("kit.actions.medium")} onPress={() => lastPress.set("kit.actions.medium")} />
              <Button size="lg" variant="primary" label={t("kit.actions.large")} onPress={() => lastPress.set("kit.actions.large")} />
              <Button variant="secondary" label={t("kit.actions.building")} loading />
              <Button variant="secondary" label={t("kit.actions.disabled")} disabled icon="lock" />
              <Button variant="secondary" label={t("kit.actions.selected")} selected={pinnedAction()} onPress={() => pinnedAction.set(!pinnedAction())} />
            </View>
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("kit.actions.selectedNote")}</Text>
            <Text testID="kit-actions-readout" style={{ fontSize: 11.5, color: token("muted-foreground") }}>
              {lastPress() ? tr("kit.actions.lastPress", { action: t(lastPress() as TranslationKey) }) : t("kit.actions.noPress")}
            </Text>
          </Demo>

          <View style={{ flex: 1, minWidth: 300, gap: 14 }}>
            <Pane style={{ padding: 16, gap: 10 }}>
              <Text style={{ fontSize: 13.5, fontWeight: "600", color: token("card-foreground") }}>{t("kit.actions.iconTitle")}</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <IconButton icon="bell" accessibilityLabel={t("kit.actions.bell")} variant="secondary" onPress={() => lastPress.set("kit.actions.bell")} />
                <IconButton icon="search" accessibilityLabel={t("kit.actions.search")} variant="outline" onPress={() => lastPress.set("kit.actions.search")} />
                <IconButton icon="plus" accessibilityLabel={t("kit.actions.add")} variant="primary" shape="circle" onPress={() => lastPress.set("kit.actions.add")} />
                <IconButton icon="ellipsis" accessibilityLabel={t("kit.actions.more")} variant="ghost" onPress={() => lastPress.set("kit.actions.more")} />
                <IconButton icon="star" accessibilityLabel={t("kit.actions.star")} variant="secondary" shape="circle" selected={starred()} onPress={() => starred.set(!starred())} />
              </View>
              <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("kit.actions.iconDetail")}</Text>
            </Pane>

            <Pane style={{ padding: 16, gap: 10 }}>
              <Text style={{ fontSize: 13.5, fontWeight: "600", color: token("card-foreground") }}>{t("kit.actions.linkTitle")}</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                <Link label={t("kit.actions.docs")} tone="default" onPress={() => lastPress.set("kit.actions.docs")} />
                <Link label={t("kit.actions.changelog")} tone="brand" onPress={() => lastPress.set("kit.actions.changelog")} />
                <Link label={t("kit.actions.unavailable")} tone="muted" disabled />
              </View>
              <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("kit.actions.linkDetail")}</Text>
            </Pane>

            <Pane style={{ padding: 16, gap: 10 }}>
              <Text style={{ fontSize: 13.5, fontWeight: "600", color: token("card-foreground") }}>{t("kit.actions.groupTitle")}</Text>
              <ToggleGroup options={viewOptions()} value={currentView()} onChange={currentView.set} accessibilityLabel={t("kit.actions.groupLabel")} />
              <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{tr("kit.actions.currentView", { view: viewOptions().find((option) => option.value === currentView())?.label ?? "" })}</Text>
            </Pane>
          </View>
        </View>
      </Section>

      {/* ---------------------------------------------------------------- */}
      <Section title={t("kit.display.title")} detail={t("kit.display.detail")}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14, alignItems: "flex-start" }}>
          <Demo title={t("kit.display.badgeTitle")} detail={t("kit.display.badgeDetail")} style={{ flex: 1, minWidth: 300 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
              <Badge label={t("kit.display.badgeNew")} tone="default" />
              <Badge label={t("kit.display.badgeBeta")} tone="secondary" />
              <Badge label={t("kit.display.badgeOutline")} tone="outline" />
              <Badge label={t("kit.display.badgeError")} tone="destructive" />
              <Badge label={t("kit.display.badgeSuccess")} tone="success" dot />
              <Badge label={t("kit.display.badgeWarning")} tone="warning" />
              <Badge label={t("kit.display.badgeLive")} tone="success" icon="circle-check" size="sm" />
            </View>
          </Demo>

          <Demo title={t("kit.display.avatarTitle")} detail={t("kit.display.avatarDetail")} style={{ flex: 1, minWidth: 300 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <Avatar name={t("kit.display.personAda")} size="sm" />
              <Avatar name={t("kit.display.personGrace")} size="md" ring />
              <Avatar name={t("kit.display.personAlan")} size="lg" />
              <Avatar name={t("kit.display.personKatherine")} size="xl" />
            </View>
            <AvatarGroup
              people={personRows()}
              total={7}
              max={3}
              ring
              accessibilityLabel={t("kit.display.avatarGroupLabel")}
              overflowLabel={tr("kit.display.avatarOverflow", { count: 4 })}
            />
          </Demo>

          <Demo title={t("kit.display.loadingTitle")} detail={t("kit.display.loadingDetail")} style={{ flex: 1, minWidth: 280 }}>
            <View style={{ gap: 8 }}>
              <Skeleton width="72%" height={14} />
              <Skeleton width="94%" height={10} />
              <Skeleton width="58%" height={10} />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <Spinner size="sm" decorative />
              <Spinner accessibilityLabel={t("kit.display.loadingLabel")} />
              <Spinner size="lg" tint={token("brand")} decorative />
              <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("kit.display.syncing")}</Text>
            </View>
          </Demo>
        </View>

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14, alignItems: "stretch" }}>
          <Demo title={t("kit.display.cardTitle")} detail={t("kit.display.cardDetail")} style={{ flex: 2, minWidth: 380 }}>
            <Card>
              <CardHeader action={<IconButton icon="ellipsis" accessibilityLabel={t("kit.display.moreCard")} size="sm" />}>
                <CardTitle>{t("kit.display.cardHeading")}</CardTitle>
                <CardDescription>{t("kit.display.cardDescription")}</CardDescription>
              </CardHeader>
              <CardContent>
                <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("kit.display.cardBody")}</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                  <Badge label={t("kit.display.cardTag")} tone="outline" size="sm" />
                  <Badge label={t("kit.display.live")} tone="success" size="sm" dot />
                </View>
              </CardContent>
              <Separator />
              <CardFooter>
                <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>{t("kit.display.cardFooterNote")}</Text>
                <Button size="sm" variant="ghost" label={t("kit.display.cardEdit")} />
                <Button size="sm" variant="primary" label={t("kit.display.cardDone")} />
              </CardFooter>
            </Card>
          </Demo>

          <View style={{ flex: 1, minWidth: 320, gap: 14 }}>
            <Demo title={t("kit.display.alertTitle")} detail={t("kit.display.alertDetail")}>
              <Alert
                tone="info"
                title={t("kit.display.alertInfoTitle")}
                description={t("kit.display.alertInfoDetail")}
                action={<Button size="sm" variant="secondary" label={t("kit.display.retry")} onPress={() => retries.set(retries() + 1)} />}
              />
              <Alert tone="destructive" title={t("kit.display.alertErrorTitle")} description={t("kit.display.alertErrorDetail")} />
              <Text testID="kit-retries" style={{ fontSize: 11.5, color: token("muted-foreground") }}>{tr("kit.display.retries", { count: retries() })}</Text>
            </Demo>

            <Demo title={t("kit.display.separatorTitle")} detail={t("kit.display.separatorDetail")}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Kbd label={t("kit.display.kbdKey")} />
                <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("kit.display.kbdNote")}</Text>
              </View>
              <Separator label={t("kit.display.separatorLabel")} />
            </Demo>
          </View>
        </View>

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14, alignItems: "stretch" }}>
          <Demo title={t("kit.display.emptyTitle")} detail={t("kit.display.emptyDetail")} style={{ flex: 1, minWidth: 300 }}>
            <Empty
              icon="blocks"
              title={t("kit.display.emptyHeading")}
              description={t("kit.display.emptyDescription")}
              action={<Button size="sm" variant="primary" icon="plus" label={t("kit.display.emptyAction")} />}
            />
          </Demo>

          <Demo title={t("kit.display.tableTitle")} detail={t("kit.display.tableDetail")} style={{ flex: 2, minWidth: 420 }}>
            <Table accessibilityLabel={t("kit.display.tableCaption")}>
              <TableCaption>{t("kit.display.tableCaption")}</TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("kit.display.colName")}</TableHead>
                  <TableHead flex={0.7}>{t("kit.display.colStatus")}</TableHead>
                  <TableHead flex={0.7}>{t("kit.display.colOwner")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow
                  selected={selectedRow() === "kit.display.rowButton"}
                  accessibilityLabel={rowAccessibilityLabel(t("kit.display.rowButton"))}
                  onPress={() => selectedRow.set("kit.display.rowButton")}
                >
                  <TableCell>{t("kit.display.rowButton")}</TableCell>
                  <TableCell>{t("kit.display.statusStable")}</TableCell>
                  <TableCell>{t("kit.display.personAda")}</TableCell>
                </TableRow>
                <TableRow
                  selected={selectedRow() === "kit.display.rowDialog"}
                  accessibilityLabel={rowAccessibilityLabel(t("kit.display.rowDialog"))}
                  onPress={() => selectedRow.set("kit.display.rowDialog")}
                >
                  <TableCell>{t("kit.display.rowDialog")}</TableCell>
                  <TableCell>{t("kit.display.statusReview")}</TableCell>
                  <TableCell>{t("kit.display.personGrace")}</TableCell>
                </TableRow>
                <TableRow
                  selected={selectedRow() === "kit.display.rowTabs"}
                  accessibilityLabel={rowAccessibilityLabel(t("kit.display.rowTabs"))}
                  onPress={() => selectedRow.set("kit.display.rowTabs")}
                >
                  <TableCell>{t("kit.display.rowTabs")}</TableCell>
                  <TableCell>{t("kit.display.statusDraft")}</TableCell>
                  <TableCell>{t("kit.display.personAlan")}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
            <Text testID="kit-table-readout" style={{ fontSize: 11.5, color: token("muted-foreground") }}>
              {selectedRow() ? tr("kit.display.selectedRow", { name: t(selectedRow() as TranslationKey) }) : tr("kit.display.selectedRow", { name: t("kit.display.noRow") })}
            </Text>
          </Demo>
        </View>
      </Section>

      {/* ---------------------------------------------------------------- */}
      <Section title={t("kit.forms.title")} detail={t("kit.forms.detail")}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14, alignItems: "flex-start" }}>
          <Demo title={t("kit.forms.fieldsTitle")} detail={t("kit.forms.fieldsDetail")} style={{ flex: 1, minWidth: 340 }}>
            <FormField label={t("kit.forms.nameLabel")} required hint={t("kit.forms.nameHint")}>
              <Input value={name()} onChange={(value) => name.set(value)} placeholder={t("kit.forms.namePlaceholder")} accessibilityLabel={t("kit.forms.nameLabel")} testID="kit-name-input" icon="folder-input" />
            </FormField>
            <FormField label={t("kit.forms.emailLabel")} error={email().length < 2 ? t("kit.forms.emailError") : undefined}>
              <Input value={email()} onChange={(value) => email.set(value)} error={email().length < 2 ? t("kit.forms.emailError") : undefined} placeholder={t("kit.forms.emailPlaceholder")} accessibilityLabel={t("kit.forms.emailLabel")} testID="kit-email-input" />
            </FormField>
            <FormField label={t("kit.forms.notesLabel")}>
              <Textarea value={notes()} onChange={(value) => notes.set(value)} rows={3} placeholder={t("kit.forms.notesPlaceholder")} accessibilityLabel={t("kit.forms.notesLabel")} testID="kit-notes-input" />
            </FormField>
            <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 10 }}>
              <FormField label={t("kit.forms.sizeLabel")} style={{ flex: 1 }}>
                <Input value={query()} onChange={(value) => query.set(value)} size="sm" placeholder={t("kit.forms.sizePlaceholder")} accessibilityLabel={t("kit.forms.sizeLabel")} icon="search" />
              </FormField>
            </View>
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>
              {tr("kit.forms.liveValues", { name: name() || t("kit.forms.none"), query: query() || t("kit.forms.none") })}
            </Text>
          </Demo>

          <View style={{ flex: 1, minWidth: 320, gap: 14 }}>
            <Demo title={t("kit.forms.selectTitle")} detail={t("kit.forms.selectDetail")}>
              <FormField label={t("kit.forms.regionLabel")}>
                <Select
                  items={regionItems()}
                  value={region()}
                  onChange={(value) => region.set(value)}
                  placeholder={t("kit.forms.regionPlaceholder")}
                  accessibilityLabel={t("kit.forms.regionLabel")}
                  testID="kit-select-trigger"
                />
              </FormField>
              <Text testID="kit-region-readout" style={{ fontSize: 11.5, color: token("muted-foreground") }}>
                {region() ? tr("kit.forms.regionValue", { region: selectedRegion() }) : t("kit.forms.noRegion")}
              </Text>
              <FormField label={t("kit.forms.tagsLabel")}>
                <Combobox
                  items={tagItems()}
                  value={tags()}
                  onChange={(value) => tags.set(value)}
                  multiple
                  cleanable
                  placeholder={t("kit.forms.tagsPlaceholder")}
                  emptyLabel={t("kit.forms.noMatches")}
                  accessibilityLabel={t("kit.forms.tagsLabel")}
                  inputTestID="kit-combobox-input"
                />
              </FormField>
              <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{tags().length > 0 ? tr("kit.forms.tagsValue", { tags: selectedTags() }) : t("kit.forms.noTags")}</Text>
            </Demo>

            <Pane style={{ padding: 16, gap: 6 }}>
              <Text style={{ fontSize: 13.5, fontWeight: "600", color: token("card-foreground"), paddingBottom: 2 }}>{t("kit.forms.selectionTitle")}</Text>
              <Switch first label={t("kit.forms.notifications")} detail={t("kit.forms.notificationsDetail")} checked={notifications()} onChange={notifications.set} />
              <Checkbox label={t("kit.forms.pinned")} detail={t("kit.forms.pinnedDetail")} checked={pinnedBuild()} onChange={pinnedBuild.set} />
              <View style={{ gap: 4, paddingTop: 8 }}>
                <Label text={t("kit.forms.digestLabel")} />
                <RadioGroup accessibilityLabel={t("kit.forms.digestLabel")}>
                  <Each of={digestRows}>
                    {(row) => (
                      <Radio checked={digest() === row()[0]} onChange={() => digest.set(row()[0])} label={t(row()[1])} detail={t(row()[2])} />
                    )}
                  </Each>
                </RadioGroup>
              </View>
              <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>
                {tr("kit.forms.notificationsValue", { state: notifications() ? t("kit.forms.on") : t("kit.forms.off") })} · {tr("kit.forms.digestValue", { digest: digest() === "daily" ? t("kit.forms.digestDaily") : digest() === "weekly" ? t("kit.forms.digestWeekly") : t("kit.forms.digestMonthly") })}
              </Text>
            </Pane>
          </View>
        </View>

        <Demo title={t("kit.forms.steppersTitle")} detail={t("kit.forms.steppersDetail")}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "flex-end", gap: 18 }}>
            <View style={{ gap: 6 }}>
              <Label text={t("kit.forms.quantity")} />
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <NumberInput value={quantity()} onChange={(value) => quantity.set(value ?? 1)} min={1} max={10} step={1} label={t("kit.forms.quantity")} />
                <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("kit.forms.quantityRange")}</Text>
              </View>
            </View>
            <View style={{ gap: 6 }}>
              <Label text={t("kit.forms.codeLabel")} />
              <OtpInput value={code()} onChange={code.set} label={t("kit.forms.codeLabel")} testID="kit-otp" />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text testID="kit-code-readout" style={{ fontSize: 12, color: code().length === 6 ? token("success") : token("muted-foreground") }}>
                {code().length === 6 ? t("kit.forms.codeComplete") : tr("kit.forms.codeProgress", { count: code().length })}
              </Text>
              <Button size="sm" variant="ghost" icon="rotate-ccw" accessibilityLabel={t("kit.forms.clearCode")} onPress={() => code.set("")} />
            </View>
          </View>
          <Separator />
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 13, color: token("foreground") }}>{t("kit.forms.volume")}</Text>
              <Text style={{ fontSize: 13, color: token("muted-foreground") }}>{volume()}%</Text>
            </View>
            <Slider value={volume()} onChange={volume.set} label={t("kit.forms.volume")} min={0} max={100} step={1} />
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 13, color: token("foreground") }}>{t("kit.forms.progressLabel")}</Text>
              <Text style={{ fontSize: 13, color: token("muted-foreground") }}>{readiness()}%</Text>
            </View>
            <Progress value={readiness()} label={t("kit.forms.progressLabel")} />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button size="sm" variant="secondary" label={t("kit.forms.advance")} onPress={() => readiness.set(Math.min(100, readiness() + 9))} />
              <Button size="sm" variant="ghost" label={t("kit.forms.reset")} onPress={() => readiness.set(0)} />
            </View>
          </View>
        </Demo>
      </Section>

      {/* ---------------------------------------------------------------- */}
      <Section title={t("kit.navigation.title")} detail={t("kit.navigation.detail")}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14, alignItems: "flex-start" }}>
          <Demo title={t("kit.navigation.tabsTitle")} detail={t("kit.navigation.tabsDetail")} style={{ flex: 1, minWidth: 360 }}>
            <Tabs items={tabItems()} value={pillTab()} onChange={pillTab.set} accessibilityLabel={t("kit.navigation.pillLabel")} />
            <Text testID="kit-tab-readout" style={{ fontSize: 11.5, color: token("muted-foreground") }}>{tr("kit.navigation.shown", { tab: selectedTab() })}</Text>
            <Tabs variant="underline" items={tabItems()} value={underlineTab()} onChange={underlineTab.set} accessibilityLabel={t("kit.navigation.underlineLabel")} />
            <Segmented items={segItems()} value={segment()} onChange={segment.set} accessibilityLabel={t("kit.navigation.segmentLabel")} />
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{tr("kit.navigation.range", { range: selectedSegment() })}</Text>
          </Demo>

          <View style={{ flex: 1, minWidth: 340, gap: 14 }}>
            <Demo title={t("kit.navigation.disclosureTitle")} detail={t("kit.navigation.disclosureDetail")}>
              <Accordion items={accordionItems()} open={sections()} onOpenChange={(value) => sections.set(value)} accessibilityLabel={t("kit.navigation.accordionLabel")} />
              <Collapsible open={advanced()} onOpenChange={advanced.set} title={t("kit.navigation.collapseTitle")} description={t("kit.navigation.collapseDescription")} icon="settings">
                <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("kit.navigation.collapseBody")}</Text>
              </Collapsible>
            </Demo>
          </View>
        </View>

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14, alignItems: "stretch" }}>
          <Demo title={t("kit.navigation.pathTitle")} detail={t("kit.navigation.pathDetail")} style={{ flex: 1, minWidth: 340 }}>
            <Breadcrumb
              items={[
                { label: t("kit.navigation.crumbComponents"), icon: "blocks", onPress: () => location.set("components") },
                { label: t("kit.navigation.crumbDisplay"), onPress: () => location.set("display") },
                { label: t("kit.navigation.crumbCurrent") },
              ]}
              accessibilityLabel={t("kit.navigation.breadcrumbLabel")}
            />
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>
              {tr("kit.navigation.location", {
                place: location() === "components" ? t("kit.navigation.crumbComponents") : location() === "display" ? t("kit.navigation.crumbDisplay") : t("kit.navigation.crumbCurrent"),
              })}
            </Text>
            <Pagination
              page={page()}
              pageCount={8}
              onPageChange={page.set}
              previousLabel={t("kit.navigation.pagePrev")}
              nextLabel={t("kit.navigation.pageNext")}
              accessibilityLabel={t("kit.navigation.pagesLabel")}
            />
          </Demo>

          <Demo title={t("kit.navigation.scrollTitle")} detail={t("kit.navigation.scrollDetail")} style={{ flex: 1, minWidth: 280 }}>
            <ScrollArea height={148} accessibilityLabel={t("kit.navigation.scrollLabel")} contentStyle={{ gap: 4, paddingEnd: 12 }}>
              <Each of={scrollRows}>
                {(row) => (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8, height: 28 }}>
                    <View style={{ width: 5, height: 5, ...corners(99), backgroundColor: token("muted-foreground") }} />
                    <Text style={{ fontSize: 12.5, color: token("foreground") }}>{t(row())}</Text>
                  </View>
                )}
              </Each>
            </ScrollArea>
          </Demo>

          <Demo title={t("kit.navigation.splitTitle")} detail={t("kit.navigation.splitDetail")} style={{ flex: 1, minWidth: 280 }}>
            <View style={{ height: 148, overflow: "hidden" }}>
              <ResizablePanelGroup axis="horizontal" handleAccessibilityLabel={t("kit.navigation.splitHandle")} onResize={({ sizes }) => split.set(Math.round(sizes[0] ?? 0))}>
                <ResizablePanel size={140} minSize={90}>
                  <View style={{ flex: 1, padding: 10 }}>
                    <Text style={{ fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>{t("kit.navigation.splitLeft")}</Text>
                    <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{tr("kit.navigation.splitSize", { size: split() })}</Text>
                  </View>
                </ResizablePanel>
                <ResizablePanel minSize={110}>
                  <View style={{ flex: 1, padding: 10 }}>
                    <Text style={{ fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>{t("kit.navigation.splitRight")}</Text>
                    <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("kit.navigation.splitHint")}</Text>
                  </View>
                </ResizablePanel>
              </ResizablePanelGroup>
            </View>
          </Demo>
        </View>
      </Section>

      {/* ---------------------------------------------------------------- */}
      <Section title={t("kit.overlays.title")} detail={t("kit.overlays.detail")}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14, alignItems: "stretch" }}>
          <OverlayCell title={t("kit.overlays.popoverTitle")} open={popoverOpen()}>
            <Popover
              open={popoverOpen()}
              onOpenChange={popoverOpen.set}
              accessibilityLabel={t("kit.overlays.popoverLabel")}
              trigger={<Button size="sm" variant="secondary" icon="bell" label={t("kit.overlays.popoverTrigger")} />}
            >
              <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("popover-foreground") }}>{t("kit.overlays.popoverBody")}</Text>
              <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("kit.overlays.popoverNote")}</Text>
            </Popover>
          </OverlayCell>

          <OverlayCell title={t("kit.overlays.dialogTitle")} open={dialogOpen()}>
            <Button size="sm" variant="secondary" icon="panel-top" label={t("kit.overlays.dialogTrigger")} onPress={() => dialogOpen.set(true)} />
            <Dialog
              open={dialogOpen()}
              onOpenChange={dialogOpen.set}
              title={t("kit.overlays.dialogHeading")}
              description={t("kit.overlays.dialogDescription")}
              icon="info"
              closeLabel={t("kit.overlays.close")}
              testID="kit-dialog"
              footer={<Button size="sm" variant="primary" label={t("kit.overlays.acknowledge")} onPress={() => dialogOpen.set(false)} />}
            >
              <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("popover-foreground") }}>{t("kit.overlays.dialogBody")}</Text>
            </Dialog>
          </OverlayCell>

          <OverlayCell title={t("kit.overlays.confirmTitle")} open={confirmOpen()}>
            <Button size="sm" variant="destructive" icon="trash" label={t("kit.overlays.confirmTrigger")} onPress={() => confirmOpen.set(true)} />
            <ConfirmDialog
              open={confirmOpen()}
              onOpenChange={confirmOpen.set}
              title={t("kit.overlays.confirmHeading")}
              description={t("kit.overlays.confirmDescription")}
              tone="destructive"
              icon="trash"
              confirmLabel={t("kit.overlays.confirmDelete")}
              cancelLabel={t("kit.overlays.cancel")}
              closeLabel={t("kit.overlays.close")}
              testID="kit-confirm"
              onConfirm={() => confirmResult.set("kit.overlays.confirmed")}
              onCancel={() => confirmResult.set("kit.overlays.cancelled")}
            />
            <Text testID="kit-confirm-readout" style={{ fontSize: 11.5, color: token("muted-foreground") }}>{lastAction(confirmResult())}</Text>
          </OverlayCell>

          <OverlayCell title={t("kit.overlays.menuTitle")} open={menuOpen()}>
            <DropdownMenu
              open={menuOpen()}
              onOpenChange={menuOpen.set}
              items={menuItems()}
              trigger={<Button size="sm" variant="secondary" icon="ellipsis" label={t("kit.overlays.menuTrigger")} />}
            />
            <Text testID="kit-menu-readout" style={{ fontSize: 11.5, color: token("muted-foreground") }}>{tr("kit.overlays.lastAction", { action: lastAction(menuResult()) })}</Text>
          </OverlayCell>
        </View>

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14, alignItems: "stretch" }}>
          <OverlayCell title={t("kit.overlays.contextTitle")} open={contextOpen()}>
            <Button size="sm" variant="secondary" icon="hand" label={t("kit.overlays.contextTrigger")} onPress={() => contextOpen.set(true)} />
            <ContextMenu
              open={contextOpen()}
              onOpenChange={contextOpen.set}
              items={contextItems()}
              trigger={
                <Pane style={{ padding: 12, gap: 3 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: "600", color: token("card-foreground") }}>{t("kit.overlays.contextTile")}</Text>
                  <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("kit.overlays.contextHint")}</Text>
                </Pane>
              }
            />
            <Text testID="kit-context-readout" style={{ fontSize: 11.5, color: token("muted-foreground") }}>{tr("kit.overlays.lastAction", { action: lastAction(contextResult()) })}</Text>
          </OverlayCell>

          <OverlayCell title={t("kit.overlays.sheetTitle")} open={sheetOpen()}>
            <Button size="sm" variant="secondary" icon="panel-bottom" label={t("kit.overlays.sheetTrigger")} onPress={() => sheetOpen.set(true)} />
            <Sheet
              open={sheetOpen()}
              onOpenChange={sheetOpen.set}
              side="right"
              title={t("kit.overlays.sheetHeading")}
              description={t("kit.overlays.sheetDescription")}
              icon="panel-bottom"
              closeLabel={t("kit.overlays.close")}
              testID="kit-sheet"
              footer={<Button size="sm" variant="primary" label={t("kit.overlays.apply")} onPress={() => sheetOpen.set(false)} />}
            >
              <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("popover-foreground") }}>{t("kit.overlays.sheetBody")}</Text>
            </Sheet>
          </OverlayCell>

          <OverlayCell title={t("kit.overlays.hoverTitle")} open={hoverOpen()}>
            <Button size="sm" variant="secondary" icon="image" label={t("kit.overlays.hoverPin")} onPress={() => hoverOpen.set(!hoverOpen())} />
            <HoverCard
              open={hoverOpen()}
              onOpenChange={hoverOpen.set}
              accessibilityLabel={t("kit.overlays.hoverHeading")}
              trigger={<Button size="sm" variant="ghost" label={t("kit.overlays.hoverTrigger")} />}
            >
              <Text style={{ fontSize: 12.5, fontWeight: "600", color: token("popover-foreground") }}>{t("kit.overlays.hoverHeading")}</Text>
              <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>{t("kit.overlays.hoverBody")}</Text>
            </HoverCard>
          </OverlayCell>

          <OverlayCell title={t("kit.overlays.tooltipTitle")} open={tooltipOpen()}>
            <Button size="sm" variant="secondary" icon="info" label={t("kit.overlays.tooltipPin")} onPress={() => tooltipOpen.set(!tooltipOpen())} />
            <Tooltip content={t("kit.overlays.tooltipBody")} open={tooltipOpen()} onOpenChange={tooltipOpen.set} accessibilityLabel={t("kit.overlays.tooltipBody")}>
              <Button size="sm" variant="ghost" label={t("kit.overlays.tooltipTrigger")} />
            </Tooltip>
          </OverlayCell>

          <OverlayCell title={t("kit.overlays.toastTitle")} open={toastShown()}>
            <Button size="sm" variant="secondary" icon="bell" label={t("kit.overlays.toastTrigger")} onPress={() => toastShown.set(true)} />
            <View style={{ position: "relative", height: 132, overflow: "hidden", ...corners(10), backgroundColor: token("field") }}>
              <ToastViewport placement="bottomRight" width={232} style={{ padding: 8 }}>
                <If when={toastShown()}>
                  <ToastCard
                    title={t("kit.overlays.toastHeading")}
                    description={t("kit.overlays.toastDescription")}
                    tone="success"
                    closeLabel={t("kit.overlays.toastDismiss")}
                    action={{ label: t("kit.overlays.toastUndo"), onPress: () => toastResult.set("kit.overlays.toastUndo") }}
                    onClose={() => toastShown.set(false)}
                    testID="kit-toast"
                  />
                </If>
              </ToastViewport>
            </View>
            <Text testID="kit-toast-readout" style={{ fontSize: 11.5, color: token("muted-foreground") }}>{toastShown() ? t("kit.overlays.toastShown") : t("kit.overlays.toastGone")}</Text>
          </OverlayCell>
        </View>

        <Demo title={t("kit.overlays.commandTitle")} detail={t("kit.overlays.commandDetail")}>
          <Command
            items={commandItems()}
            placeholder={t("kit.overlays.commandPlaceholder")}
            emptyText={t("kit.overlays.commandEmpty")}
            accessibilityLabel={t("kit.overlays.commandLabel")}
            searchAccessibilityLabel={t("kit.overlays.commandSearch")}
            width={360}
            onSelect={() => undefined}
            footer={<Text style={{ fontSize: 11.5, color: token("muted-foreground"), paddingHorizontal: 12, paddingVertical: 8 }}>{tr("kit.overlays.lastAction", { action: lastAction(commandResult()) })}</Text>}
          />
        </Demo>
      </Section>

      {/* ---------------------------------------------------------------- */}
      <Section title={t("kit.motion.title")} detail={t("kit.motion.detail")}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14, alignItems: "stretch" }}>
          <Demo title={t("kit.motion.numberTitle")} detail={t("kit.motion.numberDetail")} style={{ flex: 1, minWidth: 260 }}>
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
              <NumberFlow value={score()} fontSize={34} testID="kit-number-flow" />
              <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("kit.motion.score")}</Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Button size="sm" variant="secondary" icon="minus" accessibilityLabel={t("kit.motion.decrease")} onPress={() => score.set(score() - 1)} />
              <Button size="sm" variant="secondary" icon="plus" accessibilityLabel={t("kit.motion.increase")} onPress={() => score.set(score() + 1)} />
            </View>
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("kit.motion.numberNote")}</Text>
          </Demo>

          <Demo title={t("kit.motion.revealTitle")} detail={t("kit.motion.revealDetail")} style={{ flex: 1, minWidth: 280 }}>
            <BlurReveal visible={revealed()} testID="kit-blur-reveal">
              <Pane style={{ padding: 14, gap: 4 }}>
                <Text style={{ fontSize: 13, fontWeight: "600", color: token("card-foreground") }}>{t("kit.motion.revealHeading")}</Text>
                <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("kit.motion.revealBody")}</Text>
              </Pane>
            </BlurReveal>
            <Button size="sm" variant="secondary" icon="rotate-ccw" label={t("kit.motion.replay")} onPress={replayReveal} />
          </Demo>

          <Demo title={t("kit.motion.fluidTitle")} detail={t("kit.motion.fluidDetail")} style={{ flex: 1, minWidth: 280 }}>
            <FluidHighlight items={fluidItems()} value={fluid()} onChange={fluid.set} accessibilityLabel={t("kit.motion.fluidLabel")} />
            <Text testID="kit-fluid-readout" style={{ fontSize: 11.5, color: token("muted-foreground") }}>{tr("kit.motion.fluidShown", { range: selectedFluid() })}</Text>
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("kit.motion.fluidNote")}</Text>
          </Demo>

          <Demo title={t("kit.motion.morphTitle")} detail={t("kit.motion.morphDetail")} style={{ flex: 1, minWidth: 260 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <MorphSwitch checked={morph()} onChange={morph.set} accessibilityLabel={t("kit.motion.morphLabel")} onIcon="sun" offIcon="moon" testID="kit-morph" />
              <Text testID="kit-morph-readout" style={{ fontSize: 12.5, color: token("foreground") }}>{morph() ? t("kit.motion.morphOn") : t("kit.motion.morphOff")}</Text>
            </View>
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("kit.motion.morphNote")}</Text>
          </Demo>
        </View>
      </Section>
    </View>
  );
}
