import { cleanup, Scroll, type ScrollRef, signal, Text, token, View, type JSX } from "nsh";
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
  Progress,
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
import { Icon, type IconName } from "../sg/Icon";
import { Btn, Chip, Demo, Dot, Field, Pane, Section } from "../sg/ui";
import { control, hovered, ink, selected, well } from "../sg/materials";

// The releases the manifest lists: one row per component, as the app reads
// them from the catalog.
type Release = {
  id: string;
  name: string;
  icon: IconName;
  channel: "stable" | "beta" | "nightly";
  version: string;
  size: string;
  status: "Signed" | "Review" | "Building" | "Failed";
};

const releases: Release[] = [
  { id: "core-runtime", name: "Core Runtime", icon: "database", channel: "stable", version: "1.8.2", size: "84.6 MB", status: "Signed" },
  { id: "installer", name: "Installer", icon: "download", channel: "stable", version: "1.4.0", size: "112.3 MB", status: "Signed" },
  { id: "catalog-index", name: "Catalog Index", icon: "list-filter", channel: "beta", version: "0.9.6", size: "12.8 MB", status: "Review" },
  { id: "web-bridge", name: "Web Bridge", icon: "globe", channel: "nightly", version: "0.3.0-rc.2", size: "6.1 MB", status: "Building" },
  { id: "codec-pack", name: "Media Codec Pack", icon: "image", channel: "beta", version: "2.1.4", size: "240.9 MB", status: "Failed" },
];

const channelTone = (channel: string): "default" | "secondary" | "outline" =>
  channel === "stable" ? "secondary" : channel === "beta" ? "outline" : "default";

const dotTone = (status: string): "ok" | "warn" | "busy" | "bad" =>
  status === "Signed" ? "ok" : status === "Review" ? "warn" : status === "Building" ? "busy" : "bad";

const statusText = { Signed: "signed", Review: "in review", Building: "building", Failed: "failed" } as const;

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
type ReleaseRow = {
  name: string;
  version: string;
  channel: string;
  size: string;
  downloads: number;
  status: string;
};

const tableRows: ReleaseRow[] = [
  { name: "Core Runtime", version: "1.8.2", channel: "stable", size: "84.6 MB", downloads: 12840, status: "Signed" },
  { name: "Installer", version: "1.4.0", channel: "stable", size: "112.3 MB", downloads: 8321, status: "Signed" },
  { name: "Catalog Index", version: "0.9.6", channel: "beta", size: "12.8 MB", downloads: 2604, status: "Review" },
  { name: "Web Bridge", version: "0.3.0-rc.2", channel: "nightly", size: "6.1 MB", downloads: 742, status: "Building" },
  { name: "Media Codec Pack", version: "2.1.4", channel: "beta", size: "240.9 MB", downloads: 1895, status: "Failed" },
];

const tableColumns: DataTableColumn[] = [
  { key: "name", title: "Component", width: 210, sortable: true },
  { key: "version", title: "Version", width: 120 },
  { key: "channel", title: "Channel", width: 110 },
  { key: "size", title: "Size", width: 100, align: "end" },
  { key: "downloads", title: "Downloads", width: 120, align: "end", sortable: true },
  { key: "status", title: "Status", width: 120 },
];

// The install queue: four components in different phases.
type QueueStatus = "running" | "queued" | "done" | "failed";
type QueueItem = { id: string; name: string; version: string; channel: string; icon: IconName; progress: number; status: QueueStatus };

const initialQueue: QueueItem[] = [
  { id: "core-runtime", name: "Core Runtime", version: "1.8.2", channel: "stable", icon: "database", progress: 46, status: "running" },
  { id: "catalog-index", name: "Catalog Index", version: "0.9.6", channel: "beta", icon: "list-filter", progress: 0, status: "queued" },
  { id: "installer", name: "Installer", version: "1.4.0", channel: "stable", icon: "download", progress: 0, status: "queued" },
  { id: "codec-pack", name: "Media Codec Pack", version: "2.1.4", channel: "beta", icon: "image", progress: 88, status: "failed" },
];

const queueLabel: Record<QueueStatus, string> = { running: "Downloading", queued: "Queued", done: "Verified", failed: "Failed" };
const queueDot = (status: QueueStatus): "ok" | "busy" | "bad" | "muted" =>
  status === "done" ? "ok" : status === "running" ? "busy" : status === "failed" ? "bad" : "muted";

// ---- More collections: carousel, pager, tree, scroll treatment, rich text. ----

type CarouselCard = { icon: IconName; title: string; body: string; tag: string };

const carouselCards: CarouselCard[] = [
  { icon: "list-filter", title: "Catalog index", body: "Every channel, version and signature in one signed index.", tag: "beta" },
  { icon: "check", title: "Signed installers", body: "macOS and Windows packages carry the release key.", tag: "stable" },
  { icon: "globe", title: "Mirror health", body: "Four mirrors report within a minute of a promotion.", tag: "live" },
  { icon: "layers", title: "Channel notes", body: "Promotion notes travel with the component, not the build.", tag: "draft" },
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

function findTreeLabel(items: TreeItem[], id: string | null): string {
  if (!id) return "none";
  for (const item of items) {
    if (item.id === id) return item.label;
    if (item.children) {
      const hit = findTreeLabel(item.children, id);
      if (hit !== "none") return hit;
    }
  }
  return "none";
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
      style={[props.active ? selected() : {}, { width: 27, height: 27, borderRadius: 8, alignItems: "center", justifyContent: "center" }]}
    >
      <Icon name={props.icon} size={13} tint={token("foreground")} />
    </Button>
  );
}

const RICH_DOC = `# Collection notes

The manifest is **signed** and mirrored within a minute of a promotion.

- Verify the signature after each promotion
- Keep the [channel notes](https://example.test/docs) beside the manifest
- Retire a mirror only after two healthy syncs

> Draft notes stay here until the release is promoted.
`;

/** A small rich document: Tiptap-style blocks, run by the editor's own commands. */
function RichSpecimen() {
  const editor = createRichEditor({ extensions: [StarterKit], content: RICH_DOC, format: "markdown" });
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
      <View style={{ borderRadius: 10, overflow: "hidden", backgroundColor: token("field"), boxShadow: `inset 0 0 0 1px ${token("border")}, inset 0 1px 0 ${token("field-rim")}` }}>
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
          <ToolButton icon="undo-2" label="Undo" disabled={!can(undo())} onPress={() => run(undo())} />
          <ToolButton icon="redo-2" label="Redo" disabled={!can(redo())} onPress={() => run(redo())} />
          <View style={{ width: 1, height: 16, marginHorizontal: 3, backgroundColor: token("border") }} />
          <ToolButton icon="heading-2" label="Heading" active={on("heading", { level: 2 })} disabled={!can(heading)} onPress={() => run(heading)} />
          <ToolButton icon="pilcrow" label="Paragraph" active={on("paragraph")} disabled={!can(paragraph)} onPress={() => run(paragraph)} />
          <ToolButton icon="bold" label="Bold" active={on("bold")} disabled={!can(bold)} onPress={() => run(bold)} />
          <ToolButton icon="italic" label="Italic" active={on("italic")} disabled={!can(italic)} onPress={() => run(italic)} />
          <ToolButton icon="list" label="Bulleted list" active={on("bulletList")} disabled={!can(bullet)} onPress={() => run(bullet)} />
          <View style={{ flex: 1 }} />
          <Text style={{ fontSize: 10.5, fontFamily: "monospace", color: token("muted-foreground") }}>{words()} words</Text>
        </View>
        <RichEditor
          editor={editor}
          accessibilityLabel="Collection notes"
          placeholder="Write something…"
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
              codeBlock: { fontFamily: "monospace", fontSize: 11.5, backgroundColor: token("muted"), borderRadius: 6, paddingHorizontal: 10, paddingVertical: 8 },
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
        <Chip label={dirty() ? "edited" : "clean"} tone={dirty() ? "default" : "secondary"} />
        <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>
          {dirty() ? "Unsaved edits · undo keeps every step" : "Markdown round-trips through the editor"}
        </Text>
        <Btn kind="ghost" size="sm" icon="rotate-ccw" label="Reset" onPress={() => editor.setContent(RICH_DOC, "markdown")} />
      </View>
    </View>
  );
}

export function CollectionsPage() {
  // ---- Data table state: the app owns sort and selection. ----
  const sort = signal<DataTableSort | null>({ key: "name", direction: "ascending" });
  const selection = signal<DataTableSelection | null>(null);

  const sortedRows = () => {
    const rows = tableRows.slice();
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
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>Collections</Text>
        <Text style={{ fontSize: 13.5, lineHeight: 21, color: token("muted-foreground") }}>
          Tables that read as one surface with the page: a muted header, hairlines between rows, numbers aligned in mono. The DataTable sorts and selects; the queue below is live.
        </Text>
      </View>

      <Section title="Table" detail="A release manifest: five components, their channel, version, size and signing status.">
        <Demo
          title="Release manifest"
          detail="Hover any row. The header is a muted band; rows are held apart by a single hairline."
          right={<Chip label="Table" tone="outline" />}
        >
          <View style={{ borderRadius: 10, overflow: "hidden", boxShadow: `inset 0 0 0 1px ${token("border")}` }}>
            <Table accessibilityLabel="Release manifest">
              <TableHeader>
                <TableRow style={{ backgroundColor: token("muted"), borderBottomWidth: 1, borderBottomColor: token("border") }}>
                  <Cell head flex={1}>
                    <HeadLabel label="Component" />
                  </Cell>
                  <Cell head width={124}>
                    <HeadLabel label="Channel" />
                  </Cell>
                  <Cell head width={122}>
                    <HeadLabel label="Version" />
                  </Cell>
                  <Cell head width={104} end>
                    <HeadLabel label="Size" end />
                  </Cell>
                  <Cell head width={132}>
                    <HeadLabel label="Status" />
                  </Cell>
                </TableRow>
              </TableHeader>
              <TableBody>
                <Each of={releases}>
                  {(release, i) => (
                    <TableRow
                      hoverStyle={hovered()}
                      style={{ borderTopWidth: i() === 0 ? 0 : 1, borderTopColor: token("border") }}
                    >
                      <Cell flex={1}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                          <View style={{ ...control(), width: 26, height: 26, borderRadius: 8, alignItems: "center", justifyContent: "center" }}>
                            <Icon name={release().icon} size={13} tint={token("foreground")} />
                          </View>
                          <View style={{ gap: 1 }}>
                            <Text style={{ fontSize: 13, fontWeight: "550", color: token("foreground") }}>{release().name}</Text>
                            <Text style={{ fontSize: 10.5, fontFamily: "monospace", color: token("muted-foreground") }}>{release().id}</Text>
                          </View>
                        </View>
                      </Cell>
                      <Cell width={124}>
                        <View style={{ flexDirection: "row" }}>
                          <Chip label={release().channel} tone={channelTone(release().channel)} />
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
                          <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{statusText[release().status]}</Text>
                        </View>
                      </Cell>
                    </TableRow>
                  )}
                </Each>
              </TableBody>
              <TableFooter>
                <TableRow style={{ borderTopWidth: 1, borderTopColor: token("border"), backgroundColor: token("muted") }}>
                  <Cell flex={1}>
                    <Text style={{ fontSize: 11.5, fontWeight: "600", color: token("foreground") }}>5 components · 3 channels</Text>
                  </Cell>
                  <Cell width={124}>
                    <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>stable, beta, nightly</Text>
                  </Cell>
                  <Cell width={122} />
                  <Cell width={104} end>
                    <Text style={{ fontSize: 11.5, fontFamily: "monospace", color: token("foreground"), textAlign: "right" }}>456.7 MB</Text>
                  </Cell>
                  <Cell width={132}>
                    <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>2 of 5 signed</Text>
                  </Cell>
                </TableRow>
              </TableFooter>
              <TableCaption>
                <View style={{ paddingHorizontal: 12, paddingVertical: 9, borderTopWidth: 1, borderTopColor: token("border") }}>
                  <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>Manifest read from catalog.example.test · verified with the release key.</Text>
                </View>
              </TableCaption>
            </Table>
          </View>
        </Demo>
      </Section>

      <Section title="Data table" detail="Sortable columns, row selection and a version column — small data, real behavior.">
        <Demo
          title="Component versions"
          detail="Click a header to sort by name or downloads; click a row to select it."
          right={<Chip label="DataTable" tone="outline" />}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>
              {sort() ? `sorted by ${sort()?.key} · ${sort()?.direction}` : "unsorted"}
            </Text>
            <If when={selectedName() != null}>
              <Chip label={`selected: ${selectedName()}`} tone="default" />
              <Btn kind="ghost" size="sm" label="Clear" onPress={() => selection.set(null)} />
            </If>
            <Btn kind="secondary" size="sm" label="Clear sort" onPress={() => sort.set(null)} />
          </View>
          <View style={{ borderRadius: 10, overflow: "hidden", boxShadow: `inset 0 0 0 1px ${token("border")}` }}>
            <DataTable
              accessibilityLabel="Component release data table"
              columns={tableColumns}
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
                header: { backgroundColor: token("muted"), borderBottomWidth: 1, borderBottomColor: token("border") },
                headerCell: { paddingHorizontal: 12 },
                row: { borderBottomWidth: 1, borderBottomColor: token("border") },
                rowHover: hovered(),
                rowSelected: selected(),
                cell: { paddingHorizontal: 12 },
                sortIndicator: { opacity: 0.6 },
              }}
              renderCell={(cell) => {
                const align = tableColumns[cell.column].align === "end" ? "right" : "left";
                if (cell.key === "channel") {
                  return (
                    <View style={{ flexDirection: "row", alignItems: "center" }}>
                      <Chip label={cell.text} tone={channelTone(cell.text)} />
                    </View>
                  );
                }
                if (cell.key === "status") {
                  return (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                      <Dot tone={dotTone(cell.text)} />
                      <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{statusText[cell.text as keyof typeof statusText] ?? cell.text}</Text>
                    </View>
                  );
                }
                if (cell.key === "downloads") {
                  return (
                    <Text style={{ fontSize: 12, fontFamily: "monospace", color: token("foreground"), textAlign: "right" }}>
                      {Number(cell.text).toLocaleString("en-US")}
                    </Text>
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

      <Section title="Queue & density" detail="The install queue, drawn compact and comfortable. It advances on its own.">
        <Demo
          title="Install queue"
          detail="Progress runs live; density changes row height and how much detail each row carries."
          right={
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Btn kind={density() === "comfortable" ? "primary" : "secondary"} size="sm" label="Comfortable" onPress={() => density.set("comfortable")} />
              <Btn kind={density() === "compact" ? "primary" : "secondary"} size="sm" label="Compact" onPress={() => density.set("compact")} />
            </View>
          }
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>
              {queue().filter((item) => item.status === "done").length} of {queue().length} verified · {paused() ? "paused" : "running"}
            </Text>
            <Btn kind="secondary" size="sm" icon={paused() ? "play" : "pause"} label={paused() ? "Resume" : "Pause"} onPress={() => paused.update((v) => !v)} />
            <Btn kind="ghost" size="sm" icon="rotate-ccw" label="Reset" onPress={resetQueue} />
          </View>
          <View style={{ borderRadius: 10, overflow: "hidden", boxShadow: `inset 0 0 0 1px ${token("border")}` }}>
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
                    }}
                  >
                    <View
                      style={{
                        ...control(),
                        width: compact ? 28 : 34,
                        height: compact ? 28 : 34,
                        borderRadius: 9,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon name={item().icon} size={compact ? 13 : 15} tint={token("foreground")} />
                    </View>
                    <View style={{ flex: 1, gap: compact ? 3 : 5 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                        <Text style={{ fontSize: compact ? 12.5 : 13.5, fontWeight: "550", color: token("foreground") }}>{item().name}</Text>
                        <If when={!compact}>
                          <Chip label={item().channel} tone={channelTone(item().channel)} />
                        </If>
                        <Text style={{ fontSize: 10.5, fontFamily: "monospace", color: token("muted-foreground") }}>v{item().version}</Text>
                        <View style={{ flex: 1 }} />
                        <Text style={{ fontSize: 11, fontFamily: "monospace", color: token("muted-foreground") }}>{item().progress}%</Text>
                      </View>
                      <View style={{ height: compact ? 5 : 7, borderRadius: 999, ...well() }}>
                        <View style={{ width: `${item().progress}%`, height: compact ? 5 : 7, borderRadius: 999, ...ink() }} />
                      </View>
                      <If when={!compact}>
                        <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>
                          {item().status === "running"
                            ? "Downloading from the catalog mirror · resumable"
                            : item().status === "queued"
                              ? "Waiting for the current download to finish"
                              : item().status === "done"
                                ? "Signature verified · ready to install"
                                : "Checksum mismatch · retry from the mirror"}
                        </Text>
                      </If>
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 7, width: compact ? 106 : 132, justifyContent: "flex-end" }}>
                      <Dot tone={queueDot(item().status)} />
                      <Chip
                        label={queueLabel[item().status]}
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

      <Section title="Empty and loading" detail="The two states a table spends its first and last moments in.">
        <View style={{ flexDirection: "row", gap: 14, alignItems: "stretch", flexWrap: "wrap" }}>
          <Pane style={{ flex: 1, minWidth: 320, minHeight: 218, padding: 22, alignItems: "center", justifyContent: "center", gap: 9 }}>
            <If when={!emptied()}>
              <View style={{ ...control(), width: 44, height: 44, borderRadius: 999, alignItems: "center", justifyContent: "center" }}>
                <Icon name="inbox" size={20} tint={token("muted-foreground")} />
              </View>
              <Text style={{ fontSize: 16, fontWeight: "600", color: token("card-foreground") }}>No components match</Text>
              <Text style={{ maxWidth: 300, fontSize: 12.5, lineHeight: 19, color: token("muted-foreground"), textAlign: "center" }}>
                Nothing in the manifest matches the channel and status filters you picked.
              </Text>
              <Btn kind="secondary" size="sm" icon="refresh-cw" label="Clear filters" onPress={() => emptied.set(true)} />
            </If>
            <If when={emptied()}>
              <View style={{ width: 44, height: 44, borderRadius: 999, alignItems: "center", justifyContent: "center", ...ink() }}>
                <Icon name="check" size={20} tint={token("primary-foreground")} stroke={2.5} />
              </View>
              <Text style={{ fontSize: 16, fontWeight: "600", color: token("card-foreground") }}>Filters cleared</Text>
              <Text style={{ maxWidth: 300, fontSize: 12.5, lineHeight: 19, color: token("muted-foreground"), textAlign: "center" }}>
                All five components are back in the manifest.
              </Text>
              <Btn kind="ghost" size="sm" label="Show the empty state again" onPress={() => emptied.set(false)} />
            </If>
            <Chip label="empty state" tone="outline" />
          </Pane>

          <Pane style={{ flex: 1, minWidth: 320, minHeight: 218, padding: 22, gap: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
              <View style={{ ...control(), width: 30, height: 30, borderRadius: 9, alignItems: "center", justifyContent: "center" }}>
                <Icon name={loading() ? "loader-circle" : "circle-check"} size={15} tint={loading() ? token("muted-foreground") : token("success")} />
              </View>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>{loading() ? "Loading manifest" : "Manifest loaded"}</Text>
                <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{loading() ? "catalog.example.test · signed index" : "5 components · 456.7 MB"}</Text>
              </View>
              <Chip label={loading() ? "syncing" : "fresh"} tone={loading() ? "outline" : "secondary"} />
            </View>

            <If when={loading()}>
              <View style={{ gap: 12, paddingVertical: 4 }}>
                <Each of={[80, 62, 46]}>
                  {(width, i) => (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                      <View style={{ width: 22, height: 22, borderRadius: 7, backgroundColor: token("muted") }} />
                      <View style={{ width: `${width()}%`, height: 10, borderRadius: 999, backgroundColor: token("muted"), opacity: i() === 0 ? 1 : 0.7 }} />
                    </View>
                  )}
                </Each>
              </View>
              <Progress
                indeterminate
                accessibilityLabel="Loading the release manifest"
                style={{ height: 6 }}
                trackStyle={{ height: 6, borderRadius: 999, ...well() }}
                indicatorStyle={{ height: 6, width: "36%", borderRadius: 999, ...ink() }}
              />
            </If>
            <If when={!loading()}>
              <View style={{ flex: 1, justifyContent: "center", gap: 4 }}>
                <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>
                  Every row arrived with its channel, version and signing status. Nothing refreshed, nothing blinked: the table fills the frame it already had.
                </Text>
              </View>
            </If>

            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Btn kind={loading() ? "secondary" : "primary"} size="sm" icon={loading() ? "check" : "refresh-cw"} label={loading() ? "Simulate finish" : "Reload"} onPress={() => loading.update((v) => !v)} />
              <View style={{ flex: 1 }} />
              <Chip label="loading state" tone="outline" />
            </View>
          </Pane>
        </View>
      </Section>

      <Section title="More collections" detail="The other shapes a collection takes: a card carousel, an archive pager, a project tree, a custom scroll bar and a rich document.">
        <View style={{ flexDirection: "row", gap: 14, alignItems: "stretch", flexWrap: "wrap" }}>
          <Demo
            title="Card carousel"
            detail="The touchpad, the arrows or the dots move between cards; the index is the page's."
            right={<Chip label="Carousel" tone="outline" />}
            style={{ flexBasis: "47%", flexGrow: 1, minWidth: 380 }}
          >
            <Carousel index={slide()} onChange={({ index }) => slide.set(index)} accessibilityLabel="Collection cards" style={{ gap: 10 }}>
              <CarouselContent style={{ height: 166, borderRadius: 10, overflow: "hidden" }}>
                <Each of={carouselCards}>
                  {(card, i) => (
                    <CarouselItem accessibilityLabel={`${i() + 1} of ${carouselCards.length}: ${card().title}`} style={{ width: "100%", height: "100%" }}>
                      <View
                        style={{
                          flex: 1,
                          padding: 16,
                          gap: 8,
                          borderRadius: 10,
                          backgroundColor: token("muted"),
                          boxShadow: `inset 0 0 0 1px ${token("border")}`,
                        }}
                      >
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                          <View style={{ ...control(), width: 32, height: 32, borderRadius: 9, alignItems: "center", justifyContent: "center" }}>
                            <Icon name={card().icon} size={15} tint={token("brand")} />
                          </View>
                          <View style={{ flex: 1, gap: 1 }}>
                            <Text style={{ fontSize: 14, fontWeight: "600", color: token("foreground") }}>{card().title}</Text>
                            <Text style={{ fontSize: 10.5, fontFamily: "monospace", color: token("muted-foreground") }}>{`card ${i() + 1} / ${carouselCards.length}`}</Text>
                          </View>
                          <Chip label={card().tag} tone="outline" />
                        </View>
                        <Text style={{ flex: 1, fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{card().body}</Text>
                        <Text style={{ fontSize: 11, color: token("muted-foreground") }}>Sync every minute · catalog.example.test</Text>
                      </View>
                    </CarouselItem>
                  )}
                </Each>
              </CarouselContent>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <CarouselPrevious
                  accessibilityLabel="Previous card"
                  hoverStyle={hovered()}
                  disabledStyle={{ opacity: 0.3 }}
                  style={{ ...control(), width: 28, height: 28, borderRadius: 999, alignItems: "center", justifyContent: "center" }}
                >
                  <Icon name="chevron-left" size={14} tint={token("foreground")} />
                </CarouselPrevious>
                <CarouselPagination
                  accessibilityLabel="Choose a card"
                  style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }}
                >
                  <Each of={carouselCards}>
                    {(card, i) => (
                      <CarouselPaginationItem
                        index={i()}
                        accessibilityLabel={card().title}
                        style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: token("border") }}
                        selectedStyle={{ backgroundColor: token("brand") }}
                      />
                    )}
                  </Each>
                </CarouselPagination>
                <CarouselNext
                  accessibilityLabel="Next card"
                  hoverStyle={hovered()}
                  disabledStyle={{ opacity: 0.3 }}
                  style={{ ...control(), width: 28, height: 28, borderRadius: 999, alignItems: "center", justifyContent: "center" }}
                >
                  <Icon name="chevron-right" size={14} tint={token("foreground")} />
                </CarouselNext>
              </View>
            </Carousel>
          </Demo>

          <Demo
            title="Archive pager"
            detail="Previous and next, the page numbers, or jump straight to a page."
            right={<Chip label="Pagination" tone="outline" />}
            style={{ flexBasis: "47%", flexGrow: 1, minWidth: 380 }}
          >
            <View style={{ borderRadius: 10, overflow: "hidden", boxShadow: `inset 0 0 0 1px ${token("border")}` }}>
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
                    }}
                  >
                    <Text style={{ fontSize: 11, fontFamily: "monospace", color: token("muted-foreground") }}>{`REC-${String(n()).padStart(4, "0")}`}</Text>
                    <Text style={{ flex: 1, fontSize: 12.5, color: token("foreground") }}>{`Release record ${n()}`}</Text>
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
                borderRadius: 10,
                backgroundColor: token("muted"),
                boxShadow: `inset 0 0 0 1px ${token("border")}`,
              }}
            >
              <Pagination
                page={page()}
                totalPages={PAGE_COUNT}
                visiblePages={7}
                accessibilityLabel="Release archive pages"
                previousAccessibilityLabel="Previous page"
                nextAccessibilityLabel="Next page"
                style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 4 }}
                itemClass="min-w-8 h-8 px-2 flex-row items-center justify-center rounded-md text-sm text-foreground transition-colors hover:bg-hover active:opacity-70 selected:bg-brand selected:text-brand-foreground disabled:opacity-35 focus:outline-2 focus:outline-ring"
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
                {`Showing ${firstRow()}–${lastRow()} of ${PAGE_TOTAL} · ${PAGE_COUNT} pages`}
              </Text>
              <View style={{ width: 88 }}>
                <Field value={jump()} onChange={(value) => jump.set(value.replace(/[^0-9]/g, ""))} placeholder="Page" />
              </View>
              <Btn kind="secondary" size="sm" label="Go" onPress={jumpTo} />
            </View>
          </Demo>
        </View>

        <View style={{ flexDirection: "row", gap: 14, alignItems: "stretch", flexWrap: "wrap" }}>
          <Demo
            title="Project tree"
            detail="Folders open with the chevron; a row is selected with a press or the arrow keys."
            right={<Chip label="Tree" tone="outline" />}
            style={{ flexBasis: "47%", flexGrow: 1, minWidth: 380 }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>
                {`${treeOpen().length} folders open · selected: ${findTreeLabel(projectTree, treeSelected())}`}
              </Text>
              <Btn kind="secondary" size="sm" label="Expand all" onPress={() => treeOpen.set(projectFolders.slice())} />
              <Btn kind="ghost" size="sm" label="Collapse all" onPress={() => treeOpen.set([])} />
            </View>
            <View style={{ borderRadius: 10, overflow: "hidden", backgroundColor: token("muted"), boxShadow: `inset 0 0 0 1px ${token("border")}` }}>
              <Tree
                items={projectTree}
                expanded={treeOpen()}
                selected={treeSelected()}
                accessibilityLabel="Project files"
                style={{ height: 244 }}
                listStyle={{ padding: 6 }}
                itemClass="group h-8 rounded-md text-foreground hover:bg-hover selected:bg-brand-muted selected:text-brand focus:outline-2 focus:outline-ring"
                onExpandedChange={({ expanded }) => treeOpen.set(expanded)}
                onSelectedChange={({ selected: next }) => treeSelected.set(next)}
                renderItem={(entry) => (
                  <View style={{ height: 30, flexDirection: "row", alignItems: "center", gap: 6, paddingLeft: 8 + entry.depth * 15, paddingRight: 8 }}>
                    <View style={{ width: 12, alignItems: "center" }}>
                      <If when={entry.folder}>
                        <View class="transition-transform duration-150 group-aria-expanded:rotate-90">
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
            title="Scroll treatment"
            detail="A fixed-height pane with the app's own bar: the thumb follows the content and drags it."
            right={
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Btn kind={barMode() === "always" ? "primary" : "secondary"} size="sm" label="Always" onPress={() => barMode.set("always")} />
                <Btn kind={barMode() === "hover" ? "primary" : "secondary"} size="sm" label="On hover" onPress={() => barMode.set("hover")} />
              </View>
            }
            style={{ flexBasis: "47%", flexGrow: 1, minWidth: 380 }}
          >
            <View style={{ position: "relative", borderRadius: 10, overflow: "hidden", boxShadow: `inset 0 0 0 1px ${token("border")}` }}>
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
                accessibilityLabel="Release assets"
                style={{ position: "absolute", top: 4, bottom: 4, right: 0, width: 14, paddingHorizontal: 4, alignItems: "flex-end" }}
                thumbStyle={{ width: 6, borderRadius: 999, backgroundColor: token("muted-foreground"), opacity: 0.55 }}
              />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Chip label={barMode()} tone="outline" />
              <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>
                {`${assetRows.length} assets · drag the thumb, the wheel or the track`}
              </Text>
            </View>
          </Demo>
        </View>

        <Demo
          title="Collection notes"
          detail="A compact rich document: Markdown shortcuts type themselves into headings, emphasis, lists and quotes."
          right={<Chip label="RichEditor" tone="outline" />}
        >
          <RichSpecimen />
        </Demo>
      </Section>
    </View>
  );
}
