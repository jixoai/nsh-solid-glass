import { signal, Text, token, View } from "nsh";
import { DiffView, type DiffLayout, type DiffStats, type DiffViewRef, Editor, TextView } from "nsh/base";
import { Icon } from "../sg/Icon";
import { Btn, Chip, Demo, Section } from "../sg/ui";
import { corners } from "../sg/materials";

const TS_SAMPLE = `type Channel = "stable" | "beta" | "nightly";

interface Release {
  component: string;
  version: string;
  channel: Channel;
  signed: boolean;
}

export function isPromotable(release: Release): boolean {
  if (release.channel === "stable") return false;
  return release.signed;
}

export const channels: Channel[] = ["stable", "beta", "nightly"];
`;

const JSON_SAMPLE = `{
  "name": "core-runtime",
  "version": "1.8.2",
  "channel": "stable",
  "targets": ["macos-arm64", "windows-x64"],
  "signed": true
}
`;

const DIFF_OLD = `export interface Release {
  component: string;
  version: string;
  channel: "stable" | "beta";
}

export function promote(release: Release): Release {
  if (release.channel !== "beta") {
    throw new Error("only beta releases promote");
  }
  return { ...release, channel: "stable" };
}
`;

const DIFF_NEW = `export interface Release {
  component: string;
  version: string;
  channel: "stable" | "beta" | "nightly";
}

export function promote(release: Release): Release {
  if (release.channel === "stable") {
    throw new Error("already stable");
  }
  return { ...release, channel: "stable" };
}
`;

const DOCUMENT = `## Release notes

**core-runtime 1.8.2** is signed for every supported target. The catalog mirrors it within a minute; read the [migration guide](https://example.test/docs/migrate) before promoting a workspace.

- Catalog sync is incremental and resumable
- [x] Signed installers for macOS and Windows
- [ ] Linux packages (next release)

| Target | Channel | Size |
| --- | --- | ---: |
| macOS arm64 | stable | 84.6 MB |
| Windows x64 | stable | 91.2 MB |

\`\`\`sh
nsh install core-runtime@1.8.2 --channel stable
\`\`\`

> [!TIP]
> Install the beta channel beside stable; both share the same data root but keep separate profiles.
`;

export function EditorsPage() {
  const json = signal(JSON_SAMPLE);
  const jsonEdited = () => json() !== JSON_SAMPLE;
  const jsonLines = () => json().split("\n").length;

  const layout = signal<DiffLayout>("split");
  const oldText = signal(DIFF_OLD);
  const newText = signal(DIFF_NEW);
  const stats = signal<DiffStats>({ added: 0, deleted: 0, hunks: 0 });
  let diff: DiffViewRef | undefined;

  return (
    <View style={{ gap: 26 }}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>Editors</Text>
        <Text style={{ fontSize: 13.5, lineHeight: 21, color: token("muted-foreground") }}>
          Code, changes and prose: nsh draws syntax itself, so the editor, the diff and the markdown document all take the theme's colours and the glass around them without a web view.
        </Text>
      </View>

      <Section title="Code editor" detail="Syntax highlighting, line numbers and folding are native. One read-only sample, one live JSON document.">
        <View style={{ flexDirection: "row", gap: 14, alignItems: "stretch", flexWrap: "wrap" }}>
          <Demo
            title="TypeScript · read-only"
            detail="The theme's mono at 12.5 pt; the gutter is a muted column."
            right={<Chip label="Editor" tone="outline" />}
            style={{ flexBasis: "47%", flexGrow: 1, minWidth: 380 }}
          >
            <View
              style={{
                ...corners(10),
                overflow: "hidden",
                backgroundColor: token("muted"),
                boxShadow: `inset 0 0 0 1px ${token("border")}, inset 0 1px 0 ${token("field-rim")}`,
              }}
            >
              <Editor
                defaultValue={TS_SAMPLE}
                language="typescript"
                readOnly
                lineNumbers
                folding
                fontSize={12.5}
                lineHeight={21}
                accessibilityLabel="TypeScript release sample"
                style={{ height: 268 }}
                styles={{ gutter: { backgroundColor: token("muted") } }}
              />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Chip label="read-only" />
              <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>15 lines · typescript</Text>
            </View>
          </Demo>

          <Demo
            title="JSON · editable"
            detail="Type into it: the editor reports the whole text on every edit."
            right={<Chip label={jsonEdited() ? "edited" : "clean"} tone={jsonEdited() ? "default" : "secondary"} />}
            style={{ flexBasis: "47%", flexGrow: 1, minWidth: 380 }}
          >
            <View
              style={{
                ...corners(10),
                overflow: "hidden",
                backgroundColor: token("field"),
                boxShadow: `inset 0 0 0 1px ${token("border")}, inset 0 1px 0 ${token("field-rim")}`,
              }}
            >
              <Editor
                value={json()}
                onChange={({ value }) => json.set(value)}
                language="json"
                lineNumbers
                fontSize={12.5}
                lineHeight={21}
                accessibilityLabel="Editable release JSON"
                style={{ height: 268 }}
                styles={{ gutter: { backgroundColor: token("muted") } }}
              />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Chip label="editable" tone="default" />
              <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>{jsonLines()} lines · {json().length} chars</Text>
              <Btn kind="ghost" size="sm" icon="rotate-ccw" label="Reset" onPress={() => json.set(JSON_SAMPLE)} />
            </View>
          </Demo>
        </View>
      </Section>

      <Section title="Diff" detail="A before/after patch: split or unified, changes kept or reverted one at a time.">
        <Demo
          title="promote() · before and after"
          detail="Words that changed are marked inside the line; unchanged lines fold under a separator."
          right={
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Btn kind={layout() === "split" ? "primary" : "secondary"} size="sm" label="Split" onPress={() => layout.set("split")} />
              <Btn kind={layout() === "unified" ? "primary" : "secondary"} size="sm" label="Unified" onPress={() => layout.set("unified")} />
            </View>
          }
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Chip label={`+${stats().added} −${stats().deleted} · ${stats().hunks} changes`} tone="outline" />
            <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>src/release.ts · typescript · word-level inline changes</Text>
            <Btn
              kind="ghost"
              size="sm"
              icon="rotate-ccw"
              label="Reset patch"
              onPress={() => {
                oldText.set(DIFF_OLD);
                newText.set(DIFF_NEW);
              }}
            />
          </View>
          <View
            style={{
              ...corners(10),
              overflow: "hidden",
              boxShadow: `inset 0 0 0 1px ${token("border")}`,
            }}
          >
            <DiffView
              ref={(r) => (diff = r)}
              oldValue={oldText()}
              newValue={newText()}
              language="typescript"
              layout={layout()}
              inline="word"
              indicators="classic"
              contextLines={2}
              fontSize={12.5}
              lineHeight={21}
              style={{ height: 300 }}
              onChange={({ change }) => {
                oldText.set(change.oldValue);
                newText.set(change.newValue);
              }}
              onStatsChange={({ stats: next }) => stats.set(next)}
              renderHunkActions={(hunk) => (
                <View style={{ flexDirection: "row", gap: 5 }}>
                  <Btn kind="secondary" size="sm" label="Revert" onPress={() => diff?.revertHunk(hunk.index)} />
                  <Btn kind="primary" size="sm" label="Keep" onPress={() => diff?.acceptHunk(hunk.index)} />
                </View>
              )}
              styles={{
                gutter: { backgroundColor: token("muted") },
                lineAdded: { backgroundColor: `color-mix(in oklch, ${token("success")} 12%, transparent)` },
                lineDeleted: { backgroundColor: `color-mix(in oklch, ${token("destructive")} 12%, transparent)` },
                wordAdded: { backgroundColor: `color-mix(in oklch, ${token("success")} 26%, transparent)` },
                wordDeleted: { backgroundColor: `color-mix(in oklch, ${token("destructive")} 24%, transparent)` },
                indicatorAdded: { backgroundColor: token("success") },
                indicatorDeleted: { backgroundColor: token("destructive") },
                separator: { backgroundColor: token("muted") },
              }}
            />
          </View>
        </Demo>
      </Section>

      <Section title="Markdown" detail="A document with headings, a list, a table, a code block and a link — all drawn natively, all selectable.">
        <Demo
          title="Release notes"
          detail="The text view owns its reading typography; the theme sets the colours, the code block and the table rules."
          right={<Chip label="TextView" tone="outline" />}
        >
          <View style={{ flexDirection: "row", gap: 18, alignItems: "flex-start", flexWrap: "wrap" }}>
            <View
              style={{
                flex: 1,
                minWidth: 420,
                maxWidth: 760,
                paddingHorizontal: 22,
                paddingVertical: 18,
                ...corners(10),
                backgroundColor: token("muted"),
                boxShadow: `inset 0 0 0 1px ${token("border")}, inset 0 1px 0 ${token("field-rim")}`,
              }}
            >
              <TextView
                markdown={DOCUMENT}
                selectable
                links="open"
                styles={{
                  root: { color: token("foreground") },
                  heading1: { fontSize: 22, color: token("foreground") },
                  heading2: { fontSize: 17.5, color: token("foreground") },
                  heading3: { fontSize: 15, color: token("foreground") },
                  paragraph: { fontSize: 14, lineHeight: 23, color: token("foreground") },
                  listItem: { fontSize: 14, lineHeight: 23, color: token("foreground") },
                  codeBlock: { backgroundColor: token("field"), ...corners(8), paddingHorizontal: 12, paddingVertical: 10, boxShadow: `inset 0 0 0 1px ${token("border")}` },
                  tableHead: { backgroundColor: token("field") },
                  tableCell: { fontSize: 13, color: token("foreground") },
                  tableHeaderCell: { fontSize: 12, fontWeight: "600", color: token("muted-foreground") },
                  link: { color: token("link") },
                }}
              />
            </View>
            <View style={{ width: 248, gap: 8 }}>
              <Text style={{ fontSize: 12, fontWeight: "600", letterSpacing: 0.4, color: token("muted-foreground") }}>IN THIS DOCUMENT</Text>
              <Each of={["Heading and paragraph", "Unordered and task lists", "Code block with syntax", "Ruled table, numbers aligned", "Link with hover-ready press", "A GitHub-style tip alert"]}>
                {(line) => (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <View style={{ width: 16, height: 16, ...corners(999), alignItems: "center", justifyContent: "center", backgroundColor: token("brand-muted") }}>
                      <Icon name="check" size={10} tint={token("brand")} stroke={3} />
                    </View>
                    <Text style={{ fontSize: 12.5, color: token("foreground") }}>{line()}</Text>
                  </View>
                )}
              </Each>
              <Text style={{ paddingTop: 6, fontSize: 11.5, lineHeight: 18, color: token("muted-foreground") }}>
                The document is a live TextView: links report a press, the table scrolls on its own, and text can be selected across blocks.
              </Text>
            </View>
          </View>
        </Demo>
      </Section>
    </View>
  );
}
