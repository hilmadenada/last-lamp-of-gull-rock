# The Last Lamp of Gull Rock — Dossier

A complete, original point-and-click adventure for the make.fun bounty
**“Make the best point and click game”**
(`best-point-and-click-game-20261206-2000`, $100, 50 paid places, no entry
fee; entries open 7 Dec 2026 03:00 WIB, close 8 Dec 2026 03:00 WIB).

## The game

Wren, an apprentice lamp-tender, is alone on Gull Rock lighthouse on the
worst storm night of the year. The great lamp is dark, the oil is gone, the
crank handle is missing — and the supply ship *Merryweather* is steering
straight for the rocks. Eight minutes stand between the ship and the reef.

Three painted scenes (all canvas shapes and gradients, no image assets):
the stormy cliff, the keeper's workshop, and the lamp room. Talk to Captain
Beak, the gull who remembers everything you do — his advice changes at each
of eight stages. Find the brass key under the doormat, read the keeper's
journal for the lighting order (oil, then lens, then crank), fill the can at
the oil drum, win the crank handle — two ways: oil the stuck drawer, or
trade the gull storm glass from the tide pool — then oil the lamp, clean
its lens, fit the handle and turn the crank before the ship arrives. Wrong
moves get their own one-liners; the ship visibly nears as the timer runs
down; the fastest lighting is kept as a record to beat.

**Two ways to play (round 3):** the title screen offers THE LONG NIGHT
(the full 8-minute chain, now with a real branch: two ways to win the
crank handle) and STORM RUSH — "Keep the Light": the lamp is already lit,
and ninety seconds of storm try to blow it out. Gusts rattle the glass —
shield the lamp, stoke the flame with oil, refill the can at the drum.
A survival loop with its own verbs, goal line and gusts-weathered record,
not the story chain shortened. Click a card, or press 1 / 2 (Enter still
starts the Long Night).

- **Click** the ground to walk there; **click a hotspot** to use it (Wren
  walks over first, then uses it). Hovering a hotspot names it and its verb;
  usable hotspots shimmer.
- **Click an inventory item** to pick it up for use, then click something in
  the scene. Clicking it again puts it away. Using the wrong item on a
  hotspot gets a wrong-use line instead of a silent nothing.
- **Tab** cycles hotspots, **Enter** uses the hovered one, **P** / **Esc**
  pauses, **M** mutes, **R** restarts after a win or a loss.
- The storm, the gull, the crank and the lamp all have their own synthesized
  sounds (WebAudio — no audio files, no network, no libraries). The clock
  runs while dialogue is open; hiding the tab pauses the game.

## The puzzle chain

1. Talk to **Captain Beak**, the gull (his lines change as you progress).
2. Take the **oil can** by the door.
3. Lift the **doormat** — the **brass key** is underneath.
4. Unlock the door (the key is consumed) and enter the workshop.
5. Read the **keeper's journal** on the desk: oil, then lens, then crank.
6. Take the **lens cloth** from the workbench.
7. Fill the can at the **oil drum**.
8. Win the **crank handle** — TWO ways: use the filled can on the
   **stuck drawer** (oil its runners, take the handle), OR take
   **storm glass** from the **tide pool** and trade it to Captain Beak.
9. Climb to the lamp room; use the filled can on the **great lamp**.
10. Clean the **Fresnel lens** with the cloth.
11. Fit the **crank handle** to the wheel, then turn the crank — the lamp
    catches, the beam sweeps the sea, and the *Merryweather* turns away.

## Files

- `game/` — the playable game as static files: `index.html` + ES modules
  under `src/` (world, render, input, audio, shots, main, config, random).
- `screenshots/` — four real renders of the game's own code (1280×720
  JPEG, quality 90): title, cliff dialogue, workshop, win.
- `main.ts` — the entry program (Node 22): copies `game/` and
  `screenshots/` to `/output` and writes `/output/dossier.json`.
- `serve.ts` — a tiny static server for local play-testing.
- `tests/` — `smoke.mjs` (world rules, no browser), `playtest.mjs`
  (full browser play-through with real clicks), `shots.mjs` (captures and
  verifies the screenshots).
- `design/` — the quick-design brief, art bible, balance check, QA plan.
- `LICENSE` — MIT. `README.md` — the three make.fun badges and the bounty
  link.

## Test evidence (7 Dec 2026, round 2)

- `node tests/smoke.mjs` — **50 passed, 0 failed**: the full win chain,
  wrong-item use, locked door, dialogue blocking, timeout loss, order
  enforcement (lens refuses before oiling, crank refuses before the lens
  is cleaned), ship hotspot tracking the ship, goal-line progression,
  plus 15 new Storm Rush checks (90 s start state, gull gives the
  handle, rush win in under 90 s, rush timeout loss, story still 480 s).
- `node tests/playtest.mjs` — **39 passed, 0 failed** (Playwright,
  Chromium): title → full chain by real mouse clicks → win screen → R
  restart → P pause/resume → ground walking → M mute, then Storm Rush
  end-to-end by real clicks (rush card, gull, door, stairs, crank ×2 →
  win in under 90 s), R restarts in Rush, key 2 starts Rush;
  **zero console or page errors**.
- `node tests/shots.mjs` — **all checks passed**: 4 JPEGs, 1280×720,
  40–83 KiB each (cap 256 KiB), all four distinct. All four changed by
  design in round 2: title gains the two mode cards, cliff and workshop
  gain the vignette (and a stronger lamp pool in the workshop), win is
  brighter (golden glow + lighter panel dim).
- `MAKEFUN_OUTPUT_DIR=out node main.ts` — **dossier.json written,
  411,385 bytes** (text 74,907 of the 163,840-byte cap; 9 source files).
  `out/game/` byte-identical to `game/`; screenshot hashes match the
  source files.

Screenshot hashes (sha256):

- `1-title.jpg` — `3f827c0449c1…` (82,988 bytes)
- `2-cliff.jpg` — `420ef74e509e…` (70,850 bytes)
- `3-workshop.jpg` — `782ea61b43b5…` (40,712 bytes)
- `4-win.jpg` — `c53b9a33d6fe…` (55,480 bytes)

## Notes for submit prep (parent)

- No GitHub repo has been created, no bundle, no kit check, no submit —
  as instructed. The repo name assumed in the README badges is
  `last-lamp-of-gull-rock` (owner `hilmadenada`); confirm it matches the
  repo actually created, and set the repo About (website = bounty URL,
  topics including `makefun`) at creation.
- The entry was built entirely in this session, after the competition
  opened (7 Dec 2026 03:00 WIB), so its transcripts are in-window.
- Known limitations: the dialogue box covers Wren while a dialogue is
  open (standard bottom-box layout); the ship is partly off the right
  edge at the very start of the timer and sails fully into view as time
  runs down.
