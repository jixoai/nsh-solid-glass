import { signal, Text, token, View, windowSize } from "nsh";
import { t, type TranslationKey } from "nsh/i18n";
import { DiffView, type DiffLayout, type DiffStats, type DiffViewRef, Editor, TextView } from "nsh/base";
import { Icon } from "../sg/Icon";
import { Btn, Chip, Demo, Section } from "../sg/ui";
import { corners, toneInk } from "../sg/materials";
import { MOTION, motion } from "../sg/motion";
import { containerQuery } from "../sg/container";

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

const tocKeys: TranslationKey[] = [
  "editors.markdown.toc.paragraphs",
  "editors.markdown.toc.lists",
  "editors.markdown.toc.code",
  "editors.markdown.toc.table",
  "editors.markdown.toc.link",
  "editors.markdown.toc.alert",
];

export function EditorsPage() {
  const q = containerQuery();
  const stacked = () => q.narrow(760);
  const phone = () => q.narrow(520);
  const fluid = { minWidth: 0, flexBasis: "100%" as const };
  const json = signal(JSON_SAMPLE);
  const jsonEdited = () => json() !== JSON_SAMPLE;
  const jsonLines = () => json().split("\n").length;

  // A phone opens the diff unified: a split needs room for two code columns.
  // The signal starts from the window so the first mount already picks it.
  const layout = signal<DiffLayout>(windowSize().width < 520 ? "unified" : "split");
  const oldText = signal(DIFF_OLD);
  const newText = signal(DIFF_NEW);
  const stats = signal<DiffStats>({ added: 0, deleted: 0, hunks: 0 });
  let diff: DiffViewRef | undefined;

  return (
    <View style={{ gap: 26 }} onLayout={q.onLayout}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>{t("editors.title")}</Text>
        <Text style={{ fontSize: 13.5, lineHeight: 21, color: token("muted-foreground") }}>{t("editors.intro")}</Text>
      </View>

      <Section title={t("editors.code.sectionTitle")} detail={t("editors.code.sectionDetail")}>
        <View style={{ flexDirection: "row", gap: 14, alignItems: "stretch", flexWrap: "wrap" }}>
          <Demo
            title={t("editors.code.typescript.title")}
            detail={t("editors.code.typescript.detail")}
            right={<Chip label={t("editors.code.typescript.chip")} tone="outline" />}
            style={{ flexBasis: stacked() ? "100%" : "47%", flexGrow: 1, minWidth: stacked() ? 0 : 380 }}
          >
            <View
              style={{
                ...corners(10),
                overflow: "hidden",
                backgroundColor: token("muted"),
                boxShadow: `inset 0 0 0 1px ${token("border")}, inset 0 1px 0 ${token("field-rim")}`,
                ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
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
                accessibilityLabel={t("editors.code.typescript.accessibility")}
                style={{ height: 268 }}
                styles={{ gutter: { backgroundColor: token("muted") } }}
              />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Chip label={t("editors.code.typescript.readOnly")} />
              <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("editors.code.typescript.meta")}</Text>
            </View>
          </Demo>

          <Demo
            title={t("editors.code.json.title")}
            detail={t("editors.code.json.detail")}
            right={
              <Chip
                label={jsonEdited() ? t("editors.code.json.edited") : t("editors.code.json.clean")}
                tone={jsonEdited() ? "default" : "secondary"}
              />
            }
            style={{ flexBasis: stacked() ? "100%" : "47%", flexGrow: 1, minWidth: stacked() ? 0 : 380 }}
          >
            <View
              style={{
                ...corners(10),
                overflow: "hidden",
                backgroundColor: token("field"),
                boxShadow: `inset 0 0 0 1px ${token("border")}, inset 0 1px 0 ${token("field-rim")}`,
                ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
              }}
            >
              <Editor
                value={json()}
                onChange={({ value }) => json.set(value)}
                language="json"
                lineNumbers
                fontSize={12.5}
                lineHeight={21}
                accessibilityLabel={t("editors.code.json.accessibility")}
                style={{ height: 268 }}
                styles={{ gutter: { backgroundColor: token("muted") } }}
              />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Chip label={t("editors.code.json.editable")} tone="default" />
              <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>
                {t("editors.code.json.meta", { lines: jsonLines(), chars: json().length })}
              </Text>
              <Btn kind="ghost" size="sm" icon="rotate-ccw" label={t("editors.code.json.reset")} onPress={() => json.set(JSON_SAMPLE)} />
            </View>
          </Demo>
        </View>
      </Section>

      <Section title={t("editors.diff.sectionTitle")} detail={t("editors.diff.sectionDetail")}>
        <Demo
          title={t("editors.diff.title")}
          detail={t("editors.diff.detail")}
          right={
            phone() ? undefined : (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Btn kind={layout() === "split" ? "primary" : "secondary"} size="sm" label={t("editors.diff.split")} onPress={() => layout.set("split")} />
                <Btn kind={layout() === "unified" ? "primary" : "secondary"} size="sm" label={t("editors.diff.unified")} onPress={() => layout.set("unified")} />
              </View>
            )
          }
        >
          <View style={{ flexDirection: phone() ? "column" : "row", alignItems: phone() ? "stretch" : "center", gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0, ...(phone() ? {} : { flex: 1 }) }}>
              <Chip
                label={t("editors.diff.stats", { added: stats().added, deleted: stats().deleted, hunks: stats().hunks })}
                tone="outline"
              />
              <Text testID="editors-diff-meta" style={{ flex: 1, minWidth: 0, fontSize: 11.5, color: token("muted-foreground") }}>{t("editors.diff.meta")}</Text>
            </View>
            <View style={{ flexDirection: "row", justifyContent: phone() ? "flex-start" : "flex-end" }}>
              <Btn
                kind="ghost"
                size="sm"
                icon="rotate-ccw"
                label={t("editors.diff.reset")}
                onPress={() => {
                  oldText.set(DIFF_OLD);
                  newText.set(DIFF_NEW);
                }}
              />
            </View>
          </View>
          <View
            testID="editors-diff"
            style={{
              ...corners(10),
              overflow: "hidden",
              boxShadow: `inset 0 0 0 1px ${token("border")}`,
              ...motion(MOTION.base, MOTION.ease, "boxShadow"),
            }}
          >
            <DiffView
              ref={(r) => (diff = r)}
              oldValue={oldText()}
              newValue={newText()}
              language="typescript"
              layout={phone() ? "unified" : layout()}
              inline="word"
              indicators="classic"
              contextLines={2}
              fontSize={12.5}
              lineHeight={21}
              style={{ height: 300, width: "100%" }}
              onChange={({ change }) => {
                oldText.set(change.oldValue);
                newText.set(change.newValue);
              }}
              onStatsChange={({ stats: next }) => stats.set(next)}
              renderHunkActions={(hunk) => (
                <View style={{ flexDirection: "row", gap: 5 }}>
                  <Btn
                    kind="secondary"
                    size="sm"
                    icon="rotate-ccw"
                    label={phone() ? undefined : t("editors.diff.revert")}
                    accessibilityLabel={t("editors.diff.revert")}
                    onPress={() => diff?.revertHunk(hunk.index)}
                  />
                  <Btn
                    kind="primary"
                    size="sm"
                    icon="check"
                    label={phone() ? undefined : t("editors.diff.keep")}
                    accessibilityLabel={t("editors.diff.keep")}
                    onPress={() => diff?.acceptHunk(hunk.index)}
                  />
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

      <Section title={t("editors.markdown.sectionTitle")} detail={t("editors.markdown.sectionDetail")}>
        <Demo
          title={t("editors.markdown.title")}
          detail={t("editors.markdown.detail")}
          right={<Chip label={t("editors.markdown.chip")} tone="outline" />}
        >
          <View style={{ flexDirection: "row", gap: 18, alignItems: "flex-start", flexWrap: "wrap" }}>
            <View
              style={{
                flex: 1,
                minWidth: stacked() ? 0 : 420,
                flexBasis: stacked() ? "100%" : undefined,
                maxWidth: stacked() ? undefined : 760,
                paddingHorizontal: 22,
                paddingVertical: 18,
                ...corners(10),
                backgroundColor: token("muted"),
                boxShadow: `inset 0 0 0 1px ${token("border")}, inset 0 1px 0 ${token("field-rim")}`,
                ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
              }}
            >
              <TextView
                markdown={t("editors.markdown.document")}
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
            <View style={{ width: stacked() ? "100%" : 248, minWidth: 0, gap: 8 }}>
              <Text style={{ fontSize: 12, fontWeight: "600", letterSpacing: 0.4, color: token("muted-foreground") }}>{t("editors.markdown.tocTitle")}</Text>
              <Each of={tocKeys}>
                {(line) => (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <View style={{ width: 16, height: 16, ...corners(999), alignItems: "center", justifyContent: "center", backgroundColor: token("brand-muted") }}>
                      <Icon name="check" size={10} tint={toneInk("brand")} stroke={3} />
                    </View>
                    <Text style={{ fontSize: 12.5, color: token("foreground") }}>{t(line())}</Text>
                  </View>
                )}
              </Each>
              <Text style={{ paddingTop: 6, fontSize: 11.5, lineHeight: 18, color: token("muted-foreground") }}>{t("editors.markdown.note")}</Text>
            </View>
          </View>
        </Demo>
      </Section>
    </View>
  );
}
