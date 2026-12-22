// The consumer components' live gallery `consumer.test.tsx` drives: a row
// family, two listboxes, status tones, the password field, page headers in a
// narrow and a wide container, and the inline InputGroup. The fixture mounts
// the real public components and writes each interaction into plain text, so a
// test reads the app a person sees.

import { mount, signal, Text, token, View, type JSX } from "nsh";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, InputGroupText } from "./ai";
import { Button } from "./base";
import { Menu, MenuItem, MenuSectionHeading } from "./overlays";
import { Item, ItemGroup, ItemSeparator, Listbox, PageHeader, PasswordInput, Status, type ListboxItem, type StatusTone } from "./consumer";
import { corners } from "../materials";

const lastItem = signal("none");
const single = signal<string | string[] | null>("metrics");
const multi = signal<string | string[] | null>(["logs"]);
const password = signal("");
const inlineValue = signal("");
const menuOpen = signal(true);

const items: ListboxItem[] = [
  { id: "overview", label: "Overview", description: "Current usage", icon: "layers", group: "General" },
  { id: "metrics", label: "Metrics", description: "Time series", icon: "activity", group: "General" },
  { id: "billing", label: "Billing", description: "Disabled option", icon: "circle-check", group: "Account", disabled: true },
  { id: "members", label: "Members", description: "People and roles", icon: "sparkles", group: "Account" },
];

const multiItems: ListboxItem[] = [
  { id: "logs", label: "Logs" },
  { id: "traces", label: "Traces" },
  { id: "metrics", label: "Metrics", disabled: true },
  { id: "alerts", label: "Alerts" },
];

const tones: { tone: StatusTone; label: string; detail?: string }[] = [
  { tone: "ok", label: "All systems normal", detail: "Checked just now" },
  { tone: "warn", label: "Storage high", detail: "82% used" },
  { tone: "bad", label: "Sync failed", detail: "Retry queued" },
  { tone: "muted", label: "Idle" },
  { tone: "busy", label: "Indexing", detail: "3 of 9 files" },
];

function Section(props: { title: string; children?: JSX.Element; width?: number }) {
  return (
    <View style={{ width: props.width ?? 720, gap: 14 }}>
      <Text style={{ fontSize: 11, fontWeight: "600", letterSpacing: 0.5, color: token("muted-foreground") }}>{props.title}</Text>
      {props.children}
    </View>
  );
}

function Harness() {
  return (
    <View style={{ width: 940, padding: 16, gap: 22, backgroundColor: token("background") }}>
      <Section title="LISTBOXES">
        <Listbox
          testID="listbox-single"
          items={items}
          value={single()}
          onChange={(next) => single.set(next)}
          accessibilityLabel="Section picker"
        />
        <Text testID="single-readout" style={{ fontSize: 11.5, color: token("muted-foreground") }}>
          {`Single: ${Array.isArray(single()) ? (single() as string[]).join(",") : (single() ?? "none")}`}
        </Text>
        <Listbox
          testID="listbox-multi"
          items={multiItems}
          value={multi()}
          onChange={(next) => multi.set(next)}
          multiple
          accessibilityLabel="Visible columns"
        />
        <Text testID="multi-readout" style={{ fontSize: 11.5, color: token("muted-foreground") }}>
          {`Multi: ${JSON.stringify(multi())}`}
        </Text>
        <Listbox
          testID="listbox-empty"
          items={[]}
          value={null}
          onChange={() => undefined}
          accessibilityLabel="Empty list"
          empty={<Text testID="listbox-empty-text" style={{ fontSize: 12.5, color: token("muted-foreground") }}>Nothing here</Text>}
        />
        <Listbox
          testID="listbox-disabled"
          items={items.slice(0, 2)}
          value="overview"
          onChange={() => undefined}
          accessibilityLabel="Disabled list"
          disabled
        />
      </Section>

      <Section title="ITEMS">
        <ItemGroup testID="item-group" title="Workspace">
          <Item testID="item-selected" title="Overview" description="Current usage" icon="layers" selected onPress={() => lastItem.set("overview")} />
          <ItemSeparator testID="item-separator" />
          <Item
            testID="item-plain"
            title="Metrics"
            description="Time series"
            icon="activity"
            trailing={<Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>Live</Text>}
            onPress={() => lastItem.set("metrics")}
          />
          <Item testID="item-disabled" title="Billing" description="Disabled option" disabled onPress={() => lastItem.set("billing")} />
          <Item
            testID="item-leading"
            title="Custom leading"
            leading={<View testID="item-leading-slot" style={{ width: 28, height: 28, backgroundColor: token("glass-state"), ...corners(11) }} />}
            accessibilityLabel="Custom leading row"
            onPress={() => lastItem.set("custom")}
          />
        </ItemGroup>
        <Text testID="item-readout" style={{ fontSize: 11.5, color: token("muted-foreground") }}>{`Last item: ${lastItem()}`}</Text>
      </Section>

      <Section title="STATUS">
        <Status testID="status-ok" label={tones[0].label} detail={tones[0].detail} tone={tones[0].tone} />
        <Status testID="status-warn" label={tones[1].label} detail={tones[1].detail} tone={tones[1].tone} />
        <Status testID="status-bad" label={tones[2].label} detail={tones[2].detail} tone={tones[2].tone} />
        <Status testID="status-muted" label={tones[3].label} tone={tones[3].tone} />
        <Status
          testID="status-busy"
          label={tones[4].label}
          detail={tones[4].detail}
          tone={tones[4].tone}
          accessibilityLabel="Indexing files"
          size="sm"
        />
      </Section>

      <Section title="PASSWORD">
        <PasswordInput testID="password" value={password()} onChange={(next) => password.set(next)} placeholder="Password" accessibilityLabel="Account password" />
        <Text testID="password-readout" style={{ fontSize: 11.5, color: token("muted-foreground") }}>{`Password: ${password() || "empty"}`}</Text>
        <PasswordInput testID="password-disabled" value="locked" onChange={() => undefined} disabled error="Required" accessibilityLabel="Disabled password" />
      </Section>

      <Section title="PAGE HEADERS" width={720}>
        <View testID="header-wide-slot" style={{ width: 700 }}>
          <PageHeader
            testID="header-wide"
            titleTestID="header-wide-title"
            eyebrow="Workspace"
            title="Release pipeline"
            description="Every run, artifact and approval in one place."
            actions={
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button label="Open log" testID="header-wide-action" />
              </View>
            }
          />
        </View>
        <View testID="header-narrow-slot" style={{ width: 400 }}>
          <PageHeader
            testID="header-narrow"
            titleTestID="header-narrow-title"
            title="Release pipeline"
            description="A narrow column."
            actions={
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button label="Open log" testID="header-narrow-action" />
              </View>
            }
          />
        </View>
      </Section>

      <Section title="MENU SECTION">
        <Menu
          open={menuOpen()}
          onOpenChange={({ open: next }) => menuOpen.set(next)}
          trigger={
            <View role="button" focusable accessibilityLabel="Open section menu" onPress={() => menuOpen.set(true)} style={{ alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 6, backgroundColor: token("field"), ...corners(11) }}>
              <Text style={{ fontSize: 12.5, color: token("foreground") }}>Open menu</Text>
            </View>
          }
          placement="bottom"
          align="start"
          offset={8}
        >
          <MenuSectionHeading testID="menu-heading" label="Section" />
          <MenuItem testID="menu-rename" onSelect={() => lastItem.set("menu-rename")}>
            <Text style={{ fontSize: 13, color: token("popover-foreground") }}>Rename</Text>
          </MenuItem>
        </Menu>
      </Section>

      <Section title="INPUT GROUP INLINE">
        <InputGroup testID="ig-inline" orientation="inline">
          <InputGroupAddon align="inline-start">
            <InputGroupText>https://</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput
            testID="ig-inline-input"
            value={inlineValue()}
            onChange={(next) => inlineValue.set(next)}
            placeholder="example.test"
            accessibilityLabel="Inline URL"
          />
          <InputGroupAddon align="inline-end">
            <InputGroupText>⌘K</InputGroupText>
            <InputGroupButton icon="search" label="Go" testID="ig-inline-go" />
          </InputGroupAddon>
        </InputGroup>
        <Text testID="ig-inline-readout" style={{ fontSize: 11.5, color: token("muted-foreground") }}>{`URL: ${inlineValue() || "empty"}`}</Text>
        <InputGroup testID="ig-stacked">
          <InputGroupAddon align="block-start">
            <InputGroupText>Component</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput testID="ig-stacked-input" value="" onChange={() => undefined} placeholder="Search components" accessibilityLabel="Component" />
          <InputGroupAddon align="block-end">
            <InputGroupButton icon="search" label="Search" />
          </InputGroupAddon>
        </InputGroup>
        <InputGroup testID="ig-inline-disabled" orientation="inline" disabled>
          <InputGroupAddon align="inline-start">
            <InputGroupText>@</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput value="locked" onChange={() => undefined} disabled accessibilityLabel="Disabled inline field" testID="ig-inline-disabled-input" />
        </InputGroup>
      </Section>
    </View>
  );
}

mount(Harness);
