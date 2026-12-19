# Mobile follow-up: phone bar, narrow rows and side safe areas

Follow-up on `fix/mobile-320-polish` (PR #48). The 320/390 gates were green but the
independent review and the 320 vision pass still found readable-but-broken rows:
the bar cut the page title at 320, the Detail install path broke mid-word, the
Forms team wrapped 3 + 1, and fixed label columns squeezed their body text to a
few characters on Coverage, Platform, Navigation, Text & Type and Editors. The
landscape notch was also ignored on both layouts.

This change:

- Keeps only the brand mark in the phone bar so the page title keeps its width.
- Stacks the Detail info rows at phone width and clamps the install path to one
  line with a middle ellipsis.
- Makes the Forms avatar team a 2 × 2 block below 330 pt.
- Stacks the fixed-label rows at phone width on Coverage, Platform, Navigation,
  Text & Type and the Editors diff meta; the diff opens unified and drops the
  split control (and hunk action labels) on a phone.
- Applies left/right safe-area insets to both public layouts: the rail/sidebar
  widens instead of hiding under a landscape notch, and the bar, content column,
  dock and mobile nav keep clear of it.
- Adds targeted layout tests to `src/pages/mobile.test.tsx` and a landscape test
  to `src/sg/native-shell.test.tsx`; the 320/390/768 overflow sweeps stay strict.

No new public component and no token change. Desktop layouts are unchanged
(insets are 0, and every stacking rule is container-query gated).
