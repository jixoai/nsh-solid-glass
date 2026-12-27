// Consumer-facing Solid Glass components: the row, list, status, password
// field and page header an app composes on the public layer.
//
// Every component here follows the same rules as the rest of the kit:
// - colours come from `token()` / `toneInk()`, surfaces from `../materials`;
// - every radius is a superellipse through `corners()`, nested radii through
//   `concentric()`;
// - every state change carries `motion()`; hover, press, focus and the one
//   selected pane come from the shared materials;
// - copy is prop-driven with English defaults: no i18n module is imported.
//
// Component contracts (additive on top of sg-v2.1.1, issue #135):
// - `Item` is a pressable row (`role="button"`, selected/disabled state) with
//   leading/icon, title + description, and a trailing slot.
// - `ItemGroup` stacks items (optional muted heading); `ItemSeparator` draws a
//   hairline `border`.
// - `Listbox` is a headless-testable inline list (`role="listbox"` /
//   `role="option"`): arrow keys move focus (clamped at the ends, disabled
//   options skipped), Home/End jump, Enter/Space select, single or multiple.
// - `Status` is a decorative tone dot plus label and optional detail, exposed
//   as `role="status"`.
// - `PasswordInput` is the kit `Input` with `masked` toggled by an eye /
//   eye-off `IconButton` in its trailing slot.
// - `PageHeader` is a pure layout wrapper (eyebrow, title, description,
//   leading, actions) that stacks its actions under the title below 520 pt.
// - `SearchField` is the kit `Input` with a leading search mark, a clear
//   `IconButton` (while the query is non-empty) and a `Spinner` while loading.

import {
  cleanup,
  context as createContext,
  effect,
  keymap,
  signal,
  Text,
  token,
  View,
  type JSX,
  type TextStyle,
  type ViewRef,
  type ViewStyle,
} from "nsh";
import { Icon, type IconName } from "../Icon";
import { containerQuery } from "../container";
import { corners, hovered, pressed, R, selected, toneInk } from "../materials";
import { concentric, MOTION, motion } from "../motion";
import { Dot } from "../ui";
import { IconButton, Input, Spinner } from "./base";

// ---------------------------------------------------------------------------
// Item family
// ---------------------------------------------------------------------------

export interface ItemProps {
  /** The row's primary text. */
  title: string;
  /** A quieter second line under the title (one line, clamped). */
  description?: string;
  /** A node before the title instead of the icon tile (an avatar, a mark). */
  leading?: JSX.Element;
  /** A node at the row's trailing end (a check, a shortcut, a badge). */
  trailing?: JSX.Element;
  /** An optional leading icon tile (Lucide); ignored when `leading` is set. */
  icon?: IconName;
  /** The row is the current choice and wears the shared selected pane. */
  selected?: boolean;
  /** The row refuses presses and dims once to 55%. */
  disabled?: boolean;
  onPress?: () => void;
  /** What screen readers call the row; the title by default. */
  accessibilityLabel?: string;
  testID?: string;
  style?: ViewStyle;
}

const focusRing = (): ViewStyle => ({ outlineWidth: 2, outlineColor: token("focus-line"), outlineOffset: 1 });

/** A pressable row: leading mark, title and description, trailing slot. */
export function Item(props: ItemProps) {
  const isSelected = () => Boolean(props.selected);
  const isDisabled = () => Boolean(props.disabled);
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? props.title}
      accessibilityState={{ selected: isSelected(), disabled: isDisabled() }}
      disabled={props.disabled}
      onPress={() => {
        if (isDisabled()) return;
        props.onPress?.();
      }}
      hoverStyle={isDisabled() ? undefined : isSelected() ? selected() : hovered()}
      activeStyle={isDisabled() ? undefined : pressed}
      focusVisibleStyle={focusRing()}
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          paddingHorizontal: 10,
          paddingVertical: 8,
          minHeight: 44,
          ...corners(R.control),
          ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
        },
        ...(isSelected() ? [selected()] : []),
        { opacity: isDisabled() ? 0.55 : 1 },
        props.style ?? {},
      ]}
    >
      <If when={Boolean(props.leading) || Boolean(props.icon)}>
        <If
          when={Boolean(props.leading)}
          else={
            <View
              style={{
                width: 28,
                height: 28,
                alignItems: "center",
                justifyContent: "center",
                ...corners(concentric(R.control, 3)),
                backgroundColor: token("hover"),
                ...motion(MOTION.base, MOTION.ease, "backgroundColor"),
              }}
            >
              <Icon name={props.icon ?? "layers"} size={15} tint={token("foreground")} />
            </View>
          }
        >
          {props.leading}
        </If>
      </If>
      <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
        <Text style={{ fontSize: 13, fontWeight: "500", numberOfLines: 1, color: token("foreground") }}>{props.title}</Text>
        <If when={Boolean(props.description)}>
          <Text style={{ fontSize: 11.5, lineHeight: 16, numberOfLines: 1, color: token("muted-foreground") }}>{props.description ?? ""}</Text>
        </If>
      </View>
      {props.trailing}
    </View>
  );
}

export interface ItemGroupProps {
  /** A muted small-caps heading above the rows. */
  title?: string;
  children?: JSX.Element;
  style?: ViewStyle;
  testID?: string;
}

/** A stacked column of items with an optional muted heading. */
export function ItemGroup(props: ItemGroupProps) {
  return (
    <View testID={props.testID} role="group" accessibilityLabel={props.title} style={[{ flexDirection: "column", gap: 2 }, props.style ?? {}]}>
      <If when={Boolean(props.title)}>
        <Text
          role="header"
          accessibilityLevel={3}
          style={{
            fontSize: 10.5,
            fontWeight: "600",
            letterSpacing: 0.5,
            color: token("muted-foreground"),
            paddingHorizontal: 9,
            paddingTop: 8,
            paddingBottom: 3,
          }}
        >
          {props.title ?? ""}
        </Text>
      </If>
      {props.children}
    </View>
  );
}

export interface ItemSeparatorProps {
  style?: ViewStyle;
  testID?: string;
}

/** A hairline between items, following the theme's border token. */
export function ItemSeparator(props: ItemSeparatorProps) {
  return (
    <View
      testID={props.testID}
      style={{ height: 1, marginHorizontal: 4, backgroundColor: token("border"), ...motion(MOTION.slow, MOTION.ease, "backgroundColor"), ...(props.style ?? {}) }}
    />
  );
}

// ---------------------------------------------------------------------------
// Listbox
// ---------------------------------------------------------------------------

export interface ListboxItem {
  /** The app's identifier for the option (never the label, which changes with the language). */
  id: string;
  label: string;
  description?: string;
  icon?: IconName;
  disabled?: boolean;
  /** Adjacent options with the same group show under one muted heading. */
  group?: string | null;
}

export interface ListboxProps {
  items: readonly ListboxItem[];
  /** The selected value: one id in single mode, an id array in multiple mode, or null/[] for none. */
  value: string | string[] | null;
  onChange: (value: string | string[] | null) => void;
  /** Several options at once: Enter/Space toggles the focused option and `value` is an array. */
  multiple?: boolean;
  accessibilityLabel: string;
  disabled?: boolean;
  testID?: string;
  style?: ViewStyle;
  /** What shows when there are no items; a muted "No options" line by default. */
  empty?: JSX.Element;
}

type ListboxSection = { key: string; heading?: string; items: ListboxItem[] };

/** A keyboard-navigable inline listbox (`role="listbox"` with `role="option"` rows).
 *
 * Keyboard: while an option has focus, ArrowDown/ArrowUp move to the next or
 * previous enabled option (clamped at the first/last enabled option — the list
 * does not wrap), Home/End jump to the first/last enabled option, and
 * Enter/Space select the focused option (single: `onChange(id)`; multiple:
 * `onChange(nextArray)` toggling the id). Disabled options are skipped by the
 * keyboard and refuse presses. The focused option wears the shared selected
 * pane; a chosen option keeps it and shows a check mark. */
export function Listbox(props: ListboxProps) {
  const refs = new Map<string, ViewRef>();
  // The option that currently has the keyboard focus, when it is inside this
  // listbox. It drives the arrow/Home/End/Enter/Space bindings below.
  const active = signal<string | null>(null);

  const selectedIds = (): string[] => {
    const current = props.value;
    if (Array.isArray(current)) return current;
    return current === null || current === undefined ? [] : [current];
  };
  const isSelected = (id: string) => selectedIds().includes(id);
  const enabledItems = () => props.items.filter((item) => !item.disabled);
  const enabledIds = () => enabledItems().map((item) => item.id);

  const choose = (item: ListboxItem) => {
    if (props.disabled || item.disabled) return;
    if (props.multiple) {
      const current = selectedIds();
      const next = current.includes(item.id) ? current.filter((id) => id !== item.id) : [...current, item.id];
      props.onChange(next);
    } else {
      props.onChange(item.id);
    }
  };

  const focusId = (id: string | undefined) => {
    if (id) refs.get(id)?.focus();
  };

  const move = (fromId: string, step: 1 | -1) => {
    const ids = enabledIds();
    const index = ids.indexOf(fromId);
    if (index < 0) {
      focusId(ids[0]);
      return;
    }
    // Clamped at the ends: the list does not wrap around.
    focusId(ids[Math.max(0, Math.min(ids.length - 1, index + step))]);
  };

  // While an option of this listbox has focus, its arrow / Home / End keys move
  // the focus and Enter/Space choose the focused option. `forFocus` takes
  // Enter/Space ahead of the focused option's own press, so a press is handled
  // once through `choose`. A disabled listbox or one without focus binds
  // nothing. `active` is an option id and a signal, so a re-render keeps the
  // binding through the effect that owns it.
  effect(() => {
    const current = active();
    if (!current || props.disabled) return;
    const off: Array<() => void> = [];
    try {
      off.push(keymap.bind("down", () => move(current, 1), { when: "always", forFocus: true }));
      off.push(keymap.bind("up", () => move(current, -1), { when: "always", forFocus: true }));
      off.push(keymap.bind("home", () => focusId(enabledIds()[0]), { when: "always", forFocus: true }));
      off.push(keymap.bind("end", () => focusId(enabledIds().slice(-1)[0]), { when: "always", forFocus: true }));
      const chooseFocused = () => {
        const item = props.items.find((candidate) => candidate.id === current);
        if (item) choose(item);
      };
      off.push(keymap.bind("enter", chooseFocused, { when: "always", forFocus: true }));
      off.push(keymap.bind("space", chooseFocused, { when: "always", forFocus: true }));
    } catch {
      // Invalid bindings leave the listbox press-only; nothing else breaks.
    }
    return () => {
      for (const stop of off) stop();
    };
  });

  const sections = (): ListboxSection[] => {
    const out: ListboxSection[] = [];
    let current: ListboxSection | undefined;
    for (const item of props.items) {
      const group = item.group ?? undefined;
      if (!current || group !== current.heading) {
        current = { key: `${out.length}:${group ?? ""}`, heading: group, items: [] };
        out.push(current);
      }
      current.items.push(item);
    }
    return out;
  };

  const rowStyle = (item: ListboxItem): ViewStyle => ({
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    minHeight: 34,
    paddingHorizontal: 9,
    paddingVertical: 7,
    ...corners(R.control),
    opacity: item.disabled ? 0.55 : 1,
    ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
  });

  return (
    <View
      testID={props.testID}
      role="listbox"
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={{ disabled: Boolean(props.disabled) }}
      disabled={props.disabled}
      onFocusOut={() => active.set(null)}
      style={[{ flexDirection: "column", gap: 2 }, props.disabled ? { opacity: 0.55 } : {}, props.style ?? {}]}
    >
      <If
        when={props.items.length === 0}
        else={
          <Each of={sections()} key={(section) => section.key}>
            {(section) => (
              <View style={{ flexDirection: "column", gap: 2 }}>
                <If when={Boolean(section().heading)}>
                  <Text
                    role="header"
                    accessibilityLevel={3}
                    style={{
                      fontSize: 10.5,
                      fontWeight: "600",
                      letterSpacing: 0.5,
                      color: token("muted-foreground"),
                      paddingHorizontal: 9,
                      paddingTop: 8,
                      paddingBottom: 3,
                    }}
                  >
                    {section().heading ?? ""}
                  </Text>
                </If>
                <Each of={section().items} key={(item) => item.id}>
                  {(item) => {
                    const entry = item();
                    return (
                      <View
                        ref={(node) => {
                          if (node) refs.set(entry.id, node);
                          else refs.delete(entry.id);
                        }}
                        role="option"
                        focusable={!entry.disabled}
                        accessibilityLabel={entry.label}
                        accessibilityState={{ selected: isSelected(entry.id), disabled: Boolean(entry.disabled) }}
                        disabled={entry.disabled}
                        onPress={() => {
                          choose(entry);
                          refs.get(entry.id)?.focus();
                        }}
                        onFocus={() => active.set(entry.id)}
                        hoverStyle={entry.disabled ? undefined : isSelected(entry.id) ? selected() : hovered()}
                        activeStyle={entry.disabled ? undefined : pressed}
                        focusStyle={selected()}
                        focusVisibleStyle={focusRing()}
                        style={[
                          rowStyle(entry),
                          ...(isSelected(entry.id) || active() === entry.id ? [selected()] : []),
                        ]}
                      >
                        <If when={Boolean(entry.icon)}>
                          <Icon name={entry.icon ?? "layers"} size={15} tint={token("muted-foreground")} />
                        </If>
                        <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                          <Text style={{ fontSize: 13, numberOfLines: 1, color: token("foreground") }}>{entry.label}</Text>
                          <If when={Boolean(entry.description)}>
                            <Text style={{ fontSize: 11.5, numberOfLines: 1, color: token("muted-foreground") }}>{entry.description ?? ""}</Text>
                          </If>
                        </View>
                        <If when={isSelected(entry.id)}>
                          <Icon name="check" size={14} tint={token("foreground")} />
                        </If>
                      </View>
                    );
                  }}
                </Each>
              </View>
            )}
          </Each>
        }
      >
        {props.empty ?? <Text style={{ paddingHorizontal: 9, paddingVertical: 10, fontSize: 12.5, color: token("muted-foreground") }}>No options</Text>}
      </If>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Status
// ---------------------------------------------------------------------------

export type StatusTone = "ok" | "warn" | "bad" | "muted" | "busy";

export interface StatusProps {
  label: string;
  /** The dot's semantic tone; muted by default. */
  tone?: StatusTone;
  /** A quieter detail beside the label. */
  detail?: string;
  size?: "sm" | "md";
  /** What screen readers call the status; the label by default. */
  accessibilityLabel?: string;
  testID?: string;
  style?: ViewStyle;
}

/** A status line: a tone dot (the shared `Dot`), a label and an optional detail.
 * `busy` reports `accessibilityState={{ busy: true }}` and a polite live region;
 * the dot is decorative and hidden from screen readers. */
export function Status(props: StatusProps) {
  const tone = () => props.tone ?? "muted";
  const busy = () => tone() === "busy";
  const fontSize = () => (props.size === "sm" ? 12.5 : 13);
  return (
    <View
      testID={props.testID}
      role="status"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      accessibilityState={busy() ? { busy: true } : undefined}
      accessibilityLiveRegion={busy() ? "polite" : undefined}
      style={[{ flexDirection: "row", alignItems: "center", gap: 6 }, props.style ?? {}]}
    >
      <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Dot tone={tone()} testID={props.testID ? `${props.testID}-dot` : undefined} />
      </View>
      <Text style={{ fontSize: fontSize(), fontWeight: "500", color: token("foreground") }}>{props.label}</Text>
      <If when={Boolean(props.detail)}>
        <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{props.detail ?? ""}</Text>
      </If>
    </View>
  );
}

// ---------------------------------------------------------------------------
// PasswordInput
// ---------------------------------------------------------------------------

export interface PasswordInputLabels {
  /** The reveal control's label while the value is masked; "Show password" by default. */
  reveal?: string;
  /** The reveal control's label while the value is visible; "Hide password" by default. */
  hide?: string;
}

export interface PasswordInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  /** A failure message; also paints the destructive edge. */
  error?: string;
  /** The field is invalid, whether or not there is a message; merged with `error`. */
  invalid?: boolean;
  size?: "sm" | "md";
  labels?: PasswordInputLabels;
  accessibilityLabel?: string;
  testID?: string;
  style?: ViewStyle;
}

/** A password field: the kit `Input` masked, with an eye / eye-off toggle in
 * its trailing slot. The revealed state is the field's own (uncontrolled); the
 * toggle's label switches from "Show password" to "Hide password" and reports
 * `selected` while revealed. */
export function PasswordInput(props: PasswordInputProps) {
  const revealed = signal(false);
  const revealLabel = () => props.labels?.reveal ?? "Show password";
  const hideLabel = () => props.labels?.hide ?? "Hide password";
  return (
    <View style={[{ flexDirection: "column", gap: 6 }, props.style ?? {}]}>
      <Input
        testID={props.testID}
        value={props.value}
        onChange={props.onChange}
        placeholder={props.placeholder}
        disabled={props.disabled}
        error={props.error}
        invalid={props.invalid}
        size={props.size}
        masked={!revealed()}
        accessibilityLabel={props.accessibilityLabel}
        trailing={
          <IconButton
            testID={props.testID ? `${props.testID}-reveal` : undefined}
            icon={revealed() ? "eye-off" : "eye"}
            accessibilityLabel={revealed() ? hideLabel() : revealLabel()}
            selected={revealed()}
            variant="ghost"
            size="sm"
            disabled={props.disabled}
            onPress={() => revealed.set(!revealed())}
          />
        }
      />
      <If when={Boolean(props.error)}>
        <View accessibilityLiveRegion="polite" style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
          <Icon name="triangle-alert" size={12} tint={toneInk("destructive")} />
          <Text style={{ flex: 1, fontSize: 11.5, lineHeight: 16, color: toneInk("destructive") }}>{props.error ?? ""}</Text>
        </View>
      </If>
    </View>
  );
}

// ---------------------------------------------------------------------------
// PageHeader
// ---------------------------------------------------------------------------

export interface PageHeaderProps {
  title: string;
  description?: string;
  /** A quiet kicker above the title: a string renders as the muted heading. */
  eyebrow?: JSX.Element | string;
  /** A leading node beside the title block (a back button, an icon). */
  leading?: JSX.Element;
  /** Actions at the end of the title row; they stack under the title below 520 pt. */
  actions?: JSX.Element;
  style?: ViewStyle;
  testID?: string;
  titleTestID?: string;
}

const eyebrowText = (): TextStyle => ({
  fontSize: 11.5,
  fontWeight: "600",
  letterSpacing: 0.5,
  color: token("muted-foreground"),
});

/** A page header: eyebrow, title, description, optional leading node and
 * actions. Pure layout — it measures its own width and stacks the actions
 * below the title block under 520 pt. */
export function PageHeader(props: PageHeaderProps) {
  const q = containerQuery();
  const stacked = () => q.narrow(520);
  return (
    <View testID={props.testID} style={[{ gap: 4, width: "100%" }, props.style ?? {}]} onLayout={q.onLayout}>
      <View style={{ flexDirection: stacked() ? "column" : "row", alignItems: stacked() ? "stretch" : "center", gap: 10 }}>
        <View style={{ flex: stacked() ? undefined : 1, flexDirection: "row", alignItems: "center", gap: 10, minWidth: 0 }}>
          {props.leading}
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <If when={Boolean(props.eyebrow)}>
              <If
                when={typeof props.eyebrow === "string"}
                else={<View style={{ flexDirection: "row", alignItems: "center" }}>{props.eyebrow}</View>}
              >
                <Text style={eyebrowText()}>{typeof props.eyebrow === "string" ? props.eyebrow : ""}</Text>
              </If>
            </If>
            <Text
              testID={props.titleTestID}
              role="header"
              accessibilityLevel={1}
              style={{ fontSize: 22, lineHeight: 28, fontWeight: "700", letterSpacing: -0.3, color: token("foreground") }}
            >
              {props.title}
            </Text>
            <If when={Boolean(props.description)}>
              <Text style={{ fontSize: 13, lineHeight: 19, color: token("muted-foreground") }}>{props.description ?? ""}</Text>
            </If>
          </View>
        </View>
        <If when={Boolean(props.actions)}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }}>{props.actions}</View>
        </If>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// SearchField
// ---------------------------------------------------------------------------

export interface SearchFieldLabels {
  /** The clear control's accessible label; "Clear search" by default. */
  clear?: string;
  /** The busy spinner's accessible label; "Searching" by default. */
  loading?: string;
}

export interface SearchFieldProps {
  /** The query (controlled). Omit it and use `defaultValue` for an uncontrolled field. */
  value?: string;
  /** The query at first while `value` is not set. */
  defaultValue?: string;
  placeholder?: string;
  /** Every edit, including the clear control and Escape. */
  onChange?: (value: string) => void;
  /** Return pressed: the current query. The field keeps its focus. */
  onSubmit?: (value: string) => void;
  /** Show the clear control and let Escape clear the query while non-empty (default true). */
  clearable?: boolean;
  disabled?: boolean;
  /** A search is under way: a trailing spinner and `accessibilityState.busy`. */
  loading?: boolean;
  /** The editable field's role: a searchbox by default, a plain textbox on request. */
  role?: "search" | "textbox";
  size?: "sm" | "md";
  /** Focus the field when it appears. */
  autoFocus?: boolean;
  labels?: SearchFieldLabels;
  accessibilityLabel?: string;
  onFocus?: () => void;
  onBlur?: () => void;
  testID?: string;
  style?: ViewStyle;
}

/** A glass search field: the kit `Input` with a leading search mark, a trailing
 * clear `IconButton` while the query is non-empty (Escape does the same while
 * the input is focused and `clearable`) and a trailing `Spinner` while
 * `loading`. The input exposes `role="search"` (a searchbox) by default,
 * names itself from `accessibilityLabel` (then the placeholder, then "Search";
 * an empty or whitespace-only label or placeholder counts as absent)
 * and reports `accessibilityState.busy` while loading. Clear and submit report
 * through `onChange("")` and `onSubmit(query)`. Copy is prop-driven with
 * English defaults; the field carries no state or copy of its own beyond the
 * uncontrolled query. */
export function SearchField(props: SearchFieldProps) {
  const internal = signal(props.defaultValue ?? "");
  const focused = signal(false);
  let inputRef: ViewRef | null = null;
  const query = () => props.value ?? internal();
  const isDisabled = () => Boolean(props.disabled);
  const isLoading = () => Boolean(props.loading);
  const clearable = () => props.clearable !== false;
  const showClear = () => clearable() && !isDisabled() && query().length > 0;
  // Empty and whitespace-only labels/placeholders count as absent, so the
  // input never ends up with an empty accessible name.
  const fieldLabel = () => props.accessibilityLabel?.trim() || props.placeholder?.trim() || "Search";
  const hasTrailing = () => showClear() || isLoading();
  const clear = () => {
    if (isDisabled()) return;
    if (props.value === undefined) internal.set("");
    props.onChange?.("");
    inputRef?.focus();
  };
  // Escape is the native cancel gesture: the platform blurs a focused input
  // after the binding runs, so clearing from Escape (not the clear button)
  // re-focuses the field on the next turn to keep the caret where it was. The
  // timer is owned by the component and cancelled on unmount.
  let refocusTimer: ReturnType<typeof setTimeout> | null = null;
  cleanup(() => {
    if (refocusTimer !== null) {
      clearTimeout(refocusTimer);
      refocusTimer = null;
    }
  });
  const clearFromEscape = () => {
    clear();
    if (refocusTimer !== null) clearTimeout(refocusTimer);
    refocusTimer = setTimeout(() => {
      refocusTimer = null;
      if (!isDisabled()) inputRef?.focus();
    }, 0);
  };
  // Escape clears while the field has focus and a non-empty query; with an
  // empty query (or clearable={false}, or disabled) nothing is bound, so
  // Escape still reaches a surrounding dialog. The binding belongs to this
  // effect and is removed when focus leaves or the query empties.
  effect(() => {
    if (!focused() || !showClear()) return;
    const off = keymap.bind(
      "escape",
      () => clearFromEscape(),
      { when: "always", overFocused: true, forFocus: true },
    );
    return () => {
      off();
    };
  });
  return (
    <Input
      ref={(node) => {
        inputRef = node;
      }}
      testID={props.testID}
      value={query()}
      onChange={(next) => {
        if (props.value === undefined) internal.set(next);
        props.onChange?.(next);
      }}
      onSubmit={(text) => props.onSubmit?.(text)}
      placeholder={props.placeholder}
      icon="search"
      size={props.size}
      disabled={props.disabled}
      autoFocus={props.autoFocus}
      submitBehavior="submit"
      returnKeyType="search"
      role={props.role ?? "search"}
      accessibilityLabel={fieldLabel()}
      accessibilityState={isLoading() ? { busy: true } : undefined}
      onFocus={() => {
        focused.set(true);
        props.onFocus?.();
      }}
      onBlur={() => {
        focused.set(false);
        props.onBlur?.();
      }}
      trailing={
        <If when={hasTrailing()}>
          <View testID={props.testID ? `${props.testID}-trailing` : undefined} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <If when={isLoading()}>
              <Spinner
                testID={props.testID ? `${props.testID}-spinner` : undefined}
                size="sm"
                accessibilityLabel={props.labels?.loading ?? "Searching"}
              />
            </If>
            <If when={showClear()}>
              <IconButton
                testID={props.testID ? `${props.testID}-clear` : undefined}
                icon="x"
                accessibilityLabel={props.labels?.clear ?? "Clear search"}
                variant="ghost"
                size="sm"
                onPress={clear}
              />
            </If>
          </View>
        </If>
      }
      style={props.style}
    />
  );
}
