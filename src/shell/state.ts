// Demo-only shared shell state for the glass gallery. The Layout page's
// `Shell rail` readout reads the demo AppShell's live collapsed state; the
// public `AppShell` reports it through `onCollapsedChange`. Not part of the
// public layer.

import { signal } from "nsh";

/** Whether the demo glass shell's rail is collapsed (pinned off). */
export const shellCollapsed = signal(false);
