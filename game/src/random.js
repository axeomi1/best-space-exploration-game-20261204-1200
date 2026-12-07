// Starward Survey — deterministic randomness.
// The whole system is generated from one seed so a given seed always builds
// the same star, the same planets and the same screenshot scenes.

/** Hash a string seed into a 32-bit integer, FNV-1a style. */
export function hashSeed(text) {
  let h = 0x811c9dc5;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: a small fast PRNG with a good spread for world building. */
export function makeRng(seedNumber) {
  let state = seedNumber >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (min, max) => min + next() * (max - min);
  next.int = (min, max) => Math.floor(next.range(min, max + 1));
  next.pick = (list) => list[Math.floor(next() * list.length)];
  next.chance = (p) => next() < p;
  next.sign = () => (next() < 0.5 ? -1 : 1);
  return next;
}

/** A ready RNG from any seed value the URL or the default hands us. */
export function rngFromSeed(seed) {
  return makeRng(typeof seed === 'number' ? seed : hashSeed(seed));
}
