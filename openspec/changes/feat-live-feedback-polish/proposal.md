# Live feedback polish (#44, #34 follow-up)

Owner feedback from the live `sg-v1.2.2` site, recorded as issue #44 and addressed in `sg-v1.3.0`:

- Show the Solid Glass release version beside the nsh runtime version (releases already exist on GitHub).
- Animate progress steps by default, theme data-table headers for light/dark, fix AvatarGroup ring/overlap against the reference, support all toast placements, balance FluidHighlight padding.
- Split Motion out of Component Kit into its own page under Primitives.
- Upgrade the runtime pin to nsh 0.10.1.
- Back the measurable rules with gates: `check-version.mjs`, `check-kit-contracts.mjs`, geometry/theme tests.

Later feedback in the same cycle:

- Collections page polish: trace the shadcn/ui and nsh/base reference components and rebuild the showcase with clearer hierarchy, a real manifest summary, a unified themed table band, search/filter/bulk queue actions, richer queue/empty/loading/carousel states and container-width responsiveness.
- Mobile experience: remove overflow at phone widths with a reusable container-width query pattern (measures the container, not just the window) applied across shell, preview and pages.
- Review follow-ups: complete AI Elements localization props, barrel-derived kit coverage, INTEGRATION contract/capability docs, light-theme effects contrast, motion page layout and regression tests.
