// A small seeded generator (mulberry32) plus the helpers the world and the
// renderer use, so one seed always paints the same storm.

/** mulberry32: a tiny, fast seeded PRNG. */
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] from the generator. */
export function int(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** One item from an array, picked by the generator. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

/**
 * A stable 0..1 value for (index, bucket): the rain and the lightning use
 * it, so a frame at a given world time always looks the same.
 */
export function hash01(index, bucket) {
  let h = (index * 374761393 + bucket * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
