// The brand mark at its default and a custom size: render evidence that the
// inline data URI is drawn through nsh's Image, not a file asset.
import { mount, token, View } from "nsh";
import { GlassMark } from "./brand";

function BrandFixture() {
  return (
    <View style={{ width: 200, height: 120, padding: 20, gap: 12, backgroundColor: token("background") }}>
      <GlassMark testID="brand-default" />
      <GlassMark size={48} testID="brand-large" />
    </View>
  );
}

mount(BrandFixture);
