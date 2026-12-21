# Edge-hugging clipped progressive ramps spec

- **WHEN** a ProgressiveBlur ramp overlays a rounded panel that is padded internally
- **THEN** the ramp's box spans the panel's outer edge (not inset by the padding), and the panel (or a dedicated clip wrapper with the same radius, overflow hidden) clips the ramp to its corners.
- **WHEN** the rail is scrolled in Components Preview
- **THEN** the top ramp softens/fades the rows under the overlaid search field (no unblurred row bleeding over or through the search), the ramps reach top/bottom/left/right edges, and the corners clip the ramp.
- **WHEN** the Linux/GPUI fallback tint is used
- **THEN** the opaque tint also spans the full edge and is clipped by the rounded container.
- **WHEN** a shell sidebar/dock/phone ramp is drawn inside or outside a floating card
- **THEN** it reaches the panel/card edge and is clipped by that surface's radius.
