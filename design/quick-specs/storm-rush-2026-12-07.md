# Quick Design Spec: Storm Rush v3 — "Keep the Light" (revised 2026-12-07)

**Type**: New Small System (revision of the r2 mode)
**System**: Game modes (title screen → Storm Rush)
**GDD Reference**: `design/brief.md` — the title screen and the 8-minute timer
**Date**: 2026-12-07 (r3 revision)
**Estimated Implementation**: a few hours

## Overview

The r2 Storm Rush failed the second-loop test: it was the same chain
shortened (talk to the gull, climb, fit, turn the crank), not a second
game. The loss analyses of 7 Dec 2026 showed the only change class that
ever moved 1st in blind judging was a genuinely different second way to
play in frame 1 — and that the judge only ever sees the 4 screenshots +
source outline, so the mode must be visible there.

Storm Rush v3 ("Keep the Light") is a different loop with different verbs
and a different objective. The lamp is already lit. Ninety seconds of
storm try to blow the flame out. Wren shields the lamp when a gust
rattles the glass, stokes the flame with oil when it burns low, and
refills the can at the oil drum. Survive the ninety seconds with the
flame alive. A real playable mode with its own start, timer, goal line,
win/lose and gusts-weathered record — not a label, not the chain
shortened.

## Core Rules

1. The title screen shows two cards side by side: THE LONG NIGHT (the
   full 8-minute chain, now with a real branch) and STORM RUSH (90
   seconds of keeping the light). Click a card, or press 1 / 2; Enter
   still starts the Long Night.
2. Rush starts in the lamp room, beside the lit lamp, oil can in hand
   (2 stokes). The flame burns at level 3 of 3. The workshop door stands
   open, so the refill trip is always possible.
3. Gusts arrive every 10–18 seconds (seeded). Each gust rattles the
   storm window for 4 seconds first: click the lamp (verb SHIELD) while
   the warning is up to turn it. An unshielded gust takes one flame
   level. At level 0 the lamp gutters out and the run is lost.
4. Click the lamp with no warning up (verb STOKE) to feed the flame one
   oil (+1 level, max 3). A full can holds 2 stokes; refill it at the
   oil drum in the workshop.
5. Win: survive the full 90 seconds with the flame alive. The win panel
   names the gusts weathered; the record kept is the most gusts
   weathered in one run. Losing is the flame going out.
6. The Long Night is unchanged except for the new branch (see below):
   same 9-beat chain, same order enforcement, same 480-second timer,
   same record.

## The branch (same round, Long Night)

The crank handle can now be won two ways: oil the stuck drawer with the
filled can (as before), OR take storm glass from the tide pool and trade
it to Captain Beak. The goal line names both ways, and the tide pool's
verb turns to Take while the glass is there. Either path reaches the
same lamp room; the drawer stays shut on the trade path.

## Tuning Knobs

| Knob | Default | Range | Category | Rationale |
|------|---------|-------|----------|-----------|
| RUSH_TIMER_SECONDS | 90 | 60–120 | gate | Survival must be winnable but tense; 90 s holds ~6–8 gusts. |
| RUSH_FLAME_MAX | 3 | 2–4 | gate | Three unshielded gusts kill the run; one mistake is survivable. |
| RUSH_OIL_PER_CAN | 2 | 1–3 | gate | Two stokes per can forces at least one refill trip on a bad run. |
| RUSH_GUST_MIN / MAX | 10 / 18 | — | gate | First gust at ~10–18 s gives the player time to learn the verbs. |
| RUSH_WARN_SECONDS | 4 | 3–5 | gate | Enough to walk across the lamp room and shield; short enough to bite. |

## Visuals

- **Frame 1 spectacle:** the title screen is a live frame of the game
  (thin veil over the cliff, HUD top bar on top) instead of a dark menu.
- **Flame pips:** three small flames over the lamp in Rush, one per
  level; the lamp glow and the wick shrink as the flame burns low.
- **Gust banner:** a flashing red band under the top bar while a gust
  warning is up ("GUST! Click the lamp to SHIELD it!").
- **Cover:** `1-title.jpg` is now a gameplay frame (the cliff at
  half-time: ship close, Wren with the can, dialogue open), not the
  title screen; the title screen is `2-cliff.jpg`.

## Affected Systems

| System | Impact | Action Required |
|--------|--------|-----------------|
| world.js | mode flag, Rush v3 start state, flame stepping, branch (glass/trade), goal line | new code, story rules extended, not replaced |
| flame.js | NEW: the flame/gust engine (create/step/shield/stoke/refill) | new file, verb-named exports |
| render.js | title veil + top bar, flame pips, gust banner, win panel gusts | new code |
| main.js | Rush record is gusts weathered, not seconds | new code |
| shots.js / shots.json | `cover` staging (cliff at half-time); queries swapped | new code |
| tests | smoke + Playwright cover Rush v3 and the branch end-to-end | extend both suites |
| screenshots | all four re-rendered (cover is gameplay, title gains HUD, win unchanged) | re-run shots.mjs |

## Acceptance Criteria

- [ ] Title screen shows both cards; each is clickable and has its key
- [ ] Rush plays end-to-end by real clicks and wins by surviving 90 s
- [ ] An unshielded gust drops the flame; three kill the run
- [ ] The branch plays end-to-end by real clicks on both paths
- [ ] Cover (judge-view) visible far above the r2 31.6%, HUD band filled
- [ ] Long Night chain is the same behaviour on the drawer path (smoke
  68/68, Playwright main chain still passes)
- [ ] Dossier text stays under the 163,840 cap
- [ ] No console or page errors in either mode

## Systems Index

This system is below systems-index tracking threshold — quick spec is
sufficient.
