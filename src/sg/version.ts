// The Solid Glass layer's own release version. `nsh.json` carries the app
// bundle version and `scripts/check-version.mjs` keeps the two in lockstep;
// the shells show this version beside the pinned nsh runtime version.

/** The public Solid Glass release version shown in the shells. */
export const SG_VERSION = "1.11.0";

/** The release tag for this version (`sg-v1.11.0`). */
export const SG_RELEASE = `sg-v${SG_VERSION}`;

/** Where the published releases live. */
export const SG_RELEASES_URL = "https://github.com/jixoai/nsh-solid-glass/releases";
