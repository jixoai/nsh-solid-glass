// The live gallery `base.test.tsx` drives: every kit component in the base
// slice, mounted from nsh and nothing else. It is a test fixture, not an export.

import { colorScheme, effect, keymap, mount, setColorScheme, signal, Text, token, View, type JSX, type ViewRef } from "nsh";
import {
  Alert,
  Avatar,
  AvatarGroup,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
  Combobox,
  Empty,
  FormField,
  GradientText,
  IconButton,
  Input,
  Kbd,
  Link,
  Radio,
  RadioGroup,
  Separator,
  Select,
  Skeleton,
  Spinner,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
  ToggleGroup,
  type BadgeTone,
  type ButtonVariant,
} from "./base";
import { Dot } from "../ui";

const presses = signal(0);
const building = signal(false);
const project = signal("");
const notes = signal("");
const region = signal<string | null>("us");
const tags = signal<string[]>([]);
const notifications = signal(true);
const pinned = signal(false);
const digest = signal("weekly");
const view = signal("list");
const selectedRow = signal("none");
const retries = signal(0);
const focusState = signal("blurred");
const blurCount = signal(0);
const dynamicStep = signal(0);
const gradientTone = signal<"brand" | "signal" | "shimmer">("brand");
const dynamicTones = ["success", "info", "destructive"] as const satisfies readonly BadgeTone[];
const dynamicVariants = ["primary", "secondary", "destructive"] as const satisfies readonly ButtonVariant[];
const dynamicDotTones = ["ok", "warn", "bad"] as const;
const dynamicSizes = ["md", "lg", "sm"] as const;
const dynamicTone = () => dynamicTones[dynamicStep() % dynamicTones.length]!;
const dynamicVariant = () => dynamicVariants[dynamicStep() % dynamicVariants.length]!;
const dynamicDotTone = () => dynamicDotTones[dynamicStep() % dynamicDotTones.length]!;
const dynamicSize = () => dynamicSizes[dynamicStep() % dynamicSizes.length]!;

const regionItems = [
  { value: "us", title: "United States", detail: "us-east-1" },
  { value: "eu", title: "Europe", detail: "eu-west-1" },
  { value: "ap", title: "Asia Pacific", detail: "ap-southeast-1" },
];

const tagItems = [
  { value: "design", title: "Design", detail: "Interface and motion" },
  { value: "engineering", title: "Engineering", detail: "Runtime and platform" },
  { value: "operations", title: "Operations", detail: "Release and on-call" },
];

const groupedItems = [
  { value: "design", title: "Design", detail: "Interface and motion", icon: "palette" as const, group: "Craft" },
  { value: "engineering", title: "Engineering", detail: "Runtime and platform", icon: "code" as const, group: "Craft" },
  { value: "operations", title: "Operations", detail: "Release and on-call", icon: "shield" as const, group: "Delivery" },
];

const freeTextLog = signal("none");
const freeTextValue = signal<string[]>([]);
const freeTextQuery = signal("");
const freeTextOpen = signal(false);
const freeTextItems = signal(groupedItems);
const freeTextLoading = signal(false);
const freeTextResolved = signal("none");

const swapLog = signal("none");
const swapMode = signal<"a" | "b">("a");
const swapHandlers = {
  a: (typed: string) => swapLog.update((log) => `${log}|A:${typed}`),
  b: (typed: string) => swapLog.update((log) => `${log}|B:${typed}`),
};
keymap.bind("f6", () => swapMode.set(swapMode() === "a" ? "b" : "a"), { when: "always", overFocused: true });
const lateProvided = signal(false);
const regOpen = signal(false);
const regValue = signal<string[]>([]);
const regLog = signal("none");
const regCommitted = signal("none");
const regSuffix = signal(false);
const regPrefix = signal<"env" | "secret">("env");
const regDefault = signal<"zzz" | "yyy">("zzz");
const regDefaultLog = signal("none");
const regDisabled = signal(false);
const regDisabledLog = signal("none");
const rowCustom = signal(true);
const groupCustom = signal(true);
const slotCtlLog = signal("none");
const slotCtlValue = signal<string[]>([]);
const slotCtlToggle = signal("alpha");
const slotCtlMounted = signal(true);
const probeArmed = signal(false);
const probeCount = signal(0);
const aliasLog = signal("none");
const slotCtlForceOpen = signal(false);
let enterTargetRef: ViewRef | null = null;
let slotButtonRef: ViewRef | null = null;
keymap.bind("f7", () => regDisabled.set(!regDisabled()), { when: "always", overFocused: true });
keymap.bind("f8", () => rowCustom.set(!rowCustom()), { when: "always", overFocused: true });
keymap.bind("f9", () => groupCustom.set(!groupCustom()), { when: "always", overFocused: true });
keymap.bind("f10", () => slotCtlMounted.set(!slotCtlMounted()), { when: "always", overFocused: true });
keymap.bind("f11", () => probeArmed.set(!probeArmed()), { when: "always", overFocused: true });
keymap.bind("f12", () => slotCtlForceOpen.set(!slotCtlForceOpen()), { when: "always", overFocused: true });
keymap.bind("f13", () => slotButtonRef?.focus(), { when: "always", overFocused: true });

const northSouthItems = [
  { value: "north", title: "North" },
  { value: "south", title: "South" },
];

// Stable component elements for the prefix swap: after replacing one with the
// other, only the new component may remain in the field (no stale sibling).
function PrefixKind(props: { kind: "env" | "secret" }) {
  return (
    <View testID={`reg-kind-${props.kind}`} style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 4 }}>
      <Text>{props.kind === "env" ? "env-kind" : "secret-kind"}</Text>
    </View>
  );
}
const prefixEnvKind = <PrefixKind kind="env" />;
const prefixSecretKind = <PrefixKind kind="secret" />;

const affixItems = [
  { value: "amber", title: "Amber" },
  { value: "bronze", title: "Bronze" },
];

const people = [
  { name: "Ada Lovelace" },
  { name: "Grace Hopper" },
  { name: "Alan Turing" },
  { name: "Katherine Johnson" },
];

function Block(props: { title: string; children?: JSX.Element }) {
  return (
    <View style={{ flexDirection: "column", gap: 8 }}>
      <Text style={{ fontSize: 11, fontWeight: "600", color: token("muted-foreground") }}>{props.title}</Text>
      {props.children}
    </View>
  );
}

function Gallery() {
  // Arm the app-level Enter probe on demand (f11): the Combobox slot binding
  // must clean up so this handler hears Enter again.
  effect(() => {
    if (!probeArmed()) return;
    keymap.bind("enter", () => probeCount.update((count) => count + 1), { when: "always", overFocused: true });
  });
  return (
    <View style={{ width: 940, padding: 20, gap: 16, flexDirection: "column" }}>
      <Block title="Actions">
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <Button label="Save" variant="primary" tooltip="Save the project" onPress={() => presses.set(presses() + 1)} />
          <Button label={building() ? "Building" : "Start build"} loading={building()} onPress={() => building.set(true)} />
          <Button label="Delete" variant="destructive" onPress={() => presses.set(presses() + 1)} />
          <Button label="Outline" variant="outline" onPress={() => presses.set(presses() + 1)} />
          <Button
            label="Deploy"
            icon="check"
            leading={<View testID="leading-slot" style={{ width: 6, height: 6, backgroundColor: token("brand") }} />}
            trailing={<Text testID="trailing-slot" style={{ fontSize: 11, color: token("muted-foreground") }}>⌘D</Text>}
            onPress={() => presses.set(presses() + 1)}
          />
          <IconButton icon="refresh-cw" accessibilityLabel="Refresh" tooltip="Refresh the list" onPress={() => presses.set(presses() + 1)} />
          <Link label="Docs" href="https://example.test/docs" tone="brand" />
        </View>
        <Text testID="press-count">Pressed {presses()}</Text>
      </Block>

      <Block title="Form fields">
        <View style={{ flexDirection: "row", gap: 12 }}>
          <FormField label="Project" hint="Shown in the sidebar" required style={{ flex: 1 }}>
            <Input testID="project-input" value={project()} onChange={project.set} placeholder="Project name" accessibilityLabel="Project name" />
          </FormField>
          <FormField label="Region" error={region() === "ap" ? "Not available yet" : undefined} style={{ flex: 1 }}>
            <Select
              items={regionItems}
              value={region()}
              onChange={region.set}
              placeholder="Choose a region"
              accessibilityLabel="Region"
              testID="region-trigger"
            />
          </FormField>
        </View>
        <Text testID="name-value">Name: {project() || "none"}</Text>
        <Text testID="region-value">Region: {region() ?? "none"}</Text>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <FormField label="Uncontrolled" hint="defaultValue" style={{ flex: 1 }}>
            <Input
              testID="uncontrolled-input"
              defaultValue="Draft"
              onFocus={() => focusState.set("focused")}
              onBlur={() => {
                focusState.set("blurred");
                blurCount.set(blurCount() + 1);
              }}
              placeholder="Untitled"
              accessibilityLabel="Uncontrolled name"
            />
          </FormField>
          <FormField label="Invalid" error="Required" style={{ flex: 1 }}>
            <Textarea
              testID="invalid-input"
              defaultValue="Needs a review"
              invalid
              accessibilityState={{ busy: true }}
              rows={2}
              onFocus={() => focusState.set("invalid focused")}
              onBlur={() => {
                focusState.set("blurred");
                blurCount.set(blurCount() + 1);
              }}
              accessibilityLabel="Invalid note"
            />
          </FormField>
          <FormField label="Locked reference" hint="Read-only" style={{ flex: 1 }}>
            <Input testID="readonly-input" defaultValue="Locked value" readonly accessibilityState={{ busy: true }} accessibilityLabel="Locked reference" />
          </FormField>
          <FormField label="Archived note" hint="Read-only" style={{ flex: 1 }}>
            <Textarea testID="readonly-textarea" defaultValue="Archived note" readonly accessibilityLabel="Archived note" rows={2} />
          </FormField>
        </View>
        <Text testID="focus-value">Focus: {focusState()}</Text>
        <Text testID="blur-count">Blurs: {blurCount()}</Text>
        <FormField label="Verification code" hint="One-time code" style={{ maxWidth: 220 }}>
          <Input
            testID="otp-input"
            autoComplete="one-time-code"
            keyboardType="numeric"
            maxLength={6}
            placeholder="000000"
            accessibilityLabel="Verification code"
            accessibilityHint="Six digits"
            accessibilityDescription="The code from your authenticator"
          />
        </FormField>
        <FormField label="Notes" hint="Markdown is welcome">
          <Textarea testID="notes-input" value={notes()} onChange={notes.set} placeholder="Write a note" accessibilityLabel="Notes" rows={3} />
        </FormField>
        <Text testID="notes-value">Notes: {notes() || "empty"}</Text>
        <FormField label="Tags" hint="Several allowed">
          <Combobox items={tagItems} value={tags()} onChange={tags.set} multiple placeholder="Search tags" accessibilityLabel="Tags" inputTestID="tags-input" />
        </FormField>
        <Text testID="tags-value">Tags: {tags().join(",") || "none"}</Text>
      </Block>

      <Block title="Combobox parity">
        <FormField label="Grouped list" hint="Groups, details, icons and a custom group style">
          <Combobox
            testID="grouped-combobox"
            inputTestID="grouped-input"
            items={groupedItems}
            value={[]}
            onChange={() => {}}
            placeholder="Search groups"
            accessibilityLabel="Grouped list"
            groupStyle={{ fontSize: 11, fontWeight: "700", color: token("foreground"), paddingHorizontal: 9, paddingTop: 8, paddingBottom: 3 }}
          />
        </FormField>
        <FormField label="Custom rows" hint="renderItem and renderGroup">
          <Combobox
            testID="custom-combobox"
            inputTestID="custom-input"
            items={groupedItems}
            value={[]}
            onChange={() => {}}
            placeholder="Search custom rows"
            accessibilityLabel="Custom rows"
            renderItem={(item) => (
              <View testID={`custom-row-${item.value}`} style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 9, paddingVertical: 7 }}>
                <Text style={{ fontSize: 12, color: token("brand") }}>{item.group ?? "row"}</Text>
                <Text style={{ fontSize: 13, color: token("foreground") }}>{item.title}</Text>
              </View>
            )}
            renderGroup={(group) => <Text testID={`custom-group-${group.title}`} style={{ fontSize: 11, color: token("muted-foreground"), paddingHorizontal: 9 }}>{group.title}</Text>}
          />
        </FormField>
        <FormField label="Controlled query" hint="filterable={false} with host suggestions">
          <Combobox
            testID="controlled-combobox"
            inputTestID="controlled-input"
            items={freeTextItems()}
            value={freeTextValue()}
            onChange={(next) => {
              freeTextValue.set(next);
              freeTextLog.update((log) => `${log}|change:${next.join(",")}`);
            }}
            query={freeTextQuery()}
            onQueryChange={(next) => {
              freeTextQuery.set(next);
              freeTextLog.update((log) => `${log}|query:${next}`);
              freeTextLoading.set(next.trim().length > 0 && [...groupedItems].every((item) => !item.title.toLowerCase().includes(next.toLowerCase())));
              freeTextItems.set([...groupedItems].filter((item) => item.title.toLowerCase().includes(next.toLowerCase())));
            }}
            filterable={false}
            loading={freeTextLoading()}
            open={freeTextOpen()}
            onOpenChange={(next) => {
              freeTextOpen.set(next);
              freeTextLog.update((log) => `${log}|open:${next}`);
            }}
            commitQuery={(typed) => {
              freeTextResolved.set(`env:${typed}`);
              freeTextValue.set([`env:${typed}`]);
              freeTextQuery.set("");
              freeTextLog.update((log) => `${log}|commit:${typed}`);
            }}
            placeholder="Pick or type an env name"
            accessibilityLabel="Controlled query"
            emptyLabel="No matching suggestion"
          />
        </FormField>
        <Text testID="free-text-log">Parity log: {freeTextLog()}</Text>
        <Text testID="free-text-query">Parity query: {freeTextQuery() || "none"}</Text>
        <Text testID="free-text-committed">Parity committed: {freeTextResolved()}</Text>
        <Text testID="free-text-value">Parity value: {freeTextValue().join(",") || "none"}</Text>
        <Text testID="free-text-open">Parity open: {String(freeTextOpen())}</Text>
        <FormField label="Loading search" hint="loading hides the empty state">
          <Combobox
            testID="loading-combobox"
            inputTestID="loading-input"
            items={groupedItems}
            value={[]}
            onChange={() => {}}
            query="zzz"
            loading
            placeholder="Search while loading"
            accessibilityLabel="Loading search"
            emptyLabel="No matching suggestion"
          />
        </FormField>
        <FormField label="Idle search" hint="loading off shows the empty state">
          <Combobox
            testID="idle-combobox"
            inputTestID="idle-input"
            items={groupedItems}
            value={[]}
            onChange={() => {}}
            query="zzz"
            placeholder="Search when idle"
            accessibilityLabel="Idle search"
            emptyLabel="No matching suggestion"
          />
        </FormField>
        <FormField label="Busy list" hint="loading marks a list with rows busy">
          <Combobox
            testID="busy-combobox"
            inputTestID="busy-input"
            items={groupedItems}
            value={[]}
            onChange={() => {}}
            query="Des"
            loading
            placeholder="Search while busy"
            accessibilityLabel="Busy list"
            emptyLabel="No matching suggestion"
          />
        </FormField>
        <FormField label="Affixes" hint="prefix slot beside chips, suffix after the buttons">
          <Combobox
            testID="affix-combobox"
            inputTestID="affix-input"
            items={affixItems}
            value={["amber"]}
            onChange={() => {}}
            multiple
            placeholder="Search affix tags"
            accessibilityLabel="Affixed tags"
            prefix={<Text testID="affix-prefix">kind</Text>}
            suffix={<Text testID="affix-suffix">suffix</Text>}
          />
        </FormField>
        <FormField label="Swappable commit" hint="signal-driven commitQuery and conditional provision">
          <View style={{ flexDirection: "row", gap: 8 }}>
            <View role="button" accessibilityLabel="Swap commit handler" onPress={() => swapMode.set(swapMode() === "a" ? "b" : "a")} style={{ paddingHorizontal: 10, paddingVertical: 6, backgroundColor: token("field") }}>
              <Text>Swap commit handler</Text>
            </View>
            <View role="button" accessibilityLabel="Provide late handler" onPress={() => lateProvided.set(true)} style={{ paddingHorizontal: 10, paddingVertical: 6, backgroundColor: token("field") }}>
              <Text>Provide late handler</Text>
            </View>
          </View>
          <Combobox
            testID="swap-combobox"
            inputTestID="swap-input"
            items={northSouthItems}
            value={[]}
            onChange={() => {}}
            commitQuery={swapHandlers[swapMode()]}
            placeholder="Swap handler"
            accessibilityLabel="Swappable commit"
            emptyLabel="No matching suggestion"
          />
          <Combobox
            testID="late-combobox"
            inputTestID="late-input"
            items={northSouthItems}
            value={[]}
            onChange={() => {}}
            commitQuery={lateProvided() ? (typed) => swapLog.update((log) => `${log}|late:${typed}`) : undefined}
            placeholder="Late handler"
            accessibilityLabel="Late handler"
            emptyLabel="No matching suggestion"
          />
        </FormField>
        <Text testID="swap-log">Swap log: {swapLog()}</Text>
        <FormField label="Controlled open" hint="controlled open with an uncontrolled query">
          <Combobox
            testID="reg-open-combobox"
            inputTestID="reg-open-input"
            items={northSouthItems}
            value={regValue()}
            onChange={(next) => {
              regValue.set(next);
              regLog.update((log) => `${log}|change:${next.join(",")}`);
            }}
            open={regOpen()}
            onOpenChange={(next) => {
              regOpen.set(next);
              regLog.update((log) => `${log}|open:${next}`);
            }}
            commitQuery={(typed) => {
              regCommitted.set(typed);
              regLog.update((log) => `${log}|commit:${typed}`);
            }}
            disabled={regDisabled()}
            placeholder="Controlled open"
            accessibilityLabel="Controlled open"
            emptyLabel="No matching suggestion"
          />
        </FormField>
        <Text testID="reg-log">Reg log: {regLog()}</Text>
        <Text testID="reg-value">Reg value: {regValue().join(",") || "none"}</Text>
        <Text testID="reg-committed">Reg committed: {regCommitted()}</Text>
        <FormField label="Slot controls" hint="focused slot button and toggle keep Enter; slot can unmount">
          <Combobox
            testID="slotctl-combobox"
            inputTestID="slotctl-input"
            items={northSouthItems}
            value={slotCtlValue()}
            onChange={(next) => {
              slotCtlValue.set(next);
              slotCtlLog.update((log) => `${log}|change:${next.join(",")}`);
            }}
            commitQuery={(typed) => slotCtlLog.update((log) => `${log}|commit:${typed}`)}
            open={slotCtlForceOpen() ? true : undefined}
            disabled={regDisabled()}
            placeholder="Slot controls"
            accessibilityLabel="Slot controls"
            emptyLabel="No matching suggestion"
            prefix={
              slotCtlMounted() ? (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <ToggleGroup
                    testID="slot-ctl-toggle"
                    options={[
                      { value: "alpha", label: "Slot A" },
                      { value: "beta", label: "Slot B" },
                    ]}
                    value={slotCtlToggle()}
                    onChange={(next) => {
                      slotCtlToggle.set(next);
                      slotCtlLog.update((log) => `${log}|toggle:${next}`);
                    }}
                    accessibilityLabel="Slot toggle"
                  />
                  <Button
                    ref={(node) => {
                      slotButtonRef = node;
                    }}
                    testID="slot-ctl-button"
                    label="Slot key"
                    size="sm"
                    onPress={() => slotCtlLog.update((log) => `${log}|button`)}
                  />
                </View>
              ) : undefined
            }
          />
        </FormField>
        <Text testID="slot-ctl-log">Slot ctl log: {slotCtlLog()}</Text>
        <Text testID="slot-ctl-value">Slot ctl value: {slotCtlValue().join(",") || "none"}</Text>
        <FormField label="Enter alias" hint="onEnter aliases commitQuery">
          <Combobox
            testID="alias-combobox"
            inputTestID="alias-input"
            items={northSouthItems}
            value={[]}
            onChange={() => {}}
            onEnter={(typed) => aliasLog.update((log) => `${log}|alias:${typed}`)}
            placeholder="Enter alias"
            accessibilityLabel="Enter alias"
            emptyLabel="No matching suggestion"
          />
        </FormField>
        <Text testID="alias-log">Alias log: {aliasLog()}</Text>
        <FormField label="Slot focus" hint="interactive prefix and suffix beside the input">
          <Combobox
            testID="slot-combobox"
            inputTestID="slot-input"
            items={northSouthItems}
            value={[]}
            onChange={() => {}}
            commitQuery={(typed) => swapLog.update((log) => `${log}|slot:${typed}`)}
            placeholder="Slot focus"
            accessibilityLabel="Slot focus"
            emptyLabel="No matching suggestion"
            prefix={<Input testID="reg-prefix-input" accessibilityLabel="Slot prefix" placeholder="prefix" onSubmit={(text) => swapLog.update((log) => `${log}|prefix-submit:${text}`)} />}
            suffix={regSuffix() ? <Input testID="reg-suffix-input" accessibilityLabel="Slot suffix" placeholder="suffix" onSubmit={(text) => swapLog.update((log) => `${log}|suffix-submit:${text}`)} /> : <Text testID="reg-suffix-plain">plain</Text>}
          />
          <View role="button" accessibilityLabel="Show suffix input" onPress={() => regSuffix.set(true)} style={{ paddingHorizontal: 10, paddingVertical: 6, backgroundColor: token("field") }}>
            <Text>Show suffix input</Text>
          </View>
        </FormField>
        <FormField label="Prefix swap" hint="prefix element replaced while truthy">
          <Combobox
            testID="prefix-swap-combobox"
            inputTestID="prefix-swap-input"
            items={northSouthItems}
            value={[]}
            onChange={() => {}}
            placeholder="Prefix swap"
            accessibilityLabel="Prefix swap"
            prefix={regPrefix() === "env" ? prefixEnvKind : prefixSecretKind}
          />
          <View role="button" accessibilityLabel="Swap prefix kind" onPress={() => regPrefix.set(regPrefix() === "env" ? "secret" : "env")} style={{ paddingHorizontal: 10, paddingVertical: 6, backgroundColor: token("field") }}>
            <Text>Swap prefix kind</Text>
          </View>
        </FormField>
        <FormField label="Default query" hint="defaultQuery changes while closed reach the next opening">
          <Combobox
            testID="default-combobox"
            inputTestID="default-input"
            items={northSouthItems}
            value={[]}
            onChange={() => {}}
            defaultQuery={regDefault()}
            commitQuery={(typed) => regDefaultLog.update((log) => `${log}|default:${typed}`)}
            placeholder="Default query"
            accessibilityLabel="Default query"
            emptyLabel="No matching suggestion"
          />
          <View role="button" accessibilityLabel="Next default query" onPress={() => regDefault.set(regDefault() === "zzz" ? "yyy" : "zzz")} style={{ paddingHorizontal: 10, paddingVertical: 6, backgroundColor: token("field") }}>
            <Text>Next default query</Text>
          </View>
        </FormField>
        <Text testID="default-log">Default log: {regDefaultLog()}</Text>
        <FormField label="Disable open" hint="disabling an open uncontrolled combobox closes it for good">
          <Combobox
            testID="disable-combobox"
            inputTestID="disable-input"
            items={northSouthItems}
            value={[]}
            onChange={() => {}}
            disabled={regDisabled()}
            onOpenChange={(next) => regDisabledLog.update((log) => `${log}|disable-open:${next}`)}
            placeholder="Disable probe"
            accessibilityLabel="Disable probe"
            emptyLabel="No matching suggestion"
          />
        </FormField>
        <Text testID="disable-log">Disable log: {regDisabledLog()}</Text>
        <FormField label="Row swap" hint="renderItem swaps while the list is open">
          <Combobox
            testID="row-swap-combobox"
            inputTestID="row-swap-input"
            items={groupedItems}
            value={[]}
            onChange={() => {}}
            renderItem={
              rowCustom()
                ? (item) => (
                    <View testID={`swap-row-${item.value}`} style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 9, paddingVertical: 7 }}>
                      <Text style={{ fontSize: 13, color: token("foreground") }}>Swap {item.title}</Text>
                    </View>
                  )
                : undefined
            }
            renderGroup={
              groupCustom()
                ? (group) => (
                    <Text testID={`swap-group-${group.title}`} style={{ fontSize: 11, color: token("muted-foreground"), paddingHorizontal: 9 }}>
                      Group {group.title}
                    </Text>
                  )
                : undefined
            }
            placeholder="Row swap probe"
            accessibilityLabel="Row swap probe"
            emptyLabel="No matching suggestion"
          />
        </FormField>
        <Text testID="row-swap-flag">Row swap: {rowCustom() ? "custom" : "default"}</Text>
        <Text testID="enter-probe">Enter probe: {probeCount()}</Text>
        <View
          testID="enter-target"
          focusable
          ref={(node) => {
            enterTargetRef = node;
          }}
          style={{ alignSelf: "flex-start", width: 120, height: 26, alignItems: "center", justifyContent: "center", backgroundColor: token("field") }}
        >
          <Text style={{ fontSize: 11, color: token("foreground") }}>Enter target</Text>
        </View>
        <View role="button" accessibilityLabel="Focus enter target" onPress={() => enterTargetRef?.focus()} style={{ alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 6, backgroundColor: token("field") }}>
          <Text>Focus enter target</Text>
        </View>
      </Block>

      <Block title="Selection controls">
        <Switch label="Notifications" detail="Send a digest of activity" checked={notifications()} onChange={notifications.set} />
        <Checkbox label="Pin build" checked={pinned()} onChange={pinned.set} />
        <RadioGroup accessibilityLabel="Digest">
          <Radio label="Daily" checked={digest() === "daily"} onChange={() => digest.set("daily")} />
          <Radio label="Weekly" checked={digest() === "weekly"} onChange={() => digest.set("weekly")} />
        </RadioGroup>
        <ToggleGroup
          options={[
            { value: "list", label: "List", icon: "inbox" },
            { value: "grid", label: "Grid", icon: "folder-input" },
          ]}
          value={view()}
          onChange={view.set}
          accessibilityLabel="View"
        />
        <Text testID="view-value">View: {view()}</Text>
      </Block>

      <View role="button" accessibilityLabel="Toggle scheme" onPress={() => setColorScheme(colorScheme() === "dark" ? "light" : "dark")} style={{ alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 6, backgroundColor: token("field") }}>
        <Text>Toggle scheme</Text>
      </View>
      <Block title="Display">
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Badge label="Draft" dot />
          <Badge label="Healthy" tone="success" icon="circle-check" />
          <Badge label="Blocked" tone="destructive" icon="triangle-alert" />
          <Kbd label="K" />
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View role="button" accessibilityLabel="Cycle dynamic" onPress={() => dynamicStep.set((dynamicStep() + 1) % 3)} style={{ paddingHorizontal: 10, paddingVertical: 6, backgroundColor: token("field") }}>
            <Text>Cycle dynamic</Text>
          </View>
          <Badge testID="dynamic-badge" label="Badge tone" tone={dynamicTone()} />
          <Badge testID="info-badge" label="Info" tone="info" icon="info" />
          <Dot testID="dynamic-dot" tone={dynamicDotTone()} />
          <Button testID="dynamic-button" label="Dynamic button" variant={dynamicVariant()} size={dynamicSize()} />
          <IconButton testID="dynamic-icon-button" icon="circle-check" accessibilityLabel="Dynamic icon button" variant={dynamicVariant() === "destructive" ? "ghost" : dynamicVariant()} />
          <Text testID="dynamic-step">Step: {dynamicStep()}</Text>
        </View>
        <Alert
          tone="warning"
          title="Deployment failed"
          description="The build stopped at the signing step."
          action={<Button label="Retry" size="sm" variant="primary" onPress={() => retries.set(retries() + 1)} />}
        />
        <Text testID="retries">Retries: {retries()}</Text>
        <Empty
          icon="inbox"
          title="No projects"
          description="Create a project to get started."
          action={<Button label="New project" size="sm" variant="primary" />}
        />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Avatar name="Ada Lovelace" size="lg" ring testID="avatar-ring" />
          <Avatar name="Grace Hopper" size="lg" ring style={{ opacity: 0.5 }} testID="avatar-styled" />
          <AvatarGroup people={people} max={3} total={8} accessibilityLabel="Eight reviewers" testID="avatar-group" />
        </View>
        <Separator label="Advanced" />
        <GradientText testID="gradient-text" tone={gradientTone()} fontSize={26} lineHeight={32} fontWeight="600" label="Gradient heading" accessibilityLabel="Gradient heading" />
        <GradientText testID="gradient-shimmer" tone="shimmer" fontSize={13} lineHeight={18} numberOfLines={1} label="Thinking about it" />
        <View role="button" accessibilityLabel="Cycle gradient" onPress={() => gradientTone.set(gradientTone() === "brand" ? "signal" : gradientTone() === "signal" ? "shimmer" : "brand")} style={{ alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 6, backgroundColor: token("field") }}>
          <Text>Cycle gradient</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Skeleton width={180} height={12} />
          <Spinner accessibilityLabel="Loading preview" />
        </View>
      </Block>

      <Block title="Card">
        <Card testID="card">
          <CardHeader action={<Badge label="Live" tone="success" />}>
            <CardTitle testID="card-title">Production</CardTitle>
            <CardDescription testID="card-description">eu-west-1 · two instances</CardDescription>
          </CardHeader>
          <CardContent>
            <Text style={{ fontSize: 12.5, lineHeight: 18, color: token("muted-foreground") }}>Rolling deploy, 12% of traffic on the new build.</Text>
          </CardContent>
          <CardFooter>
            <Button label="Open" size="sm" />
          </CardFooter>
        </Card>
      </Block>

      <Block title="Table">
        <Table accessibilityLabel="Projects" scrollable={false}>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead flex={0.6}>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow onPress={() => selectedRow.set("Alpha")} selected={selectedRow() === "Alpha"} accessibilityLabel="Alpha row">
              <TableCell>Alpha</TableCell>
              <TableCell>Draft</TableCell>
            </TableRow>
            <TableRow onPress={() => selectedRow.set("Beta")} selected={selectedRow() === "Beta"} accessibilityLabel="Beta row">
              <TableCell>Beta</TableCell>
              <TableCell>Live</TableCell>
            </TableRow>
          </TableBody>
        </Table>
        <Text testID="row-value">Row: {selectedRow()}</Text>
      </Block>
    </View>
  );
}

mount(Gallery);
