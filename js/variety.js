// Variety's picks and manners (docs/VARIETY.md, Stage V), with no drawing in them, so a sport's broadcast can make its
// picks as its drawing does (ui/variety.js re-exports all of it, with the poses). No DOM, deterministic.
export const hashN = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const hashS = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// VA-3 a manner: each of tempo (−1 unhurried … 1 brisk), size (−1 compact … 1 expansive), carriage (−1 hunched … 1
// upright), flair (−1 plain … 1 showy), temper (−1 calm … 1 fiery). key: who (a name, an id); nums: what is known of
// them, each 0 … 1 where given ({ speed, power, bulk, confidence, form }). The seed fills the rest, and pulls a little on
// all of it, so two of the same numbers are still two people.
const MANNERS = new Map();
export function mannerOf(key, nums = {}) {
  const id = `${key}|${JSON.stringify(nums)}`; if (MANNERS.has(id)) return MANNERS.get(id);
  const r = (n) => hashS(`${key}#${n}`) * 2 - 1, at = (v, d = 0.5) => (v == null ? d : v) * 2 - 1;
  const m = {
    tempo: clamp(0.55 * r(1) + 0.45 * (at(nums.speed) - 0.6 * Math.max(0, at(nums.bulk))), -1, 1),
    size: clamp(0.6 * r(2) + 0.25 * at(nums.power) + 0.25 * at(nums.confidence), -1, 1),
    carriage: clamp(0.6 * r(3) + 0.4 * at(nums.confidence) - 0.2 * Math.max(0, -at(nums.form)), -1, 1),
    flair: clamp(0.65 * r(4) + 0.35 * at(nums.form) + 0.15 * at(nums.confidence), -1, 1),
    temper: clamp(0.7 * r(5) + 0.3 * at(nums.form, 0.5) * -0.4 + 0.2 * at(nums.power), -1, 1),
  };
  MANNERS.set(id, m); return m;
}

// VA-2 each time a little different: tempo ×0.85 … 1.15, size ×0.88 … 1.12, a side, a lean, from the seed
export const jitter = (seed) => ({ tempo: 0.85 + 0.3 * hashN(seed * 3 + 1), size: 0.88 + 0.24 * hashN(seed * 3 + 2), side: hashN(seed * 3 + 3) < 0.5 ? -1 : 1, lean: (hashN(seed * 7 + 5) - 0.5) * 1.2 });

// VA-1, VA-2, VA-4 picks from banks. One chooser per broadcast (or per match); its picks are made in order. pick(actor,
// move, n, weights?) → an index 0 … n−1: never the one this actor picked for this move last time, none over its share
// (35% of this actor's picks of the move, once there are enough of them), weighted (an array of n, or a function of the
// index) by the moment and the manner.
export function chooser(seed) {
  const last = new Map(), counts = new Map(); let draws = 0;
  return {
    pick(actor, move, n, weights = null) {
      if (n <= 1) return 0;
      const key = `${actor}|${move}`, prev = last.get(key), c = counts.get(key) || new Array(n).fill(0), total = c.reduce((a, x) => a + x, 0);
      const w = Array.from({ length: n }, (_, i) => {
        if (i === prev) return 0;
        const base = typeof weights === 'function' ? weights(i) : weights ? weights[i] ?? 1 : 1;
        const over = total >= 5 && (c[i] + 1) / (total + 1) > 0.35 ? 0.05 : 1; // (over its share: all but out)
        return Math.max(0, base) * over;
      });
      let sum = w.reduce((a, x) => a + x, 0); if (sum <= 0) { for (let i = 0; i < n; i++) w[i] = i === prev ? 0 : 1; sum = n - 1; }
      let r = hashN(seed * 0.618 + (draws++) * 7.31 + hashS(key) * 1000) * sum, i = 0; while (i < n - 1 && r >= w[i]) { r -= w[i]; i++; }
      if (i === prev) i = (i + 1) % n;
      c[i]++; counts.set(key, c); last.set(key, i); return i;
    },
    counts: () => counts,
  };
}
// a broadcast's picks, made once in beat order and kept: assign(beats, seed, (b, pick) => value) → a Map beat → value
export function assign(beats, seed, f) { const ch = chooser(seed), out = new Map(); for (const b of beats) { const v = f(b, ch.pick); if (v !== undefined) out.set(b, v); } return out; }

// VA-8 the spread of a run of picks (indexes): how many ways used, the biggest share, the longest run of one
export function spread(picks, n) {
  const c = new Array(n).fill(0); let run = 1, longest = picks.length ? 1 : 0;
  picks.forEach((p, i) => { c[p]++; if (i && p === picks[i - 1]) { run++; longest = Math.max(longest, run); } else run = 1; });
  return { used: c.filter((x) => x > 0).length, top: picks.length ? Math.max(...c) / picks.length : 0, longest };
}
// VA-7 things carry on after the body stops: how far a loose part (a robe's hem, a tail, a mane, a flag) is left behind
// the thing it hangs from at time t, given where that is over time (posAt(t) → a number). Worked out from where it was a
// moment ago and before, each further back weighed less and swung the other way, as a spring with a damper would be: so
// it trails a move, swings past when the move stops and settles. Heavier (mass up to ~2) lags longer and swings slower.
// Deterministic: a function of the moment alone, the same however it is reached.
export function lagOf(posAt, t, mass = 1, n = 6) {
  const dt = 0.06 * mass, tau = 0.16 * mass, w = 7 / mass, now = posAt(t); let out = 0, norm = 0;
  for (let k = 1; k <= n; k++) { const a = Math.exp(-(k * dt) / tau), c = Math.cos(w * k * dt); out += (posAt(t - k * dt) - now) * a * c; norm += a; }
  return out / Math.max(1e-6, norm);
}
