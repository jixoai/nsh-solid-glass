# Change: fix stale Android blur/glass claims in current-tree docs and gate comments

On top of `sg-v2.10.0`. PR #179 (`fix-shell-android-back-fallback`) made Android
blur-less at every API level in nsh 0.11.1 (longbridge/nsh#8715) and PR #180
aligned SmallWindow, but several **current-tree** paragraphs, tables and gate
comments still describe the pre-#179 world (Android API 31+ blur, Android 13+
native Liquid Glass tier, "CSS on web/Windows/Android", "Android uses a system
material and approximates the radius", HUD "Android API 31 gate kept as an
explicit version check"). Frozen historical notes stay verbatim.

## Why

- `AGENTS.md`: HUD paragraph says "Linux/terminal/Android below API 31 (Android
  12)/Windows 10 or GPUI opt-outs ... Android API 31+ keeps the surface blur
  with no host band"; "Masked backdrop blur is native" says "Android uses a
  system material and approximates the radius"; the floating-canvas fallback
  sentence lists Android among `floatingChrome()` tint+blur; the phone-nav
  ramp sentence omits Android from the opaque fallback list.
- `INTEGRATION.md`: HUD platform-material paragraph and matrix repeat the
  Android API 31 claims; the liquid controls tier table gives `interactive` to
  "Android API 33+ (13+)" and "Android 13+ (API 33+)" rows; "CSS on
  web/Windows/Android" in the sidebar edge blur paragraph; the Shell fallback
  paragraph says token fill + backdropFilter on Android.
- `research/liquid-glass.md`: the nsh type-doc quote (docs-level, can stay
  attributed to the nsh docs) is fine, but the feasibility tier A table,
  section 6 matrix (`Android 13+` row: system blur, Tier A), and section 8
  test plan (`liquidTier()` iOS 26/25, macOS 26/27, Android API 33/32) describe
  the old tier.
- `research/reactbits.md`: the Android row says "blur is best-effort where the
  backend draws the filter" without the nsh 0.11.1 blur-less boundary.
- `scripts/check-kit-contracts.mjs` rule (x) header comment says
  "`backdropBlurAvailable` returns false on Android below API 31 (the system
  blur material starts there)" and "reverted Android API gate" — the shipped
  rule actually rejects any Android version gate.

## What changes

Docs/comment-only, no `src/sg/**` code, no theme/motion/runtime/version change,
no test-count change (715 tests / 77 files, contract gate 713 self-checks: 705 + 1 docs probe + 8 self-test cases; the guard was tightened in review round 1).

- Correct every **current-tree** Android blur/glass statement to the shipped
  policy: Android is blur-less and glass-less at every API level in nsh 0.11.1
  (longbridge/nsh#8715), opaque token fills, no `backdropFilter`/`glassEffect`,
  `SmallWindowTier`/`liquidTier` fallback.
- Keep historical migration notes and archived OpenSpec verbatim.
- Add a contract-gate self-check (or extend the existing rule (x) discovery)
  that scans current-tree docs for stale Android blur/glass claims so they
  cannot reappear: reject `Android API 31`, `Android 13+` (as a Liquid tier
  claim), `blur from API 31`, `CSS on web/Windows/Android` in `AGENTS.md`,
  `INTEGRATION.md`, `research/**` (excluding archived/frozen sections), while
  allowing lines that mention `nsh#8715` or blur-less/fallback/opaque.
- Fix `scripts/check-kit-contracts.mjs` rule (x) header comment.
- Update `AGENTS.md`/`INTEGRATION.md` screenshots evidence line only if needed
  (screenshots unchanged; note the pending recapture).

## Out of scope

- No runtime code change; no new tag/release (docs-only patch goes into the
  next release notes or as a docs commit on main).
- README ×12 screenshots recapture (blocked on the screen being unlocked;
  Owner screen-share rule: app/window screenshots only).
