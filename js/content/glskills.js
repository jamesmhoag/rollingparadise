// Globall's players on the matchup engine (docs/GLOBALL.md GE-1 … GE-7; docs/MATCHUPS.md MX-1, MX-2): every player's
// PAST (power, agility, speed, technique) in each of Globall's ten skills, made as Kickball's and Grid Iron's are: from
// the body (strength, speed, agility, technique) and the trade's numbers (the touch, the vision, the kick, the shot,
// the air, the hands, the tackle), worked up by how much the position trains the skill, and the player's own spread in
// each. So a quick winger can be weak in the air, a big centre half slow to turn and sure in the tackle.
//   dribbling: the ball at his feet (pow holding a man off, agi the turns and the spins, spd running with it, tec the
//              close control and the tricks)
//   passing:   (pow the pace he can put on it and how far, agi bending it, spd getting it away quickly, tec the weight
//              and the line)
//   shooting:  (pow how hard, agi curling it and hitting it off balance, spd the quick shot and the first time, tec
//              where it goes)
//   receiving: the first touch (pow taking it with a man on him, agi adjusting to a ball that moves, spd taking it on
//              the run, tec the cushion)
//   tackling:  winning the ball (pow the shoulder and the block, agi staying with a turn, spd the slide and closing in,
//              tec the timing and the poke)
//   marking:   staying with a man (pow the body on him, agi turning with him, spd keeping up, tec the position)
//   reading:   going forward, seeing the open man and the space; going back, reading the pass and the run (pow
//              committing to it, agi changing a read, spd how soon, tec how right)
//   heading:   (pow the leap and the knock, agi twisting to it, spd getting there, tec the timing and the direction)
//   running:   off the ball (pow the first steps: acceleration, agi the turns, spd top speed, tec the timing of a run)
//   keeping:   the goalkeeper's own (pow the dive's spring and the hands, agi across the goal, spd off the line and
//              the reactions, tec the handling and the angles)
// A player: the club's { name, num, animal, pos ('GK' | 'DF' | 'MF' | 'FW') } and, added here, the body (str, spd, agi,
// tec) and the trade (touch, vision, kick, shot, air, hands, tkl), 0 … 1 each, and sk (the forty numbers).
import { frac, r2, cl, skillsBy } from './skillmake.js';
import { mix, ON } from './gridteams.js'; // (a skill on the body and the trade, as Grid Iron's are made)

export const GL_SKILLS = ['dribbling', 'passing', 'shooting', 'receiving', 'tackling', 'marking', 'reading', 'heading', 'running', 'keeping'];
const GROUP = (pos) => ({ GK: 'gk', DF: 'df', MF: 'mf', FW: 'fw', gk: 'gk', df: 'df', mf: 'mf', fw: 'fw' })[pos] || 'mf';
// (how much each position trains each skill: 1 its own trade, less the further from it)
const TRAIN = {
  dribbling: { fw: 1, mf: 0.95, df: 0.6, gk: 0.3 },
  passing: { fw: 0.75, mf: 1, df: 0.85, gk: 0.6 },
  shooting: { fw: 1, mf: 0.8, df: 0.45, gk: 0.2 },
  receiving: { fw: 0.95, mf: 1, df: 0.8, gk: 0.55 },
  tackling: { fw: 0.45, mf: 0.8, df: 1, gk: 0.4 },
  marking: { fw: 0.4, mf: 0.75, df: 1, gk: 0.3 },
  reading: { fw: 0.8, mf: 1, df: 0.95, gk: 0.9 },
  heading: { fw: 0.85, mf: 0.7, df: 0.95, gk: 0.4 },
  running: { fw: 1, mf: 1, df: 0.85, gk: 0.4 },
  keeping: { fw: 0.1, mf: 0.1, df: 0.1, gk: 1 },
};
// (each position's body and trade, give or take: what it is built like and good at)
const BODY = {
  fw: { str: 0.55, spd: 0.68, agi: 0.66, tec: 0.62, touch: 0.66, vision: 0.55, kick: 0.66, shot: 0.7, air: 0.55, hands: 0.2, tkl: 0.35 },
  mf: { str: 0.52, spd: 0.6, agi: 0.62, tec: 0.66, touch: 0.68, vision: 0.7, kick: 0.62, shot: 0.55, air: 0.5, hands: 0.2, tkl: 0.55 },
  df: { str: 0.64, spd: 0.58, agi: 0.52, tec: 0.55, touch: 0.55, vision: 0.58, kick: 0.62, shot: 0.4, air: 0.66, hands: 0.2, tkl: 0.7 },
  gk: { str: 0.6, spd: 0.45, agi: 0.7, tec: 0.6, touch: 0.5, vision: 0.62, kick: 0.66, shot: 0.2, air: 0.7, hands: 0.75, tkl: 0.3 },
};
// (the twelve animals lean a body a little: the yak and the hog strong, the fly, the bat and the fox quick to turn, the
// emu and the eel quick, the owl and the olm canny; none more than a tenth)
const KIND = {
  owl: { vision: 0.08, tec: 0.04 }, hog: { str: 0.08, spd: -0.03 }, fox: { agi: 0.06, touch: 0.04 }, ant: { str: 0.04, tkl: 0.05 },
  yak: { str: 0.1, agi: -0.04, air: 0.05 }, emu: { spd: 0.08, air: 0.04 }, olm: { vision: 0.06, hands: 0.04 }, eel: { spd: 0.06, agi: 0.04 },
  cod: { air: 0.06, str: 0.03 }, bat: { agi: 0.07, hands: 0.04 }, asp: { touch: 0.06, shot: 0.04 }, fly: { agi: 0.08, spd: 0.03, str: -0.04 },
};
const MAKE = {
  dribbling: (p) => ({ pow: mix(0.75, p.str, 0.25, p.touch), agi: mix(0.6, p.agi, 0.4, p.touch), spd: mix(0.8, p.spd, 0.2, p.touch), tec: mix(0.3, p.tec, 0.7, p.touch) }),
  passing: (p) => ({ pow: mix(0.6, p.kick, 0.4, p.str), agi: mix(0.5, p.kick, 0.5, p.tec), spd: mix(0.5, p.tec, 0.5, p.vision), tec: mix(0.5, p.vision, 0.5, p.tec) }),
  shooting: (p) => ({ pow: mix(0.6, p.kick, 0.4, p.str), agi: mix(0.5, p.agi, 0.5, p.shot), spd: mix(0.5, p.shot, 0.5, p.tec), tec: mix(0.7, p.shot, 0.3, p.tec) }),
  receiving: (p) => ON(p, p.touch),
  tackling: (p) => ON(p, p.tkl),
  marking: (p) => ON(p, mix(0.6, p.tkl, 0.4, p.vision)),
  reading: (p) => ({ pow: mix(0.5, p.vision, 0.5, p.str), agi: mix(0.6, p.vision, 0.4, p.agi), spd: mix(0.7, p.vision, 0.3, p.spd), tec: p.vision }),
  heading: (p) => ({ pow: mix(0.6, p.str, 0.4, p.air), agi: mix(0.5, p.agi, 0.5, p.air), spd: mix(0.5, p.spd, 0.5, p.air), tec: p.air }),
  running: (p) => ({ pow: mix(0.6, p.str, 0.4, p.spd), agi: p.agi, spd: p.spd, tec: mix(0.5, p.vision, 0.5, p.tec) }),
  keeping: (p) => ({ pow: mix(0.5, p.str, 0.5, p.hands), agi: mix(0.6, p.agi, 0.4, p.hands), spd: mix(0.5, p.spd, 0.5, p.hands), tec: mix(0.4, p.tec, 0.6, p.hands) }),
};
// a player's body and trade by his position's own and his kind, each with his spread (the same seed every time)
export function glBodyOf(p, salt = 0) {
  const g = GROUP(p.pos), B = BODY[g], K = KIND[p.animal] || {}, o = {};
  Object.keys(B).forEach((k, n) => { o[k] = r2(cl(B[k] + (K[k] || 0) + (frac(salt * 41 + n * 17 + 5) - 0.5) * 0.3)); });
  return o;
}
// MX-2 the forty: each skill's four from the body and trade, worked up by the position's training (0.45 untrained … 1)
// and the player's own spread in each
export const glSkillsOf = (p, salt = 0) => skillsBy(GL_SKILLS, MAKE, TRAIN, GROUP(p.pos), p, salt);
// GE-5 technique as the base: a man's effective power, agility and speed in a skill are his numbers in it times 0.7 to
// 1.3 by his technique in it (technique itself as it is)
export const effOf = (s) => { const k = 0.7 + 0.6 * s.tec; return { pow: Math.min(1, s.pow * k), agi: Math.min(1, s.agi * k), spd: Math.min(1, s.spd * k), tec: s.tec }; };
// a whole player, as the matchups use them (the club's own numbers kept); eff: each skill's effective four
export const glPlayer = (p, salt = 0) => { const q = { ...p, ...glBodyOf(p, salt) }; q.sk = glSkillsOf(q, salt); q.eff = Object.fromEntries(Object.entries(q.sk).map(([k, s]) => [k, effOf(s)])); return q; };
// a squad for a match nobody named the clubs of (a test, the report): eleven in the formation's order and a bench, from the seed
export function anonSquad(formation, seed) {
  const [d, m] = formation.split('-').map(Number), A = Object.keys(KIND), pos = (i) => (i === 0 ? 'GK' : i <= d ? 'DF' : i <= d + m ? 'MF' : 'FW'), bench = ['GK', 'DF', 'MF', 'MF', 'FW'];
  return [...Array.from({ length: 11 }, (_, i) => ({ name: `P${i + 1}`, num: i + 1, animal: A[Math.floor(frac(seed * 3 + i) * A.length)], pos: pos(i) })), ...bench.map((b, j) => ({ name: `S${j + 1}`, num: 12 + j, animal: A[Math.floor(frac(seed * 5 + j + 20) * A.length)], pos: b }))]
    .map((p, i) => glPlayer(p, (seed % 9973) * 31 + i));
}
