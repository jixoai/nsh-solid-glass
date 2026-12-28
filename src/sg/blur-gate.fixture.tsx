// Blur-gate readout fixture: renders whether the live host's material recipes
// carry a `backdropFilter`/`glassEffect` and which fallback decisions they
// take, so a headless test can prove Android is blur-less at every API level
// while web/macOS keep their blur. A test fixture, not an export.

import { mount, Text, View } from "nsh";
import {
  barSurface,
  backdropBlurAvailable,
  buildRows,
  control,
  field,
  floatingChrome,
  floatingSurface,
  hudSurface,
  liquidControl,
  liquidTier,
  nativeMode,
  pane,
  panel,
  popover,
  primary,
  smallWindowMaterial,
  smallWindowTier,
} from "./index";

const hasBlur = (style: object): boolean => "backdropFilter" in style && (style as { backdropFilter?: string }).backdropFilter !== undefined;
const hasGlass = (style: object): boolean => "glassEffect" in style && (style as { glassEffect?: string }).glassEffect !== undefined;
const composite = (style: object): boolean => "backgroundImage" in style && (style as { backgroundImage?: string }).backgroundImage !== undefined;

function BlurReadout() {
  const info = () => {
    const panelStyle = panel();
    const floatingStyle = floatingSurface();
    const popoverStyle = popover();
    const small = smallWindowMaterial();
    const liquid = liquidControl({ tier: liquidTier({ terminal: false }) });
    const rampBlur = buildRows({ count: 3, maxBlur: 18, dir: "top", mode: "blur" });
    return [
      `avail=${backdropBlurAvailable()}`,
      `mode=${nativeMode()}`,
      `pane=${hasBlur(pane())}`,
      `panel=${hasBlur(panelStyle)}`,
      `popover=${hasBlur(popoverStyle)}`,
      `field=${hasBlur(field())}`,
      `control=${hasBlur(control())}`,
      `bar=${hasBlur(barSurface())}`,
      `floating=${hasBlur(floatingStyle)}`,
      `chrome=${hasBlur(floatingChrome())}`,
      `primary=${hasBlur(primary())}`,
      `hud=${hasBlur(hudSurface())}`,
      `paneComposite=${composite(pane())}`,
      `panelComposite=${composite(panelStyle)}`,
      `popoverComposite=${composite(popoverStyle)}`,
      `floatingComposite=${composite(floatingStyle)}`,
      `rampLayers=${rampBlur.length}`,
      `smallTier=${smallWindowTier()}`,
      `smallBlur=${small.blur ?? "none"}`,
      `smallGlass=${small.glassEffect ?? "none"}`,
      `liquidTier=${liquidTier({ terminal: false })}`,
      `liquidBlur=${hasBlur(liquid)}`,
      `liquidGlass=${hasGlass(liquid)}`,
      `liquidComposite=${composite(liquid)}`,
    ].join(";");
  };
  return (
    <View style={{ padding: 8 }}>
      <Text testID="blur-readout">{info()}</Text>
    </View>
  );
}

mount(BlurReadout);
