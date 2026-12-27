// Form specimens: the kit's fields, selectors and normalized inputs.

import { type JSX, signal, Text, token, View } from "nsh";
import { t } from "nsh/i18n";
import { Combobox, Input, Select, Spinner, Textarea, ToggleGroup } from "../../sg/kit/base";
import { GlassField, GlassNumberInput, GlassOtpInput, GlassShortcutInput, glassFieldStyle } from "../../sg/controls";
import { PasswordInput, SearchField } from "../../sg/kit/consumer";
import { ErrorLine, LiveNote, type PreviewRenderer, type PreviewRendererProps } from "./shared";

function GlassFieldSpecimen(props: PreviewRendererProps): JSX.Element {
  const value = signal(props.variantId === "search" ? "" : "solid-glass");
  const disabled = props.state === "disabled";
  const error = props.state === "error";
  // The focus state holds the exported focused frame recipe (glassFieldStyle)
  // so the outer line is the same focus-line the real focusWithinStyle draws.
  const focus = props.state === "focus";
  return (
    <View style={{ gap: 10 }}>
      <GlassField
        value={value()}
        onChange={(next) => value.set(next)}
        placeholder={t("catalog.spec.glassField.placeholder")}
        icon={props.variantId === "search" ? "search" : "text-cursor-input"}
        disabled={disabled}
        error={error ? t("catalog.spec.glassField.error") : undefined}
        style={focus ? glassFieldStyle({ focused: true }) : undefined}
        accessibilityLabel={t("catalog.spec.glassField.placeholder")}
      />
      {error ? <ErrorLine text={t("catalog.spec.glassField.error")} /> : null}
      <LiveNote text={disabled ? t("catalog.spec.common.disabled") : focus ? t("catalog.spec.glassField.noteFocus", { value: value() || t("catalog.spec.common.empty") }) : t("catalog.spec.common.value", { value: value() || t("catalog.spec.common.empty") })} />
      <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("catalog.spec.glassField.note")}</Text>
    </View>
  );
}

function InputSpecimen(props: PreviewRendererProps): JSX.Element {
  const initial = props.state === "empty" ? "" : props.variantId === "password" ? "correct-horse-battery" : "solid-glass";
  const value = signal(initial);
  const disabled = props.state === "disabled";
  const error = props.state === "error";
  const focus = props.state === "focus";
  const icon = props.variantId === "search" ? "search" : props.variantId === "password" ? "lock" : "text-cursor-input";
  return (
    <View style={{ gap: 10 }}>
      <FormFieldRow label={t("catalog.spec.input.name")} hint={t("catalog.spec.input.hint")} error={error ? t("catalog.spec.input.hint") : undefined} disabled={disabled}>
        <Input
          testID="preview-input"
          value={value()}
          onChange={(next) => value.set(next)}
          placeholder={t("catalog.spec.input.name")}
          icon={icon}
          masked={props.variantId === "password"}
          disabled={disabled}
          autoFocus={focus}
          error={error ? t("catalog.spec.input.hint") : undefined}
          accessibilityLabel={t("catalog.spec.input.name")}
        />
      </FormFieldRow>
      <LiveNote text={disabled ? t("catalog.spec.common.disabled") : focus ? t("preview.spec.input.noteFocus") : t("catalog.spec.common.value", { value: value() || t("catalog.spec.common.empty") })} />
      <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("catalog.spec.input.note")}</Text>
    </View>
  );
}

/** A label, a field and its hint/error, without importing FormField's wrapper
 * (the same composition the kit exposes; used so the label/error line is local). */
function FormFieldRow(props: { label: string; hint?: string; error?: string; disabled?: boolean; children?: JSX.Element }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 12.5, fontWeight: "500", color: props.error ? token("destructive") : props.disabled ? token("muted-foreground") : token("foreground") }}>{props.label}</Text>
      {props.children}
      <If when={Boolean(props.error)}>
        <ErrorLine text={props.error ?? ""} />
      </If>
      <If when={!props.error && Boolean(props.hint)}>
        <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{props.hint ?? ""}</Text>
      </If>
    </View>
  );
}

function TextareaSpecimen(props: PreviewRendererProps): JSX.Element {
  const initial = props.state === "empty" ? "" : props.variantId === "filled" ? t("preview.spec.textarea.filled") : "";
  const value = signal(initial);
  const disabled = props.state === "disabled";
  const error = props.state === "error";
  const focus = props.state === "focus";
  return (
    <View style={{ gap: 10 }}>
      <Textarea
        testID="preview-textarea"
        value={value()}
        onChange={(next) => value.set(next)}
        placeholder={t("preview.spec.textarea.placeholder")}
        rows={3}
        disabled={disabled}
        autoFocus={focus}
        error={error ? t("preview.spec.textarea.error") : undefined}
        accessibilityLabel={t("preview.spec.textarea.placeholder")}
      />
      {error ? <ErrorLine text={t("preview.spec.textarea.error")} /> : null}
      <LiveNote text={disabled ? t("preview.spec.textarea.noteDisabled") : error ? t("preview.spec.textarea.noteError") : focus ? t("preview.spec.textarea.noteFocus") : t("preview.spec.textarea.noteCount", { count: String(value().length) })} />
    </View>
  );
}

type SelectOption = { readonly value: string; readonly titleKey: "preview.spec.select.stable" | "preview.spec.select.beta" | "preview.spec.select.nightly" | "preview.spec.select.pinned"; readonly detailKey: "preview.spec.select.stableDetail" | "preview.spec.select.betaDetail" | "preview.spec.select.nightlyDetail" | "preview.spec.select.pinnedDetail"; readonly icon: "circle-check" | "activity" | "moon" | "lock" };

const selectOptions: readonly SelectOption[] = [
  { value: "stable", titleKey: "preview.spec.select.stable", detailKey: "preview.spec.select.stableDetail", icon: "circle-check" },
  { value: "beta", titleKey: "preview.spec.select.beta", detailKey: "preview.spec.select.betaDetail", icon: "activity" },
  { value: "nightly", titleKey: "preview.spec.select.nightly", detailKey: "preview.spec.select.nightlyDetail", icon: "moon" },
  { value: "pinned", titleKey: "preview.spec.select.pinned", detailKey: "preview.spec.select.pinnedDetail", icon: "lock" },
];

function SelectSpecimen(props: PreviewRendererProps): JSX.Element {
  const value = signal<string | null>(props.state === "empty" ? null : "stable");
  const open = signal(props.variantId === "open");
  const disabled = props.state === "disabled";
  const error = props.state === "error";
  const current = () => selectOptions.find((item) => item.value === value());
  return (
    <View style={{ gap: 10, alignItems: "flex-start" }}>
      <Select
        items={selectOptions.map((item) => ({ value: item.value, title: t(item.titleKey), detail: t(item.detailKey), icon: item.icon }))}
        value={value()}
        onChange={(next) => value.set(next)}
        open={open()}
        onOpenChange={(next) => open.set(next)}
        placeholder={t("preview.spec.select.choose")}
        disabled={disabled}
        error={error ? t("preview.spec.select.error") : undefined}
        accessibilityLabel={t("preview.spec.select.label")}
        width={280}
      />
      {error ? <ErrorLine text={t("preview.spec.select.error")} /> : null}
      <LiveNote
        text={disabled ? t("preview.spec.select.noteDisabled") : error ? t("preview.spec.select.noteError") : value() ? t("preview.spec.select.noteValue", { value: current() ? t(current()!.titleKey) : value()! }) : t("preview.spec.select.noteEmpty")}
      />
    </View>
  );
}

type TagOption = { readonly value: string; readonly titleKey: "catalog.spec.combobox.design" | "catalog.spec.combobox.engineering" | "catalog.spec.combobox.operations" };

const tagOptions: readonly TagOption[] = [
  { value: "design", titleKey: "catalog.spec.combobox.design" },
  { value: "engineering", titleKey: "catalog.spec.combobox.engineering" },
  { value: "operations", titleKey: "catalog.spec.combobox.operations" },
];

function ComboboxSpecimen(props: PreviewRendererProps): JSX.Element {
  if (props.variantId === "credential") return <CredentialComboboxSpecimen state={props.state} />;
  const multiple = props.variantId !== "single";
  const loading = props.state === "loading";
  const open = signal(loading);
  const value = signal<string[]>(props.state === "empty" ? [] : multiple ? ["design", "engineering"] : ["design"]);
  const disabled = props.state === "disabled";
  return (
    <View style={{ gap: 10 }}>
      <Combobox
        // The loading state runs the real `loading` prop with its list open:
        // the list reports busy, the empty pane waits, and the app's own
        // loading spinner sits in the suffix slot.
        items={tagOptions.map((item) => ({ value: item.value, title: t(item.titleKey) }))}
        value={value()}
        onChange={(next) => value.set(next)}
        multiple={multiple}
        cleanable
        loading={loading}
        open={loading ? open() : undefined}
        onOpenChange={(next) => open.set(next)}
        placeholder={t("catalog.spec.combobox.placeholder")}
        disabled={disabled}
        accessibilityLabel={t("catalog.spec.combobox.label")}
        emptyLabel={t("catalog.spec.common.empty")}
        suffix={props.state === "loading" ? <Spinner size="sm" tint={token("muted-foreground")} accessibilityLabel={t("catalog.spec.combobox.loading")} /> : undefined}
        width={300}
      />
      <LiveNote text={disabled ? t("catalog.spec.common.disabled") : props.state === "loading" ? t("catalog.spec.combobox.loadingNote") : t("catalog.spec.combobox.note", { value: value().length === 0 ? t("catalog.spec.common.empty") : value().join(", ") })} />
    </View>
  );
}

/** One stored credential reference: a kind (`env`/`secret`) and its visible name key. */
type CredentialSuggestion = {
  readonly value: string;
  readonly titleKey: "catalog.spec.combobox.credentialEnvName" | "catalog.spec.combobox.credentialSecretName";
  readonly kind: "env" | "secret";
};

const credentialSuggestions: readonly CredentialSuggestion[] = [
  { value: "env:API_TOKEN", titleKey: "catalog.spec.combobox.credentialEnvName", kind: "env" },
  { value: "secret:signing-key", titleKey: "catalog.spec.combobox.credentialSecretName", kind: "secret" },
];

function CredentialKindControl(props: { value: "env" | "secret"; onChange: (kind: "env" | "secret") => void; disabled?: boolean }): JSX.Element {
  const options = (): { value: string; label: string }[] => [
    { value: "env", label: t("catalog.spec.combobox.credentialEnv") },
    { value: "secret", label: t("catalog.spec.combobox.credentialSecret") },
  ];
  return <ToggleGroup testID="preview-combobox-kind" options={options()} value={props.value} onChange={(next) => props.onChange(next === "secret" ? "secret" : "env")} disabled={props.disabled} accessibilityLabel={t("catalog.spec.combobox.credentialKindLabel")} />;
}

/**
 * The credential reader: a kind control in the field prefix, controlled query
 * with host-answered suggestions (`filterable={false}`) and free-text commit —
 * an unlisted name typed in the field commits as `env:NAME` or `secret:NAME` on
 * Enter and the list closes; a suggestion press commits its value through the
 * ordinary `onChange`. The kit's `commitQuery` is a hook only (it writes
 * neither `value` nor the controlled `query`): the host writes both here, so
 * the specimen demonstrates the consumer path — `value` holds the chosen or
 * committed reference and `query` is cleared.
 */
function CredentialComboboxSpecimen(props: { state: PreviewRendererProps["state"] }): JSX.Element {
  const disabled = props.state === "disabled";
  const kind = signal<"env" | "secret">("env");
  const query = signal("");
  const committed = signal(props.state === "empty" ? "" : "env:API_TOKEN");
  const loading = signal(props.state === "loading");
  const open = signal(props.state === "loading");
  const items = (): { value: string; title: string; detail: string; icon: "terminal" | "key"; group: string }[] => {
    const needle = query().trim().toLowerCase();
    return credentialSuggestions
      .filter((item) => item.kind === kind() && (needle.length === 0 || t(item.titleKey).toLowerCase().includes(needle)))
      .map((item) => ({
        value: item.value,
        title: t(item.titleKey),
        detail: t("catalog.spec.combobox.credentialKnownHint"),
        icon: item.kind === "env" ? ("terminal" as const) : ("key" as const),
        group: t("catalog.spec.combobox.credentialGroupKnown"),
      }));
  };
  const commit = (typed: string) => {
    const next = `${kind()}:${typed}`;
    committed.set(next);
    query.set("");
    loading.set(false);
  };
  return (
    <View style={{ gap: 10 }}>
      <Combobox
        testID="preview-credential-combobox"
        inputTestID="preview-credential-input"
        items={items()}
        value={committed() ? [committed()] : []}
        onChange={(next) => {
          const picked = next[0];
          if (picked) {
            committed.set(picked);
            query.set("");
            loading.set(false);
          } else {
            committed.set("");
          }
        }}
        query={query()}
        onQueryChange={(next) => {
          query.set(next);
          loading.set(next.trim().length > 0 && items().length === 0);
        }}
        filterable={false}
        loading={loading()}
        open={props.state === "loading" ? open() : undefined}
        onOpenChange={(next) => open.set(next)}
        commitQuery={(typed) => commit(typed.trim())}
        prefix={<CredentialKindControl value={kind()} onChange={(next) => { kind.set(next); query.set(""); loading.set(false); }} disabled={disabled} />}
        placeholder={t("catalog.spec.combobox.credentialPlaceholder")}
        disabled={disabled}
        accessibilityLabel={t("catalog.spec.combobox.credentialLabel")}
        emptyLabel={t("catalog.spec.common.empty")}
        suffix={props.state === "loading" ? <Spinner size="sm" tint={token("muted-foreground")} accessibilityLabel={t("catalog.spec.combobox.loading")} /> : undefined}
        width={320}
      />
      <LiveNote text={disabled ? t("catalog.spec.common.disabled") : props.state === "loading" ? t("catalog.spec.combobox.loadingNote") : t("catalog.spec.combobox.credentialNote", { value: committed() || t("catalog.spec.combobox.credentialEmpty") })} />
    </View>
  );
}

function NumberInputSpecimen(props: PreviewRendererProps): JSX.Element {
  const value = signal<number | null>(3);
  const disabled = props.state === "disabled";
  return (
    <View style={{ gap: 10, alignItems: "flex-start" }}>
      <GlassNumberInput
        value={value()}
        onChange={(next) => value.set(next)}
        label={t("catalog.spec.numberInput.label")}
        decrementLabel={t("catalog.spec.numberInput.label")}
        incrementLabel={t("catalog.spec.numberInput.label")}
        min={0}
        max={20}
        disabled={disabled}
      />
      <LiveNote text={disabled ? t("catalog.spec.common.disabled") : t("catalog.spec.numberInput.note", { value: String(value() ?? t("catalog.spec.common.empty")) })} />
    </View>
  );
}

function OtpInputSpecimen(props: PreviewRendererProps): JSX.Element {
  const value = signal(props.variantId === "filled" ? "123456" : "");
  const disabled = props.state === "disabled";
  const error = props.state === "error";
  return (
    <View style={{ gap: 12, alignItems: "center" }}>
      <GlassOtpInput
        testID="preview-otp"
        value={value()}
        onChange={(next) => value.set(next)}
        label={t("catalog.spec.otp.label")}
        disabled={disabled}
      />
      {error ? <ErrorLine text={t("catalog.spec.otp.error")} /> : null}
      <LiveNote text={disabled ? t("catalog.spec.common.disabled") : error ? t("catalog.spec.otp.noteError") : t("catalog.spec.otp.note", { value: value() || t("catalog.spec.common.empty") })} />
    </View>
  );
}

function ShortcutInputSpecimen(props: PreviewRendererProps): JSX.Element {
  const value = signal(props.variantId === "empty" ? "" : "ctrl+shift+t");
  const disabled = props.state === "disabled";
  return (
    <View style={{ gap: 10, alignItems: "flex-start" }}>
      <GlassShortcutInput
        testID="preview-shortcut"
        value={value()}
        onChange={(next) => value.set(next)}
        placeholder={t("catalog.spec.shortcut.placeholder")}
        disabled={disabled}
        accessibilityLabel={t("catalog.spec.shortcut.label")}
      />
      <LiveNote text={disabled ? t("catalog.spec.common.disabled") : value() ? t("catalog.spec.shortcut.note", { value: value() }) : t("catalog.spec.shortcut.noteEmpty")} />
      <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("catalog.spec.shortcut.hint")}</Text>
    </View>
  );
}

function PasswordInputSpecimen(props: PreviewRendererProps): JSX.Element {
  const value = signal(props.variantId === "revealed" ? "correct-horse-battery" : "");
  const disabled = props.state === "disabled";
  const error = props.state === "error";
  return (
    <View style={{ gap: 10, width: "100%", maxWidth: 360 }}>
      <FormFieldRow
        label={t("catalog.spec.password.label")}
        hint={!error ? t("catalog.spec.password.note", { count: String(value().length) }) : undefined}
        error={error ? t("catalog.spec.password.error") : undefined}
        disabled={disabled}
      >
        <PasswordInput
          testID="preview-password"
          value={value()}
          onChange={(next) => value.set(next)}
          placeholder={t("catalog.spec.password.placeholder")}
          disabled={disabled}
          error={error ? t("catalog.spec.password.error") : undefined}
          labels={{ reveal: t("catalog.spec.password.reveal"), hide: t("catalog.spec.password.hide") }}
          accessibilityLabel={t("catalog.spec.password.label")}
        />
      </FormFieldRow>
      <LiveNote text={disabled ? t("catalog.spec.common.disabled") : props.variantId === "revealed" ? t("catalog.spec.password.noteRevealed") : t("catalog.spec.password.noteMasked")} />
    </View>
  );
}


function SearchFieldSpecimen(props: PreviewRendererProps): JSX.Element {
  const filled = props.state !== "empty";
  const value = signal(filled ? t("catalog.spec.searchField.defaultValue") : "");
  const submitted = signal(t("catalog.spec.searchField.none"));
  const compact = props.variantId === "compact";
  const disabled = props.state === "disabled";
  const loading = props.state === "loading";
  const focus = props.state === "focus";
  return (
    <View style={{ gap: 10, width: "100%", maxWidth: 360 }}>
      <SearchField
        testID="preview-search-field"
        value={value()}
        onChange={(next) => value.set(next)}
        onSubmit={(text) => submitted.set(text)}
        placeholder={t("catalog.spec.searchField.placeholder")}
        size={compact ? "sm" : "md"}
        disabled={disabled}
        loading={loading}
        autoFocus={focus}
        labels={{ clear: t("catalog.spec.searchField.clear"), loading: t("catalog.spec.searchField.loading") }}
        accessibilityLabel={t("catalog.spec.searchField.label")}
      />
      <LiveNote text={disabled ? t("catalog.spec.common.disabled") : t("catalog.spec.searchField.note", { value: value() || t("catalog.spec.common.empty"), submitted: submitted() })} />
      <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("catalog.spec.searchField.hint")}</Text>
    </View>
  );
}

export const formRenderers: Readonly<Record<string, PreviewRenderer>> = {
  GlassField: GlassFieldSpecimen,
  Input: InputSpecimen,
  Textarea: TextareaSpecimen,
  Select: SelectSpecimen,
  Combobox: ComboboxSpecimen,
  NumberInput: NumberInputSpecimen,
  OtpInput: OtpInputSpecimen,
  ShortcutInput: ShortcutInputSpecimen,
  PasswordInput: PasswordInputSpecimen,
  SearchField: SearchFieldSpecimen,
};
