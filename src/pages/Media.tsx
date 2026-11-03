import { Canvas, type CanvasRenderingContext2D, Image, Shader, signal, Text, token, Video, type VideoRef, View, WebView, type WebViewRef } from "nsh";
import specimen from "../assets/glass-specimen.svg";
import { Icon } from "../sg/Icon";
import { Btn, Chip, Demo, Divider, Section } from "../sg/ui";
import { field, R } from "../sg/materials";

/** Monospace, for the code and the readouts. */
const mono = "monospace";

/** What a depth choice is called, and the radius it draws at. */
const DEPTHS = [
  { name: "panel", radius: 10, shadow: 12, lift: 4 },
  { name: "card", radius: 14, shadow: 22, lift: 10 },
  { name: "popover", radius: 18, shadow: 34, lift: 16 },
];

const LAYERS: [string, string][] = [
  ["rim", "inset 0 1px 0 · top light"],
  ["inner hairline", "inset 0 0 0 1px"],
  ["outer edge", "0 0 0 1px"],
  ["contact", "0 1px 2px"],
  ["shade", "0 12px 32px -14px"],
];

/** A first frame's note on an asset that cannot fail to decode. */
const frame = () => ({ borderRadius: R.control, overflow: "hidden" as const, backgroundColor: token("field"), boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${token("border")}` });

// ---------------------------------------------------------------------------
// The canvas recipes. Both are ordinary 2D recordings: the platform replays
// them natively, so they stay sharp at any pixel density.

/** The Solid Glass edge recipe: a card whose finish lives at its rim. */
function drawRecipe(cx: CanvasRenderingContext2D, width: number, height: number, depth: number, pointerX: number, pointerY: number) {
  const look = DEPTHS[depth] ?? DEPTHS[1];
  cx.clearRect(0, 0, width, height);

  // Light pools behind the plate: the page's ambient light, not a fill.
  const warm = cx.createRadialGradient(width * 0.18, height * 0.12, 4, width * 0.18, height * 0.12, Math.max(width, height) * 0.8);
  warm.addColorStop(0, token("brand-muted"));
  warm.addColorStop(1, "transparent");
  cx.fillStyle = warm;
  cx.fillRect(0, 0, width, height);

  const cool = cx.createRadialGradient(width * 0.86, height * 0.9, 4, width * 0.86, height * 0.9, Math.max(width, height) * 0.7);
  cool.addColorStop(0, token("glass-state"));
  cool.addColorStop(1, "transparent");
  cx.fillStyle = cool;
  cx.fillRect(0, 0, width, height);

  const padX = Math.max(34, width * 0.1);
  const padY = 30;
  const x = padX;
  const y = padY;
  const cw = width - padX * 2;
  const ch = height - padY * 2 - 22;
  const radius = look.radius;

  // Shade under the plate: thickness is depth. One pass, so the translucent
  // card is filled once and keeps its token's opacity.
  cx.save();
  cx.shadowColor = token("glass-shade");
  cx.shadowBlur = look.shadow;
  cx.shadowOffsetY = look.lift;
  cx.fillStyle = token("card");
  cx.beginPath();
  cx.roundRect(x, y, cw, ch, radius);
  cx.fill();
  cx.restore();

  // Inside the plate: a neutral fill, one sheen, and one moving highlight.
  cx.save();
  cx.beginPath();
  cx.roundRect(x, y, cw, ch, radius);
  cx.clip();

  const sheen = cx.createLinearGradient(x, y, x + cw, y + ch);
  sheen.addColorStop(0, token("glass-rim"));
  sheen.addColorStop(0.42, "transparent");
  sheen.addColorStop(1, token("glass-inner"));
  cx.fillStyle = sheen;
  cx.fillRect(x, y, cw, ch);

  if (pointerX >= 0 && pointerY >= 0) {
    const glow = cx.createRadialGradient(pointerX, pointerY, 2, pointerX, pointerY, Math.max(70, cw * 0.28));
    glow.addColorStop(0, token("brand-muted"));
    glow.addColorStop(1, "transparent");
    cx.fillStyle = glow;
    cx.fillRect(x, y, cw, ch);
  }

  // Three swatches: clear glass, a hairline, and a tint of ink.
  const cy = y + ch * 0.38;
  const cx0 = x + cw * 0.22;
  cx.beginPath();
  cx.arc(cx0, cy, 30, 0, Math.PI * 2);
  cx.fillStyle = token("glass-control");
  cx.fill();
  cx.strokeStyle = token("glass-control-rim");
  cx.lineWidth = 1.5;
  cx.stroke();

  cx.beginPath();
  cx.arc(cx0 + 72, cy, 24, 0, Math.PI * 2);
  cx.strokeStyle = token("glass-edge");
  cx.stroke();

  cx.beginPath();
  cx.arc(cx0 + 128, cy, 14, 0, Math.PI * 2);
  cx.fillStyle = token("brand-muted");
  cx.fill();
  cx.strokeStyle = token("brand");
  cx.lineWidth = 1;
  cx.stroke();

  // A spectrum bar: one gradient across a face is the only gradient allowed.
  const barX = x + 28;
  const barY = y + ch - 46;
  const barW = Math.max(80, cw - 56);
  const spectrum = cx.createLinearGradient(barX, 0, barX + barW, 0);
  spectrum.addColorStop(0, token("brand-muted"));
  spectrum.addColorStop(0.45, token("brand"));
  spectrum.addColorStop(0.78, token("status-done"));
  spectrum.addColorStop(1, "transparent");
  cx.fillStyle = spectrum;
  cx.beginPath();
  cx.roundRect(barX, barY, barW, 10, 5);
  cx.fill();

  // Hairlines under the bar: the hairline, the edge, the inner rim.
  const lines: string[] = [token("border"), token("glass-edge"), token("glass-inner")];
  for (let i = 0; i < lines.length; i++) {
    cx.fillStyle = lines[i];
    cx.beginPath();
    cx.roundRect(barX, barY + 20 + i * 10, Math.max(60, barW * (1 - i * 0.24)), 2, 1);
    cx.fill();
  }
  cx.restore();

  // The finish at the edge: rim, inner hairline, outer edge, bottom shade.
  const rim = cx.createLinearGradient(x, y, x, y + ch);
  rim.addColorStop(0, token("glass-rim"));
  rim.addColorStop(0.5, "transparent");
  cx.strokeStyle = rim;
  cx.lineWidth = 1.5;
  cx.beginPath();
  cx.roundRect(x + 0.75, y + 0.75, cw - 1.5, ch - 1.5, radius);
  cx.stroke();

  cx.strokeStyle = token("glass-inner");
  cx.lineWidth = 1;
  cx.beginPath();
  cx.roundRect(x + 5, y + 5, cw - 10, ch - 10, Math.max(4, radius - 4));
  cx.stroke();

  cx.strokeStyle = token("glass-edge");
  cx.beginPath();
  cx.roundRect(x + 0.5, y + 0.5, cw - 1, ch - 1, radius);
  cx.stroke();

  const under = cx.createLinearGradient(x, y + ch, x, y + ch * 0.62);
  under.addColorStop(0, token("glass-shade"));
  under.addColorStop(1, "transparent");
  cx.strokeStyle = under;
  cx.lineWidth = 1.5;
  cx.beginPath();
  cx.roundRect(x + 0.75, y + 0.75, cw - 1.5, ch - 1.5, radius);
  cx.stroke();

  // A caption drawn in the canvas, so the whole specimen is one recording.
  cx.font = "600 11px system-ui";
  cx.fillStyle = token("muted-foreground");
  cx.textAlign = "left";
  cx.textBaseline = "alphabetic";
  cx.fillText(`${look.name} · r${radius} · blur 26`, x, height - 12);
  cx.textAlign = "right";
  cx.fillText(`${LAYERS.length} layers · one state`, x + cw, height - 12);
}

/** A gradient field in WGSL: three soft pools of light, value noise, a
 * pointer light. `nsh.time` animates it on the GPU, with no JS per frame. */
const FIELD = /* wgsl */ `
struct Uniforms { a: vec4f, b: vec4f, pointer: vec2f, phase: f32 }

fn hash(p: vec2f) -> f32 {
  let q = bitcast<vec2u>(vec2i(floor(p)));
  var h = (q.x * 1597334677u) ^ (q.y * 3812015801u);
  h = h * 1664525u + 1013904223u;
  h = (h ^ (h >> 16u)) * 2246822519u;
  h = h ^ (h >> 13u);
  return f32(h >> 8u) / 16777216.0;
}

fn noise(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2f(1.0, 0.0)), u.x),
             mix(hash(i + vec2f(0.0, 1.0)), hash(i + vec2f(1.0, 1.0)), u.x), u.y);
}

fn fbm(p0: vec2f) -> f32 {
  var p = p0;
  var v = 0.0;
  var amp = 0.5;
  for (var i = 0; i < 4; i++) {
    v += amp * noise(p);
    p = p * 2.03 + vec2f(1.7, 9.2);
    amp *= 0.5;
  }
  return v;
}

fn orb(p: vec2f, c: vec2f, size: f32) -> f32 {
  let d = p - c;
  return exp(-dot(d, d) / (size * size));
}

fn shade(uv: vec2f) -> vec4f {
  let aspect = vec2f(nsh.size.x / max(nsh.size.y, 1.0), 1.0);
  let p = uv * aspect;
  let t = nsh.time * 0.22 + uniforms.phase;

  // Three large, slow lights; the pointer leads a fourth.
  var light = vec3f(0.0);
  light += uniforms.a.rgb * orb(p, vec2f(0.28 + 0.14 * sin(t), 0.32 + 0.12 * cos(t * 0.8)) * aspect, 0.34) * 1.1;
  light += uniforms.b.rgb * orb(p, vec2f(0.74 + 0.12 * cos(t * 0.6), 0.68 + 0.14 * sin(t * 0.9)) * aspect, 0.40);
  light += uniforms.a.rgb * orb(p, vec2f(0.16, 0.82 + 0.08 * sin(t * 0.5 + 2.0)) * aspect, 0.30) * 0.5;
  light += uniforms.b.rgb * orb(p, uniforms.pointer * aspect, 0.22) * 0.9;

  // A little grain, then a vignette: the picture sits in its frame.
  let grain = (hash(uv * nsh.size * nsh.scale + uniforms.phase) - 0.5) * 0.05;
  let vig = max(1.0 - 0.55 * dot(uv - 0.5, uv - 0.5) * 2.2, 0.0);
  let base = vec3f(0.03, 0.03, 0.042);
  var color = base + (vec3f(1.0) - exp(-light * 1.35)) * 0.92;
  color = color * vig + vec3f(grain + (fbm(p * 2.6 + t) - 0.5) * 0.018);
  return vec4f(color, 1.0);
}`;

// ---------------------------------------------------------------------------
// The web view's page. It is inline HTML, so no network is involved; its
// colours come from the theme's tokens, so it follows a light/dark switch.

const webPage = (nonce: number) => `<!doctype html>
<html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  html, body { margin: 0; height: 100%; }
  body { display: flex; align-items: center; justify-content: center; background: transparent; font-family: -apple-system, system-ui, sans-serif; }
  .card { width: calc(100% - 36px); box-sizing: border-box; padding: 16px; border-radius: 14px; border: 1px solid ${token("glass-edge")}; background: ${token("card")}; color: ${token("card-foreground")}; box-shadow: inset 0 1px 0 ${token("glass-rim")}, 0 12px 32px -14px ${token("glass-shade")}; }
  h3 { margin: 0 0 6px; font-size: 14px; font-weight: 600; }
  p { margin: 0 0 12px; font-size: 12px; line-height: 1.5; color: ${token("muted-foreground")}; }
  button { height: 32px; padding: 0 14px; border: 0; border-radius: 9px; background: ${token("primary")}; color: ${token("primary-foreground")}; font-family: inherit; font-size: 12px; font-weight: 600; }
  .pill { display: inline-block; margin-left: 8px; padding: 1px 8px; border-radius: 999px; border: 1px solid ${token("border")}; font-size: 10px; font-weight: 500; color: ${token("muted-foreground")}; }
  .got { margin-top: 10px; padding: 8px 10px; border-radius: 9px; border: 1px solid ${token("border")}; background: ${token("field")}; font-size: 11px; color: ${token("muted-foreground")}; }
</style></head><body>
  <div class="card">
    <h3>An inline page<span class="pill">html</span></h3>
    <p>Drawn by the platform's web engine inside a glass frame. Messages cross both ways.</p>
    <button onclick="window.nsh.postMessage('hello from the web view · ${nonce}')">Post to the app</button>
    <div class="got" id="got">No message from the app yet.</div>
  </div>
  <script>
    window.addEventListener("message", (event) => {
      document.getElementById("got").textContent = "From the app: " + event.data;
    });
  </script>
</body></html>`;

export function MediaPage() {
  const loaded = signal("—");
  const failed = signal("");

  const depth = signal(1);
  const handX = signal(-1);
  const handY = signal(-1);

  const phase = signal(0);
  const fieldX = signal(0.5);
  const fieldY = signal(0.5);
  const shaderPaused = signal(false);
  let fieldSize = { width: 1, height: 1 };

  const nonce = signal(1);
  const message = signal("—");
  const sent = signal(0);
  let web!: WebViewRef;
  const videoPaused = signal(true);
  const videoState = signal("loading");
  const videoLength = signal(0);
  let video!: VideoRef;

  const look = () => DEPTHS[depth()] ?? DEPTHS[1];

  return (
    <View style={{ gap: 26 }}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>Media</Text>
        <Text style={{ fontSize: 13.5, color: token("muted-foreground") }}>
          An asset, a canvas that draws the edge recipe, a WGSL shader, and the two embedded engines. Every visual below is drawn live.
        </Text>
        <View style={{ flexDirection: "row", gap: 8, paddingTop: 2 }}>
          <Chip label="Image" tone="outline" />
          <Chip label="Canvas" tone="outline" />
          <Chip label="Shader" tone="outline" />
          <Chip label="Video" tone="outline" />
          <Chip label="WebView" tone="outline" />
        </View>
      </View>

      <Section title="Image" detail="A bundled SVG asset: imported by the bundler, decoded off the main thread, sharp at every size.">
        <Demo
          title="A plate of glass"
          detail="The asset is neutral grey, so a theme token can tint it without a second file."
          right={<Chip label={failed() ? failed() : loaded() === "—" ? "decoding" : `${loaded()} pt`} tone={failed() ? "destructive" : "secondary"} />}
        >
          <View style={{ alignItems: "center", paddingVertical: 2 }}>
            <View style={{ width: "100%", maxWidth: 620, aspectRatio: 16 / 10, ...frame() }}>
              <Image
                src={specimen}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
                onLoad={({ size }) => loaded.set(`${Math.round(size.width)} × ${Math.round(size.height)}`)}
                onError={({ message: why }) => failed.set(why)}
              />
            </View>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Icon name="image" size={13} tint={token("muted-foreground")} />
            <Text style={{ flex: 1, fontSize: 11, color: token("muted-foreground"), fontFamily: mono }}>src/assets/glass-specimen.svg</Text>
            <Chip label="bundled" tone="outline" />
            <Chip label="SVG" tone="secondary" />
          </View>
        </Demo>

        <Demo title="Fit and tint" detail="Four views of one asset: resizeMode, then tintColor with two theme tokens.">
          <View style={{ flexDirection: "row", gap: 12 }}>
            <Each
              of={[
                { label: "cover", fit: "cover" as const, tint: undefined as string | undefined },
                { label: "contain", fit: "contain" as const, tint: undefined as string | undefined },
                { label: "tint · brand", fit: "cover" as const, tint: token("brand") },
                { label: "tint · status-done", fit: "cover" as const, tint: token("status-done") },
              ]}
            >
              {(tile) => (
                <View style={{ flex: 1, gap: 7 }}>
                  <View style={{ height: 104, ...frame(), borderRadius: 11 }}>
                    <Image src={specimen} style={{ width: "100%", height: "100%", objectFit: tile().fit, tintColor: tile().tint }} />
                  </View>
                  <Text style={{ fontSize: 10.5, color: token("muted-foreground"), fontFamily: mono, textAlign: "center" }}>{tile().label}</Text>
                </View>
              )}
            </Each>
          </View>
          <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}>
            The asset is 640 × 400 points. Its strokes are grey over transparent, so tinting recolours the plate and leaves the edge recipe readable.
          </Text>
        </Demo>
      </Section>

      <Section title="Canvas" detail="One 2D recording per frame: rounded rect, layered strokes, shadows and a gradient — the Solid Glass edge recipe.">
        <Demo
          title="The edge recipe, drawn"
          detail="Depth is thickness: pick a pane and the drawing follows."
          right={<Chip label={`${look().name} · r${look().radius}`} tone="secondary" />}
        >
          <View style={{ flexDirection: "row", gap: 14, alignItems: "stretch" }}>
            <View style={{ flex: 1, height: 330, ...field(), borderRadius: R.control, overflow: "hidden" }}>
              <Canvas
                style={{ width: "100%", height: "100%" }}
                onStartShouldSetResponder={() => true}
                onResponderGrant={(e) => {
                  handX.set(e.locationX);
                  handY.set(e.locationY);
                  return true;
                }}
                onResponderMove={(e) => {
                  handX.set(e.locationX);
                  handY.set(e.locationY);
                }}
                onResponderRelease={() => {
                  handX.set(-1);
                  handY.set(-1);
                }}
                draw={(cx, { width, height }) => drawRecipe(cx, width, height, depth(), handX(), handY())}
              />
            </View>
            <View style={{ width: 252, gap: 10 }}>
              <Text style={{ fontSize: 11, fontWeight: "600", letterSpacing: 0.6, color: token("muted-foreground") }}>THICKNESS</Text>
              <View style={{ flexDirection: "row", gap: 6 }}>
                <Each of={DEPTHS}>
                  {(item, i) => (
                    <Btn
                      size="sm"
                      kind={depth() === i() ? "primary" : "secondary"}
                      label={item().name}
                      onPress={() => depth.set(i())}
                      style={{ flex: 1 }}
                    />
                  )}
                </Each>
              </View>
              <View style={{ gap: 0 }}>
                <Each of={LAYERS}>
                  {(layer, i) => (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 7, borderTopWidth: i() === 0 ? 0 : 1, borderTopColor: token("border") }}>
                      <View style={{ width: 3, height: 16, borderRadius: 999, backgroundColor: i() < 2 ? token("glass-rim") : i() === 2 ? token("glass-edge") : i() === 3 ? token("glass-contact") : token("glass-shade") }} />
                      <Text style={{ width: 92, fontSize: 11, color: token("foreground") }}>{layer()[0]}</Text>
                      <Text style={{ flex: 1, fontSize: 9.5, color: token("muted-foreground"), fontFamily: mono }}>{layer()[1]}</Text>
                    </View>
                  )}
                </Each>
              </View>
              <Divider />
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Icon name="hand" size={13} tint={token("muted-foreground")} />
                <Text style={{ flex: 1, fontSize: 11, lineHeight: 16, color: token("muted-foreground") }}>Press or drag across the canvas: the highlight follows the pointer and the drawing is recorded again.</Text>
              </View>
            </View>
          </View>
        </Demo>
      </Section>

      <Section title="Shader" detail="A WGSL `shade(uv)` function compiled by the runtime and drawn on the GPU, under its children.">
        <Demo
          title="A gradient field"
          detail="Three soft pools of light, value noise, and a pointer light; nsh.time animates it with no JS per frame."
          right={<Chip label="WGSL · live" tone="secondary" />}
        >
          <View style={{ flexDirection: "row", gap: 14, alignItems: "stretch" }}>
            <View style={{ flex: 1, height: 250, borderRadius: R.control, overflow: "hidden", backgroundColor: token("background") }}>
              <Shader
                source={FIELD}
                paused={shaderPaused()}
                uniforms={{ a: token("brand"), b: token("status-done"), pointer: [fieldX(), fieldY()], phase: phase() * 0.8 }}
                style={{ width: "100%", height: "100%", borderRadius: R.control }}
                onLayout={({ bounds }) => (fieldSize = bounds.size)}
                onStartShouldSetResponder={() => true}
                onResponderGrant={(e) => {
                  fieldX.set(e.locationX / Math.max(1, fieldSize.width));
                  fieldY.set(e.locationY / Math.max(1, fieldSize.height));
                  return true;
                }}
                onResponderMove={(e) => {
                  fieldX.set(e.locationX / Math.max(1, fieldSize.width));
                  fieldY.set(e.locationY / Math.max(1, fieldSize.height));
                }}
              />
            </View>
            <View style={{ width: 252, gap: 10 }}>
              <Text style={{ fontSize: 12, lineHeight: 18, color: token("foreground") }}>
                The runtime compiles the source once and draws it at the screen's scale. The pointer and the phase are uniforms; the clock is native.
              </Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Btn size="sm" kind="secondary" icon={shaderPaused() ? "play" : "pause"} label={shaderPaused() ? "Play" : "Pause"} onPress={() => shaderPaused.set(!shaderPaused())} />
                <Btn size="sm" kind="secondary" icon="refresh-cw" label="Advance" onPress={() => phase.set(phase() + 1)} />
                <Chip label={`phase ${phase() % 4}`} tone="outline" />
              </View>
              <Divider />
              <Text style={{ fontSize: 10.5, lineHeight: 16, color: token("muted-foreground"), fontFamily: mono }}>{"fn shade(uv: vec2f) -> vec4f"}</Text>
              <Text style={{ fontSize: 10.5, lineHeight: 16, color: token("muted-foreground"), fontFamily: mono, opacity: 0.7 }}>{"struct Uniforms { a, b, pointer, phase }"}</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Icon name="hand" size={13} tint={token("muted-foreground")} />
                <Text style={{ flex: 1, fontSize: 11, lineHeight: 16, color: token("muted-foreground") }}>Drag across the field: a fourth light follows the pointer.</Text>
              </View>
            </View>
          </View>
        </Demo>
      </Section>

      <Section title="Video and WebView" detail="The platform's own media player and web engine, framed as panes.">
        <View style={{ flexDirection: "row", gap: 14, alignItems: "stretch" }}>
          <Demo
            title="WebView"
            detail="Inline HTML; messages cross both ways through the ref."
            right={<Chip label="inline html" tone="outline" />}
            style={{ flex: 1 }}
          >
            <View style={{ height: 232, ...frame(), backgroundColor: token("background") }}>
              <WebView
                ref={web}
                html={webPage(nonce())}
                scrollable={false}
                style={{ width: "100%", height: "100%", backgroundColor: token("background") }}
                onMessage={(e) => message.set(e.data)}
              />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Icon name="message-circle" size={13} tint={token("muted-foreground")} />
              <Text style={{ flex: 1, fontSize: 10.5, color: token("muted-foreground"), fontFamily: mono, numberOfLines: 1 }}>{message()}</Text>
              <Btn
                size="sm"
                kind="ghost"
                icon="send-horizontal"
                label="Post"
                onPress={() => {
                  sent.set(sent() + 1);
                  web.postMessage(`hello from the app · ${sent()}`);
                }}
              />
              <Btn size="sm" kind="ghost" icon="refresh-cw" label="Reload" onPress={() => web.reload()} />
            </View>
            <Text style={{ fontSize: 11, lineHeight: 16, color: token("muted-foreground") }}>
              Page → app messages arrive in <Text style={{ fontFamily: mono, fontSize: 11 }}>onMessage</Text>; the ref's <Text style={{ fontFamily: mono, fontSize: 11 }}>postMessage</Text> travels back as a <Text style={{ fontFamily: mono, fontSize: 11 }}>message</Text> event.
            </Text>
          </Demo>

          <Demo
            title="Video"
            detail="A remote CC0 clip; the player is native, the chrome is ours."
            right={<Chip label={videoState() === "failed" ? "unavailable" : videoPaused() ? "paused" : "playing"} tone={videoState() === "failed" ? "destructive" : "outline"} />}
            style={{ flex: 1 }}
          >
            <View style={{ height: 232, ...frame(), backgroundColor: token("background") }}>
              <Video
                ref={video}
                src="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"
                paused={videoPaused()}
                muted
                repeat
                style={{ width: "100%", height: "100%", backgroundColor: token("background"), objectFit: "cover" }}
                onLoad={(e) => {
                  videoState.set("ready");
                  videoLength.set(e.duration);
                }}
                onError={() => videoState.set("failed")}
              />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Btn
                size="sm"
                kind="secondary"
                icon={videoPaused() ? "play" : "pause"}
                label={videoPaused() ? "Play" : "Pause"}
                onPress={() => videoPaused.set(!videoPaused())}
              />
              <Text style={{ flex: 1, fontSize: 10.5, color: token("muted-foreground"), fontFamily: mono }}>
                {videoState() === "loading" ? "loading…" : videoState() === "failed" ? "no signal" : `ready · ${videoLength().toFixed(1)} s`}
              </Text>
              <Btn size="sm" kind="ghost" icon="rotate-ccw" label="Restart" onPress={() => video.seek(0)} />
              <Chip label="muted · loop" tone="secondary" />
            </View>
            <Text style={{ fontSize: 11, lineHeight: 16, color: token("muted-foreground") }}>
              The demo ships no clip, so this tile streams a sample from the network. The player is in the runtime; the media is not bundled.
            </Text>
          </Demo>
        </View>
      </Section>
    </View>
  );
}
