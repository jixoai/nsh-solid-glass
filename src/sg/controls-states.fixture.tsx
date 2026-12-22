import { mount, signal, Text, token, View } from "nsh";
import { GlassCheckbox, GlassField, GlassNumberInput, GlassOtpInput, GlassRadio, GlassRadioGroup, GlassSlider, GlassSwitch } from "./controls";

// The disabled-state fixture: every normalized control in its enabled and
// disabled shapes, one signal-backed disabled row per control, the stepper at
// min/max (spent) enabled and disabled, bare vs labeled vs detail-only switch
// rows for the divider rule, and the field/OTP/slider rows. Tests read the
// resolved styles and layout, never a style object.

const dynamic = signal(false);

function Harness() {
  return (
    <View style={{ width: 420, padding: 20, backgroundColor: token("background") }}>
      <View testID="wrap-switch-first">
        <GlassSwitch label="Switch first" detail="Opens the list" checked onChange={() => {}} first />
      </View>
      <View testID="wrap-switch-next">
        <GlassSwitch label="Switch next" detail="Follows the first" checked={false} onChange={() => {}} />
      </View>
      <View testID="wrap-switch-disabled">
        <GlassSwitch label="Switch locked" detail="Endpoint quota reached" checked disabled onChange={() => {}} first />
      </View>
      <View testID="wrap-switch-detail-first">
        <GlassSwitch detail="Detail only first copy" checked={false} accessibilityLabel="Detail only first" onChange={() => {}} first />
      </View>
      <View testID="wrap-switch-detail">
        <GlassSwitch detail="Detail only copy" checked={false} accessibilityLabel="Detail only" onChange={() => {}} />
      </View>
      <View testID="wrap-switch-bare-labelled">
        <GlassSwitch checked={false} accessibilityLabel="Bare switch" onChange={() => {}} />
      </View>
      <View testID="wrap-switch-explicit-wins">
        <GlassSwitch label="Row label" checked={false} accessibilityLabel="Explicit name" onChange={() => {}} />
      </View>
      <View testID="wrap-switch-dynamic">
        <GlassSwitch label="Switch dynamic" detail="Toggles at runtime" checked={false} disabled={dynamic()} onChange={() => {}} first />
      </View>
      <View testID="wrap-switch-bare-first">
        <GlassSwitch checked={false} onChange={() => {}} first />
      </View>
      <View testID="wrap-switch-bare-next">
        <GlassSwitch label="" checked onChange={() => {}} />
      </View>
      <View testID="wrap-switch-labelonly-first">
        <GlassSwitch label="Label only first" checked onChange={() => {}} first />
      </View>
      <View testID="wrap-switch-labelonly-next">
        <GlassSwitch label="Label only next" checked={false} onChange={() => {}} />
      </View>

      <View testID="wrap-checkbox-enabled">
        <GlassCheckbox label="Checkbox open" detail="Optional component" checked={false} onChange={() => {}} first />
      </View>
      <View testID="wrap-checkbox-disabled">
        <GlassCheckbox label="Checkbox locked" detail="Required by policy" checked disabled onChange={() => {}} first />
      </View>
      <View testID="wrap-checkbox-dynamic">
        <GlassCheckbox label="Checkbox dynamic" detail="Toggles at runtime" checked={false} disabled={dynamic()} onChange={() => {}} first />
      </View>

      <GlassRadioGroup accessibilityLabel="Plan group">
        <GlassRadio label="Radio open" detail="Billed monthly" checked={false} onChange={() => {}} />
        <GlassRadio label="Radio locked" detail="Enterprise only" checked disabled onChange={() => {}} />
        <GlassRadio label="Radio dynamic" detail="Toggles at runtime" checked={false} disabled={dynamic()} onChange={() => {}} />
      </GlassRadioGroup>

      <View testID="wrap-number-enabled">
        <GlassNumberInput value={3} onChange={() => {}} label="Number open" min={0} max={10} decrementLabel="Decrease open" incrementLabel="Increase open" />
      </View>
      <View testID="wrap-number-disabled">
        <GlassNumberInput value={3} onChange={() => {}} label="Number locked" min={0} max={10} disabled decrementLabel="Decrease locked" incrementLabel="Increase locked" />
      </View>
      <View testID="wrap-number-spent">
        <GlassNumberInput value={0} onChange={() => {}} label="Number min" min={0} max={10} decrementLabel="Decrease min" incrementLabel="Increase min" />
      </View>
      <View testID="wrap-number-spent-disabled">
        <GlassNumberInput value={0} onChange={() => {}} label="Number min locked" min={0} max={10} disabled decrementLabel="Decrease min locked" incrementLabel="Increase min locked" />
      </View>
      <View testID="wrap-number-max">
        <GlassNumberInput value={10} onChange={() => {}} label="Number max" min={0} max={10} decrementLabel="Decrease max" incrementLabel="Increase max" />
      </View>
      <View testID="wrap-number-max-disabled">
        <GlassNumberInput value={10} onChange={() => {}} label="Number max locked" min={0} max={10} disabled decrementLabel="Decrease max locked" incrementLabel="Increase max locked" />
      </View>
      <View testID="wrap-number-dynamic">
        <GlassNumberInput value={3} onChange={() => {}} label="Number dynamic" min={0} max={10} disabled={dynamic()} decrementLabel="Decrease dynamic" incrementLabel="Increase dynamic" />
      </View>
      <View testID="wrap-number-depleted">
        <GlassNumberInput value={0} onChange={() => {}} label="Number depleted" min={0} max={10} disabled={dynamic()} decrementLabel="Decrease depleted" incrementLabel="Increase depleted" />
      </View>

      <View testID="wrap-field-open">
        <GlassField value="Search" onChange={() => {}} accessibilityLabel="Field open" icon="search" />
      </View>
      <View testID="wrap-field-locked">
        <GlassField value="Search" onChange={() => {}} accessibilityLabel="Field locked" icon="search" disabled />
      </View>
      <View testID="wrap-field-dynamic">
        <GlassField value="Search" onChange={() => {}} accessibilityLabel="Field dynamic" icon="search" disabled={dynamic()} />
      </View>

      <View testID="wrap-otp-open">
        <GlassOtpInput value="123" onChange={() => {}} label="Otp open" testID="otp-open" />
      </View>
      <View testID="wrap-otp-locked">
        <GlassOtpInput value="123" onChange={() => {}} label="Otp locked" testID="otp-locked" disabled />
      </View>
      <View testID="wrap-otp-dynamic">
        <GlassOtpInput value="123" onChange={() => {}} label="Otp dynamic" testID="otp-dynamic" disabled={dynamic()} />
      </View>

      <View testID="wrap-slider-open">
        <GlassSlider value={40} onChange={() => {}} label="Slider open" />
      </View>
      <View testID="wrap-slider-locked">
        <GlassSlider value={40} onChange={() => {}} label="Slider locked" disabled />
      </View>
      <View testID="wrap-slider-dynamic">
        <GlassSlider value={40} onChange={() => {}} label="Slider dynamic" disabled={dynamic()} />
      </View>

      <View role="button" accessibilityLabel="Toggle disabled" onPress={() => dynamic.set(!dynamic())} style={{ width: 140, height: 28 }}>
        <Text>Toggle disabled</Text>
      </View>
    </View>
  );
}

mount(Harness);
