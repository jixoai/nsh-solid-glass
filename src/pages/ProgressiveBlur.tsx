import { platform, Scroll, signal, Text, token, View } from "nsh";
import { t, type TranslationKey } from "nsh/i18n";
import { Icon, type IconName } from "../sg/Icon";
import { Btn, Chip, Demo, Divider, Pane, Section } from "../sg/ui";
import { control, corners, field, panel, primary, R, selected, toneInk } from "../sg/materials";
import { MOTION, motion } from "../sg/motion";
import { buildRows, EdgeFade, edgeFadeMaskFor, nativeMode, ProgressiveBlur, type PBDirection, type PBMode } from "../sg/progressive-blur";
import { containerQuery } from "../sg/container";
import { groundedFill, pageGround } from "../sg/ground";

/** Monospace, for the readouts. */
const mono = "monospace";

/** How far each ramp reaches from its edge, in points: the stack's box is the
 * ramp's extent. */
const HEADER_DEPTH = 112;
const DOCK_DEPTH = 112;

/** 30 rows, so a scroll under the ramp actually moves content. */
const ROWS: number[] = Array.from({ length: 30 }, (_, i) => i);

/** A cycling set of theme accents, so the rows are not one flat colour. */
const TONES = ["brand", "status-done", "status-interrupted", "success", "link", "destructive"] as const;

const DOCK: { icon: IconName; label: TranslationKey }[] = [
  { icon: "sparkles", label: "progressiveBlur.edges.dock.home" },
  { icon: "blocks", label: "progressiveBlur.edges.dock.apps" },
  { icon: "download", label: "progressiveBlur.edges.dock.updates" },
  { icon: "settings", label: "progressiveBlur.edges.dock.settings" },
];

const DIRECTIONS: Record<string, TranslationKey> = {
  top: "progressiveBlur.stack.direction.top",
  bottom: "progressiveBlur.stack.direction.bottom",
  left: "progressiveBlur.stack.direction.left",
  right: "progressiveBlur.stack.direction.right",
};

const RENDERING: Record<string, TranslationKey> = {
  native: "progressiveBlur.stack.rendering.native",
  fallback: "progressiveBlur.stack.rendering.fallback",
};

/** A colourful hero: one gradient across a face, built from theme tokens. */
function Hero(props: { title: string; detail: string }) {
  return (
    <View
      style={{
        height: 176,
        justifyContent: "flex-end",
        padding: 18,
        gap: 5,
        backgroundImage: `linear-gradient(118deg, ${token("brand")} 0%, ${token("status-done")} 48%, ${token("status-interrupted")} 100%)`,
      }}
    >
      <Text style={{ fontSize: 21, fontWeight: "800", letterSpacing: -0.3, color: token("brand-foreground") }}>{props.title}</Text>
      <Text style={{ fontSize: 12.5, color: token("brand-foreground"), opacity: 0.92 }}>{props.detail}</Text>
    </View>
  );
}

/** The scrollable body: a gradient hero, then rows of text. */
function Body(props: { rows?: number; plain?: boolean }) {
  const rows = ROWS.slice(0, props.rows ?? ROWS.length);
  return (
    <View>
      {props.plain ? null : <Hero title={t("progressiveBlur.edges.heroTitle")} detail={t("progressiveBlur.edges.heroDetail")} />}
      <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
        <Each of={rows}>
          {(i) => (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 9, borderTopWidth: i() === 0 ? 0 : 1, borderTopColor: token("border") }}>
              <View style={{ width: 8, height: 8, ...corners(999), backgroundColor: token(TONES[i() % TONES.length]) }} />
              <Text style={{ flex: 1, fontSize: 12.5, color: token("foreground") }}>{t("progressiveBlur.edges.row", { row: i() + 1 })}</Text>
              <Text style={{ fontSize: 10.5, color: token("muted-foreground"), fontFamily: mono }}>{`#${String(i() + 1).padStart(2, "0")}`}</Text>
            </View>
          )}
        </Each>
      </View>
    </View>
  );
}

/** A framed stage: a fixed frame the body scrolls inside. */
const stage = () => ({
  ...groundedFill(token("field"), pageGround()),
  boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${token("border")}`,
  ...corners(R.control),
  overflow: "hidden" as const,
});

/** A row of options; `isOn` and `press` come from the page's signals. A host
 * View, not a component, so the selected style is a binding that follows the
 * signal (a component's props are captured once). */
function OptionRow(props: { values: readonly string[]; prefix: string; isOn: (v: string) => boolean; press: (v: string) => void; display?: (v: string) => string }) {
  const textOf = (v: string) => (props.display ? props.display(v) : v);
  return (
    <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
      <Each of={props.values}>
        {(value) => (
          <View
            role="button"
            focusable
            accessibilityLabel={`${props.prefix} ${textOf(value())}`}
            onPress={() => props.press(value())}
            hoverStyle={{ opacity: 0.9 }}
            activeStyle={{ opacity: 0.7 }}
            style={{
              ...(props.isOn(value()) ? primary() : control()),
              paddingHorizontal: 10,
              paddingVertical: 5,
              ...corners(R.control),
              alignItems: "center",
              justifyContent: "center",
              ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: "500", color: props.isOn(value()) ? token("primary-foreground") : token("foreground") }}>{textOf(value())}</Text>
          </View>
        )}
      </Each>
    </View>
  );
}

export function ProgressiveBlurPage() {
  const q = containerQuery();
  const stacked = () => q.narrow(760);
  // One set of controls drives the specimen and both scenarios.
  const count = signal(8);
  const maxBlur = signal(64);
  const dir = signal<PBDirection>("top");
  // Native masked blur where the backend draws it; the opaque tint on
  // Linux/GTK and GPUI. The toggle shows either on any platform.
  const mode = signal<PBMode>(nativeMode());
  const onMask = signal(-1);

  const toggle = (k: number) => onMask.set(onMask() ^ (1 << k));
  const allOn = () => onMask() === -1;
  const sliceOn = (k: number) => ((onMask() >> k) & 1) === 1;

  // The stacks. The scenarios fix their own direction; everything else
  // follows the controls. The component's box is the ramp's depth.
  const specRows = () => buildRows({ count: count(), maxBlur: maxBlur(), dir: dir(), mode: mode(), onMask: onMask() });
  const headerRows = () => buildRows({ count: count(), maxBlur: maxBlur(), dir: "top", mode: mode(), onMask: onMask() });
  const dockRows = () => buildRows({ count: count(), maxBlur: maxBlur(), dir: "bottom", mode: mode(), onMask: onMask() });

  // Edge fade: the measured list viewport drives the mask (edgeFadeMaskFor);
  // the readout shows the mask string the EdgeFade wrapper currently wears.
  const edgeOffset = signal(0);
  const edgeContent = signal(0);
  const edgeViewport = signal(0);
  const edgeFadeState = () => ({ offsetY: edgeOffset(), contentHeight: edgeContent(), viewportHeight: edgeViewport(), height: 18 });
  // The same recipe the EdgeFade wrapper applies (it does not expose its mask);
  // recomputed here from the measured list so the readout matches the mask.
  const edgeFadeReadout = () => edgeFadeMaskFor(edgeFadeState()) ?? "none";

  const fallback = () => mode() === "fallback";
  const reading = () => (fallback() ? t("progressiveBlur.reading.fallback") : t("progressiveBlur.reading.native", { count: count(), blur: maxBlur() }));

  return (
    <View style={{ gap: 26 }} onLayout={q.onLayout}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>{t("progressiveBlur.title")}</Text>
        <Text style={{ fontSize: 13.5, color: token("muted-foreground") }}>{t("progressiveBlur.intro")}</Text>
        <View style={{ flexDirection: "row", gap: 8, paddingTop: 2, flexWrap: "wrap" }}>
          <Chip label={t("progressiveBlur.chips.backdropFilter")} tone="outline" />
          <Chip label={t("progressiveBlur.chips.maskImage")} tone="outline" />
          <Chip label={fallback() ? t("progressiveBlur.chips.opaqueTint") : t("progressiveBlur.chips.layers", { count: count() })} tone="secondary" />
          <Chip label={fallback() ? t("progressiveBlur.chips.fallback") : t("progressiveBlur.chips.native")} tone="outline" />
        </View>
      </View>

      <Section
        title={t("progressiveBlur.stack.title")}
        detail={fallback() ? t("progressiveBlur.stack.fallbackDetail") : t("progressiveBlur.stack.nativeDetail")}
        right={<Chip label={reading()} tone="secondary" />}
      >
        <Demo
          title={t("progressiveBlur.stack.specimen")}
          detail={fallback() ? t("progressiveBlur.stack.fallbackSpecimenDetail") : t("progressiveBlur.stack.nativeSpecimenDetail")}
        >
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: "row", gap: 20, flexWrap: "wrap", alignItems: "flex-start" }}>
              <View style={{ gap: 6 }}>
                <Text style={{ fontSize: 11, fontWeight: "600", letterSpacing: 0.6, color: token("muted-foreground") }}>{t("progressiveBlur.stack.labels.layers")}</Text>
                <OptionRow values={["3", "5", "8", "12"]} prefix={t("progressiveBlur.stack.prefixes.layers")} isOn={(v) => count() === Number(v)} press={(v) => count.set(Number(v))} />
              </View>
              <View style={{ gap: 6 }}>
                <Text style={{ fontSize: 11, fontWeight: "600", letterSpacing: 0.6, color: token("muted-foreground") }}>{t("progressiveBlur.stack.labels.maxBlur")}</Text>
                <OptionRow values={["8", "16", "32", "64"]} prefix={t("progressiveBlur.stack.prefixes.maxBlur")} isOn={(v) => maxBlur() === Number(v)} press={(v) => maxBlur.set(Number(v))} />
              </View>
              <View style={{ gap: 6 }}>
                <Text style={{ fontSize: 11, fontWeight: "600", letterSpacing: 0.6, color: token("muted-foreground") }}>{t("progressiveBlur.stack.labels.direction")}</Text>
                <OptionRow
                  values={["top", "bottom", "left", "right"]}
                  prefix={t("progressiveBlur.stack.prefixes.direction")}
                  isOn={(v) => dir() === v}
                  press={(v) => dir.set(v as PBDirection)}
                  display={(v) => t(DIRECTIONS[v])}
                />
              </View>
              <View style={{ gap: 6 }}>
                <Text style={{ fontSize: 11, fontWeight: "600", letterSpacing: 0.6, color: token("muted-foreground") }}>{t("progressiveBlur.stack.labels.rendering")}</Text>
                <OptionRow
                  values={["native", "fallback"]}
                  prefix={t("progressiveBlur.stack.prefixes.rendering")}
                  isOn={(v) => (v === "fallback") === fallback()}
                  press={(v) => mode.set(v === "fallback" ? "fallback" : "blur")}
                  display={(v) => t(RENDERING[v])}
                />
              </View>
            </View>

            <Text style={{ width: "100%", fontSize: 11, lineHeight: 16, color: token("muted-foreground") }}>
              {fallback() ? t("progressiveBlur.stack.fallbackNote") : t("progressiveBlur.stack.nativeNote")}
            </Text>

            <If when={!fallback()}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <Text style={{ fontSize: 11, fontWeight: "600", letterSpacing: 0.6, color: token("muted-foreground") }}>{t("progressiveBlur.stack.labels.slices")}</Text>
                <Each of={Array.from({ length: count() }, (_, i) => i)}>
                  {(i) => (
                    <Btn
                      size="sm"
                      kind={sliceOn(i()) ? "secondary" : "ghost"}
                      selected={sliceOn(i())}
                      label={String(i() + 1)}
                      accessibilityLabel={t("progressiveBlur.stack.slice", { index: i() + 1 })}
                      onPress={() => toggle(i())}
                    />
                  )}
                </Each>
                <Btn size="sm" kind="ghost" icon="layers" label={allOn() ? t("progressiveBlur.stack.none") : t("progressiveBlur.stack.all")} accessibilityLabel={t("progressiveBlur.stack.toggleAll")} onPress={() => onMask.set(allOn() ? 0 : -1)} />
                <Text style={{ width: "100%", fontSize: 11, color: token("muted-foreground") }}>{t("progressiveBlur.stack.sliceNote")}</Text>
              </View>
            </If>

            <View style={{ height: 300, ...stage() }}>
              <Scroll style={{ flex: 1 }}>
                <Body />
              </Scroll>
              <ProgressiveBlur rows={specRows} style={{ top: 0, left: 0, right: 0, bottom: 0 }} />
            </View>
          </View>

          <Divider />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Each of={specRows()} key="index">
              {(row) => (
                <View style={{ ...(row().meta.on ? selected() : control()), paddingHorizontal: 9, paddingVertical: 5, ...corners(9), gap: 2, opacity: row().meta.on ? 1 : 0.55, ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity") }}>
                  <Text style={{ fontSize: 10.5, fontWeight: "600", color: token("foreground"), fontFamily: mono }}>{row().meta.fallback ? t("progressiveBlur.stack.rowOpaque") : t("progressiveBlur.stack.rowBlur", { blur: row().meta.blur })}</Text>
                  <Text style={{ fontSize: 9.5, color: token("muted-foreground"), fontFamily: mono }}>{row().meta.fallback ? t("progressiveBlur.stack.rowNoBackdrop") : t("progressiveBlur.stack.rowReach", { reach: row().meta.reach })}</Text>
                </View>
              )}
            </Each>
          </View>
        </Demo>
      </Section>

      <Section title={t("progressiveBlur.edges.title")} detail={t("progressiveBlur.edges.detail")}>
        <Demo title={t("progressiveBlur.edges.demoTitle")} detail={t("progressiveBlur.edges.demoDetail")}>
          <View style={{ flexDirection: stacked() ? "column" : "row", gap: 14, alignItems: "stretch" }}>
            <View style={{ flex: 1, height: 440, ...stage() }}>
              <Scroll style={{ flex: 1 }}>
                <Body plain />
              </Scroll>
              {/* The ramp, heaviest at each edge; nothing else draws there. */}
              <ProgressiveBlur rows={headerRows} style={{ top: 0, left: 0, right: 0, height: HEADER_DEPTH }} />
              <ProgressiveBlur rows={dockRows} style={{ bottom: 0, left: 0, right: 0, height: DOCK_DEPTH }} />
              {/* Header: a title over the blurred top edge. */}
              <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: 54, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16 }}>
                <Icon name="wind" size={15} tint={toneInk("brand")} />
                <Text style={{ flex: 1, fontSize: 14, fontWeight: "600", color: token("foreground") }}>{t("progressiveBlur.edges.headerTitle")}</Text>
                <Chip label="48" tone="secondary" />
                <Icon name="search" size={15} tint={token("muted-foreground")} />
              </View>
              {/* Bottom bar: icons over the blurred bottom edge. */}
              <View style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 56, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14 }}>
                <Each of={DOCK}>
                  {(item) => (
                    <View style={{ flex: 1, alignItems: "center", gap: 3, paddingVertical: 4 }}>
                      <Icon name={item().icon} size={17} tint={token("muted-foreground")} />
                      <Text style={{ fontSize: 9.5, color: token("muted-foreground") }}>{t(item().label)}</Text>
                    </View>
                  )}
                </Each>
              </View>
            </View>
            <View style={{ width: stacked() ? "100%" : 206, minWidth: 0, gap: 6 }}>
              <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>
                {t("progressiveBlur.edges.sideNote", { depth: HEADER_DEPTH })}
              </Text>
              <Text style={{ fontSize: 10.5, lineHeight: 16, color: token("muted-foreground"), fontFamily: mono }}>{t("progressiveBlur.edges.readout", { reading: reading() })}</Text>
            </View>
          </View>
        </Demo>
      </Section>

      <Section title={t("progressiveBlur.edgeFade.title")} detail={t("progressiveBlur.edgeFade.detail")}>
        <Demo title={t("progressiveBlur.edgeFade.demoTitle")} detail={t("progressiveBlur.edgeFade.demoDetail")}>
          <View style={{ flexDirection: stacked() ? "column" : "row", gap: 14, alignItems: "stretch" }}>
            <View style={{ flex: 1, height: 300, ...stage() }}>
              <EdgeFade
                enabled={() => true}
                state={() => edgeFadeState()}
                testID="pb-edge-fade"
                style={{ flex: 1, minHeight: 0 }}
              >
                <Scroll
                  testID="pb-edge-fade-scroll"
                  onLayout={(event) => {
                    const height = event.bounds.size.height;
                    if (height !== edgeViewport()) edgeViewport.set(height);
                  }}
                  onScroll={(event) => {
                    if (event.size.height !== edgeViewport()) edgeViewport.set(event.size.height);
                    if (event.contentSize.height !== edgeContent()) edgeContent.set(event.contentSize.height);
                    const offset = Math.max(0, event.offset.y);
                    if (offset !== edgeOffset()) edgeOffset.set(offset);
                  }}
                  style={{ flex: 1 }}
                >
                  <View
                    onLayout={(event) => {
                      const height = event.bounds.size.height;
                      if (height !== edgeContent()) edgeContent.set(height);
                    }}
                  >
                    <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
                      <Each of={Array.from({ length: 26 }, (_, i) => i)}>
                        {(i) => (
                          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, borderTopWidth: i() === 0 ? 0 : 1, borderTopColor: token("border") }}>
                            <View style={{ width: 8, height: 8, ...corners(999), backgroundColor: token(TONES[i() % TONES.length]) }} />
                            <Text style={{ flex: 1, fontSize: 12.5, color: token("foreground") }}>{t("progressiveBlur.edgeFade.row", { row: i() + 1 })}</Text>
                          </View>
                        )}
                      </Each>
                    </View>
                  </View>
                </Scroll>
              </EdgeFade>
            </View>
            <View style={{ width: stacked() ? "100%" : 206, minWidth: 0, gap: 6 }}>
              <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>{t("progressiveBlur.edgeFade.sideNote")}</Text>
              <Text style={{ fontSize: 10.5, lineHeight: 16, color: token("muted-foreground"), fontFamily: mono }}>{t("progressiveBlur.edgeFade.readout", { mask: edgeFadeReadout() })}</Text>
            </View>
          </View>
        </Demo>
      </Section>

      <Section title={t("progressiveBlur.slices.title")} detail={t("progressiveBlur.slices.detail")}>
        <Pane style={{ padding: 16, gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Icon name="info" size={14} tint={token("muted-foreground")} />
            <Text style={{ flex: 1, fontSize: 12, lineHeight: 17, color: token("muted-foreground") }}>{t("progressiveBlur.slices.info")}</Text>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Each of={headerRows()} key="index">
              {(row, i) => (
                <View style={{ ...panel(), paddingHorizontal: 10, paddingVertical: 7, ...corners(10), gap: 2, minWidth: 92, opacity: row().meta.on ? 1 : 0.5, ...motion(MOTION.base, MOTION.ease, "opacity") }}>
                  <Text style={{ fontSize: 10.5, fontWeight: "600", color: token("foreground"), fontFamily: mono }}>
                    {row().meta.fallback ? t("progressiveBlur.slices.rowOpaque") : `#${i() + 1} · ${row().meta.blur}px`}
                  </Text>
                  <Text style={{ fontSize: 9.5, color: token("muted-foreground"), fontFamily: mono }}>
                    {row().meta.fallback ? t("progressiveBlur.slices.rowGradient") : row().meta.on ? t("progressiveBlur.slices.rowReach", { reach: row().meta.reach }) : t("progressiveBlur.slices.rowOff")}
                  </Text>
                </View>
              )}
            </Each>
          </View>
          <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}>
            {t("progressiveBlur.slices.body", { rendering: fallback() ? t("progressiveBlur.reading.fallback") : t("progressiveBlur.chips.native"), os: platform.os })}
          </Text>
        </Pane>
      </Section>
    </View>
  );
}
