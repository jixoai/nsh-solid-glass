// The kit's navigation specimens: no demo registry and no product copy. The
// tests in `nav.test.tsx` open this entry to exercise the tab lists, the
// disclosures, the breadcrumb and the pager through their real controls.

import { mount, signal, Text, token, View } from "nsh";
import { Accordion, Breadcrumb, Collapsible, Pagination, ScrollArea, Segmented, Tabs, type AccordionEntry, type NavItem } from "./navigation";
import { panel } from "../materials";

const tab = signal("overview");
const pill = signal("notes");
const segment = signal("day");
const crumb = signal("none");
const page = signal(3);
const sections = signal<string[]>(["general"]);
const details = signal(false);
const bareDetails = signal(false);

const tabItems: NavItem[] = [
  { id: "overview", label: "Overview", icon: "circle-check", testID: "tab-overview" },
  { id: "activity", label: "Activity", icon: "activity", count: 3 },
];

const pillItems: NavItem[] = [
  { id: "notes", label: "Notes", icon: "star" },
  { id: "files", label: "Files", icon: "settings" },
];

const segmentItems: NavItem[] = [
  { id: "day", label: "Day" },
  { id: "week", label: "Week" },
  { id: "month", label: "Month" },
];

const sectionItems: AccordionEntry[] = [
  { value: "general", title: "General", description: "Everyday preferences", icon: "settings", content: <Text>Accordion body general</Text> },
  { value: "privacy", title: "Privacy", description: "What is shared", icon: "info", content: <Text>Accordion body privacy</Text> },
  { value: "legacy", title: "Legacy", description: "Unavailable", icon: "star", disabled: true, content: <Text>Accordion body legacy</Text> },
];

function Harness() {
  return (
    <View style={{ padding: 20, gap: 18, backgroundColor: token("background") }}>
      <Text testID="tab-readout">Tab: {tab()}</Text>
      <Tabs items={tabItems} value={tab()} onChange={(id) => tab.set(id)} variant="underline" accessibilityLabel="Views" testID="tabs-underline" />
      <Tabs items={pillItems} value={pill()} onChange={(id) => pill.set(id)} variant="pill" accessibilityLabel="Sources" testID="tabs-pill" />
      <Text testID="pill-readout">Source: {pill()}</Text>
      <Segmented items={segmentItems} value={segment()} onChange={(id) => segment.set(id)} accessibilityLabel="Range" testID="segmented" />
      <Text testID="segment-readout">Segment: {segment()}</Text>


      <Text testID="crumb-readout">Crumb: {crumb()}</Text>
      <Breadcrumb
        items={[
          { label: "Home", icon: "star", onPress: () => crumb.set("home") },
          { label: "Library", icon: "settings", onPress: () => crumb.set("library") },
          { label: "Current" },
        ]}
        accessibilityLabel="Location"
      />

      <Pagination
        page={page()}
        pageCount={10}
        onPageChange={(next) => page.set(next)}
        previousLabel="Previous page"
        nextLabel="Next page"
        pageLabel={(value) => `Page ${value}`}
        accessibilityLabel="Archive pages"
        testID="pager"
      />
      <Text testID="page-readout">Page now: {page()}</Text>

      <Accordion
        items={sectionItems}
        open={sections()}
        onOpenChange={(next) => sections.set(next)}
        multiple
        accessibilityLabel="Sections"
        testID="accordion"
      />
      <Text testID="sections-readout">Open: {sections().join(",")}</Text>

      <Collapsible open={details()} onOpenChange={(next) => details.set(next)} title="Details" description="A short disclosure" icon="info" testID="collapsible">
        <Text>Collapsible body</Text>
      </Collapsible>
      <Text testID="details-readout">Details: {details() ? "open" : "closed"}</Text>

      <View testID="collapsible-bare-host" style={{ ...panel(), padding: 10, gap: 4 }}>
        <Collapsible open={bareDetails()} onOpenChange={(next) => bareDetails.set(next)} title="Bare details" description="Inside a caller card" icon="info" variant="bare" testID="collapsible-bare">
          <Text>Bare collapsible body</Text>
        </Collapsible>
      </View>
      <Text testID="bare-details-readout">Bare: {bareDetails() ? "open" : "closed"}</Text>

      <View style={{ height: 120, flexDirection: "column" }}>
        <ScrollArea testID="scroll-flex" accessibilityLabel="Flex scroll rows" contentStyle={{ gap: 4 }}>
          <Each of={Array.from({ length: 10 }, (_, index) => index)}>
            {(index) => (
              <View style={{ height: 28 }}>
                <Text testID={`scroll-flex-row-${index()}`}>Flex row {index() + 1}</Text>
              </View>
            )}
          </Each>
        </ScrollArea>
      </View>

      <ScrollArea testID="scroll-max" maxHeight={90} accessibilityLabel="Capped scroll rows" contentStyle={{ gap: 4 }}>
        <Each of={Array.from({ length: 10 }, (_, index) => index)}>
          {(index) => (
            <View style={{ height: 28 }}>
              <Text testID={`scroll-max-row-${index()}`}>Capped row {index() + 1}</Text>
            </View>
          )}
        </Each>
      </ScrollArea>
    </View>
  );
}

mount(Harness);
