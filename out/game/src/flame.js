// Storm Rush v3 ("Keep the Light"): the flame/gust engine. The lamp is
// lit when Rush starts; the storm sends gusts to blow it out. Three verbs:
// SHIELD the lamp while a gust warning is up, STOKE it with oil when it
// burns low, REFILL the can at the oil drum. Survive ninety seconds with
// the flame alive — a different loop from the story chain, not the same
// chain shortened.

import { int } from './random.js';
import {
  RUSH_FLAME_MAX, RUSH_OIL_PER_CAN, RUSH_GUST_MIN, RUSH_GUST_MAX,
  RUSH_WARN_SECONDS,
} from './config.js';

/** A fresh flame: full burn, a full can, the first gust on its way. */
export function createFlame(rng) {
  return {
    level: RUSH_FLAME_MAX,
    oil: RUSH_OIL_PER_CAN,
    gustIn: nextGustIn(rng),
    warning: 0,
    blocked: 0,
    endured: 0,
  };
}

/** Seconds until the next gust: 10..18, from the seeded generator. */
export function nextGustIn(rng) {
  return int(rng, RUSH_GUST_MIN, RUSH_GUST_MAX);
}

/** Advance the flame by dt seconds. Returns 'gust' when a warning starts,
 * 'hit' when an unshielded gust takes a level, else null. A shielded gust
 * never reaches here: shieldFlame clears the warning at once. */
export function stepFlame(flame, rng, dt) {
  if (flame.warning > 0) {
    flame.warning -= dt;
    if (flame.warning <= 0) {
      flame.warning = 0;
      flame.level -= 1;
      flame.endured += 1;
      return 'hit';
    }
    return null;
  }
  flame.gustIn -= dt;
  if (flame.gustIn <= 0) {
    flame.warning = RUSH_WARN_SECONDS;
    flame.gustIn = nextGustIn(rng);
    return 'gust';
  }
  return null;
}

/** Turn a gust that is already rattling the glass. Only works while the
 * warning is up; returns true when a gust was blocked. */
export function shieldFlame(flame) {
  if (flame.warning <= 0) return false;
  flame.warning = 0;
  flame.blocked += 1;
  return true;
}

/** Feed the flame one oil: +1 level, -1 oil. False when the can is empty
 * or the flame already burns at full. */
export function stokeFlame(flame) {
  if (flame.oil <= 0 || flame.level >= RUSH_FLAME_MAX) return false;
  flame.oil -= 1;
  flame.level += 1;
  return true;
}

/** Fill the can at the oil drum: a full can again. */
export function refillOil(flame) {
  flame.oil = RUSH_OIL_PER_CAN;
}

/** True while a gust warning is up — the moment to shield. */
export function gustWarning(flame) {
  return flame.warning > 0;
}

/** True when the flame has gone out. */
export function flameOut(flame) {
  return flame.level <= 0;
}
