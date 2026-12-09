// GK-35 the special teams book (docs/GRIDIRON.md Stage 33): every kind of kick, return, cover, block and fake football
// commonly uses, each a call with what it is for and when (its situations), played by the kick code in sport/gridiron.js
// (each call's numbers below are what it changes there: where the ball goes, how long it hangs, how close the cover is,
// how many come after the kick). Fewer formations and personnel than the offence's book, but nothing common missing.
//
// unit: ko the kickoff, kr its return, pt the punt, pr the punt return (and the block), fg the field goal and the try,
// fgb the field goal block. when(S): the situations it is for (S: the situation as the game reads it, plus lead and
// late); a call with no when is the everyday one.

const C = (unit, name, o) => ({ unit, name, ...o });
export const SPECIAL = {
  // ---- the kickoff (2026: from the 35, the landing zone the receiving side's 20 to its goal line) ----
  koDeep: C('ko', 'Deep Middle', { for: 'the everyday kick: into the landing zone, the cover in its lanes', aim: 0, side: 0 }),
  koLeft: C('ko', 'Deep Left', { for: 'away from a dangerous returner, into the boundary: the sideline a twelfth man', aim: 2, side: -1, beats: ['returner'] }),
  koRight: C('ko', 'Deep Right', { for: 'away from a dangerous returner, into the boundary', aim: 2, side: 1, beats: ['returner'] }),
  koSky: C('ko', 'Sky Kick', { for: 'high and short in the landing zone: the cover there as it comes down, a short return', aim: 12, hang: 1.2, close: 9, beats: ['returner'], beatenBy: ['middle'] }),
  koSquib: C('ko', 'Squib', { for: 'low and bouncing: no clean catch to run with, late with a lead to protect', aim: 8, close: 7, bounce: true, when: (S) => S.lead > 0 && S.late > 0.6, beats: ['returner'] }),
  koOnside: C('ko', 'Onside', { for: 'behind late: the ten yards and the ball back', onside: true, must: true, when: (S) => S.lead < 0 && S.late > 0.7, beatenBy: ['hands'] }),
  koSurprise: C('ko', 'Surprise Onside', { for: 'nobody expecting it: the hands team not on the field', onside: true, surprise: true, when: (S) => S.aggr > 0.55 && S.lead <= 0 && S.late < 0.5, beatenBy: ['hands'] }),
  // ---- the kickoff return ----
  krMiddle: C('kr', 'Return Middle', { for: 'the wall up the middle, straight at the cover', wall: 0 }),
  krLeft: C('kr', 'Return Left', { for: 'the wall set to the left, the returner to it', wall: -1 }),
  krRight: C('kr', 'Return Right', { for: 'the wall set to the right', wall: 1 }),
  krReverse: C('kr', 'Reverse', { for: 'a handoff to the second returner going the other way: the cover overflows', wall: 0, reverse: true, beats: ['koLeft', 'koRight'] }),
  krHands: C('kr', 'Hands Team', { for: 'an onside kick expected: the sure hands up front', hands: true, must: true, when: (S) => S.lead > 0 && S.late > 0.7, beats: ['koOnside'] }),
  // ---- the punt ----
  ptSpread: C('pt', 'Spread Punt', { for: 'the everyday punt: the gunners wide, the shield in front of the punter' }),
  ptShield: C('pt', 'Shield Punt', { for: 'max protection backed up: the edge doubled, one gunner', max: true, must: true, when: (S) => S.yl < 15 }),
  ptRugby: C('pt', 'Rugby Punt', { for: 'the punter rolls out and kicks on the run: harder to block, it rolls on', rugby: true, dist: -4, roll: 1.6 }),
  ptDirectional: C('pt', 'Directional', { for: 'to the sideline, away from the returner', dir: true, dist: -2 }),
  ptCoffin: C('pt', 'Coffin Corner', { for: 'from plus territory: out of bounds inside the ten', coffin: true, when: (S) => S.yl >= 55 && S.yl < 70 }),
  ptPooch: C('pt', 'Pooch', { for: 'from midfield: high, short, with back spin, downed inside the ten', pooch: true, when: (S) => S.yl >= 50 && S.yl < 65 }),
  ptFakeRun: C('pt', 'Fake Punt Run', { for: 'fourth and short: the up-back takes the snap and goes', fake: 'run', when: (S) => S.togo <= 2 && S.yl >= 30 && S.yl < 60, beats: ['prReturn', 'prWall'], beatenBy: ['prSafe'] }),
  ptFakePass: C('pt', 'Fake Punt Pass', { for: 'fourth and a few: the punter throws to a gunner', fake: 'pass', when: (S) => S.togo <= 5 && S.yl >= 30 && S.yl < 60, beats: ['prBlock', 'prReturn'], beatenBy: ['prSafe'] }),
  // ---- the punt return ----
  prReturn: C('pr', 'Return Middle', { for: 'hold the gunners up and return it' }),
  prWall: C('pr', 'Wall Return', { for: 'the blockers set a wall to the sideline: the returner gets to it', wall: true }),
  prSafe: C('pr', 'Punt Safe', { for: 'a fake expected: the defence stays on, the returner fair catches', safe: true, when: (S) => S.togo <= 5 && S.yl >= 40, beats: ['ptFakeRun', 'ptFakePass'] }),
  prBlock: C('pr', 'All-Out Block', { for: 'everyone after the punter: a third man off the edge', block: true, when: (S) => S.lead < 0 || S.yl < 20, beats: ['ptSpread', 'ptDirectional'] }),
  // ---- the field goal and the try ----
  fgKick: C('fg', 'Field Goal', { for: 'the kick' }),
  fgFakeRun: C('fg', 'Fake Field Goal Run', { for: 'fourth and short in range: the holder up and running', fake: 'run', when: (S) => S.togo <= 2, beats: ['fgbMiddle', 'fgbEdge'], beatenBy: ['fgbSafe'] }),
  fgFakePass: C('fg', 'Fake Field Goal Pass', { for: 'the holder throws to the end leaking out', fake: 'pass', when: (S) => S.togo <= 4, beats: ['fgbMiddle', 'fgbEdge'], beatenBy: ['fgbSafe'] }),
  fgSwing: C('fg', 'Swinging Gate', { for: 'the try for two: the line spread out wide, the snap to the holder', fake: 'pass', two: true }),
  // ---- the field goal block ----
  fgbMiddle: C('fgb', 'Middle Block', { for: 'the push up the middle and a leaper', block: 'middle' }),
  fgbEdge: C('fgb', 'Edge Block', { for: 'off the edge round the wing: the fastest man at the hold', block: 'edge' }),
  fgbSafe: C('fgb', 'Field Goal Safe', { for: 'a fake expected: the men stay home, no block try', safe: true, beats: ['fgFakeRun', 'fgFakePass'] }),
};
// a call by id, and a unit's calls
export const specialOf = (unit) => Object.entries(SPECIAL).filter(([, c]) => c.unit === unit).map(([id, c]) => ({ id, ...c }));
// GK-35 the staff's call: an answer to what it expects the other side to do, if it has one the situation allows; a
// gamble (a fake, a surprise onside: calls marked bold) only when its staff wins the read of the other's (won: the
// caller's matchup, passed in as a function); else the situation's own call (an onside behind late, the shield backed
// up), else the everyday calls, one picked (rng)
const BOLD = new Set(['koSurprise', 'ptFakeRun', 'ptFakePass', 'fgFakeRun', 'fgFakePass', 'prBlock']);
export function specialCall(unit, S, rng, expect = null, won = () => false) {
  const ok = specialOf(unit).filter((c) => !c.when || c.when(S)), safe = ok.filter((c) => !BOLD.has(c.id) && !c.two);
  const answer = expect ? safe.filter((c) => c.beats?.includes(expect)) : [];
  if (answer.length) return answer[rng.int(answer.length)];
  const bold = ok.filter((c) => BOLD.has(c.id)); if (bold.length && won()) return bold[rng.int(bold.length)];
  const must = safe.filter((c) => c.must); if (must.length) return must[rng.int(must.length)]; // (what the situation says: the onside behind late, the hands team against it, the shield backed up)
  return safe[rng.int(safe.length)];
}
