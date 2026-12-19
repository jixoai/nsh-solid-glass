import { cleanup, Scroll, type ScrollRef, signal, Text, token, View, type JSX } from "nsh";
import { t, type TranslationKey } from "nsh/i18n";
import {
  Button,
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPagination,
  CarouselPaginationItem,
  CarouselPrevious,
  command,
  createRichEditor,
  DataTable,
  type DataTableColumn,
  type DataTableSelection,
  type DataTableSort,
  Pagination,
  redo,
  RichEditor,
  type RichCommand,
  Scrollbar,
  StarterKit,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  Tree,
  type TreeItem,
  undo,
} from "nsh/base";
import { GlassField, GlassProgress } from "../sg/controls";
import { Icon, type IconName } from "../sg/Icon";
import { Btn, Chip, Demo, Dot, Pane, Section } from "../sg/ui";
import { control, corners, hovered, ink, selected, well } from "../sg/materials";
import { concentric, MOTION, motion } from "../sg/motion";

// The releases the manifest lists: one row per component, as the app reads
// them from the catalog.
type Channel = "stable" | "beta" | "nightly";
type ReleaseStatus = "signed" | "review" | "building" | "failed";

type Release = {
  id: string;
  nameKey: TranslationKey;
  icon: IconName;
  channel: Channel;
  version: string;
  size: string;
  status: ReleaseStatus;
};

const channelKey: Record<Channel, TranslationKey> = {
  stable: "collections.channels.stable",
  beta: "collections.channels.beta",
  nightly: "collections.channels.nightly",
};

const statusKey: Record<ReleaseStatus, TranslationKey> = {
  signed: "collections.status.signed",
  review: "collections.status.review",
  building: "collections.status.building",
  failed: "collections.status.failed",
};

const releases: Release[] = [
  { id: "core-runtime", nameKey: "collections.names.coreRuntime", icon: "database", channel: "stable", version: "1.8.2", size: "84.6 MB", status: "signed" },
  { id: "installer", nameKey: "collections.names.installer", icon: "download", channel: "stable", version: "1.4.0", size: "112.3 MB", status: "signed" },
  { id: "catalog-index", nameKey: "collections.names.catalogIndex", icon: "list-filter", channel: "beta", version: "0.9.6", size: "12.8 MB", status: "review" },
  { id: "web-bridge", nameKey: "collections.names.webBridge", icon: "globe", channel: "nightly", version: "0.3.0-rc.2", size: "6.1 MB", status: "building" },
  { id: "codec-pack", nameKey: "collections.names.codecPack", icon: "image", channel: "beta", version: "2.1.4", size: "240.9 MB", status: "failed" },
];

const channelTone = (channel: Channel): "default" | "secondary" | "outline" => (channel === "stable" ? "secondary" : channel === "beta" ? "outline" : "default");

const dotTone = (status: ReleaseStatus): "ok" | "warn" | "busy" | "bad" => (status === "signed" ? "ok" : status === "review" ? "warn" : status === "building" ? "busy" : "bad");

/** A manifest cell: fixed column or flexible, numbers right-aligned in mono. */
function Cell(props: { head?: boolean; width?: number; flex?: number; end?: boolean; children?: JSX.Element }) {
  const look = { width: props.width, flex: props.flex, paddingHorizontal: 12, paddingVertical: 11, justifyContent: "center" as const, alignItems: props.end ? ("flex-end" as const) : undefined };
  return props.head ? <TableHead style={look}>{props.children}</TableHead> : <TableCell style={look}>{props.children}</TableCell>;
}

function HeadLabel(props: { label: string; end?: boolean }) {
  return (
    <Text style={{ fontSize: 11, fontWeight: "600", letterSpacing: 0.5, color: token("muted-foreground"), textAlign: props.end ? "right" : "left" }}>
      {props.label}
    </Text>
  );
}

// The data table's rows. `downloads` stays numeric so the column sorts by
// count; `renderCell` prints it with separators.
type ReleaseRow = Release & { downloads: number };

const tableRows: ReleaseRow[] = [
  { id: "core-runtime", nameKey: "collections.names.coreRuntime", icon: "database", channel: "stable", version: "1.8.2", size: "84.6 MB", downloads: 12840, status: "signed" },
  { id: "installer", nameKey: "collections.names.installer", icon: "download", channel: "stable", version: "1.4.0", size: "112.3 MB", downloads: 8321, status: "signed" },
  { id: "catalog-index", nameKey: "collections.names.catalogIndex", icon: "list-filter", channel: "beta", version: "0.9.6", size: "12.8 MB", downloads: 2604, status: "review" },
  { id: "web-bridge", nameKey: "collections.names.webBridge", icon: "globe", channel: "nightly", version: "0.3.0-rc.2", size: "6.1 MB", downloads: 742, status: "building" },
  { id: "codec-pack", nameKey: "collections.names.codecPack", icon: "image", channel: "beta", version: "2.1.4", size: "240.9 MB", downloads: 1895, status: "failed" },
];

const columnKey: Record<string, TranslationKey> = {
  name: "collections.dataTable.columns.component",
  version: "collections.dataTable.columns.version",
  channel: "collections.dataTable.columns.channel",
  size: "collections.dataTable.columns.size",
  downloads: "collections.dataTable.columns.downloads",
  status: "collections.dataTable.columns.status",
};

const tableColumns = (): DataTableColumn[] => [
  { key: "name", title: t(columnKey.name), width: 210, sortable: true },
  { key: "version", title: t(columnKey.version), width: 120 },
  { key: "channel", title: t(columnKey.channel), width: 110 },
  { key: "size", title: t(columnKey.size), width: 100, align: "end" },
  { key: "downloads", title: t(columnKey.downloads), width: 120, align: "end", sortable: true },
  { key: "status", title: t(columnKey.status), width: 120 },
];

// The install queue: four components in different phases.
type QueueStatus = "running" | "queued" | "done" | "failed";
type QueueItem = { id: string; nameKey: TranslationKey; version: string; channel: Channel; icon: IconName; progress: number; status: QueueStatus };

const initialQueue: QueueItem[] = [
  { id: "core-runtime", nameKey: "collections.names.coreRuntime", version: "1.8.2", channel: "stable", icon: "database", progress: 46, status: "running" },
  { id: "catalog-index", nameKey: "collections.names.catalogIndex", version: "0.9.6", channel: "beta", icon: "list-filter", progress: 0, status: "queued" },
  { id: "installer", nameKey: "collections.names.installer", version: "1.4.0", channel: "stable", icon: "download", progress: 0, status: "queued" },
  { id: "codec-pack", nameKey: "collections.names.codecPack", version: "2.1.4", channel: "beta", icon: "image", progress: 88, status: "failed" },
];

const queueLabelKey: Record<QueueStatus, TranslationKey> = {
  running: "collections.queue.label.running",
  queued: "collections.queue.label.queued",
  done: "collections.queue.label.done",
  failed: "collections.queue.label.failed",
};

const queueDescKey: Record<QueueStatus, TranslationKey> = {
  running: "collections.queue.desc.running",
  queued: "collections.queue.desc.queued",
  done: "collections.queue.desc.done",
  failed: "collections.queue.desc.failed",
};

const queueDot = (status: QueueStatus): "ok" | "busy" | "bad" | "muted" =>
  status === "done" ? "ok" : status === "running" ? "busy" : status === "failed" ? "bad" : "muted";

// ---- More collections: carousel, pager, tree, scroll treatment, rich text. ----

type CarouselCard = { icon: IconName; titleKey: TranslationKey; bodyKey: TranslationKey; tagKey: TranslationKey };

const carouselCards: CarouselCard[] = [
  { icon: "list-filter", titleKey: "collections.more.carousel.cards.catalog.title", bodyKey: "collections.more.carousel.cards.catalog.body", tagKey: "collections.more.carousel.cards.catalog.tag" },
  { icon: "check", titleKey: "collections.more.carousel.cards.installers.title", bodyKey: "collections.more.carousel.cards.installers.body", tagKey: "collections.more.carousel.cards.installers.tag" },
  { icon: "globe", titleKey: "collections.more.carousel.cards.mirrors.title", bodyKey: "collections.more.carousel.cards.mirrors.body", tagKey: "collections.more.carousel.cards.mirrors.tag" },
  { icon: "layers", titleKey: "collections.more.carousel.cards.notes.title", bodyKey: "collections.more.carousel.cards.notes.body", tagKey: "collections.more.carousel.cards.notes.tag" },
];

// The archive behind the pager: twelve pages of twenty-five records.
const PAGE_SIZE = 25;
const PAGE_TOTAL = 278;
const PAGE_COUNT = Math.ceil(PAGE_TOTAL / PAGE_SIZE);

const projectTree: TreeItem[] = [
  {
    id: "src",
    label: "src",
    children: [
      {
        id: "src/pages",
        label: "pages",
        children: [
          { id: "src/pages/Collections.tsx", label: "Collections.tsx" },
          { id: "src/pages/Editors.tsx", label: "Editors.tsx" },
          { id: "src/pages/registry.ts", label: "registry.ts" },
        ],
      },
      {
        id: "src/sg",
        label: "sg",
        children: [
          { id: "src/sg/materials.ts", label: "materials.ts" },
          { id: "src/sg/ui.tsx", label: "ui.tsx" },
          { id: "src/sg/Icon.tsx", label: "Icon.tsx" },
        ],
      },
      { id: "src/shell", label: "shell", children: [{ id: "src/shell/AppShell.tsx", label: "AppShell.tsx" }] },
    ],
  },
  { id: "theme", label: "theme", children: [{ id: "theme/solid-glass.json", label: "solid-glass.json" }] },
  { id: "nsh.json", label: "nsh.json" },
  { id: "README.md", label: "README.md" },
];

const projectFolders = ["src", "src/pages", "src/sg", "src/shell", "theme"];

const projectSizes: Record<string, string> = {
  "src/pages/Collections.tsx": "18.4 KB",
  "src/pages/Editors.tsx": "11.2 KB",
  "src/pages/registry.ts": "2.6 KB",
  "src/sg/materials.ts": "5.8 KB",
  "src/sg/ui.tsx": "7.4 KB",
  "src/sg/Icon.tsx": "1.9 KB",
  "src/shell/AppShell.tsx": "9.1 KB",
  "theme/solid-glass.json": "6.3 KB",
  "nsh.json": "512 B",
  "README.md": "3.0 KB",
};

// File and folder names are code identifiers: they stay as they are in both
// languages. A missing selection reads as the translated "none".
function findTreeLabel(items: TreeItem[], id: string | null): string | null {
  if (!id) return null;
  for (const item of items) {
    if (item.id === id) return item.label;
    if (item.children) {
      const hit = findTreeLabel(item.children, id);
      if (hit) return hit;
    }
  }
  return null;
}

// The scroll pane's content: a release folder longer than its window.
type AssetRow = { name: string; size: string; icon: IconName };

const assetRows: AssetRow[] = [
  { name: "core-runtime-1.8.2.dmg", size: "84.6 MB", icon: "download" },
  { name: "core-runtime-1.8.2.msi", size: "91.2 MB", icon: "download" },
  { name: "installer-1.4.0.dmg", size: "112.3 MB", icon: "download" },
  { name: "installer-1.4.0.zip", size: "108.7 MB", icon: "archive" },
  { name: "catalog-index-0.9.6.json", size: "12.8 MB", icon: "file-text" },
  { name: "catalog-index-0.9.6.sig", size: "512 B", icon: "lock" },
  { name: "web-bridge-0.3.0-rc.2.tar", size: "6.1 MB", icon: "archive" },
  { name: "codec-pack-2.1.4.pkg", size: "240.9 MB", icon: "image" },
  { name: "codec-pack-2.1.4.exe", size: "252.4 MB", icon: "image" },
  { name: "release-key.pub", size: "744 B", icon: "lock" },
  { name: "changelog.md", size: "9.3 KB", icon: "file-text" },
  { name: "manifest.json", size: "21.0 KB", icon: "file-text" },
  { name: "notices.txt", size: "4.2 KB", icon: "file-text" },
  { name: "license.txt", size: "11.6 KB", icon: "file-text" },
  { name: "mirror-eu.txt", size: "1.1 KB", icon: "globe" },
  { name: "mirror-us.txt", size: "1.1 KB", icon: "globe" },
  { name: "SHA256SUMS.txt", size: "3.7 KB", icon: "check" },
  { name: "provenance.json", size: "8.8 KB", icon: "file-text" },
];

// ---- A compact toolbar button for the rich document. ----
function ToolButton(props: { icon: IconName; label: string; active?: boolean; disabled?: boolean; onPress: () => void }) {
  return (
    <Button
      accessibilityLabel={props.label}
      disabled={props.disabled}
      onPress={props.onPress}
      class="active:opacity-70 disabled:opacity-40"
      hoverStyle={hovered()}
      style={[
        props.active ? selected() : {},
        {
          width: 27,
          height: 27,
          ...corners(8),
          alignItems: "center",
          justifyContent: "center",
          ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
        },
      ]}
    >
      <Icon name={props.icon} size={13} tint={token("foreground")} />
    </Button>
  );
}

/** A small rich document: Tiptap-style blocks, run by the editor's own commands. */
function RichSpecimen() {
  const editor = createRichEditor({ extensions: [StarterKit], content: t("collections.more.notes.doc"), format: "markdown" });
  const initialText = editor.getText();
  const revision = signal(editor.revision);
  editor.on("revision", ({ revision: next }) => revision.set(next));

  // Read the revision first, so every toolbar state follows the document.
  const on = (name: string, attrs?: Record<string, unknown>) => {
    revision();
    return editor.isActive(name, attrs ?? null);
  };
  const can = (cmd: RichCommand) => {
    revision();
    return editor.can(cmd);
  };
  const run = (cmd: RichCommand) => {
    editor.run(cmd);
    editor.focus();
  };
  const words = () => {
    revision();
    return editor.words();
  };
  const dirty = () => {
    revision();
    return editor.getText() !== initialText;
  };

  const heading = command("toggleHeading", { level: 2 });
  const paragraph = command("setParagraph");
  const bold = command("toggleBold");
  const italic = command("toggleItalic");
  const bullet = command("toggleBulletList");

  return (
    <View style={{ gap: 10 }}>
      <View style={{ ...corners(10), overflow: "hidden", backgroundColor: token("field"), boxShadow: `inset 0 0 0 1px ${token("border")}, inset 0 1px 0 ${token("field-rim")}` }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 3,
            paddingHorizontal: 8,
            paddingVertical: 6,
            backgroundColor: token("muted"),
            borderBottomWidth: 1,
            borderBottomColor: token("border"),
          }}
        >
          <ToolButton icon="undo-2" label={t("collections.more.notes.toolbar.undo")} disabled={!can(undo())} onPress={() => run(undo())} />
          <ToolButton icon="redo-2" label={t("collections.more.notes.toolbar.redo")} disabled={!can(redo())} onPress={() => run(redo())} />
          <View style={{ width: 1, height: 16, marginHorizontal: 3, backgroundColor: token("border") }} />
          <ToolButton icon="heading-2" label={t("collections.more.notes.toolbar.heading")} active={on("heading", { level: 2 })} disabled={!can(heading)} onPress={() => run(heading)} />
          <ToolButton icon="pilcrow" label={t("collections.more.notes.toolbar.paragraph")} active={on("paragraph")} disabled={!can(paragraph)} onPress={() => run(paragraph)} />
          <ToolButton icon="bold" label={t("collections.more.notes.toolbar.bold")} active={on("bold")} disabled={!can(bold)} onPress={() => run(bold)} />
          <ToolButton icon="italic" label={t("collections.more.notes.toolbar.italic")} active={on("italic")} disabled={!can(italic)} onPress={() => run(italic)} />
          <ToolButton icon="list" label={t("collections.more.notes.toolbar.bullets")} active={on("bulletList")} disabled={!can(bullet)} onPress={() => run(bullet)} />
          <View style={{ flex: 1 }} />
          <Text style={{ fontSize: 10.5, fontFamily: "monospace", color: token("muted-foreground") }}>{t("collections.more.notes.words", { count: words() })}</Text>
        </View>
        <RichEditor
          editor={editor}
          accessibilityLabel={t("collections.more.notes.accessibility")}
          placeholder={t("collections.more.notes.placeholder")}
          style={{ height: 214 }}
          styles={{
            root: { color: token("foreground") },
            content: { gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
            placeholder: { color: token("muted-foreground") },
            bulletMarker: { color: token("muted-foreground") },
            orderedMarker: { color: token("muted-foreground") },
            nodes: {
              paragraph: { fontSize: 13, lineHeight: 21, color: token("foreground") },
              "heading[level=1]": { fontSize: 20, fontWeight: "700", letterSpacing: -0.3, color: token("foreground") },
              "heading[level=2]": { fontSize: 16.5, fontWeight: "650", color: token("foreground") },
              blockquote: { borderLeftWidth: 3, borderLeftColor: token("border"), paddingLeft: 10, color: token("muted-foreground") },
              codeBlock: { fontFamily: "monospace", fontSize: 11.5, backgroundColor: token("muted"), ...corners(6), paddingHorizontal: 10, paddingVertical: 8 },
              bulletList: { paddingLeft: 18, gap: 2 },
              orderedList: { paddingLeft: 18, gap: 2 },
              horizontalRule: { height: 1, backgroundColor: token("border") },
            },
            marks: {
              bold: { fontWeight: "700" },
              italic: { fontStyle: "italic" },
              code: { fontFamily: "monospace", fontSize: 11.5, backgroundColor: token("muted") },
              link: { color: token("link"), textDecorationLine: "underline" },
              strike: { textDecorationLine: "line-through" },
            },
          }}
        />
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Chip label={dirty() ? t("collections.more.notes.edited") : t("collections.more.notes.clean")} tone={dirty() ? "default" : "secondary"} />
        <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>
          {dirty() ? t("collections.more.notes.editedNote") : t("collections.more.notes.cleanNote")}
        </Text>
        <Btn kind="ghost" size="sm" icon="rotate-ccw" label={t("collections.more.notes.reset")} onPress={() => editor.setContent(t("collections.more.notes.doc"), "markdown")} />
      </View>
    </View>
  );
}

export function CollectionsPage() {
  // ---- Data table state: the app owns sort and selection. ----
  const sort = signal<DataTableSort | null>({ key: "name", direction: "ascending" });
  const selection = signal<DataTableSelection | null>(null);

  const sortedRows = () => {
    const rows = tableRows.map((row) => ({ ...row, name: t(row.nameKey) }));
    const by = sort();
    if (!by) return rows;
    const dir = by.direction === "descending" ? -1 : 1;
    rows.sort((a, b) => (by.key === "downloads" ? a.downloads - b.downloads : a.name.localeCompare(b.name)) * dir);
    return rows;
  };
  const selectedName = () => {
    const sel = selection();
    return sel && sel.row != null ? sortedRows()[sel.row]?.name : undefined;
  };

  // ---- Queue state: it advances on its own, as a real queue does. ----
  const queue = signal<QueueItem[]>(initialQueue.map((item) => ({ ...item })));
  const paused = signal(false);
  const density = signal<"compact" | "comfortable">("comfortable");

  const step = () => {
    if (paused()) return;
    const current = queue();
    const running = current.some((item) => item.status === "running");
    if (!running) {
      const nextQueued = current.findIndex((item) => item.status === "queued");
      if (nextQueued < 0) return;
      queue.set(current.map((item, i) => (i === nextQueued ? { ...item, status: "running", progress: 4 } : item)));
      return;
    }
    queue.set(
      current.map((item) => {
        if (item.status !== "running") return item;
        const progress = Math.min(100, item.progress + 6);
        return progress >= 100 ? { ...item, progress: 100, status: "done" } : { ...item, progress };
      }),
    );
  };
  const timer = setInterval(step, 650);
  cleanup(() => clearInterval(timer));

  const resetQueue = () => queue.set(initialQueue.map((item) => ({ ...item })));

  // ---- Empty and loading specimens, each with its own switch. ----
  const emptied = signal(false);
  const loading = signal(true);

  // ---- More collections: one piece of state per specimen. ----
  const slide = signal(0);
  const page = signal(3);
  const jump = signal("");
  const firstRow = () => (page() - 1) * PAGE_SIZE + 1;
  const lastRow = () => Math.min(page() * PAGE_SIZE, PAGE_TOTAL);
  const previewRows = () => Array.from({ length: Math.min(3, lastRow() - firstRow() + 1) }, (_, i) => firstRow() + i);
  const jumpTo = () => {
    const n = Number.parseInt(jump(), 10);
    if (Number.isFinite(n)) page.set(Math.min(PAGE_COUNT, Math.max(1, n)));
    jump.set("");
  };

  const treeOpen = signal<string[]>(["src", "src/pages"]);
  const treeSelected = signal<string | null>("src/pages/Collections.tsx");
  const barMode = signal<"always" | "hover">("always");
  let scrollPane: ScrollRef | undefined;

  return (
    <View style={{ gap: 26 }}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>{t("collections.title")}</Text>
        <Text style={{ fontSize: 13.5, lineHeight: 21, color: token("muted-foreground") }}>{t("collections.intro")}</Text>
      </View>

      <Section title={t("collections.table.sectionTitle")} detail={t("collections.table.sectionDetail")}>
        <Demo
          title={t("collections.table.title")}
          detail={t("collections.table.detail")}
          right={<Chip label={t("collections.table.chip")} tone="outline" />}
        >
          <View style={{ ...corners(10), overflow: "hidden", boxShadow: `inset 0 0 0 1px ${token("border")}` }}>
            <Table accessibilityLabel={t("collections.table.accessibility")}>
              <TableHeader>
                <TableRow style={{ backgroundColor: token("muted"), borderBottomWidth: 1, borderBottomColor: token("border") }}>
                  <Cell head flex={1}>
                    <HeadLabel label={t("collections.table.head.component")} />
                  </Cell>
                  <Cell head width={124}>
                    <HeadLabel label={t("collections.table.head.channel")} />
                  </Cell>
                  <Cell head width={122}>
                    <HeadLabel label={t("collections.table.head.version")} />
                  </Cell>
                  <Cell head width={104} end>
                    <HeadLabel label={t("collections.table.head.size")} end />
                  </Cell>
                  <Cell head width={132}>
                    <HeadLabel label={t("collections.table.head.status")} />
                  </Cell>
                </TableRow>
              </TableHeader>
              <TableBody>
                <Each of={releases}>
                  {(release, i) => (
                    <TableRow
                      hoverStyle={hovered()}
                      style={{
                        borderTopWidth: i() === 0 ? 0 : 1,
                        borderTopColor: token("border"),
                        ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
                      }}
                    >
                      <Cell flex={1}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                          <View style={{ ...control(), width: 26, height: 26, ...corners(8), alignItems: "center", justifyContent: "center" }}>
                            <Icon name={release().icon} size={13} tint={token("foreground")} />
                          </View>
                          <View style={{ gap: 1 }}>
                            <Text style={{ fontSize: 13, fontWeight: "550", color: token("foreground") }}>{t(release().nameKey)}</Text>
                            <Text style={{ fontSize: 10.5, fontFamily: "monospace", color: token("muted-foreground") }}>{release().id}</Text>
                          </View>
                        </View>
                      </Cell>
                      <Cell width={124}>
                        <View style={{ flexDirection: "row" }}>
                          <Chip label={t(channelKey[release().channel])} tone={channelTone(release().channel)} />
                        </View>
                      </Cell>
                      <Cell width={122}>
                        <Text style={{ fontSize: 12, fontFamily: "monospace", color: token("foreground") }}>{release().version}</Text>
                      </Cell>
                      <Cell width={104} end>
                        <Text style={{ fontSize: 12, fontFamily: "monospace", color: token("foreground"), textAlign: "right" }}>{release().size}</Text>
                      </Cell>
                      <Cell width={132}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                          <Dot tone={dotTone(release().status)} />
                          <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t(statusKey[release().status])}</Text>
                        </View>
                      </Cell>
                    </TableRow>
                  )}
                </Each>
              </TableBody>
              <TableFooter>
                <TableRow style={{ borderTopWidth: 1, borderTopColor: token("border"), backgroundColor: token("muted") }}>
                  <Cell flex={1}>
                    <Text style={{ fontSize: 11.5, fontWeight: "600", color: token("foreground") }}>{t("collections.table.footerComponents")}</Text>
                  </Cell>
                  <Cell width={124}>
                    <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("collections.table.footerChannels")}</Text>
                  </Cell>
                  <Cell width={122} />
                  <Cell width={104} end>
                    <Text style={{ fontSize: 11.5, fontFamily: "monospace", color: token("foreground"), textAlign: "right" }}>456.7 MB</Text>
                  </Cell>
                  <Cell width={132}>
                    <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("collections.table.footerSigned")}</Text>
                  </Cell>
                </TableRow>
              </TableFooter>
              <TableCaption>
                <View style={{ paddingHorizontal: 12, paddingVertical: 9, borderTopWidth: 1, borderTopColor: token("border") }}>
                  <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("collections.table.caption")}</Text>
                </View>
              </TableCaption>
            </Table>
          </View>
        </Demo>
      </Section>

      <Section title={t("collections.dataTable.sectionTitle")} detail={t("collections.dataTable.sectionDetail")}>
        <Demo
          title={t("collections.dataTable.title")}
          detail={t("collections.dataTable.detail")}
          right={<Chip label={t("collections.dataTable.chip")} tone="outline" />}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>
              {sort()
                ? t("collections.dataTable.sortedBy", {
                    column: sort()?.key ?? "",
                    direction: sort()?.direction === "descending" ? t("collections.dataTable.descending") : t("collections.dataTable.ascending"),
                  })
                : t("collections.dataTable.unsorted")}
            </Text>
            <If when={selectedName() != null}>
              <Chip label={t("collections.dataTable.selected", { name: selectedName() ?? "" })} tone="default" />
              <Btn kind="ghost" size="sm" label={t("collections.dataTable.clear")} onPress={() => selection.set(null)} />
            </If>
            <Btn kind="secondary" size="sm" label={t("collections.dataTable.clearSort")} onPress={() => sort.set(null)} />
          </View>
          <View style={{ ...corners(10), overflow: "hidden", boxShadow: `inset 0 0 0 1px ${token("border")}` }}>
            <DataTable
              accessibilityLabel={t("collections.dataTable.accessibility")}
              columns={tableColumns()}
              data={sortedRows()}
              sort={sort()}
              onSortChange={({ sort: next }) => {
                sort.set(next);
                selection.set(null);
              }}
              selection={selection()}
              onSelectionChange={({ selection: next }) => selection.set(next)}
              rowHeight={36}
              headerHeight={34}
              fontSize={12.5}
              style={{ height: 236 }}
              styles={{
                root: { backgroundColor: "transparent" },
                header: { backgroundColor: token("hover-faint"), borderBottomWidth: 1, borderBottomColor: token("border") },
                headerCell: { paddingHorizontal: 12, color: token("muted-foreground"), fontWeight: "600", ...motion(MOTION.base, MOTION.ease, "backgroundColor, color") },
                headerContent: { color: token("muted-foreground") },
                row: { borderBottomWidth: 1, borderBottomColor: token("border"), ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity") },
                rowHover: hovered(),
                rowSelected: selected(),
                cell: { paddingHorizontal: 12 },
                sortIndicator: { color: token("muted-foreground"), opacity: 0.6, ...motion(MOTION.base, MOTION.ease, "opacity, color") },
              }}
              renderCell={(cell) => {
                const row = sortedRows()[cell.row];
                const align = tableColumns()[cell.column].align === "end" ? "right" : "left";
                if (cell.key === "channel") {
                  return (
                    <View style={{ flexDirection: "row", alignItems: "center" }}>
                      <Chip label={t(channelKey[row.channel])} tone={channelTone(row.channel)} />
                    </View>
                  );
                }
                if (cell.key === "status") {
                  return (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                      <Dot tone={dotTone(row.status)} />
                      <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t(statusKey[row.status])}</Text>
                    </View>
                  );
                }
                if (cell.key === "downloads") {
                  return (
                    <Text style={{ fontSize: 12, fontFamily: "monospace", color: token("foreground"), textAlign: "right" }}>{row.downloads.toLocaleString()}</Text>
                  );
                }
                return (
                  <Text
                    style={{
                      fontSize: cell.key === "name" ? 13 : 12,
                      fontWeight: cell.key === "name" ? "550" : "400",
                      fontFamily: cell.key === "version" || cell.key === "size" ? "monospace" : undefined,
                      color: token("foreground"),
                      textAlign: align,
                    }}
                  >
                    {cell.text}
                  </Text>
                );
              }}
            />
          </View>
        </Demo>
      </Section>

      <Section title={t("collections.queue.sectionTitle")} detail={t("collections.queue.sectionDetail")}>
        <Demo
          title={t("collections.queue.title")}
          detail={t("collections.queue.detail")}
          right={
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Btn kind={density() === "comfortable" ? "primary" : "secondary"} size="sm" label={t("collections.queue.comfortable")} onPress={() => density.set("comfortable")} />
              <Btn kind={density() === "compact" ? "primary" : "secondary"} size="sm" label={t("collections.queue.compact")} onPress={() => density.set("compact")} />
            </View>
          }
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>
              {t("collections.queue.summary", {
                done: queue().filter((item) => item.status === "done").length,
                total: queue().length,
                state: paused() ? t("collections.queue.paused") : t("collections.queue.running"),
              })}
            </Text>
            <Btn
              kind="secondary"
              size="sm"
              icon={paused() ? "play" : "pause"}
              label={paused() ? t("collections.queue.resume") : t("collections.queue.pause")}
              onPress={() => paused.update((v) => !v)}
            />
            <Btn kind="ghost" size="sm" icon="rotate-ccw" label={t("collections.queue.reset")} onPress={resetQueue} />
          </View>
          <View style={{ ...corners(10), overflow: "hidden", boxShadow: `inset 0 0 0 1px ${token("border")}` }}>
            <Each of={queue()}>
              {(item, i) => {
                const compact = density() === "compact";
                return (
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 12,
                      paddingHorizontal: 14,
                      paddingVertical: compact ? 8 : 12,
                      borderTopWidth: i() === 0 ? 0 : 1,
                      borderTopColor: token("border"),
                      ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
                    }}
                  >
                    <View
                      style={{
                        ...control(),
                        width: compact ? 28 : 34,
                        height: compact ? 28 : 34,
                        ...corners(9),
                        alignItems: "center",
                        justifyContent: "center",
                        ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
                      }}
                    >
                      <Icon name={item().icon} size={compact ? 13 : 15} tint={token("foreground")} />
                    </View>
                    <View style={{ flex: 1, gap: compact ? 3 : 5 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                        <Text style={{ fontSize: compact ? 12.5 : 13.5, fontWeight: "550", color: token("foreground") }}>{t(item().nameKey)}</Text>
                        <If when={!compact}>
                          <Chip label={t(channelKey[item().channel])} tone={channelTone(item().channel)} />
                        </If>
                        <Text style={{ fontSize: 10.5, fontFamily: "monospace", color: token("muted-foreground") }}>v{item().version}</Text>
                        <View style={{ flex: 1 }} />
                        <Text style={{ fontSize: 11, fontFamily: "monospace", color: token("muted-foreground") }}>{item().progress}%</Text>
                      </View>
                      <GlassProgress
                        value={item().progress}
                        label={t(item().nameKey)}
                        height={compact ? 5 : 7}
                        trackStyle={{ height: compact ? 5 : 7, ...corners(999), ...well() }}
                        indicatorStyle={{ height: compact ? 5 : 7, ...corners(999) }}
                      />
                      <If when={!compact}>
                        <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t(queueDescKey[item().status])}</Text>
                      </If>
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 7, width: compact ? 106 : 132, justifyContent: "flex-end" }}>
                      <Dot tone={queueDot(item().status)} />
                      <Chip
                        label={t(queueLabelKey[item().status])}
                        tone={item().status === "running" ? "default" : item().status === "failed" ? "destructive" : item().status === "done" ? "secondary" : "outline"}
                      />
                    </View>
                  </View>
                );
              }}
            </Each>
          </View>
        </Demo>
      </Section>

      <Section title={t("collections.empty.sectionTitle")} detail={t("collections.empty.sectionDetail")}>
        <View style={{ flexDirection: "row", gap: 14, alignItems: "stretch", flexWrap: "wrap" }}>
          <Pane style={{ flex: 1, minWidth: 320, minHeight: 218, padding: 22, alignItems: "center", justifyContent: "center", gap: 9 }}>
            <If when={!emptied()}>
              <View style={{ ...control(), width: 44, height: 44, ...corners(999), alignItems: "center", justifyContent: "center" }}>
                <Icon name="inbox" size={20} tint={token("muted-foreground")} />
              </View>
              <Text style={{ fontSize: 16, fontWeight: "600", color: token("card-foreground") }}>{t("collections.empty.emptyTitle")}</Text>
              <Text style={{ maxWidth: 300, fontSize: 12.5, lineHeight: 19, color: token("muted-foreground"), textAlign: "center" }}>{t("collections.empty.emptyBody")}</Text>
              <Btn kind="secondary" size="sm" icon="refresh-cw" label={t("collections.empty.clearFilters")} onPress={() => emptied.set(true)} />
            </If>
            <If when={emptied()}>
              <View style={{ width: 44, height: 44, ...corners(999), alignItems: "center", justifyContent: "center", ...ink() }}>
                <Icon name="check" size={20} tint={token("primary-foreground")} stroke={2.5} />
              </View>
              <Text style={{ fontSize: 16, fontWeight: "600", color: token("card-foreground") }}>{t("collections.empty.clearedTitle")}</Text>
              <Text style={{ maxWidth: 300, fontSize: 12.5, lineHeight: 19, color: token("muted-foreground"), textAlign: "center" }}>{t("collections.empty.clearedBody")}</Text>
              <Btn kind="ghost" size="sm" label={t("collections.empty.showEmpty")} onPress={() => emptied.set(false)} />
            </If>
            <Chip label={t("collections.empty.emptyChip")} tone="outline" />
          </Pane>

          <Pane style={{ flex: 1, minWidth: 320, minHeight: 218, padding: 22, gap: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
              <View style={{ ...control(), width: 30, height: 30, ...corners(9), alignItems: "center", justifyContent: "center" }}>
                <Icon name={loading() ? "loader-circle" : "circle-check"} size={15} tint={loading() ? token("muted-foreground") : token("success")} />
              </View>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>{loading() ? t("collections.empty.loadingTitle") : t("collections.empty.loadedTitle")}</Text>
                <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>
                  {loading() ? t("collections.empty.loadingDetail") : t("collections.empty.loadedDetail")}
                </Text>
              </View>
              <Chip label={loading() ? t("collections.empty.syncing") : t("collections.empty.fresh")} tone={loading() ? "outline" : "secondary"} />
            </View>

            <If when={loading()}>
              <View style={{ gap: 12, paddingVertical: 4 }}>
                <Each of={[80, 62, 46]}>
                  {(width, i) => (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                      <View style={{ width: 22, height: 22, ...corners(7), backgroundColor: token("muted") }} />
                      <View style={{ width: `${width()}%`, height: 10, ...corners(999), backgroundColor: token("muted"), opacity: i() === 0 ? 1 : 0.7 }} />
                    </View>
                  )}
                </Each>
              </View>
              <GlassProgress indeterminate label={t("collections.empty.loadingAccessibility")} height={6} />
            </If>
            <If when={!loading()}>
              <View style={{ flex: 1, justifyContent: "center", gap: 4 }}>
                <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("collections.empty.loadedBody")}</Text>
              </View>
            </If>

            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Btn
                kind={loading() ? "secondary" : "primary"}
                size="sm"
                icon={loading() ? "check" : "refresh-cw"}
                label={loading() ? t("collections.empty.simulateFinish") : t("collections.empty.reload")}
                onPress={() => loading.update((v) => !v)}
              />
              <View style={{ flex: 1 }} />
              <Chip label={t("collections.empty.loadingChip")} tone="outline" />
            </View>
          </Pane>
        </View>
      </Section>

      <Section title={t("collections.more.sectionTitle")} detail={t("collections.more.sectionDetail")}>
        <View style={{ flexDirection: "row", gap: 14, alignItems: "stretch", flexWrap: "wrap" }}>
          <Demo
            title={t("collections.more.carousel.title")}
            detail={t("collections.more.carousel.detail")}
            right={<Chip label={t("collections.more.carousel.chip")} tone="outline" />}
            style={{ flexBasis: "47%", flexGrow: 1, minWidth: 380 }}
          >
            <Carousel index={slide()} onChange={({ index }) => slide.set(index)} accessibilityLabel={t("collections.more.carousel.accessibility")} style={{ gap: 10 }}>
              <CarouselContent style={{ height: 166, ...corners(10), overflow: "hidden" }}>
                <Each of={carouselCards}>
                  {(card, i) => (
                    <CarouselItem
                      accessibilityLabel={t("collections.more.carousel.slide", { index: i() + 1, total: carouselCards.length, title: t(card().titleKey) })}
                      style={{ width: "100%", height: "100%" }}
                    >
                      <View
                        style={{
                          flex: 1,
                          padding: 16,
                          gap: 8,
                          ...corners(10),
                          backgroundColor: token("muted"),
                          boxShadow: `inset 0 0 0 1px ${token("border")}`,
                          ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
                        }}
                      >
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                          <View style={{ ...control(), width: 32, height: 32, ...corners(9), alignItems: "center", justifyContent: "center" }}>
                            <Icon name={card().icon} size={15} tint={token("brand")} />
                          </View>
                          <View style={{ flex: 1, gap: 1 }}>
                            <Text style={{ fontSize: 14, fontWeight: "600", color: token("foreground") }}>{t(card().titleKey)}</Text>
                            <Text style={{ fontSize: 10.5, fontFamily: "monospace", color: token("muted-foreground") }}>
                              {t("collections.more.carousel.cardIndex", { index: i() + 1, total: carouselCards.length })}
                            </Text>
                          </View>
                          <Chip label={t(card().tagKey)} tone="outline" />
                        </View>
                        <Text style={{ flex: 1, fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t(card().bodyKey)}</Text>
                        <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{t("collections.more.carousel.sync")}</Text>
                      </View>
                    </CarouselItem>
                  )}
                </Each>
              </CarouselContent>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <CarouselPrevious
                  accessibilityLabel={t("collections.more.carousel.previous")}
                  hoverStyle={hovered()}
                  disabledStyle={{ opacity: 0.3 }}
                  style={{
                    ...control(),
                    width: 28,
                    height: 28,
                    ...corners(999),
                    alignItems: "center",
                    justifyContent: "center",
                    ...motion(MOTION.base, MOTION.ease, "opacity"),
                  }}
                >
                  <Icon name="chevron-left" size={14} tint={token("foreground")} />
                </CarouselPrevious>
                <CarouselPagination
                  accessibilityLabel={t("collections.more.carousel.choose")}
                  style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }}
                >
                  <Each of={carouselCards}>
                    {(card, i) => (
                      <CarouselPaginationItem
                        index={i()}
                        accessibilityLabel={t(card().titleKey)}
                        style={{ width: 7, height: 7, ...corners(999), backgroundColor: token("border"), ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity") }}
                        selectedStyle={{ backgroundColor: token("brand"), ...motion(MOTION.base, MOTION.ease, "backgroundColor") }}
                      />
                    )}
                  </Each>
                </CarouselPagination>
                <CarouselNext
                  accessibilityLabel={t("collections.more.carousel.next")}
                  hoverStyle={hovered()}
                  disabledStyle={{ opacity: 0.3 }}
                  style={{
                    ...control(),
                    width: 28,
                    height: 28,
                    ...corners(999),
                    alignItems: "center",
                    justifyContent: "center",
                    ...motion(MOTION.base, MOTION.ease, "opacity"),
                  }}
                >
                  <Icon name="chevron-right" size={14} tint={token("foreground")} />
                </CarouselNext>
              </View>
            </Carousel>
          </Demo>

          <Demo
            title={t("collections.more.pager.title")}
            detail={t("collections.more.pager.detail")}
            right={<Chip label={t("collections.more.pager.chip")} tone="outline" />}
            style={{ flexBasis: "47%", flexGrow: 1, minWidth: 380 }}
          >
            <View style={{ ...corners(10), overflow: "hidden", boxShadow: `inset 0 0 0 1px ${token("border")}` }}>
              <Each of={previewRows()}>
                {(n, i) => (
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderTopWidth: i() === 0 ? 0 : 1,
                      borderTopColor: token("border"),
                      ...motion(MOTION.base, MOTION.ease, "backgroundColor"),
                    }}
                  >
                    <Text style={{ fontSize: 11, fontFamily: "monospace", color: token("muted-foreground") }}>{`REC-${String(n()).padStart(4, "0")}`}</Text>
                    <Text style={{ flex: 1, fontSize: 12.5, color: token("foreground") }}>{t("collections.more.pager.record", { n: n() })}</Text>
                    <Dot tone={n() % 3 === 0 ? "warn" : "ok"} />
                  </View>
                )}
              </Each>
            </View>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingHorizontal: 10,
                paddingVertical: 8,
                ...corners(10),
                backgroundColor: token("muted"),
                boxShadow: `inset 0 0 0 1px ${token("border")}`,
              }}
            >
              <Pagination
                page={page()}
                totalPages={PAGE_COUNT}
                visiblePages={7}
                accessibilityLabel={t("collections.more.pager.accessibility")}
                previousAccessibilityLabel={t("collections.more.pager.previous")}
                nextAccessibilityLabel={t("collections.more.pager.next")}
                style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 4 }}
                itemClass="min-w-8 h-8 px-2 flex-row items-center justify-center rounded-md text-sm text-foreground transition-colors hover:bg-hover active:opacity-70 selected:bg-brand selected:text-brand-foreground disabled:opacity-35 focus:outline-2 focus:outline-ring corner-squircle"
                itemStyle={{ ...corners(concentric(10, 8)), ...motion(MOTION.base, MOTION.ease, "color, backgroundColor, opacity") }}
                renderItem={(item) => {
                  if (item.kind === "previous") return <Icon name="chevron-left" size={13} tint={token("muted-foreground")} />;
                  if (item.kind === "next") return <Icon name="chevron-right" size={13} tint={token("muted-foreground")} />;
                  if (item.kind === "ellipsis") return <Icon name="ellipsis" size={13} tint={token("muted-foreground")} />;
                  return <Text style={{ fontSize: 12, fontFamily: "monospace" }}>{item.page}</Text>;
                }}
                onChange={({ page: next }) => page.set(next)}
              />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>
                {t("collections.more.pager.showing", { from: firstRow(), to: lastRow(), total: PAGE_TOTAL, pages: PAGE_COUNT })}
              </Text>
              <View style={{ width: 88 }}>
                <GlassField value={jump()} onChange={(value) => jump.set(value.replace(/[^0-9]/g, ""))} placeholder={t("collections.more.pager.page")} />
              </View>
              <Btn kind="secondary" size="sm" label={t("collections.more.pager.go")} onPress={jumpTo} />
            </View>
          </Demo>
        </View>

        <View style={{ flexDirection: "row", gap: 14, alignItems: "stretch", flexWrap: "wrap" }}>
          <Demo
            title={t("collections.more.tree.title")}
            detail={t("collections.more.tree.detail")}
            right={<Chip label={t("collections.more.tree.chip")} tone="outline" />}
            style={{ flexBasis: "47%", flexGrow: 1, minWidth: 380 }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>
                {t("collections.more.tree.summary", {
                  count: treeOpen().length,
                  name: findTreeLabel(projectTree, treeSelected()) ?? t("collections.more.tree.none"),
                })}
              </Text>
              <Btn kind="secondary" size="sm" label={t("collections.more.tree.expandAll")} onPress={() => treeOpen.set(projectFolders.slice())} />
              <Btn kind="ghost" size="sm" label={t("collections.more.tree.collapseAll")} onPress={() => treeOpen.set([])} />
            </View>
            <View style={{ ...corners(10), overflow: "hidden", backgroundColor: token("muted"), boxShadow: `inset 0 0 0 1px ${token("border")}` }}>
              <Tree
                items={projectTree}
                expanded={treeOpen()}
                selected={treeSelected()}
                reveal
                accessibilityLabel={t("collections.more.tree.accessibility")}
                style={{ height: 244 }}
                listStyle={{ padding: 6 }}
                itemClass="group h-8 rounded-md text-foreground hover:bg-hover selected:bg-brand-muted selected:text-brand focus:outline-2 focus:outline-ring corner-squircle"
                itemStyle={{ ...corners(concentric(10, 6)), ...motion(MOTION.base, MOTION.ease, "color, backgroundColor, opacity") }}
                onExpandedChange={({ expanded }) => treeOpen.set(expanded)}
                onSelectedChange={({ selected: next }) => treeSelected.set(next)}
                renderItem={(entry) => (
                  <View style={{ height: 30, flexDirection: "row", alignItems: "center", gap: 6, paddingLeft: 8 + entry.depth * 15, paddingRight: 8 }}>
                    <View style={{ width: 12, alignItems: "center" }}>
                      <If when={entry.folder}>
                        <View style={{ transform: treeOpen().includes(entry.id) ? "rotate(90deg)" : "rotate(0deg)", ...motion(MOTION.base, MOTION.float, "transform") }}>
                          <Icon name="chevron-right" size={11} tint={token("muted-foreground")} />
                        </View>
                      </If>
                    </View>
                    <Icon name={entry.folder ? "folder-input" : "file-text"} size={13} tint={entry.folder ? token("brand") : token("muted-foreground")} />
                    <Text style={{ flex: 1, fontSize: 12.5 }}>{entry.label}</Text>
                    <If when={!entry.folder && projectSizes[entry.id] != null}>
                      <Text style={{ fontSize: 10.5, fontFamily: "monospace", color: token("muted-foreground") }}>{projectSizes[entry.id]}</Text>
                    </If>
                  </View>
                )}
              />
            </View>
          </Demo>

          <Demo
            title={t("collections.more.scroll.title")}
            detail={t("collections.more.scroll.detail")}
            right={
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Btn kind={barMode() === "always" ? "primary" : "secondary"} size="sm" label={t("collections.more.scroll.always")} onPress={() => barMode.set("always")} />
                <Btn kind={barMode() === "hover" ? "primary" : "secondary"} size="sm" label={t("collections.more.scroll.hover")} onPress={() => barMode.set("hover")} />
              </View>
            }
            style={{ flexBasis: "47%", flexGrow: 1, minWidth: 380 }}
          >
            <View style={{ position: "relative", ...corners(10), overflow: "hidden", boxShadow: `inset 0 0 0 1px ${token("border")}` }}>
              <Scroll ref={(r) => (scrollPane = r)} scrollbar={false} style={{ height: 232 }}>
                <View style={{ paddingVertical: 4 }}>
                  <Each of={assetRows}>
                    {(row, i) => (
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 10,
                          paddingLeft: 14,
                          paddingRight: 24,
                          paddingVertical: 8,
                          borderTopWidth: i() === 0 ? 0 : 1,
                          borderTopColor: token("border"),
                          ...motion(MOTION.base, MOTION.ease, "backgroundColor"),
                        }}
                      >
                        <Icon name={row().icon} size={13} tint={token("muted-foreground")} />
                        <Text style={{ flex: 1, fontSize: 12, fontFamily: "monospace", color: token("foreground") }}>{row().name}</Text>
                        <Text style={{ fontSize: 10.5, fontFamily: "monospace", color: token("muted-foreground") }}>{row().size}</Text>
                      </View>
                    )}
                  </Each>
                </View>
              </Scroll>
              <Scrollbar
                scroll={scrollPane}
                mode={barMode()}
                accessibilityLabel={t("collections.more.scroll.accessibility")}
                style={{ position: "absolute", top: 4, bottom: 4, right: 0, width: 14, paddingHorizontal: 4, alignItems: "flex-end" }}
                thumbStyle={{ width: 6, ...corners(999), backgroundColor: token("muted-foreground"), opacity: 0.55 }}
              />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Chip label={barMode() === "always" ? t("collections.more.scroll.always") : t("collections.more.scroll.hover")} tone="outline" />
              <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>
                {t("collections.more.scroll.summary", { count: assetRows.length })}
              </Text>
            </View>
          </Demo>
        </View>

        <Demo
          title={t("collections.more.notes.title")}
          detail={t("collections.more.notes.detail")}
          right={<Chip label={t("collections.more.notes.chip")} tone="outline" />}
        >
          <RichSpecimen />
        </Demo>
      </Section>
    </View>
  );
}
