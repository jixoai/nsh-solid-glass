# Change: contrast and state-class follow-ups (#69)

## Why

Issue #69 registered the non-blocking contrast follow-ups from PR #67: the
Link wrapper's hover/active opacity drops light-scheme link text below 4.5:1,
several demo/kit class strings (`selected:text-brand`, `group-selected:text-brand`,
`selected:bg-brand`, `focus:border-brand`) bypass the contrast gate's
`token("brand")` scan, the Text page's semantic colour cards still paint raw
`success`/`status-interrupted`/`destructive` ink below 4.5:1 in light, the dark
navigation active-icon probe uses a plain tile rather than the selected tile,
and the File "renamed" mark has no demo/visual evidence.

## What Changes

- Fix `Link` (brand/default/muted tones) states so rest, hover and active clear
  AA in light and dark on background/card/panel.
- Replace brand-class accents in the demo and kit class recipes (Forms calendar
  cells, Collections pagination/tree rows, kit Calendar/DatePicker classes,
  RichEditor checked task checkbox as needed) with accessible recipes (shared
  selected glass pane + foreground ink, token focus ring/edge) and update the
  contrast gate to scan class strings for raw brand/primary utilities so the
  old shapes fail.
- Route Text page semantic colour samples through `toneInk(...)`.
- Extend `scripts/check-contrast.mjs` probes: Link rest/hover/active per tone,
  navigation active icon on the real selected tile composition, focus edges,
  and class-string source rules, each with `--self-test` red paths.
- Add the missing demo evidence for the File "renamed" mark (a renamed row in
  the AI page sample) or record it explicitly as numeric-only.

## Impact

Public `src/sg/**` style fixes (Link states; possibly class recipe colours) and
demo/kit class recipe changes; no theme token, motion token or runtime pin
change. Contrast gate grows probes and self-tests.
