// The brand mark: Solid Glass's own tile, from the app icon vector.
//
// The mark is the real product asset rendered as an image, not hand-drawn
// Views. It is inlined as a data URI in `src/sg/assets/icon.ts` instead of
// importing a file asset: nsh rejects asset files outside the app root, which
// breaks consumers that vendor this repo as an out-of-root submodule (app root
// `web/`, submodule at `third_party/nsh-solid-glass`; issue #46). The TS module is
// generated from the canonical `assets/icon.svg` and kept byte-identical by
// `scripts/check-icon.mjs`; regenerate it with `node scripts/gen-icon-data.mjs`
// when the artwork changes. The app icon (`assets/icon-macos.png`) is the same
// drawing at 1024 px with the macOS artwork inset; consumers can replace the
// mark through `ShellBrand.logo`.

import { Image } from "nsh";
import { BRAND_ICON_SRC } from "./assets/icon";

/** A Solid Glass tile at any size: the brand mark of both layouts. */
export function GlassMark(props: { size?: number; testID?: string }) {
  const size = props.size ?? 28;
  return (
    <Image
      src={BRAND_ICON_SRC}
      testID={props.testID}
      accessible={false}
      style={{ width: size, height: size, objectFit: "contain" }}
    />
  );
}
