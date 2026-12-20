// Batch 2 editor specimens: a live code editor, a rich document on a real
// session and a read-only text view, mounted through the Solid Glass wrappers.

import { signal, Text, token, View, type JSX } from "nsh";
import { createRichEditor, StarterKit } from "nsh/base";
import { t } from "nsh/i18n";
import { Editor, RichEditor, TextView } from "../../sg/kit/editors";
import { LiveNote, type PreviewRenderer, type PreviewRendererProps } from "./shared";

function EditorSpecimen(props: PreviewRendererProps): JSX.Element {
  const editable = props.variantId !== "readonly";
  const value = signal(props.variantId === "readonly" ? "" : "");
  const source = () => t("catalog.spec.editor.sample");
  const shown = () => (editable ? value() : source());
  return (
    <View style={{ gap: 10, width: 520 }}>
      <Editor
        testID="preview-editor"
        accessibilityLabel={t("catalog.spec.editor.label")}
        value={shown()}
        language="typescript"
        placeholder={t("catalog.spec.editor.placeholder")}
        readOnly={!editable}
        onChange={({ value: next }) => value.set(next)}
        style={{ height: 210 }}
      />
      <LiveNote
        text={t("catalog.spec.editor.note", {
          value: editable ? (value() || t("catalog.spec.common.empty")) : t("catalog.spec.common.empty"),
        })}
      />
    </View>
  );
}

function RichEditorSpecimen(props: PreviewRendererProps): JSX.Element {
  const editable = props.variantId !== "readonly";
  const session = createRichEditor({
    extensions: [StarterKit],
    content: t("catalog.spec.richEditor.document"),
    format: "markdown",
    editable,
  });
  const revision = signal(session.revision);
  session.on("revision", ({ revision: next }) => revision.set(next));
  const markdown = () => {
    revision();
    return session.getMarkdown();
  };
  const initial = t("catalog.spec.richEditor.document");
  const edited = () => {
    const text = markdown();
    return text.trim() !== initial.trim() ? t("catalog.spec.common.live") : t("catalog.spec.common.empty");
  };
  const count = () => {
    revision();
    return session.characters();
  };
  return (
    <View style={{ gap: 10, width: 520 }}>
      <RichEditor
        testID="preview-rich-editor"
        editor={session}
        accessibilityLabel={t("catalog.spec.richEditor.label")}
        placeholder={t("catalog.spec.richEditor.placeholder")}
        editable={editable}
        onChange={() => revision.update((value) => value + 1)}
        style={{ height: 210 }}
      />
      <LiveNote text={t("catalog.spec.richEditor.note", { value: edited(), count: String(count()) })} />
    </View>
  );
}

function TextViewSpecimen(): JSX.Element {
  const document = () => TextView.parse(t("catalog.spec.textView.document"));
  const blocks = () => document().blocks.length;
  return (
    <View style={{ gap: 10, width: 520 }}>
      <TextView
        testID="preview-text-view"
        accessibilityLabel={t("catalog.spec.textView.label")}
        markdown={t("catalog.spec.textView.document")}
        selectable
        links="report"
        style={{ width: 520 }}
      />
      <LiveNote text={t("catalog.spec.textView.note", { count: String(blocks()) })} />
      <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{TextView.plainText(document()).split("\n")[0] ?? ""}</Text>
    </View>
  );
}

export const editorRenderers: Readonly<Record<string, PreviewRenderer>> = {
  Editor: EditorSpecimen,
  RichEditor: RichEditorSpecimen,
  TextView: TextViewSpecimen,
};
