// Cutaways at a stoppage (docs/BROADCAST-POLISH.md, Stage E). A timeout, a break, a stop in play is cut as a few shots
// from the sport's bank rather than one picture held: the first shot is the bank's first (the huddle, the corner), the
// rest picked from the others by the seed, none twice in one stoppage. Every shot long enough to read (ED-2): at least
// `min` seconds, at most `max`. A function of the stoppage alone, so a replay or a scrub cuts at the same moments. No DOM.
//
// stopPlan(dur, bank, seed, o) → [{ name, t0, t1 }] (seconds into the stoppage); shotIn(plan, s) → { name, k (0 … 1
// through that shot), n (which shot) }.
const rnd = (x) => { const s = Math.sin(x * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export function stopPlan(dur, bank, seed = 0, o = {}) {
  const min = o.min ?? 1.6, max = o.max ?? 3.4;
  if (!bank.length) return [{ name: null, t0: 0, t1: dur }];
  let n = Math.max(1, Math.min(bank.length, Math.round(dur / ((min + max) / 2))));
  while (n > 1 && dur / n < min) n--;
  while (n < bank.length && dur / n > max) n++;
  // (the others in an order of the seed's)
  const rest = bank.slice(1).map((name, i) => [rnd(seed * 13.7 + i * 3.1), name]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const names = [bank[0], ...rest].slice(0, n);
  // (lengths a little uneven, as an editor's are, each still between min and max: an even share, give or take)
  const even = dur / n, a = Math.max(0, Math.min(0.25, (even - min) / even, (max - even) / even)), r = names.map((_, i) => rnd(seed * 7.3 + i * 5.9) * 2 - 1), mr = r.reduce((x, y) => x + y, 0) / n;
  let t = 0;
  return names.map((name, i) => { const len = i === n - 1 ? dur - t : even * (1 + (a * (r[i] - mr)) / 2); const s = { name, t0: t, t1: t + len }; t += len; return s; });
}
export function shotIn(plan, s) {
  let n = plan.findIndex((p) => s < p.t1); if (n < 0) n = plan.length - 1;
  const p = plan[n];
  return { name: p.name, k: Math.max(0, Math.min(0.999, (s - p.t0) / Math.max(1e-6, p.t1 - p.t0))), n };
}
