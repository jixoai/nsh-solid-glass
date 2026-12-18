// The brand mark: Solid Glass's own tile, from the app icon vector.
//
// The mark is the real product asset rendered as an image, not hand-drawn
// Views: `src/sg/assets/icon.svg` lives inside the public layer and is kept
// byte-identical to the root app-icon vector `assets/icon.svg` (enforced by
// `scripts/check-icon.mjs`). The app icon
// (`assets/icon-macos.png`) is the same drawing at 1024 px with the macOS
// artwork inset; consumers can replace it through `ShellBrand.logo`.

import { Image } from "nsh";
import brandIcon from "./assets/icon.svg";

/** A Solid Glass tile at any size: the brand mark of both layouts. */
export function GlassMark(props: { size?: number; testID?: string }) {
  const size = props.size ?? 28;
  return (
    <Image
      src={brandIcon}
      testID={props.testID}
      accessible={false}
      style={{ width: size, height: size, objectFit: "contain" }}
    />
  );
}
