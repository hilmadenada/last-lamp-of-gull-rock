[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/hilmadenada/last-lamp-of-gull-rock/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/hilmadenada/last-lamp-of-gull-rock/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

Bounty: https://make.fun/bounty/best-point-and-click-game-20261206-2000

# The Last Lamp of Gull Rock

**Make the best point and click game** — make.fun bounty

`best-point-and-click-game-20261206-2000` · $100 prize pool, 50 paid places ·
no entry fee · entries open 7 Dec 2026 03:00 WIB, close 8 Dec 2026 03:00 WIB.

## The game

Wren, an apprentice lamp-tender, is alone on Gull Rock lighthouse on the
worst storm night of the year. The great lamp is dark, the oil is gone, the
crank handle is missing — and the supply ship *Merryweather* is steering
straight for the rocks. Eight minutes stand between the ship and the reef.

A complete original point-and-click adventure in three painted scenes: the
stormy cliff, the keeper's workshop, and the lamp room. Talk to Captain Beak,
the gull who remembers everything you do; find the brass key under the
doormat; read the keeper's journal for the lighting order; oil the lamp,
clean its lens, fit the crank handle and turn it before the ship arrives.
Wrong moves get their own one-liners, the ship visibly nears as the timer
runs down, and the fastest lighting is kept as a record to beat.

- **Click** the ground to walk there; **click a hotspot** to use it (Wren
  walks over first, then uses it). Hovering a hotspot names it and its verb.
- **Click an inventory item** to pick it up for use, then click something in
  the scene. Clicking it again puts it away.
- **Tab** cycles hotspots, **Enter** uses the hovered one, **P** / **Esc**
  pauses, **M** mutes, **R** restarts after a win or a loss.
- The storm, the gull, the crank and the lamp all have their own synthesized
  sounds (WebAudio — no audio files, no network, no libraries).
- **Two ways to play:** the title screen offers THE LONG NIGHT (the full
  8-minute chain, with a real branch: two ways to win the crank handle)
  and STORM RUSH — "Keep the Light": the lamp is already lit, and ninety
  seconds of storm try to blow it out. Shield the lamp, stoke the flame,
  refill the can. Click a card, or press 1 / 2.

## Files

- `game/` — the playable game as static files (`index.html` + ES modules).
- `screenshots/` — four real renders of the game's own code.
- `main.ts` — the entry program (Node 22): copies `game/` and `screenshots/`
  to `/output` and writes `/output/dossier.json`.
- `serve.ts` — a tiny static server for local play-testing.
- `LICENSE` — MIT License.

## Run it

Open `game/index.html` in a desktop browser, or serve `game/` locally:

```
node serve.ts
```

then open http://localhost:8080.

Optional: earn referral rewards, a second way to make money —
https://make.fun/r/85v3wy1p
