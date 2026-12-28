// Central backdrop-blur gate for the public Solid Glass layer.
//
// nsh 0.11.1 draws `backdropFilter` on macOS, iOS, web and Windows, and on
// Linux/GTK or a terminal draws none. Android is blur-less at every API level
// in this runtime: on nsh 0.11.1 every Android view with a backdrop blur (or
// `glassEffect`) allocates hundreds of MB of native heap and lowmemorykiller
// kills the app (longbridge/nsh issue 8715), so Solid Glass omits blur, glass
// materials and blur ramps there until nsh fixes the bug and the pin moves.
// Linux/GTK and terminals are blur-less for their own reasons (no filter draw,
// cells). Surfaces composited to opaque tokens stay readable on every
// blur-less host.

import { platform, token, type ViewStyle } from "nsh";

/** Whether `os`/`idiom` cannot draw a backdrop blur: Linux/GTK, Android at
 * every API level in nsh 0.11.1 (longbridge/nsh issue 8715), or a terminal. Pure,
 * for host-option helpers. */
export function blurBlocked(os: string | undefined, idiom?: string): boolean {
  return os === "linux" || os === "android" || idiom === "terminal";
}

/** Whether the live host cannot draw a backdrop blur. Outside a mounted app
 * (unit tests reading a recipe) the authored blur is kept. */
export function liveBlurBlocked(): boolean {
  try {
    return blurBlocked(platform.os, platform.idiom);
  } catch {
    return false;
  }
}

/** The `backdropFilter` fragment when the live host draws blur, `{}` when it
 * is blur-less (Android/Linux/terminal). Spread into a style object. */
export function blurStyle(blur: string | undefined): { backdropFilter?: string } {
  return blur && !liveBlurBlocked() ? { backdropFilter: blur } : {};
}

/** A surface fill with its blur: on a blur-capable host the token `fill` and
 * the backdrop blur; on a blur-less host `fill` composited over the opaque
 * `background` and no `backdropFilter`, so text stays readable. */
export function surfaceStyle(fill: string, blur?: string): { backgroundColor: string; backgroundImage?: string; backdropFilter?: string } {
  if (liveBlurBlocked()) return { backgroundColor: token("background"), backgroundImage: `linear-gradient(${fill}, ${fill})` };
  return { backgroundColor: fill, ...(blur ? { backdropFilter: blur } : {}) };
}

/** An opaque solid fill on a blur-less host, the authored color otherwise. */
export function opaqueOr<T>(blocked: T, authored: T): T {
  return liveBlurBlocked() ? blocked : authored;
}

/** Type-only re-export guard: keeps `ViewStyle` in the public typings. */
export type _BlurGatedStyle = ViewStyle;
