// random.js — a tiny seeded random generator (mulberry32). The screenshot
// scenes and the crowd layout must come out identical on every load, so
// nothing in the game uses Math.random; everything draws from a seeded
// stream made here.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A stream you can reseed in place, used for the crowd so the stands are
// laid out the same way in the live game and in every screenshot scene.
export function seededStream(seed) {
  let next = mulberry32(seed);
  return {
    next: () => next(),
    range: (lo, hi) => lo + next() * (hi - lo),
    pick: (items) => items[Math.floor(next() * items.length)],
    reseed: (s) => { next = mulberry32(s); },
  };
}
