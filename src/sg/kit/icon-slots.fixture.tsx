// The icon-slot fixture: custom head/tail nodes, a string icon, loading, and
// the pill/control optical padding on the kit's Button, Btn, IconButton and
// LiquidButton. A test fixture, not an export.

import { mount, signal, Text, token, View } from "nsh";
import { Button, IconButton } from "./base";
import { LiquidButton } from "./liquid";
import { Btn } from "../ui";

const presses = signal(0);

function Mark(props: { testID: string; color?: string }) {
  return <View testID={props.testID} style={{ width: 10, height: 10, backgroundColor: props.color ?? token("brand") }} />;
}

function Gallery() {
  return (
    <View style={{ width: 940, padding: 20, gap: 12, flexDirection: "column", alignItems: "flex-start" }}>
      <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
        <Button
          testID="custom-md"
          label="Custom"
          icon={<Mark testID="mark-custom-head" />}
          iconRight={<Mark testID="mark-custom-tail" />}
          onPress={() => presses.set(presses() + 1)}
        />
      </View>
      <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
        <Button testID="string-md" label="String" icon="check" iconRight="chevron-right" />
        <Button
          testID="loading-right"
          label="Saving"
          loading
          icon={<Mark testID="mark-loading-head" />}
          iconRight={<Mark testID="mark-loading-tail" />}
        />
        <Button testID="custom-sm" label="Small" size="sm" icon={<Mark testID="mark-custom-sm" />} />
        <Button testID="custom-lg" label="Large" size="lg" icon={<Mark testID="mark-custom-lg" />} />
        <Button testID="icon-only" icon={<Mark testID="mark-icon-only" />} accessibilityLabel="Icon only" />
        <IconButton testID="icon-button-custom" icon={<Mark testID="mark-icon-button" />} accessibilityLabel="Custom icon" />
        <IconButton testID="icon-button-string" icon="refresh-cw" accessibilityLabel="Refresh" />
      </View>
      <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
        <Button testID="pill-icon-label" label="Pill label" icon="check" shape="pill" />
        <Button testID="pill-label-only" label="Pill only" shape="pill" />
        <Button testID="pill-leading" label="Pill lead" shape="pill" leading={<Mark testID="mark-pill-leading" />} />
        <Button testID="ctl-icon-label" label="Ctl label" icon="check" shape="control" />
        <Button testID="ctl-label-only" label="Ctl only" shape="control" />
      </View>
      <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
        <Button testID="sm-pill" label="Sm pill" size="sm" icon="check" shape="pill" />
        <Button testID="sm-ctl" label="Sm ctl" size="sm" icon="check" shape="control" />
        <Button testID="lg-pill" label="Lg pill" size="lg" icon="check" shape="pill" />
        <Button testID="lg-ctl" label="Lg ctl" size="lg" icon="check" shape="control" />
        <Button testID="md-pill-right" label="Right" iconRight="check" shape="pill" />
        <Button testID="pill-icon-only" icon="check" accessibilityLabel="Icon only pill" shape="pill" />
        <Button testID="ctl-icon-only" icon="check" accessibilityLabel="Icon only control" shape="control" />
      </View>
      <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
        <Btn
          testID="btn-custom"
          label="Btn"
          icon={<Mark testID="mark-btn-head" />}
          iconRight={<Mark testID="mark-btn-tail" />}
          onPress={() => presses.set(presses() + 1)}
        />
        <Btn testID="btn-string" kind="primary" label="Btn string" icon="check" iconRight="chevron-right" />
        <Btn testID="btn-sm" label="Btn sm" size="sm" icon="check" iconRight="chevron-right" />
        <Btn testID="btn-pill" label="Btn pill" shape="pill" icon="check" />
        <Btn testID="btn-pill-sm" label="Btn pill sm" size="sm" shape="pill" icon="check" />
        <Btn testID="btn-pill-label" label="Btn pill label" shape="pill" />
        <Btn testID="btn-control-label" label="Btn control" shape="control" />
      </View>
      <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
        <LiquidButton
          testID="liquid-custom"
          glass="off"
          label="Liquid custom"
          icon={<Mark testID="mark-liquid-head" />}
          iconRight={<Mark testID="mark-liquid-tail" />}
          onPress={() => presses.set(presses() + 1)}
        />
        <LiquidButton testID="liquid-pill-label" glass="off" label="Liquid pill" icon="check" />
        <LiquidButton testID="liquid-rounded-label" glass="off" shape="rounded" label="Liquid rounded" icon="check" />
        <LiquidButton testID="liquid-icon-only" glass="off" icon="check" accessibilityLabel="Liquid icon" />
        <LiquidButton testID="liquid-leading" glass="off" label="Liquid lead" leading={<Mark testID="mark-liquid-leading" />} />
      </View>
      <Text testID="slot-presses">Presses: {presses()}</Text>
    </View>
  );
}

mount(Gallery);
