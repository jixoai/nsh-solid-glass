// The live gallery `editors.test.tsx` drives: a controlled code editor, a
// read-only editor, a rich document on a real session and a markdown text
// view with render hooks. Readouts hold what the components actually
// reported, so the tests assert the app a person sees.

import { mount, signal, Text, token, View, type JSX } from "nsh";
import { createRichEditor, StarterKit } from "nsh/base";
import { Editor, RichEditor, TextView } from "./editors";

const CODE_SAMPLE = "const answer = 42;\n";
const LOCKED_SAMPLE = "const locked = true;\n";
const RICH_DOC = "Plain\n";
const MARKDOWN_SAMPLE = "## Heading\n\nA paragraph with **bold** text and a [link](https://example.test).\n\n```ts\nconst x = 1;\n```\n";

function Harness(): JSX.Element {
  const code = signal(CODE_SAMPLE);
  const focused = signal(0);
  const selected = signal("none");
  const locked = signal(LOCKED_SAMPLE);
  const session = createRichEditor({ extensions: [StarterKit], content: RICH_DOC, format: "markdown" });
  const query = signal("none");
  const words = () => {
    // A session's revision bumps on every change; the markdown read follows.
    return session.getMarkdown().trim();
  };
  const revision = signal(session.revision);
  session.on("revision", ({ revision: next }) => revision.set(next));
  const richMarkdown = () => {
    revision();
    return session.getMarkdown();
  };
  const document = TextView.parse(MARKDOWN_SAMPLE);
  return (
    <View style={{ padding: 16, gap: 14, backgroundColor: token("background") }}>
      <Editor
        testID="code-editor"
        accessibilityLabel="Code sample"
        value={code()}
        language="typescript"
        onFocus={() => focused.update((count) => count + 1)}
        onSelectionChange={({ selections }) => {
          const primary = selections[selections.length - 1];
          selected.set(primary ? `${primary.head.line}:${primary.head.column}` : "none");
        }}
        onChange={({ value }) => code.set(value)}
        style={{ height: 140 }}
      />
      <Text testID="code-value">{`value=${code()}`}</Text>
      <Text testID="code-focus">{`focus=${focused()}`}</Text>
      <Text testID="code-selected">{`selected=${selected()}`}</Text>

      <Editor
        testID="locked-editor"
        accessibilityLabel="Locked source"
        readOnly
        value={locked()}
        language="typescript"
        onChange={({ value }) => locked.set(value)}
        style={{ height: 90 }}
      />
      <Text testID="locked-value">{`locked=${locked()}`}</Text>

      <RichEditor
        testID="rich-editor"
        editor={session}
        accessibilityLabel="Rich document"
        placeholder="Write a note"
        onChange={() => revision.update((count) => count + 1)}
        onSelectionChange={({ selection }) => query.set(`${selection.from}:${selection.to}`)}
        style={{ height: 180 }}
      />
      <Text testID="rich-markdown">{`md=${richMarkdown()}`}</Text>
      <Text testID="rich-words">{`words=${words()}`}</Text>
      <Text testID="rich-selection">{`selection=${query()}`}</Text>

      <TextView
        testID="text-view"
        accessibilityLabel="Release notes"
        markdown={MARKDOWN_SAMPLE}
        selectable
        links="report"
        onLinkPress={({ url }) => query.set(`link:${url}`)}
        renderCodeBlock={(block) => <Text testID="custom-code">{`code:${block.code}`}</Text>}
        style={{ width: 460 }}
      />
      <Text testID="plain-text">{`parsed=${document.blocks.length}`}</Text>
      <Text testID="text-query">{`query=${query()}`}</Text>
    </View>
  );
}

mount(Harness);
