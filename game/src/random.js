// Sunpatch — random.js
// One job: a small seeded random generator (mulberry32) so a screenshot run
// with ?seed=7 always grows the same garden, while normal play is unseeded.

export function makeRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickWeighted(rng, entries) {
  let total = 0;
  for (const e of entries) total += e.chance;
  let roll = rng() * total;
  for (const e of entries) {
    roll -= e.chance;
    if (roll <= 0) return e;
  }
  return entries[entries.length - 1];
}

export function randomSeed() {
  return (Math.random() * 0xffffffff) >>> 0;
}
