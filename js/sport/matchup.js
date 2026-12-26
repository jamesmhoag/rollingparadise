// The matchup (docs/MATCHUPS.md): one mechanism for every meeting in every sport. An engager (the aggressor, who starts
// it) against the engaged (the man or men he targets, or a thing that cannot answer: a route, a catch point). In each
// phase the engager has up to four plays and the engaged his counters; both pick at once, each one of his own at random,
// every option as likely as the next (the owner, 25 December: no lean on the roll); each counter stands to each play as LOSE (the engager's result), ESCAPE (nobody wins: the engaged does not lose)
// or COUNTER (the engaged's own result, and the control of the next roll). PAST (power, agility, speed, technique) is
// every player's in every skill; a play and a counter each rest on one of the four, and where the two rest on opposite
// traits the two men's numbers in them are set against each other and the stronger may move the outcome a step his
// way. Two or more on a side raise that side's numbers; one man against several cannot counter-punch them.
//
// A sport gives the data (the phases' plays, counters and relations, and what each outcome does); this file only
// resolves the roll, the same for all of them.

export const TRAITS = ['pow', 'agi', 'spd', 'tec'];
export const OPPOSITE = { pow: 'agi', agi: 'pow', spd: 'tec', tec: 'spd' }; // (MX-1: power against agility, speed against technique)
export const LOSE = 'lose', ESCAPE = 'escape', COUNTER = 'counter';

// MX-7 the basic pattern: the counter on the same trait as the play loses to it, the opposite counters it, the other two
// escape it (four and four, even numbers: a quarter won, a half escaped, a quarter countered)
export const basicRel = (play, counter) => (play.m === counter.m ? LOSE : OPPOSITE[play.m] === counter.m ? COUNTER : ESCAPE);
// a phase of four plays and four counters, one on each trait, by the basic pattern (names: { trait: name } for the calls)
export const basicPhase = (names = {}, cnames = {}) => ({ plays: TRAITS.map((m) => ({ m, name: names[m] ?? m })), counters: TRAITS.map((m) => ({ m, name: cnames[m] ?? m })), rel: basicRel });

// MX-21 a phase from a table (js/content/gridmatch.js): its plays and counters by trait, rel[play] a string of L, E, C
// for the counters in TRAITS order
const REL_OF = { L: LOSE, E: ESCAPE, C: COUNTER };
export const tablePhase = (tb) => ({ plays: TRAITS.map((m) => ({ m, name: tb.plays?.[m]?.name ?? m })), counters: TRAITS.map((m) => ({ m, name: tb.counters?.[m]?.name ?? m })),
  rel: (p, c) => REL_OF[(tb.rel?.[p.m] ?? '')[TRAITS.indexOf(c.m)]] ?? basicRel(p, c) });
// a side's number in a trait: its best man's whole and each other's part (share), as the sport counts a crowd
export const sideValue = (vals, share) => { const v = [...vals].sort((a, b) => b - a); return v.length ? v[0] + v.slice(1).reduce((s, x) => s + x * share, 0) : 0; };

// MX-7, MX-9, MX-10 a roll. eng/engd: { val (trait → the side's number in the skill it brings), n (how many), leads
// (each man's own, when two or more pick their own) }; engd may be null (a thing that cannot answer: the play goes
// through as the engager's). Each picks one of his options at random, every one as likely (no lean, no style: the
// owner, 25 December). o: { out (the engager's traits not open to him at all in this moment, as a man on the grass
// has no hit: he picks evenly from the rest), shift (how much a difference in opposite traits moves the outcome) }.
// → { play, counter, rel, shifted, gap (the engager's number in his play's trait less the engaged's in his counter's) }
export function roll(rng, phase, eng, engd, o = {}) {
  const pickBy = (opts, out = null) => { const open = out ? opts.filter((x) => !out.has(x.m)) : opts, from = open.length ? open : opts; return from[rng.int(from.length)]; }; // (one of his options at random, each as likely)
  const relOf = phase.rel || basicRel, rank = (r) => (r === LOSE ? 2 : r === ESCAPE ? 1 : 0); // (for the engager: his win, nobody's, theirs)
  // MX-10b each man his own (o.each): two or more on a side each pick their own play or counter by their own numbers;
  // the engaged must answer every play (the engager's best of them stands) and the engager beat every counter (the
  // engaged's best stands), so a second man adds a second answer, not a share of his number
  const out = o.out ? new Set(o.out) : null, plays = o.each && eng.leads?.length > 1 ? eng.leads.map((ld, i) => pickBy(phase.plays, i ? null : out)) : [pickBy(phase.plays, out)];
  if (!engd) return { play: plays[0], counter: null, rel: LOSE, shifted: false, gap: eng.val[plays[0].m] ?? 0 };
  const counters = o.each && engd.leads?.length > 1 ? engd.leads.map(() => pickBy(phase.counters)) : [pickBy(phase.counters)];
  let play = plays[0], counter = counters[0], rel = null;
  for (const p of plays) { let c0 = null, r0 = null; for (const c of counters) { const r = relOf(p, c); if (r0 == null || rank(r) < rank(r0)) { r0 = r; c0 = c; } } if (rel == null || rank(r0) > rank(rel)) { rel = r0; play = p; counter = c0; } }
  const a = eng.val[play.m] ?? 0, b = engd.val[counter.m] ?? 0, gap = a - b;
  let shifted = false;
  if (OPPOSITE[play.m] === counter.m && rng.chance(Math.min(0.9, Math.abs(gap) * (o.shift ?? 1)))) { // (MX-9 opposite traits: the stronger moves it a step his way)
    const up = gap > 0, next = up ? (rel === COUNTER ? ESCAPE : rel === ESCAPE ? LOSE : LOSE) : rel === LOSE ? ESCAPE : rel === ESCAPE ? COUNTER : COUNTER;
    shifted = next !== rel; rel = next;
  }
  // MX-10 one against several: no counter-punch for him (escape at best); several engaged by one: their numbers are
  // the raised side's, so what he wins off them is worth less (the sport's outcome reads the margin), but he can win
  if (rel === COUNTER && (engd.n ?? 1) === 1 && (eng.n ?? 1) > 1) rel = ESCAPE;
  return { play, counter, rel, shifted, gap };
}
