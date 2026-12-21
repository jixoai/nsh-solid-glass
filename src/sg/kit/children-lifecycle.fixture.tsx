// Disclosure and footer lifecycle probes for issue 111: a closed disclosure
// must not construct its children or run their effects; one open constructs
// them once; closing disposes them; a signal write while closed must not
// re-run hidden effects. `children-lifecycle.test.tsx` drives this entry.

import { cleanup, effect, mount, signal, Text, token, View, type JSX, type Signal } from "nsh";
import { corners } from "../materials";
import { Dialog, Sheet } from "./overlays";
import { CodeBlockLine, Marker, Reasoning } from "./ai";
import { QuestionnaireChoice, Tag, TurnStatus } from "./solid-ai";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "./base";

/** A child that records every mount and disposal of its own effects. */
function Lifecycle(props: { label: string; mounts: Signal<number>; cleanups: Signal<number> }) {
  effect(() => {
    props.mounts.update((n) => n + 1);
  });
  cleanup(() => {
    props.cleanups.update((n) => n + 1);
  });
  return <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>{props.label}</Text>;
}

/** A child whose text follows a signal directly: an open disclosure must keep
 * this text reactive without rebuilding the child (mount count stays put). */
function Live(props: { label: string; mode: Signal<string>; mounts: Signal<number>; cleanups: Signal<number> }) {
  effect(() => {
    props.mounts.update((n) => n + 1);
  });
  cleanup(() => {
    props.cleanups.update((n) => n + 1);
  });
  return <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>{`${props.label} ${props.mode()}`}</Text>;
}

function Trigger(props: { label: string; onPress: () => void }) {
  return (
    <View
      role="button"
      testID={props.label}
      accessibilityLabel={props.label}
      onPress={props.onPress}
      style={{ alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 5, backgroundColor: token("glass-state"), ...corners(8) }}
    >
      <Text style={{ fontSize: 11.5, color: token("foreground") }}>{props.label}</Text>
    </View>
  );
}

const reasoningOpen = signal(false);
const reasoningMode = signal("a");
const reasoningMounts = signal(0);
const reasoningCleanups = signal(0);

const turnMode = signal("a");
const turnMounts = signal(0);
const turnCleanups = signal(0);

const dialogFooterOpen = signal(false);
const dialogFooterMounts = signal(0);
const dialogFooterCleanups = signal(0);

const sheetFooterOpen = signal(false);
const sheetFooterMounts = signal(0);
const sheetFooterCleanups = signal(0);

const markerMounts = signal(0);
const markerCleanups = signal(0);
const legacyMarkerMounts = signal(0);
const legacyMarkerCleanups = signal(0);
const codeLineMounts = signal(0);
const codeLineCleanups = signal(0);
const tagMounts = signal(0);
const tagCleanups = signal(0);
const choiceMounts = signal(0);
const choiceCleanups = signal(0);
const tableHeadMounts = signal(0);
const tableHeadCleanups = signal(0);
const tableCellMounts = signal(0);
const tableCellCleanups = signal(0);
const tableCaptionMounts = signal(0);
const tableCaptionCleanups = signal(0);
const showInline = signal(true);

function Count(props: { name: string; mounts: Signal<number>; cleanups: Signal<number> }) {
  return (
    <Text testID={`life-${props.name}-count`} style={{ fontSize: 12.5, color: token("muted-foreground") }}>
      {`${props.name} ${props.mounts()}/${props.cleanups()}`}
    </Text>
  );
}

function Harness() {
  return (
    <View style={{ padding: 16, gap: 10, flexDirection: "column", backgroundColor: token("background") }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Trigger label="Flip reasoning mode" onPress={() => reasoningMode.update((m) => (m === "a" ? "b" : "a"))} />
        <Trigger label="Flip turn mode" onPress={() => turnMode.update((m) => (m === "a" ? "b" : "a"))} />
        <Trigger label="Open footer dialog" onPress={() => dialogFooterOpen.set(true)} />
        <Trigger label="Open footer sheet" onPress={() => sheetFooterOpen.set(true)} />
        <Trigger label="Toggle inline probes" onPress={() => showInline.update((shown) => !shown)} />
      </View>
      <Count name="reasoning" mounts={reasoningMounts} cleanups={reasoningCleanups} />
      <Count name="turn" mounts={turnMounts} cleanups={turnCleanups} />
      <Count name="dialog-footer" mounts={dialogFooterMounts} cleanups={dialogFooterCleanups} />
      <Count name="sheet-footer" mounts={sheetFooterMounts} cleanups={sheetFooterCleanups} />
      <Count name="marker" mounts={markerMounts} cleanups={markerCleanups} />
      <Count name="marker-legacy" mounts={legacyMarkerMounts} cleanups={legacyMarkerCleanups} />
      <Count name="code-line" mounts={codeLineMounts} cleanups={codeLineCleanups} />
      <Count name="tag" mounts={tagMounts} cleanups={tagCleanups} />
      <Count name="choice" mounts={choiceMounts} cleanups={choiceCleanups} />
      <Count name="table-head" mounts={tableHeadMounts} cleanups={tableHeadCleanups} />
      <Count name="table-cell" mounts={tableCellMounts} cleanups={tableCellCleanups} />
      <Count name="table-caption" mounts={tableCaptionMounts} cleanups={tableCaptionCleanups} />

      <Reasoning
        title="Reason probe"
        open={reasoningOpen()}
        onOpenChange={(open) => reasoningOpen.set(open)}
        accessibilityLabel="Reason probe"
        testID="life-reasoning"
      >
        <Live label="reasoning child" mode={reasoningMode} mounts={reasoningMounts} cleanups={reasoningCleanups} />
      </Reasoning>

      <TurnStatus label="Turn probe" testID="life-turn">
        <Live label="turn child" mode={turnMode} mounts={turnMounts} cleanups={turnCleanups} />
      </TurnStatus>

      <Marker>
        <Lifecycle label="legacy marker child" mounts={legacyMarkerMounts} cleanups={legacyMarkerCleanups} />
      </Marker>

      <Dialog
        open={dialogFooterOpen()}
        onOpenChange={(open) => dialogFooterOpen.set(open)}
        title="Footer dialog"
        closeLabel="Close footer dialog"
        testID="life-dialog"
        footer={<Lifecycle label="dialog footer child" mounts={dialogFooterMounts} cleanups={dialogFooterCleanups} />}
      >
        <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>Footer dialog body</Text>
      </Dialog>

      <Sheet
        open={sheetFooterOpen()}
        onOpenChange={(open) => sheetFooterOpen.set(open)}
        side="right"
        title="Footer sheet"
        closeLabel="Close footer sheet"
        testID="life-sheet"
        footer={<Lifecycle label="sheet footer child" mounts={sheetFooterMounts} cleanups={sheetFooterCleanups} />}
      >
        <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>Footer sheet body</Text>
      </Sheet>

      <If when={showInline()}>
        <View style={{ gap: 8 }}>
          <Marker variant="default">
            <Lifecycle label="marker child" mounts={markerMounts} cleanups={markerCleanups} />
          </Marker>
          <CodeBlockLine number={1}>
            <Lifecycle label="code-line child" mounts={codeLineMounts} cleanups={codeLineCleanups} />
          </CodeBlockLine>
          <Tag icon="file-text">
            <Lifecycle label="tag child" mounts={tagMounts} cleanups={tagCleanups} />
          </Tag>
          <QuestionnaireChoice checked>
            <Lifecycle label="choice child" mounts={choiceMounts} cleanups={choiceCleanups} />
          </QuestionnaireChoice>
          <Table accessibilityLabel="Lifecycle table">
            <TableCaption>
              <Lifecycle label="caption child" mounts={tableCaptionMounts} cleanups={tableCaptionCleanups} />
            </TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <Lifecycle label="head child" mounts={tableHeadMounts} cleanups={tableHeadCleanups} />
                </TableHead>
                <TableHead>Plain head</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell>
                  <Lifecycle label="cell child" mounts={tableCellMounts} cleanups={tableCellCleanups} />
                </TableCell>
                <TableCell>Plain cell</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </View>
      </If>
    </View>
  );
}

mount(Harness);
