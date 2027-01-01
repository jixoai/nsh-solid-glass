// Primitive and shell specimens: the twelve UI primitives, Lucide icons, the
// progressive ramp, the brand mark, the language switch, both public layouts
// and the page stack.

import { type JSX, Scroll, signal, Text, token, View } from "nsh";
import { isAvailable as windowsAvailable, Window } from "nsh/desktop";
import { t } from "nsh/i18n";
import { Icon, type IconName } from "../../sg/Icon";
import { buildRows, EdgeFade, ProgressiveBlur } from "../../sg/progressive-blur";
import { GlassMark } from "../../sg/brand";
import { LanguageSwitcher } from "../../sg/language";
import { AppShell, type ShellItem } from "../../sg/layout";
import { NativeShell } from "../../sg/native-shell";
import { SmallWindow, smallWindowWindow, type SmallWindowVariant } from "../../sg/small-window";
import { UnifiedShell } from "../../sg/unified-shell";
import { Button } from "../../sg/kit/base";
import { GlassField, GlassSwitch } from "../../sg/controls";
import { LiveTranscript, Waveform } from "../../sg/kit/hud";
import { Alert } from "../../sg/kit/base";
import { PageStack } from "../../sg/page-transition";
import { Btn, Chip, Demo, Divider, Dot, Field, Pane, Panel, PopoverPane, Row, Section, Swatch } from "../../sg/ui";
import { corners, R } from "../../sg/materials";
import { groundedFill, pageGround } from "../../sg/ground";
import { LiveNote, type PreviewRenderer, type PreviewRendererProps } from "./shared";

function PrimitivesSpecimen(): JSX.Element {
  const value = signal("solid-glass");
  return (
    <View style={{ gap: 12, width: "100%" }}>
      <Section title={t("catalog.spec.primitives.section")} detail={t("catalog.spec.primitives.sectionDetail")}>
        <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}>
          <Pane style={{ padding: 12, minWidth: 120 }}>
            <Text style={{ fontSize: 12.5, color: token("card-foreground") }}>{t("catalog.spec.primitives.pane")}</Text>
          </Pane>
          <Panel style={{ padding: 12, minWidth: 120 }}>
            <Text style={{ fontSize: 12.5, color: token("foreground") }}>{t("catalog.spec.primitives.panel")}</Text>
          </Panel>
          <PopoverPane style={{ padding: 12, minWidth: 140 }}>
            <Text style={{ fontSize: 12.5, color: token("popover-foreground") }}>{t("catalog.spec.primitives.popoverPane")}</Text>
          </PopoverPane>
        </View>
      </Section>
      <Demo title={t("catalog.spec.primitives.demo")} detail={t("catalog.spec.primitives.demoDetail")}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <Btn label={t("catalog.spec.primitives.pane")} kind="primary" size="sm" />
          <Btn label={t("catalog.spec.primitives.panel")} kind="secondary" size="sm" />
          <Btn label={t("catalog.spec.primitives.popoverPane")} kind="ghost" size="sm" />
          <Chip label={t("catalog.spec.primitives.chip")} tone="default" />
          <Chip label={t("catalog.spec.primitives.chip")} tone="outline" />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Dot tone="ok" />
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("catalog.spec.primitives.dot")}</Text>
          </View>
        </View>
        <Field value={value()} onChange={(next) => value.set(next)} placeholder={t("catalog.spec.primitives.field")} icon="search" />
        <Divider />
        <Row label={t("catalog.spec.primitives.row")} detail={t("catalog.spec.primitives.sectionDetail")}>
          <Chip label={t("catalog.spec.primitives.chip")} tone="secondary" />
        </Row>
        <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
          <Swatch label={t("catalog.spec.primitives.swatch")} style={{ backgroundColor: token("brand"), ...corners(10) }} />
          <Swatch label={t("catalog.spec.primitives.swatch")} style={{ backgroundColor: token("primary"), ...corners(10) }} />
          <Swatch label={t("catalog.spec.primitives.swatch")} style={{ backgroundColor: token("field"), ...corners(10) }} />
        </View>
      </Demo>
      <LiveNote text={t("catalog.spec.primitives.note")} />
    </View>
  );
}

type IconCell = { readonly name: IconName; readonly key: "catalog.spec.icon.sparkles" | "catalog.spec.icon.blocks" | "catalog.spec.icon.bell" | "catalog.spec.icon.search" | "catalog.spec.icon.settings" | "catalog.spec.icon.download" };

const iconCells: readonly IconCell[] = [
  { name: "sparkles", key: "catalog.spec.icon.sparkles" },
  { name: "blocks", key: "catalog.spec.icon.blocks" },
  { name: "bell", key: "catalog.spec.icon.bell" },
  { name: "search", key: "catalog.spec.icon.search" },
  { name: "settings", key: "catalog.spec.icon.settings" },
  { name: "download", key: "catalog.spec.icon.download" },
];

function IconSpecimen(): JSX.Element {
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", gap: 18, flexWrap: "wrap", alignItems: "center" }}>
        <Each of={iconCells}>
          {(cell) => (
            <View style={{ alignItems: "center", gap: 5 }}>
              <View style={{ ...corners(R.control), width: 38, height: 38, alignItems: "center", justifyContent: "center", backgroundColor: token("hover-faint") }}>
                <Icon name={cell().name} size={18} tint={token("foreground")} />
              </View>
              <Text style={{ fontSize: 10.5, color: token("muted-foreground") }}>{t(cell().key)}</Text>
            </View>
          )}
        </Each>
      </View>
      <LiveNote text={t("catalog.spec.icon.note", { count: String(iconCells.length) })} />
    </View>
  );
}

/** A live scrolling list wrapped in `EdgeFade`: the measured scroll facts drive
 * the edge fade mask (bottom at the top, both mid-scroll, top at the end). */
function EdgeFadeSpecimenList(): JSX.Element {
  const offsetY = signal(0);
  const contentHeight = signal(0);
  const viewportHeight = signal(0);
  const state = () => ({ offsetY: offsetY(), contentHeight: contentHeight(), viewportHeight: viewportHeight() });
  const rows = Array.from({ length: 24 }, (_, i) => i);
  return (
    <View style={{ position: "relative", height: 170, ...corners(R.card), overflow: "hidden", ...groundedFill(token("field"), pageGround()) }}>
      <EdgeFade testID="preview-edge-fade" state={state} style={{ flex: 1, minHeight: 0 }}>
        <Scroll
          testID="preview-edge-fade-scroll"
          onLayout={(event) => {
            const height = event.bounds.size.height;
            if (height !== viewportHeight()) viewportHeight.set(height);
          }}
          onScroll={(event) => {
            if (event.size.height !== viewportHeight()) viewportHeight.set(event.size.height);
            if (event.contentSize.height !== contentHeight()) contentHeight.set(event.contentSize.height);
            const offset = Math.max(0, event.offset.y);
            if (offset !== offsetY()) offsetY.set(offset);
          }}
          style={{ flex: 1 }}
        >
          <View
            onLayout={(event) => {
              const height = event.bounds.size.height;
              if (height !== contentHeight()) contentHeight.set(height);
            }}
            style={{ padding: 14, gap: 10 }}
          >
            <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>{t("catalog.spec.progressiveBlur.edgeFadeLabel")}</Text>
            <Each of={rows}>
              {(i) => <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("catalog.spec.progressiveBlur.edgeFadeRow", { row: String(i() + 1) })}</Text>}
            </Each>
          </View>
        </Scroll>
      </EdgeFade>
    </View>
  );
}

function ProgressiveBlurSpecimen(props: PreviewRendererProps): JSX.Element {
  const dir = signal<"top" | "bottom">(props.variantId === "top" ? "top" : "bottom");
  const rows = () => buildRows({ dir: dir(), count: 5, maxBlur: 16 });
  if (props.variantId === "edge-fade") {
    return (
      <View style={{ gap: 12, width: "100%" }}>
        <EdgeFadeSpecimenList />
        <LiveNote text={t("catalog.spec.progressiveBlur.edgeFadeNote")} />
      </View>
    );
  }
  return (
    <View style={{ gap: 12, width: "100%" }}>
      <View style={{ position: "relative", height: 170, ...corners(R.card), overflow: "hidden", ...groundedFill(token("field"), pageGround()) }}>
        <View style={{ padding: 16, gap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>{t("catalog.spec.progressiveBlur.label")}</Text>
          <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("catalog.spec.progressiveBlur.under")}</Text>
          <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("catalog.spec.progressiveBlur.under")}</Text>
          <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("catalog.spec.progressiveBlur.under")}</Text>
          <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("catalog.spec.progressiveBlur.under")}</Text>
        </View>
        <ProgressiveBlur rows={rows} style={{ left: 0, right: 0, bottom: 0, height: "55%" }} />
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Btn label={t("catalog.spec.progressiveBlur.label")} kind={dir() === "top" ? "primary" : "secondary"} size="sm" onPress={() => dir.set("top")} />
        <Btn label={t("catalog.spec.progressiveBlur.label")} kind={dir() === "bottom" ? "primary" : "secondary"} size="sm" onPress={() => dir.set("bottom")} />
      </View>
      <LiveNote text={t("catalog.spec.progressiveBlur.note")} />
    </View>
  );
}

function GlassMarkSpecimen(): JSX.Element {
  return (
    <View style={{ gap: 14, alignItems: "flex-start" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
        <GlassMark size={64} />
        <GlassMark size={40} />
        <GlassMark size={28} />
      </View>
      <LiveNote text={t("catalog.spec.glassMark.note")} />
    </View>
  );
}

function LanguageSwitcherSpecimen(): JSX.Element {
  return (
    <View style={{ gap: 14, alignItems: "flex-start" }}>
      <LanguageSwitcher />
      <LanguageSwitcher compact />
      <LiveNote text={t("catalog.spec.languageSwitcher.note")} />
    </View>
  );
}

/** The items both embedded shells show; local state keeps them live. */
function shellItems(): ShellItem[] {
  return [
    { id: "start", title: t("catalog.spec.appShell.start"), icon: "sparkles", group: t("catalog.spec.appShell.start") },
    { id: "components", title: t("catalog.spec.appShell.components"), icon: "blocks", group: t("catalog.spec.appShell.start") },
    { id: "overview", title: t("catalog.spec.appShell.overview"), icon: "panel-left", group: t("catalog.spec.appShell.components") },
    { id: "settings", title: t("catalog.spec.appShell.settings"), icon: "settings", group: t("catalog.spec.appShell.components") },
  ];
}

const shellLabels = () => ({
  collapseSidebar: t("shell.collapseSidebar"),
  expandSidebar: t("shell.expandSidebar"),
  openMenu: t("shell.openMenu"),
  closeMenu: t("shell.closeMenu"),
  light: t("shell.light"),
  dark: t("shell.dark"),
  switchToLight: t("shell.switchToLight"),
  switchToDark: t("shell.switchToDark"),
  more: t("shell.more"),
  moreToolbarActions: t("shell.moreToolbarActions"),
  allPages: t("shell.allPages"),
  close: t("shell.close"),
});

function AppShellSpecimen(props: PreviewRendererProps): JSX.Element {
  const active = signal("components");
  const immersive = props.variantId === "immersive";
  const edgeFade = props.variantId === "edge-fade";
  const floating = props.variantId === "floating" || props.variantId === "floating-panels" || edgeFade;
  const brandMode = props.variantId === "brand-logo" ? "logo" : props.variantId === "brand-none" ? "none" : "full";
  const panelText = () => (
    <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("catalog.spec.appShell.body")}</Text>
  );
  return (
    <View style={{ gap: 10 }}>
      <View testID="preview-appshell-frame" style={{ height: 360, ...corners(R.card), overflow: "hidden", backgroundColor: token("background") }}>
        <AppShell
          items={shellItems()}
          activeId={active()}
          onNavigate={(id) => active.set(id)}
          brand={{ name: t("brand.name"), subtitle: t("brand.demoSubtitle") }}
          brandMode={brandMode}
          title={t("catalog.spec.appShell.title")}
          subtitle={t("catalog.spec.appShell.detail")}
          labels={shellLabels()}
          languageControl={<LanguageSwitcher compact />}
          headerMeta={<Chip label="NSH 0.11.1" tone="outline" />}
          floatingCanvas={floating}
          edgeFade={edgeFade}
          contentMode={immersive ? "fill" : "padded"}
          showStatusBar={!immersive}
          statusLeft={immersive ? undefined : <Chip label={t("catalog.spec.appShell.status")} tone="secondary" />}
          topBarPlacement="replaceTitle"
          topBar={
            immersive
              ? () => (
                  <View testID="preview-immersive-topbar" style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center" }}>
                    <Text style={{ fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>{t("catalog.spec.appShell.topbar")}</Text>
                  </View>
                )
              : undefined
          }
          floatingPanels={
            props.variantId === "floating-panels"
              ? {
                  bottom: panelText(),
                  right: panelText(),
                  bottomHeight: 84,
                  rightWidth: 150,
                  collapseBelow: 760,
                }
              : undefined
          }
        >
          <View style={immersive ? { flex: 1, gap: 8, padding: 16 } : { gap: 8, paddingBottom: 20 }}>
            <Text style={{ fontSize: 20, fontWeight: "700", color: token("foreground") }}>{t("catalog.spec.appShell.title")}</Text>
            <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("catalog.spec.appShell.body")}</Text>
          </View>
        </AppShell>
      </View>
      <LiveNote text={t("catalog.spec.appShell.note")} />
    </View>
  );
}

function NativeShellSpecimen(props: PreviewRendererProps): JSX.Element {
  const active = signal("components");
  const edgeFade = props.variantId === "edge-fade";
  const floating = props.variantId === "floating" || props.variantId === "floating-panels" || edgeFade;
  const brandMode = props.variantId === "brand-logo" ? "logo" : props.variantId === "brand-none" ? "none" : "full";
  const panelText = () => (
    <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("catalog.spec.nativeShell.body")}</Text>
  );
  return (
    <View style={{ gap: 10 }}>
      <View testID="preview-nativeshell-frame" style={{ height: 380, ...corners(R.card), overflow: "hidden", backgroundColor: token("background") }}>
        <NativeShell
          items={shellItems()}
          activeId={active()}
          onNavigate={(id) => active.set(id)}
          brand={{ name: t("brand.name"), subtitle: t("brand.demoSubtitle") }}
          brandMode={brandMode}
          title={t("catalog.spec.nativeShell.title")}
          subtitle={t("catalog.spec.nativeShell.detail")}
          labels={shellLabels()}
          languageControl={<LanguageSwitcher compact />}
          statusLeft={<Chip label={t("catalog.spec.nativeShell.status")} tone="secondary" />}
          floatingCanvas={floating}
          edgeFade={edgeFade}
          toolbarActions={
            <Btn
              kind="ghost"
              size="sm"
              icon="bell"
              accessibilityLabel={t("catalog.spec.nativeShell.alert")}
              selected
              onPress={() => {}}
            />
          }
          floatingPanels={
            props.variantId === "floating-panels"
              ? {
                  bottom: panelText(),
                  right: panelText(),
                  bottomHeight: 84,
                  rightWidth: 150,
                  collapseBelow: 760,
                }
              : undefined
          }
        >
          <View style={{ gap: 8, paddingBottom: 20 }}>
            <Text style={{ fontSize: 20, fontWeight: "700", color: token("foreground") }}>{t("catalog.spec.nativeShell.title")}</Text>
            <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("catalog.spec.nativeShell.body")}</Text>
          </View>
        </NativeShell>
      </View>
      <LiveNote text={t("catalog.spec.nativeShell.note")} />
    </View>
  );
}


/** A token wallpaper behind the window: vivid token pools on the theme
 * background, so the window's material wash, blur and edge read as glass. It
 * is a specimen backdrop, never a page background (the `--wp-*` rig role). */
function Wallpaper(props: { children?: JSX.Element }) {
  return (
    <View
      testID="preview-small-window-wallpaper"
      style={{
        position: "relative",
        padding: 28,
        gap: 12,
        overflow: "hidden",
        ...corners(R.card),
        backgroundColor: token("background"),
        alignItems: "center",
      }}
    >
      <View
        accessible={false}
        accessibilityElementsHidden
        style={{ position: "absolute", top: -40, left: -60, width: 300, height: 300, ...corners(R.pill), backgroundColor: token("brand-muted"), filter: "blur(38px)" }}
      />
      <View
        accessible={false}
        accessibilityElementsHidden
        style={{ position: "absolute", bottom: -50, right: -60, width: 300, height: 300, ...corners(R.pill), backgroundColor: token("signal-soft"), filter: "blur(38px)" }}
      />
      {props.children}
    </View>
  );
}

function SmallWindowSpecimen(props: PreviewRendererProps): JSX.Element {
  const variant: SmallWindowVariant = props.variantId === "bottom" ? "bottom" : props.variantId === "whole" || props.variantId === "ai" ? "whole" : "top";
  const ai = props.variantId === "ai";
  const error = props.state === "error";
  const email = signal("");
  const password = signal("");
  const remember = signal(true);
  const paused = signal(false);
  const presses = signal(0);
  const transcript = () => t("catalog.spec.smallWindow.transcript");
  const labels = () => ({
    minimizeWindow: t("shell.minimizeWindow"),
    maximizeWindow: t("shell.maximizeWindow"),
    restoreWindow: t("shell.restoreWindow"),
    closeWindow: t("shell.closeWindow"),
    close: t("shell.close"),
    windowGrabber: t("catalog.spec.smallWindow.grabber"),
  });
  const brand = { name: t("brand.name") };
  const title = t("catalog.spec.smallWindow.title");

  const loginBody = () => (
    <>
      <If when={!ai}>
        <Text style={{ fontSize: 19, lineHeight: 25, fontWeight: "600", color: token("foreground") }}>{t("catalog.spec.smallWindow.signIn")}</Text>
      </If>
      <Text style={{ fontSize: 13, lineHeight: 20, color: token("muted-foreground") }}>{t("catalog.spec.smallWindow.bodyLogin")}</Text>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 12.5, fontWeight: "500", color: token("muted-foreground") }}>{t("catalog.spec.smallWindow.email")}</Text>
        <GlassField
          value={email()}
          onChange={(next) => email.set(next)}
          placeholder={t("catalog.spec.smallWindow.emailPlaceholder")}
          icon="mail"
          error={error ? t("catalog.spec.smallWindow.errorTitle") : undefined}
          accessibilityLabel={t("catalog.spec.smallWindow.email")}
        />
      </View>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 12.5, fontWeight: "500", color: token("muted-foreground") }}>{t("catalog.spec.smallWindow.password")}</Text>
        <GlassField
          value={password()}
          onChange={(next) => password.set(next)}
          placeholder={t("catalog.spec.smallWindow.passwordPlaceholder")}
          icon="lock"
          accessibilityLabel={t("catalog.spec.smallWindow.password")}
        />
      </View>
      <GlassSwitch
        label={t("catalog.spec.smallWindow.remember")}
        checked={remember()}
        onChange={(next) => remember.set(next)}
        first
      />
      <If when={error}>
        <Alert
          testID="preview-small-window-error"
          tone="destructive"
          title={t("catalog.spec.smallWindow.errorTitle")}
          description={t("catalog.spec.smallWindow.errorBody")}
        />
      </If>
    </>
  );

  const loginFooter = () => (
    <>
      <Button testID="preview-small-window-link" variant="ghost" size="sm" label={t("catalog.spec.smallWindow.forgot")} onPress={() => {}} />
      <View style={{ flex: 1 }} />
      <Button
        testID="preview-small-window-submit"
        variant="primary"
        size="sm"
        label={error ? t("catalog.spec.smallWindow.retry") : t("catalog.spec.smallWindow.signIn")}
        onPress={() => presses.set(presses() + 1)}
      />
    </>
  );

  const confirmBody = () => (
    <>
      <Text style={{ fontSize: 19, lineHeight: 25, fontWeight: "600", color: token("foreground") }}>{t("catalog.spec.smallWindow.kindBottom")}</Text>
      <Text style={{ fontSize: 13, lineHeight: 20, color: token("muted-foreground") }}>{t("catalog.spec.smallWindow.bodyConfirm")}</Text>
    </>
  );

  const confirmFooter = () => (
    <>
      <Button testID="preview-small-window-cancel" variant="ghost" size="sm" label={t("catalog.spec.smallWindow.cancel")} onPress={() => {}} />
      <View style={{ flex: 1 }} />
      <Button testID="preview-small-window-discard" variant="destructive" size="sm" label={t("catalog.spec.smallWindow.discard")} onPress={() => presses.set(presses() + 1)} />
    </>
  );

  const aiBody = () => (
    <>
      <View
        testID="preview-small-window-stage"
        style={{
          height: 132,
          overflow: "hidden",
          ...corners(R.control),
          backgroundColor: token("signal-soft"),
          boxShadow: `inset 0 1px 0 ${token("glass-inner")}, inset 0 0 0 1px ${token("glass-edge")}, 0 1px 2px ${token("glass-contact")}`,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          accessible={false}
          accessibilityElementsHidden
          style={{ position: "absolute", width: 170, height: 96, left: -18, top: 8, ...corners(R.pill), backgroundColor: token("brand-muted"), filter: "blur(22px)" }}
        />
        <View
          accessible={false}
          accessibilityElementsHidden
          style={{ position: "absolute", width: 160, height: 90, right: -14, bottom: 2, ...corners(R.pill), backgroundColor: token("signal-soft"), filter: "blur(22px)" }}
        />
        <Waveform testID="preview-small-window-wave" state={paused() ? "idle" : "listening"} paused={paused()} bars={20} width={210} height={64} barWidth={3} gap={3} accessibilityLabel={t("catalog.spec.smallWindow.kindWhole")} />
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <View style={{ width: 8, height: 8, ...corners(R.pill), backgroundColor: token("success"), boxShadow: `0 0 0 3px color-mix(in oklab, ${token("success")} 18%, transparent)` }} />
        <Text style={{ fontSize: 12.5, lineHeight: 19, fontWeight: "600", color: token("foreground") }}>{paused() ? t("catalog.spec.smallWindow.hint") : t("catalog.spec.smallWindow.listenNow")}</Text>
        <Text style={{ fontSize: 12.5, lineHeight: 19, fontWeight: "500", color: token("muted-foreground") }}>{t("catalog.spec.smallWindow.bodyWhole")}</Text>
      </View>
      <LiveTranscript testID="preview-small-window-transcript" text={transcript()} partial={!paused()} maxLines={2} label={t("catalog.spec.smallWindow.kindWhole")} expandLabel={t("catalog.spec.smallWindow.resume")} collapseLabel={t("catalog.spec.smallWindow.pause")} />
    </>
  );

  const aiFooter = () => (
    <>
      <Button testID="preview-small-window-pause" variant="secondary" size="sm" icon={paused() ? "play" : "pause"} label={paused() ? t("catalog.spec.smallWindow.resume") : t("catalog.spec.smallWindow.pause")} onPress={() => paused.set(!paused())} />
      <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>{t("catalog.spec.smallWindow.hint")}</Text>
      <View style={{ flex: 1 }} />
      <Button testID="preview-small-window-restart" variant="secondary" size="sm" icon="refresh-cw" label={t("catalog.spec.smallWindow.restart")} onPress={() => { paused.set(false); presses.set(presses() + 1); }} />
    </>
  );

  const kindLabel = ai ? t("catalog.spec.smallWindow.kindWhole") : variant === "bottom" ? t("catalog.spec.smallWindow.kindBottom") : t("catalog.spec.smallWindow.kindTop");
  const windowBody = () => (ai ? aiBody() : variant === "bottom" ? confirmBody() : loginBody());
  const windowFooter = () => (ai ? aiFooter() : variant === "bottom" ? confirmFooter() : loginFooter());
  // The specimen lives inside the app's main window, so the native behind-window
  // material cannot show through here: open the real `SmallWindow` in a window
  // of its own (desktop hosts) to judge the sidebar material and window drag.
  // `Window.open` does not inherit nsh.json's window options (a fresh Normal
  // window is opaque), so the bottom variant passes `transparent: true` here
  // to let its exposed bottom glass band show the desktop material; top/whole
  // get their transparent/backdrop/frame wiring from `smallWindowWindow()`.
  // The native window always carries the login body (the variant's own
  // structure decides where the material shows); the Preview `error` state is
  // the in-app specimen's, not a native-window state.
  const openNative = () => {
    if (!windowsAvailable) return;
    const nativeVariant: SmallWindowVariant = variant;
    const nativeLabels = labels();
    const windowAttrs = smallWindowWindow({ variant: nativeVariant });
    Window.open(
      () => (
        <SmallWindow
          variant={nativeVariant}
          testID="preview-small-window-native-view"
          brand={brand}
          title={title}
          kindLabel={kindLabel}
          labels={nativeLabels}
          footer={<Button testID="preview-small-window-native-action" variant="primary" size="sm" label={t("catalog.spec.smallWindow.signIn")} onPress={() => {}} />}
        >
          <Text style={{ fontSize: 13, lineHeight: 20, color: token("muted-foreground") }}>{t("catalog.spec.smallWindow.bodyLogin")}</Text>
        </SmallWindow>
      ),
      {
        id: "sg-small-window-preview",
        title: title,
        defaultSize: { width: 420, height: nativeVariant === "bottom" ? 372 : 392 },
        ...(nativeVariant === "bottom" ? { transparent: true } : {}),
        ...windowAttrs,
      },
    );
  };
  const note = () =>
    error
      ? t("catalog.spec.smallWindow.noteError")
      : ai
        ? t("catalog.spec.smallWindow.noteAi")
        : variant === "bottom"
          ? t("catalog.spec.smallWindow.noteBottom")
          : variant === "whole"
            ? t("catalog.spec.smallWindow.noteWhole")
            : t("catalog.spec.smallWindow.noteTop");

  return (
    <Wallpaper>
      <If when={windowsAvailable}>
        <Button
          testID="preview-small-window-native"
          variant="secondary"
          size="sm"
          icon="external-link"
          label={t("catalog.spec.smallWindow.openNative")}
          onPress={openNative}
        />
      </If>
      <View testID="preview-small-window" style={{ width: "100%", maxWidth: 430, height: variant === "bottom" ? 372 : 392 }}>
        <SmallWindow
          testID="preview-small-window-view"
          variant={variant}
          windowDrag={false}
          brand={brand}
          title={title}
          kindLabel={kindLabel}
          labels={labels()}
          footer={windowFooter()}
          onClose={() => presses.set(presses() + 1)}
          style={{ flex: 1 }}
        >
          {windowBody()}
        </SmallWindow>
      </View>
      <LiveNote text={note()} />
    </Wallpaper>
  );
}

function PageStackSpecimen(): JSX.Element {
  const active = signal("first");
  return (
    <View style={{ gap: 10 }}>
      <View style={{ height: 190, ...corners(R.card), overflow: "hidden", backgroundColor: token("field") }}>
        <PageStack
          activeId={active()}
          renderPage={(id) => (
            <View style={{ padding: 16, gap: 8 }}>
              <Text style={{ fontSize: 15, fontWeight: "600", color: token("foreground") }}>{id === "first" ? t("catalog.spec.pageStack.first") : t("catalog.spec.pageStack.second")}</Text>
              <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("catalog.spec.pageStack.body")}</Text>
            </View>
          )}
        />
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Btn label={t("catalog.spec.pageStack.switch")} kind="secondary" size="sm" onPress={() => active.set(active() === "first" ? "second" : "first")} />
      </View>
      <LiveNote text={t("catalog.spec.pageStack.note", { value: active() === "first" ? t("catalog.spec.pageStack.first") : t("catalog.spec.pageStack.second") })} />
    </View>
  );
}

function UnifiedShellSpecimen(props: PreviewRendererProps): JSX.Element {
  const active = signal("components");
  const current = () => shellItems().find((item) => item.id === active()) ?? shellItems()[0];
  const edgeFade = props.variantId === "edge-fade";
  const floating = props.variantId === "floating" || props.variantId === "floating-panels" || edgeFade;
  const brandMode = props.variantId === "brand-logo" ? "logo" : props.variantId === "brand-none" ? "none" : "full";
  const panelText = () => (
    <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("catalog.spec.unifiedShell.body")}</Text>
  );
  return (
    <View style={{ gap: 10 }}>
      <View testID="preview-unifiedshell-frame" style={{ height: 360, ...corners(R.card), overflow: "hidden", backgroundColor: token("background") }}>
        <UnifiedShell
          items={shellItems()}
          activeId={active()}
          onNavigate={(id) => active.set(id)}
          brand={{ name: t("brand.name"), subtitle: t("brand.demoSubtitle") }}
          brandMode={brandMode}
          title={current().title}
          subtitle={t("catalog.spec.unifiedShell.detail")}
          labels={shellLabels()}
          languageControl={<LanguageSwitcher compact />}
          headerMeta={<Chip label="NSH 0.11.1" tone="outline" />}
          statusLeft={<Chip label={t("catalog.spec.unifiedShell.status")} tone="secondary" />}
          floatingCanvas={floating}
          edgeFade={edgeFade}
          floatingPanels={
            props.variantId === "floating-panels"
              ? {
                  bottom: panelText(),
                  right: panelText(),
                  bottomHeight: 84,
                  rightWidth: 150,
                  collapseBelow: 760,
                }
              : undefined
          }
          defaultCollapsed={props.variantId === "collapsed"}
        >
          <View style={{ gap: 8, paddingBottom: 20 }}>
            <Text style={{ fontSize: 20, fontWeight: "700", color: token("foreground") }}>{current().title}</Text>
            <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("catalog.spec.unifiedShell.body")}</Text>
          </View>
        </UnifiedShell>
      </View>
      <LiveNote text={t("catalog.spec.unifiedShell.note")} />
    </View>
  );
}

export const shellRenderers: Readonly<Record<string, PreviewRenderer>> = {
  Primitives: PrimitivesSpecimen,
  Icon: IconSpecimen,
  ProgressiveBlur: ProgressiveBlurSpecimen,
  GlassMark: GlassMarkSpecimen,
  LanguageSwitcher: LanguageSwitcherSpecimen,
  AppShell: AppShellSpecimen,
  NativeShell: NativeShellSpecimen,
  UnifiedShell: UnifiedShellSpecimen,
  SmallWindow: SmallWindowSpecimen,
  PageStack: PageStackSpecimen,
};
