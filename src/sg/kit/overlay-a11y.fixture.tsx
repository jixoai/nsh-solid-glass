// Keyboard, accessibility and focus fixture for the overlay, collection,
// form and layout families: each section has an onFocusIn tracker and a
// plain-text readout, so `overlay-a11y.test.tsx` walks the real Tab order and
// presses real keys. It is a test fixture, not an export.

import { mount, signal, Text, token, View, type JSX } from "nsh";
import { Alert, Button as KitButton, Combobox, Progress, Spinner } from "./base";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPagination, CarouselPaginationItem, CarouselPrevious } from "./carousel";
import { ColorArea, ColorField, ColorPicker, ColorSlider, ColorSwatch } from "./color";
import { DataTable, Tree, type DataTableSelection } from "./data";
import { Calendar, DatePicker, TimeField } from "./date";
import { AspectRatio, Drawer } from "./layout-parts";
import { Accordion, Collapsible, Pagination, ResizablePanel, ResizablePanelGroup, Segmented, Tabs } from "./navigation";
import { Command, ConfirmDialog, ContextMenu, Dialog, DropdownMenu, HoverCard, Menu, MenuItem, MenuSectionHeading, Popover, Sheet, ToastCard, ToastViewport, Tooltip, type CommandAction } from "./overlays";
import { EmojiPicker } from "./pickers";
import { MenuButton, Submenu } from "./toolbar";

const focus = signal("none");
const log = signal<string[]>([]);
const adds = (entry: string) => log.update((entries) => [...entries, entry]);

const dialogOpen = signal(false);
const confirmOpen = signal(false);
const confirmResult = signal("none");
const sheetOpen = signal(false);
const drawerOpen = signal(false);
const popOpen = signal(false);
const hoverOpen = signal(false);
const dropdownOpen = signal(false);
const contextOpen = signal(false);
const menuOpen = signal(false);
const subOpen = signal(false);
const saved = signal(true);
const cmdLoading = signal(false);
const comboVal = signal<string[]>(["design"]);
const dateOpen = signal(false);
const dateVal = signal<string | null>("2026-12-10");
const calVal = signal<string | null>("2026-12-12");
const timeVal = signal("09:30");
const emojiQuery = signal("");
const emojiSel = signal("none");
const colorVal = signal("#3366ff");
const carouselIdx = signal(0);
const tableSel = signal(-1);
const treeSel = signal<string | null>(null);
const treeExp = signal<string[]>([]);
const accOpen = signal<string[]>([]);
const collOpen = signal(false);
const tabVal = signal("overview");
const segVal = signal("day");
const pageVal = signal(1);
const toastOn = signal(false);
const alertRetries = signal(0);
const resizeOut = signal("idle");

function Btn(props: { label: string; id?: string; onPress?: () => void }) {
  return (
    <View role="button" testID={props.id} accessibilityLabel={props.label} onPress={props.onPress} style={{ padding: 3, alignSelf: "flex-start" }}>
      <Text style={{ fontSize: 11, color: token("foreground") }}>{props.label}</Text>
    </View>
  );
}

function Track(props: { id: string; children?: JSX.Element }) {
  return (
    <View onFocusIn={() => focus.set(props.id)} style={{ padding: 2, gap: 4, width: 420 }}>
      {props.children}
    </View>
  );
}

function Readout(props: { id: string; children: string }) {
  return (
    <Text testID={props.id} style={{ fontSize: 11, color: token("muted-foreground") }}>
      {props.children}
    </Text>
  );
}

const commandItems: CommandAction[] = [
  { id: "install", label: "Install kit", group: "Actions", onSelect: () => adds("command:install") },
  { id: "archive", label: "Archive", group: "Actions", disabled: true, onSelect: () => adds("command:archive") },
  { id: "settings", label: "Open settings", group: "Navigate", onSelect: () => adds("command:settings") },
];

function Harness() {
  return (
    <View style={{ width: 900, padding: 12, gap: 8, backgroundColor: token("background") }}>
      <Text testID="a11y-focus">{`Focus: ${focus()}`}</Text>
      <Text testID="a11y-log">{`log=${log().join(",")}`}</Text>
      <Readout id="a11y-state">{`dialog=${dialogOpen()} confirm=${confirmOpen()}/${confirmResult()} sheet=${sheetOpen()} drawer=${drawerOpen()} pop=${popOpen()} hover=${hoverOpen()} dropdown=${dropdownOpen()} context=${contextOpen()} menu=${menuOpen()}/${subOpen()} saved=${saved()} command=${cmdLoading()} combo=${comboVal().join("+")} date=${dateOpen()}/${dateVal() ?? "none"} cal=${calVal() ?? "none"} time=${timeVal()} emoji=${emojiSel()} color=${colorVal()} carousel=${carouselIdx()} table=${tableSel()} tree=${treeSel() ?? "none"}/${treeExp().join("+")} acc=${accOpen().join("+")} coll=${collOpen()} tab=${tabVal()} seg=${segVal()} page=${pageVal()} toast=${toastOn()} retries=${alertRetries()} resize=${resizeOut()}`}</Readout>

      <Track id="dialog-trigger"><Btn label="Open dialog" id="btn-dialog" onPress={() => dialogOpen.set(true)} /></Track>
      <Dialog
        open={dialogOpen()}
        onOpenChange={(open) => dialogOpen.set(open)}
        title="Accessibility dialog"
        description="Focus lands inside and comes back."
        testID="a11y-dialog"
        closeLabel="Close dialog"
        footer={<Track id="dialog-footer"><Btn label="Dialog footer" id="dialog-footer-btn" onPress={() => { adds("dialog:footer"); dialogOpen.set(false); }} /></Track>}
      >
        <Track id="dialog-body"><Btn label="Dialog inner" id="dialog-inner" onPress={() => adds("dialog:inner")} /></Track>
      </Dialog>

      <Track id="confirm-trigger"><Btn label="Open confirm" id="btn-confirm" onPress={() => confirmOpen.set(true)} /></Track>
      <ConfirmDialog
        open={confirmOpen()}
        onOpenChange={(open) => confirmOpen.set(open)}
        title="Delete workspace?"
        description="This cannot be undone."
        confirmLabel="Delete it"
        cancelLabel="Keep it"
        testID="a11y-confirm"
        onConfirm={() => { confirmResult.set("confirmed"); adds("confirm"); }}
        onCancel={() => { confirmResult.set("cancelled"); adds("cancel"); }}
      />

      <Track id="sheet-trigger"><Btn label="Open sheet" id="btn-sheet" onPress={() => sheetOpen.set(true)} /></Track>
      <Sheet
        open={sheetOpen()}
        onOpenChange={(open) => sheetOpen.set(open)}
        side="right"
        title="Accessibility sheet"
        description="A contained panel."
        testID="a11y-sheet"
        closeLabel="Close sheet"
        footer={<Track id="sheet-footer"><Btn label="Sheet apply" id="sheet-apply-btn" onPress={() => { adds("sheet:apply"); sheetOpen.set(false); }} /></Track>}
      >
        <Track id="sheet-body"><Btn label="Sheet inner" id="sheet-inner-btn" onPress={() => adds("sheet:inner")} /></Track>
      </Sheet>

      <Track id="drawer-trigger"><Btn label="Open drawer" id="btn-drawer" onPress={() => drawerOpen.set(true)} /></Track>
      <Drawer open={drawerOpen()} onOpenChange={(open) => drawerOpen.set(open)} title="Accessibility drawer" testID="a11y-drawer" closeLabel="Close drawer">
        <Track id="drawer-body"><Btn label="Drawer inner" id="drawer-inner" onPress={() => adds("drawer:inner")} /></Track>
      </Drawer>

      <Track id="pop-trigger">
        <Popover
          open={popOpen()}
          onOpenChange={(open) => popOpen.set(open)}
          accessibilityLabel="Accessibility popover"
          placement="bottom"
          align="start"
          trigger={<Btn label="Open popover" id="btn-pop" />}
        >
          <Track id="pop-body"><Btn label="Popover inner" id="pop-inner" onPress={() => adds("pop:inner")} /></Track>
        </Popover>
      </Track>

      <Track id="hover-trigger"><Btn label="Toggle hover card" id="btn-hover" onPress={() => hoverOpen.set(!hoverOpen())} /></Track>
      <HoverCard
        open={hoverOpen()}
        onOpenChange={(open) => hoverOpen.set(open)}
        trigger={<Btn label="Hover target" id="btn-hover-target" />}
        accessibilityLabel="Accessibility hover card"
        placement="bottom"
        align="start"
      >
        <Text style={{ fontSize: 12, color: token("popover-foreground") }}>Hover card body</Text>
      </HoverCard>

      <DropdownMenu
        open={dropdownOpen()}
        onOpenChange={(open) => dropdownOpen.set(open)}
        trigger={<Btn label="Open actions" id="btn-actions" />}
        placement="bottom"
        align="start"
        items={[
          { id: "alpha", label: "Alpha", onSelect: () => adds("dropdown:alpha") },
          { id: "beta", label: "Beta", disabled: true, onSelect: () => adds("dropdown:beta") },
          { id: "gamma", label: "Gamma", checked: true, onSelect: () => adds("dropdown:gamma") },
        ]}
      />

      <Track id="context-trigger">
        <ContextMenu
          open={contextOpen()}
          onOpenChange={(open) => contextOpen.set(open)}
          offset={4}
          trigger={<Btn label="Context target" id="btn-context" onPress={() => contextOpen.set(true)} />}
          items={[
            { id: "copy", label: "Copy path", onSelect: () => adds("context:copy") },
            { id: "star", label: "Star", onSelect: () => adds("context:star") },
            { id: "remove", label: "Remove", disabled: true, onSelect: () => adds("context:remove") },
          ]}
        />
      </Track>

      <Menu
        open={menuOpen()}
        onOpenChange={(event) => {
          menuOpen.set(event.open);
          if (!event.open) subOpen.set(false);
        }}
        trigger={<Btn label="Open native menu" id="btn-native-menu" />}
        placement="bottom"
        align="start"
        testID="a11y-menu"
      >
        <MenuSectionHeading label="Actions" />
        <MenuItem accessibilityLabel="Rename" onSelect={() => adds("menu:rename")}><Text style={{ fontSize: 12 }}>Rename</Text></MenuItem>
        <MenuItem accessibilityLabel="Save" checked={saved()} onSelect={() => { saved.set(!saved()); adds("menu:save"); }}><Text style={{ fontSize: 12 }}>Save</Text></MenuItem>
        <Submenu label="Share" open={subOpen()} onOpenChange={(event) => subOpen.set(event.open)}>
          <MenuItem accessibilityLabel="Copy link" onSelect={() => adds("menu:copy")}><Text style={{ fontSize: 12 }}>Copy link</Text></MenuItem>
          <MenuItem accessibilityLabel="Email" onSelect={() => adds("menu:email")}><Text style={{ fontSize: 12 }}>Email</Text></MenuItem>
        </Submenu>
      </Menu>

      <Track id="command">
        <Command
          testID="a11y-command"
          items={commandItems}
          loading={cmdLoading()}
          placeholder="Search commands"
          accessibilityLabel="Accessibility commands"
          searchAccessibilityLabel="Accessibility search"
          emptyText="No matching command"
          width={300}
          onSelect={(item) => adds("command:" + item.id)}
          onCancel={() => adds("command:cancel")}
        />
        <Btn label="Toggle command loading" id="btn-cmd-loading" onPress={() => cmdLoading.set(!cmdLoading())} />
      </Track>

      <Track id="combo">
        <Combobox
          testID="a11y-combo"
          items={[
            { value: "design", title: "Design" },
            { value: "engineering", title: "Engineering" },
            { value: "ops", title: "Ops", disabled: true },
          ]}
          value={comboVal()}
          onChange={(next) => { comboVal.set(next); adds("combo:" + next.join("+")); }}
          placeholder="Pick tags"
          accessibilityLabel="Accessibility combo"
          width={240}
        />
        <Combobox
          testID="a11y-combo-disabled"
          items={[{ value: "design", title: "Design" }]}
          value={["design"]}
          onChange={() => {}}
          disabled
          placeholder="Disabled tags"
          accessibilityLabel="Disabled combo"
          width={240}
        />
      </Track>

      <Track id="calendar">
        <Calendar
          testID="a11y-calendar"
          value={calVal() ?? undefined}
          onChange={(event) => { if (typeof event.value === "string") { calVal.set(event.value); adds("calendar:" + event.value); } }}
          defaultMonth="2026-12-01"
          numberOfMonths={1}
          firstDayOfWeek={0}
          disabledMatcher={{ before: "2026-12-11" }}
          previousAccessibilityLabel="Previous month"
          nextAccessibilityLabel="Next month"
        />
      </Track>

      <Track id="datepicker">
        <DatePicker
          testID="a11y-date"
          value={dateVal()}
          open={dateOpen()}
          onOpenChange={(event) => dateOpen.set(event.open)}
          onChange={(event) => { if (typeof event.value === "string") { dateVal.set(event.value); adds("date:" + event.value); } }}
          accessibilityLabel="Accessibility date"
          placeholder="Pick a date"
          defaultMonth="2026-12-01"
          numberOfMonths={1}
          firstDayOfWeek={0}
          previousAccessibilityLabel="Previous month"
          nextAccessibilityLabel="Next month"
        />
      </Track>

      <Track id="timefield">
        <TimeField testID="a11y-time" value={timeVal()} onChange={(event) => timeVal.set(event.value)} accessibilityLabel="Accessibility time" precision="minute" hourCycle="h23" style={{ width: 120 }} />
      </Track>

      <Track id="emoji">
        <EmojiPicker
          testID="a11y-emoji"
          style={{ width: 280, height: 240 }}
          accessibilityLabel="Accessibility emoji"
          searchAccessibilityLabel="Accessibility emoji search"
          query={emojiQuery()}
          onQueryChange={(event) => emojiQuery.set(event.query)}
          onSelect={(event) => { emojiSel.set(event.label); adds("emoji:" + event.label); }}
          onCancel={() => adds("emoji:cancel")}
        />
      </Track>

      <Track id="color">
        <ColorPicker
          testID="a11y-color"
          value={colorVal()}
          format="hex"
          onChange={({ value }) => colorVal.set(value)}
          accessibilityLabel="Accessibility color"
          style={{ width: 260 }}
        >
          <ColorArea testID="a11y-area" accessibilityLabel="Accessibility area" style={{ width: 260, height: 100 }} />
          <ColorSlider testID="a11y-hue" channel="hue" accessibilityLabel="Accessibility hue" />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <ColorSwatch testID="a11y-swatch-green" color="#22aa66" accessibilityLabel="Pick green" />
            <ColorSwatch testID="a11y-swatch-blue" color="#3366ff" accessibilityLabel="Pick blue" />
            <ColorField testID="a11y-color-field" accessibilityLabel="Accessibility color value" placeholder="#000000" style={{ flex: 1 }} />
          </View>
        </ColorPicker>
      </Track>

      <Track id="carousel">
        <Carousel index={carouselIdx()} onChange={(event) => carouselIdx.set(event.index)} accessibilityLabel="Accessibility carousel" style={{ width: 300 }}>
          <CarouselContent style={{ height: 44 }}>
            <CarouselItem accessibilityLabel="Slide A" style={{ width: "100%", height: "100%" }}><Text>Slide A</Text></CarouselItem>
            <CarouselItem accessibilityLabel="Slide B" style={{ width: "100%", height: "100%" }}><Text>Slide B</Text></CarouselItem>
            <CarouselItem accessibilityLabel="Slide C" style={{ width: "100%", height: "100%" }}><Text>Slide C</Text></CarouselItem>
          </CarouselContent>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <CarouselPrevious accessibilityLabel="Previous slide" />
            <CarouselPagination accessibilityLabel="Choose a slide">
              <CarouselPaginationItem index={0} accessibilityLabel="Go to slide 1" />
              <CarouselPaginationItem index={1} accessibilityLabel="Go to slide 2" />
              <CarouselPaginationItem index={2} accessibilityLabel="Go to slide 3" />
            </CarouselPagination>
            <CarouselNext accessibilityLabel="Next slide" />
          </View>
        </Carousel>
      </Track>

      <Track id="table">
        <DataTable
          style={{ width: 360, height: 110 }}
          testID="a11y-table"
          accessibilityLabel="Accessibility table"
          columns={[
            { key: "name", title: "Name", width: 120, sortable: true },
            { key: "status", title: "Status", width: 120 },
          ]}
          data={[
            { name: "Alpha", status: "Ready" },
            { name: "Bravo", status: "Queued" },
          ]}
          selection={tableSel() >= 0 ? ({ row: tableSel() } as DataTableSelection) : null}
          onSelectionChange={({ selection }) => tableSel.set(selection?.row ?? -1)}
          rowHeight={30}
          headerHeight={30}
        />
      </Track>

      <Track id="tree">
        <Tree
          testID="a11y-tree"
          accessibilityLabel="Accessibility tree"
          items={[
            { id: "src", label: "src", children: [{ id: "main", label: "main.ts" }, { id: "kit", label: "kit.ts" }] },
            { id: "docs", label: "docs", children: [{ id: "readme", label: "README.md" }] },
          ]}
          expanded={treeExp()}
          onExpandedChange={(event) => treeExp.set(event.expanded)}
          selected={treeSel()}
          onSelectedChange={(event) => treeSel.set(event.selected)}
          style={{ width: 300, height: 130 }}
        />
        <Tree
          testID="a11y-tree-disabled"
          accessibilityLabel="Disabled tree"
          disabled
          items={[{ id: "locked", label: "Locked", children: [{ id: "child", label: "Child" }] }]}
          expanded={["locked"]}
          style={{ width: 300, height: 70 }}
        />
      </Track>

      <Track id="accordion">
        <Accordion
          items={[
            { value: "general", title: "General", description: "Everyday preferences", content: <Text style={{ fontSize: 12 }}>General body</Text> },
            { value: "legacy", title: "Legacy", description: "Unavailable", disabled: true, content: <Text style={{ fontSize: 12 }}>Legacy body</Text> },
          ]}
          open={accOpen()}
          onOpenChange={accOpen.set}
          multiple
          accessibilityLabel="Accessibility accordion"
        />
      </Track>

      <Track id="collapsible">
        <Collapsible open={collOpen()} onOpenChange={collOpen.set} title="Accessibility details" description="A disclosure" icon="info">
          <Text style={{ fontSize: 12 }}>Collapsible body</Text>
        </Collapsible>
      </Track>

      <Track id="tabs">
        <Tabs
          items={[
            { id: "overview", label: "Overview" },
            { id: "activity", label: "Activity" },
            { id: "legacy", label: "Legacy", disabled: true },
          ]}
          value={tabVal()}
          onChange={tabVal.set}
          accessibilityLabel="Accessibility tabs"
        />
      </Track>

      <Track id="segmented">
        <Segmented
          items={[{ id: "day", label: "Day" }, { id: "week", label: "Week" }, { id: "month", label: "Month", disabled: true }]}
          value={segVal()}
          onChange={segVal.set}
          accessibilityLabel="Accessibility segments"
        />
      </Track>

      <Track id="pager">
        <Pagination
          page={pageVal()}
          pageCount={5}
          onPageChange={pageVal.set}
          previousLabel="Previous page"
          nextLabel="Next page"
          pageLabel={(value) => `Page ${value}`}
          accessibilityLabel="Accessibility pages"
        />
      </Track>

      <Track id="tip">
        <Tooltip content="Focus hint" accessibilityLabel="Focus hint">
          <Btn label="Tip target" id="btn-tip" onPress={() => adds("tip")} />
        </Tooltip>
      </Track>

      <Track id="resizable">
        <View style={{ width: 300 }}>
          <ResizablePanelGroup axis="horizontal" handleAccessibilityLabel="Accessibility divider" onResize={(event) => resizeOut.set(event.sizes.map((size) => Math.round(size)).join("/"))} style={{ height: 52, width: 300 }}>
            <ResizablePanel size={50}><Text>Left</Text></ResizablePanel>
            <ResizablePanel size={50}><Text>Right</Text></ResizablePanel>
          </ResizablePanelGroup>
        </View>
      </Track>

      <Track id="ratio">
        <AspectRatio ratio={2} accessibilityLabel="Accessibility ratio" style={{ width: 120 }}>
          <Text>Ratio box</Text>
        </AspectRatio>
      </Track>

      <Track id="toast-toggle"><Btn label="Show toast" id="btn-toast" onPress={() => toastOn.set(true)} /></Track>
      <Track id="toast">
        <View style={{ position: "relative", width: 320, height: 110 }}>
          <ToastViewport placement="bottomRight" width={300} onCancel={() => adds("toast:cancel")}>
            <If when={toastOn()}>
              <ToastCard
                title="Snapshot saved"
                description="App · just now"
                tone="success"
                action={{ label: "Undo", onPress: () => adds("toast:undo") }}
                closeLabel="Dismiss snapshot"
                onClose={() => { toastOn.set(false); adds("toast:close"); }}
                testID="a11y-toast"
              />
            </If>
          </ToastViewport>
        </View>
      </Track>

      <Track id="alert">
        <Alert
          testID="a11y-alert"
          accessibilityLabel="Accessibility alert"
          title="Build succeeded"
          description="All checks passed."
          action={<KitButton label="Retry" size="sm" onPress={() => alertRetries.update((count) => count + 1)} />}
        />
      </Track>

      <Track id="progress">
        <Progress value={42} label="Upload progress" />
        <Spinner accessibilityLabel="Loading preview" />
        <Spinner decorative />
      </Track>

      <MenuButton
        label="Export"
        icon="download"
        testID="a11y-export"
        items={[
          { id: "pdf", label: "PDF" },
          { id: "png", label: "PNG", disabled: true },
        ]}
        onSelect={({ id }) => adds("menubutton:" + id)}
      />

      <Track id="end"><Btn label="After everything" id="btn-outside" onPress={() => adds("outside")} /></Track>
    </View>
  );
}

mount(Harness);
