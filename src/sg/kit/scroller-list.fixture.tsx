// The virtualized MessageScroller fixture that `scroller-list.test.tsx`
// drives: a 240-row transcript on the nsh recycling List (items + renderItem)
// with at-end/scroll/viewable/load-more readouts in plain text, a header and
// footer slot, an append control for content growth, and an empty-items
// scroller with its empty slot. It is a test fixture, not an export.

import { mount, signal, Text, token, View, type JSX } from "nsh";
import { Button } from "./base";
import { MessageScroller, MessageScrollerButton, type MessageScrollerScrollFacts } from "./ai";

interface VirtualRow {
  id: string;
  text: string;
}

const ROW_COUNT = 240;
const initialRows = (): VirtualRow[] =>
  Array.from({ length: ROW_COUNT }, (_, index) => ({ id: `v${index + 1}`, text: `Virtual row ${index + 1}` }));

const rows = signal<VirtualRow[]>(initialRows());
const emptyRows = signal<VirtualRow[]>([]);
const atEndLog = signal<string[]>([]);
const scrollFacts = signal<MessageScrollerScrollFacts | null>(null);
const viewable = signal<string[]>([]);
const loadMore = signal("none");
const loadMoreAtStart = signal("none");

function Action(props: { testID: string; label: string; onPress: () => void }) {
  return (
    <Button testID={props.testID} label={props.label} size="sm" variant="secondary" onPress={props.onPress} />
  );
}

function Block(props: { title: string; children?: JSX.Element }) {
  return (
    <View style={{ gap: 6, padding: 10, width: 340, backgroundColor: token("card") }}>
      <Text style={{ fontSize: 11, fontWeight: "600", color: token("muted-foreground") }}>{props.title}</Text>
      {props.children}
    </View>
  );
}

function Gallery() {
  return (
    <View style={{ width: 760, padding: 14, gap: 12, flexDirection: "row", flexWrap: "wrap", backgroundColor: token("background") }}>
      <Block title="VIRTUAL SCROLLER">
        <Text testID="virtual-at-end">{`atEnd=${atEndLog().join(",")}`}</Text>
        <Text testID="virtual-scroll">
          {scrollFacts() ? `scroll=${Math.round(scrollFacts()!.offsetY)}/${Math.round(scrollFacts()!.viewportHeight)}/${Math.round(scrollFacts()!.contentHeight)}` : "scroll=none"}
        </Text>
        <Text testID="virtual-viewable">{`viewable=${viewable().length}:${viewable()[0] ?? "none"}`}</Text>
        <Text testID="virtual-load-more">{`loadMore=${loadMore()} loadStart=${loadMoreAtStart()}`}</Text>
        <View style={{ height: 180 }}>
          <MessageScroller
            testID="virtual-scroller"
            accessibilityLabel="Virtual transcript"
            items={rows()}
            renderItem={(item) => (
              <View testID={`virtual-row-${item().id}`} style={{ paddingVertical: 4 }}>
                <Text style={{ fontSize: 12, lineHeight: 18, color: token("foreground") }}>{item().text}</Text>
              </View>
            )}
            keyExtractor={(row) => row.id}
            estimatedItemSize={30}
            contentStyle={{ paddingHorizontal: 8, paddingVertical: 6, gap: 8 }}
            header={<Text testID="virtual-header" style={{ fontSize: 11, color: token("muted-foreground") }}>Virtual header</Text>}
            footer={<Text testID="virtual-footer" style={{ fontSize: 11, color: token("muted-foreground") }}>Virtual footer</Text>}
            onAtEndChange={(atEnd) => atEndLog.update((list) => [...list, String(atEnd)])}
            onScroll={(facts) => scrollFacts.set(facts)}
            onViewableItemsChange={(info) => {
              viewable.set(info.viewableItems.map((tokenItem) => tokenItem.key));
            }}
            onLoadMore={() => loadMore.set("yes")}
            onLoadMoreAtStart={() => loadMoreAtStart.set("yes")}
          >
            <MessageScrollerButton label="Jump to latest" />
          </MessageScroller>
        </View>
        <Action
          testID="virtual-append"
          label="Append row"
          onPress={() => rows.update((list) => [...list, { id: `v${list.length + 1}`, text: `Virtual row ${list.length + 1}` }])}
        />
      </Block>

      <Block title="VIRTUAL EMPTY">
        <View style={{ height: 120 }}>
          <MessageScroller
            testID="virtual-empty-scroller"
            items={emptyRows()}
            renderItem={(item) => (
              <Text style={{ fontSize: 12, color: token("foreground") }}>{item().text}</Text>
            )}
            keyExtractor={(row) => row.id}
            empty={<Text testID="virtual-empty" style={{ fontSize: 12, color: token("muted-foreground") }}>No virtual rows</Text>}
          />
        </View>
      </Block>
    </View>
  );
}

mount(Gallery);
