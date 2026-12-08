// Kickball's players on the matchup engine (docs/MATCHUPS.md MX-2, "Kickball"): every player's PAST (power, agility,
// speed, technique) in each of Kickball's nine skills, made as Grid Iron's are: from the body (strength, agility, speed,
// technique) and the trade's numbers (the hands, the eye, the arm, the leg), worked up by how much the position trains
// the skill, and the player's own spread in each. So a quick centre fielder can be slow to read a ball off the foot, a
// big first baseman sure-handed at the bag and heavy on the bases.
//   rolling:  the roller's delivery (pow the heat, agi the spin and the bounce, spd the quick roll, tec the edges)
//   kicking:  the kick (pow how far, agi steering it, spd a quick foot, tec placing it)
//   reading:  reading the roll (as the kicker), the ball off the foot (as a fielder), a throw's chances (as a runner):
//             pow committing to it, agi changing a read, spd how soon, tec how right
//   chasing:  going to a ball (pow the first steps, agi the turns and the angles, spd the top speed, tec the route)
//   catching: taking it, in the air or off the ground (pow through the contact, a leap; agi adjusting to it, a dive;
//             spd on the run; tec the glove)
//   throwing: the throw (pow how hard, agi off balance and on the run, spd a quick release, tec on the bag)
//   running:  on the bases (pow the first steps, agi the turn round a bag, spd the top speed, tec the line)
//   sliding:  into the bag (pow through the man on it, agi round the tag, spd in under it, tec the hook)
//   tagging:  at the bag with the ball coming (pow holding on through the slide, agi the swipe, spd getting the tag
//             down, tec the stretch and the sweep)
// A player: the team's { pos, spd, arm, pow, foot } and, added here, str, agi, tec, hands, eye (0 … 1 each) and sk (the
// thirty-six numbers).
import { mix, ON } from './gridteams.js'; // (a skill on the body and the trade, as Grid Iron's are made)

export const KB_SKILLS = ['rolling', 'kicking', 'reading', 'chasing', 'catching', 'throwing', 'running', 'sliding', 'tagging'];
const frac = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const r2 = (x) => Math.round(x * 100) / 100, clamp = (x) => Math.max(0.02, Math.min(0.99, x));
const GROUP = (pos) => (pos === 'R' ? 'r' : pos === 'C' ? 'c' : ['1B', '2B', 'SS', '3B'].includes(pos) ? 'if' : 'of');
// (how much each position trains each skill: 1 its own trade, less the further from it; everyone kicks and runs)
const TRAIN = {
  rolling: { r: 1, c: 0.45, if: 0.4, of: 0.35 },
  kicking: { r: 0.75, c: 0.9, if: 0.95, of: 0.95 },
  reading: { r: 0.85, c: 1, if: 0.95, of: 0.9 },
  chasing: { r: 0.6, c: 0.6, if: 0.9, of: 1 },
  catching: { r: 0.7, c: 0.95, if: 1, of: 0.95 },
  throwing: { r: 0.85, c: 0.95, if: 0.95, of: 0.9 },
  running: { r: 0.75, c: 0.8, if: 0.95, of: 1 },
  sliding: { r: 0.7, c: 0.8, if: 0.9, of: 0.9 },
  tagging: { r: 0.65, c: 1, if: 1, of: 0.6 },
};
// (each position's body and trade: what it is built like and good at, give or take)
const BODY = {
  r: { agi: 0.55, tec: 0.7, hands: 0.6, eye: 0.6 }, c: { agi: 0.45, tec: 0.7, hands: 0.8, eye: 0.75 },
  if: { agi: 0.75, tec: 0.65, hands: 0.75, eye: 0.65 }, of: { agi: 0.65, tec: 0.6, hands: 0.7, eye: 0.6 },
};
const MAKE = {
  rolling: (p) => ({ pow: p.arm, agi: mix(0.5, p.agi, 0.5, p.tec), spd: mix(0.6, p.arm, 0.4, p.tec), tec: p.tec }),
  kicking: (p) => ({ pow: p.pow, agi: mix(0.5, p.agi, 0.5, p.tec), spd: mix(0.5, p.pow, 0.5, p.spd), tec: mix(0.6, p.tec, 0.4, p.eye) }),
  reading: (p) => ({ pow: mix(0.5, p.tec, 0.5, p.eye), agi: mix(0.6, p.eye, 0.4, p.agi), spd: mix(0.7, p.eye, 0.3, p.spd), tec: p.eye }),
  chasing: (p) => ON(p, mix(0.5, p.spd, 0.5, p.eye)),
  catching: (p) => ON(p, p.hands),
  throwing: (p) => ({ pow: p.arm, agi: mix(0.5, p.agi, 0.5, p.arm), spd: mix(0.5, p.arm, 0.5, p.tec), tec: mix(0.5, p.tec, 0.5, p.hands) }),
  running: (p) => ON(p, p.spd),
  sliding: (p) => ON(p, p.tec),
  tagging: (p) => ON(p, p.hands),
};
// a player's body beyond the team's three numbers: strength from the kick's power, agility, technique, hands and an eye
// by the position's own, each with the player's spread (the same seed every time)
export function bodyOf(p, salt = 0) {
  const g = GROUP(p.pos), B = BODY[g], sp = (n) => (frac(salt * 41 + n * 17 + 5) - 0.5) * 0.3;
  return { str: r2(clamp(0.25 + 0.6 * p.pow + sp(1))), agi: r2(clamp(B.agi + 0.25 * (p.spd - 0.5) + sp(2))), tec: r2(clamp(B.tec + sp(3))), hands: r2(clamp(B.hands + sp(4))), eye: r2(clamp(B.eye + sp(5))) };
}
// MX-2 the thirty-six: each skill's four from the body and trade, worked up by the position's training (0.45 untrained
// … 1) and the player's own spread in each
export function kbSkillsOf(p, salt = 0) {
  const g = GROUP(p.pos), o = {};
  KB_SKILLS.forEach((sk, j) => { const f = MAKE[sk](p), tr = 0.45 + 0.55 * TRAIN[sk][g]; o[sk] = {}; ['pow', 'agi', 'spd', 'tec'].forEach((m, n) => { o[sk][m] = r2(clamp(f[m] * tr + (frac(salt * 13 + j * 7 + n * 3 + 1) - 0.5) * 0.16)); }); });
  return o;
}
// a whole player, as the matchups use them (the team's own numbers kept)
export const kbPlayer = (p, salt = 0) => { const q = { ...p, ...bodyOf(p, salt) }; q.sk = kbSkillsOf(q, salt); return q; };
