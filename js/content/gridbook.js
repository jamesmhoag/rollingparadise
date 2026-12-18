// GK-20 … GK-25 Grid Iron's book as a staff keeps one (docs/GRIDIRON.md Stage 32): personnel groups, the formations each
// lines up in, and concepts, each drawn against something on the other side, run from every personnel and formation
// that can run it. A play here is a concept × a formation × a variation (to the strength or away from it, with its
// built-in motion or without); each is a design (content/griddesigns.js) the engine plays man by man, written for where
// each man lines up, so the same concept from doubles, trips, bunch or empty gives each man the job his spot has.
// Each play says what it is for, what it beats and what beats it, and what it flips to (the concept that punishes what
// beats it). The defence's book is built the same way: fronts by personnel, coverages, pressures.

import { ROUTES } from './griddesigns.js';

// ---- GK-30 personnel is the formation's ----
// A formation says what each of the five skill places is (slots 1 … 5: r a tailback, f a fullback, w a receiver, t an
// end, o a sixth lineman reporting as an end), so its personnel is what it lines up, as football names it: backs then
// ends (00 … 31). Who plays each place is the depth chart's (GT-9: sport/gridiron.js fills them).
const ROLE = { r: 'rb', f: 'fb', w: 'wr', t: 'te', o: 'ol' };
export const persOf = (roles) => { const r = Object.values(roles); return `${r.filter((x) => x === 'rb' || x === 'fb').length}${r.filter((x) => x === 'te' || x === 'ol').length}`; };
// GK-31 the defence's packages: each place's position (0 … 10, the places the coverages and pressures are written for:
// 0 – 3 the front, 4 – 6 the second level, 7 – 8 the corners, 9 – 10 the safeties), as football counts them, linemen,
// backers and backs. A nickel back plays the SAM's place, a dime back the WILL's; a 3-4 stands its outside backer up at
// the end of the line in the end's place; the goal line puts a lineman where the strong safety was.
export const PACKAGES = {
  base43: { name: '4-3', places: ['DE', 'DT', 'DT', 'DE', 'OLB', 'MLB', 'OLB', 'CB', 'CB', 'FS', 'SS'] },
  base34: { name: '3-4', places: ['OLB', 'DE', 'NT', 'DE', 'MLB', 'MLB', 'OLB', 'CB', 'CB', 'FS', 'SS'] },
  fiveTwo: { name: '5-2', places: ['DE', 'DT', 'NT', 'DE', 'DT', 'MLB', 'MLB', 'CB', 'CB', 'FS', 'SS'] },
  fourFour: { name: '4-4', places: ['DE', 'DT', 'DT', 'DE', 'OLB', 'MLB', 'OLB', 'CB', 'CB', 'FS', 'MLB'] },
  nickel425: { name: 'Nickel 4-2-5', places: ['DE', 'DT', 'DT', 'DE', 'OLB', 'MLB', 'CB', 'CB', 'CB', 'FS', 'SS'] },
  nickel335: { name: 'Nickel 3-3-5', places: ['OLB', 'DE', 'NT', 'DE', 'MLB', 'MLB', 'CB', 'CB', 'CB', 'FS', 'SS'] },
  nickel245: { name: 'Nickel 2-4-5', places: ['OLB', 'DT', 'DT', 'OLB', 'MLB', 'MLB', 'CB', 'CB', 'CB', 'FS', 'SS'] },
  dime416: { name: 'Dime 4-1-6', places: ['DE', 'DT', 'DT', 'DE', 'SS', 'MLB', 'CB', 'CB', 'CB', 'FS', 'SS'] },
  dime326: { name: 'Dime 3-2-6', places: ['OLB', 'DE', 'DT', 'DE', 'SS', 'MLB', 'CB', 'CB', 'CB', 'FS', 'SS'] },
  quarter317: { name: 'Quarter 3-1-7', places: ['DE', 'DT', 'DE', 'CB', 'SS', 'MLB', 'CB', 'CB', 'CB', 'FS', 'SS'] },
  goal623: { name: 'Goal Line 6-2-3', places: ['DE', 'DT', 'DT', 'DE', 'OLB', 'MLB', 'DT', 'CB', 'CB', 'FS', 'DE'] },
  goal533: { name: 'Goal Line 5-3-3', places: ['DE', 'DT', 'NT', 'DE', 'OLB', 'MLB', 'OLB', 'CB', 'CB', 'FS', 'DT'] },
};
// GK-32 the package against the offence's personnel (what the defence sees come on), the situation's say last
export function packagesFor(pers, S = {}) {
  const p = String(pers), backs = +p[0], ends = +p[1], wides = 5 - backs - ends, short = S.togo <= 1 || S.yl >= 97;
  if (S.last) return ['quarter317', 'dime416'];
  if (short && backs + ends >= 3) return ['goal623', 'goal533', 'fiveTwo'];
  if (wides >= 4) return ['dime416', 'dime326', 'nickel425'];
  if (wides === 3) return [...(S.togo >= 8 ? ['dime416', 'nickel425', 'nickel335'] : ['nickel425', 'nickel335', 'nickel245']), ...((S.down ?? 1) <= 2 && S.togo <= 10 ? ['base43'] : [])]; /* (GK-46 on a running down the base defence stays on against three wide: the box is there if the run is what it expects) */
  if (backs + ends >= 4) return ['base43', 'fiveTwo', 'fourFour', 'base34'];
  return ['base43', 'base34', ...(S.togo <= 2 ? ['fourFour'] : [])];
}

// ---- GK-21 formations ----
// spots: slot → [yards off the ball (negative: behind the line), yards across (positive: the strong side)]. base: how
// the passer lines up for the engine (under centre, the gun, the pistol; the I and the jumbo put a fullback in slot 4)
// (the spots by name: the back under centre or in the pistol, in the gun beside the passer, the fullback; the split end
// wide on the line, the flanker off it or on it, a slot off the line either side, an end in tight or on the wing)
const F = (name, roles, base, [b, x, z, s4, s5]) => { const ro = Object.fromEntries([...roles].map((c, i) => [i + 1, ROLE[c]])); return { name, pers: persOf(ro), roles: ro, base, spots: { 1: b, 2: x, 3: z, 4: s4, 5: s5 } }; };
const BK = [-6.5, 0], GB = [-4.5, -1.6], IB = [-7, 0], FB = [-4.5, 0], X = [-1, -17], Xt = [-1, -15], Zo = [-1.6, 17], Zl = [-1, 17], SLw = [-1.6, -9], SLs = [-1.6, 9];
const TEs = [-1, 4.6], TEw = [-1, -4.6], WGs = [-1.6, 6.4], WGw = [-1.6, -6.4], T2 = [-1.6, 12], T3 = [-1.6, 7], OUT = [-1.6, -9];
export const FORMATIONS = {
  // 00 and the empty sets (no back: five out)
  empty5: F('Empty 3x2', 'wwwww', 'gun', [OUT, X, Zl, T2, T3]),
  quads: F('Empty Quads', 'wwwww', 'gun', [[-1.6, 4.8], X, Zl, T2, [-1.6, 8.5]]),
  empty01: F('Empty Y', 'wwwwt', 'gun', [OUT, X, Zl, T2, TEs]),
  emptyTrey: F('Empty Trey', 'wwwwt', 'gun', [OUT, X, Zl, T2, T3]),
  empty02: F('Empty Twin Ends', 'wwwtt', 'gun', [OUT, X, Zl, TEw, TEs]),
  // 11
  ace: F('Ace', 'rwwwt', 'under', [BK, X, Zo, SLw, TEs]),
  aceTrips: F('Ace Trips', 'rwwwt', 'under', [BK, X, Zo, [-1.6, 11], TEs]),
  gunDoubles: F('Gun Doubles', 'rwwwt', 'gun', [GB, X, Zo, SLw, TEs]),
  gunTrips: F('Gun Trips', 'rwwwt', 'gun', [GB, X, Zl, T2, T3]),
  bunch: F('Gun Bunch', 'rwwwt', 'gun', [GB, X, [-1, 9], [-2.2, 10.2], [-1.6, 11.4]]),
  pistol: F('Pistol', 'rwwwt', 'pistol', [BK, X, Zo, SLw, TEs]),
  empty: F('Empty', 'rwwwt', 'gun', [OUT, X, Zl, T2, T3]),
  // 10
  spread: F('Spread', 'rwwww', 'gun', [GB, X, Zl, SLw, SLs]),
  trips10: F('Trips', 'rwwww', 'gun', [GB, X, Zl, T2, T3]),
  empty10: F('Empty Quads', 'rwwww', 'gun', [OUT, X, Zl, T2, T3]),
  pistol10: F('Pistol Spread', 'rwwww', 'pistol', [BK, X, Zl, SLw, SLs]),
  // 12
  aceTwinTE: F('Ace Twin Ends', 'rwwtt', 'under', [BK, X, Zo, TEw, TEs]),
  aceWing: F('Ace Wing', 'rwwtt', 'under', [BK, X, Zo, WGs, TEs]),
  gun12: F('Gun Y-Flex', 'rwwtt', 'gun', [GB, X, Zo, TEw, SLs]),
  pistol12: F('Pistol Twin Ends', 'rwwtt', 'pistol', [BK, X, Zo, TEw, TEs]),
  twins12: F('Twins Twin Ends', 'rwwtt', 'under', [BK, T2, Zl, TEw, TEs]),
  // 13
  heavy: F('Heavy', 'rwttt', 'under', [BK, Xt, WGs, TEw, TEs]),
  heavyWing: F('Heavy Wings', 'rwttt', 'under', [BK, Xt, WGs, WGw, TEs]),
  pistol13: F('Pistol Heavy', 'rwttt', 'pistol', [BK, Xt, WGs, TEw, TEs]),
  // 20
  gunSplit: F('Gun Split Backs', 'rwwrw', 'gun', [[-4.5, -1.8], X, Zl, [-4.5, 1.8], SLs]),
  pony: F('Pistol Pony', 'rwwrw', 'pistol', [BK, X, Zl, [-4, 1.8], SLw]),
  trips20: F('Gun Trips Backs', 'rwwrw', 'gun', [[-4.5, -1.8], X, Zl, [-4.5, 1.8], T2]),
  // 21
  iform: F('I', 'rwwft', 'iform', [IB, X, Zo, FB, TEs]),
  offsetStrong: F('Offset I Strong', 'rwwft', 'iform', [IB, X, Zo, [-4.5, 1.6], TEs]),
  offsetWeak: F('Offset I Weak', 'rwwft', 'iform', [IB, X, Zo, [-4.5, -1.6], TEs]),
  split21: F('Split Backs', 'rwwft', 'iform', [[-5.5, -1.8], X, Zo, [-5.5, 1.8], TEs]),
  pistolFB: F('Pistol Strong', 'rwwft', 'pistol', [BK, X, Zo, [-4, 1.8], TEs]),
  twinsI: F('I Twins', 'rwwft', 'iform', [IB, T2, Zl, FB, TEw]),
  // 22
  iTight: F('I Tight', 'rwtft', 'iform', [IB, Xt, TEw, FB, TEs]),
  offset22: F('Offset I Tight', 'rwtft', 'iform', [IB, Xt, TEw, [-4.5, 1.6], TEs]),
  wing22: F('I Wing', 'rwtft', 'iform', [IB, Xt, WGs, FB, TEs]),
  jumbo: F('Jumbo', 'rwtft', 'jumbo', [BK, [-1, -7], TEw, [-4, 0], TEs]),
  jumbo6: F('Jumbo Six Linemen', 'rwoft', 'jumbo', [BK, [-1, -7], TEw, [-4, 0], TEs]), // (a sixth lineman reporting as an end)
  // 23 (no receiver)
  goalLine: F('Goal Line', 'rttft', 'jumbo', [BK, TEw, WGs, [-4, 0], TEs]),
  iHeavy: F('I Heavy', 'rttft', 'iform', [IB, TEw, WGs, FB, TEs]),
  // 30 and 31 (three backs: the full house and the diamond)
  fullHouse: F('Full House', 'rwwfr', 'iform', [[-6, -2.4], X, Zo, FB, [-6, 2.4]]),
  diamond: F('Pistol Diamond', 'rwwfr', 'pistol', [[-7, 0], X, Zl, [-4, -1.8], [-4, 1.8]]),
  diamond31: F('Diamond Y', 'rwtfr', 'pistol', [[-7, 0], Xt, TEs, [-4, -1.8], [-4, 1.8]]),
};
export const PERS_LIST = [...new Set(Object.values(FORMATIONS).map((f) => f.pers))].sort();
export const FORMS_BY_PERS = PERS_LIST.reduce((o, p) => ({ ...o, [p]: Object.keys(FORMATIONS).filter((f) => FORMATIONS[f].pers === p) }), {});
// (the old personnel tables the call still reads: every group's roles by its first formation; no bench by number now)
export const OFF_PERS = Object.fromEntries(PERS_LIST.map((p) => [p, { roles: FORMATIONS[FORMS_BY_PERS[p][0]].roles, sub: {} }]));

// a formation's men by where they line up (strong side positive): the receivers on each side outside in (#1, #2, #3),
// the backs, and which of the receivers are on the line inside (an end in tight: a blocker first)
export function placesOf(fid) {
  const f = FORMATIONS[fid], ro = f.roles, out = { s: [], w: [], b: [], inline: new Set(), wing: new Set() };
  for (let slot = 1; slot <= 5; slot++) { const [d, w] = f.spots[slot]; if (d <= -3) { out.b.push(slot); continue; }
    (w > 0 ? out.s : out.w).push(slot); if (Math.abs(w) < 5.5 && d > -1.3) out.inline.add(slot); else if (Math.abs(w) < 7.5 && ro[slot] === 'te') out.wing.add(slot); }
  out.s.sort((a, b) => f.spots[b][1] - f.spots[a][1]); out.w.sort((a, b) => f.spots[a][1] - f.spots[b][1]);
  return out;
}
// the place names a concept is written for → the slot in this formation: s1 s2 s3 (strong #1 …), w1 w2 w3, b b2 (backs)
function slotAt(P, key) { const side = key[0], n = +key.slice(1) || 1; return side === 's' ? P.s[n - 1] : side === 'w' ? P.w[n - 1] : P.b[n - 1]; }

// ---- GK-22 the concepts ----
// beats / beatenBy: the defence's families (box, zone, man, blitz, prevent) and shells (twoHigh, singleHigh), fronts
// (light: a nickel or a two-deep box; heavy: the bear, the goal line). call: the play call's trait (pow downhill, agi
// misdirection, spd the perimeter and the vertical, tec timing), which the call matchup weighs against the family.
// line: the line's jobs by place (pt/pg the play side's tackle and guard, c, bg/bt the back side's); for: what it is for
const LINE = {
  zone: { pt: 'reach', pg: 'double', c: 'double', bg: 'reach', bt: 'reach' },
  stretch: { pt: 'reach', pg: 'reach', c: 'reach', bg: 'reach', bt: 'reach' },
  duo: { pt: 'man', pg: 'double', c: 'double', bg: 'double', bt: 'man' },
  power: { pt: 'down', pg: 'down', c: 'down', bg: 'pull-lead', bt: 'man' },
  counter: { pt: 'down', pg: 'down', c: 'down', bg: 'pull-kick', bt: 'pull-lead' },
  trap: { pt: 'man', pg: 'climb', c: 'down', bg: 'pull-trap', bt: 'man' },
  iso: { pt: 'man', pg: 'man', c: 'man', bg: 'man', bt: 'man' },
  dive: { pt: 'man', pg: 'double', c: 'double', bg: 'man', bt: 'man' },
  wedge: { pt: 'man', pg: 'man', c: 'man', bg: 'man', bt: 'man' }, // (the sneak's: every man straight ahead, the spare ones doubling)
  sweep: { pt: 'reach', pg: 'pull-lead', c: 'reach', bg: 'reach', bt: 'reach' },
  toss: { pt: 'reach', pg: 'pull-lead', c: 'reach', bg: 'reach', bt: 'reach' },
  jet: { pt: 'reach', pg: 'reach', c: 'reach', bg: 'reach', bt: 'reach' },
  draw: { pt: 'man', pg: 'double', c: 'double', bg: 'man', bt: 'man' }, // (the line shows pass, then takes the men it is given)
};
const RUN = (name, type, gap, call, line, o = {}) => ({ kind: 'run', name, type, gap, call, line, ...o });
const PASS = (name, call, drop, routes, reads, o = {}) => ({ kind: 'pass', name, call, drop, routes, reads, ...o });
export const CONCEPTS = {
  // the runs
  insideZone: RUN('Inside Zone', 'zone', 'A', 'pow', 'zone', { beats: ['zone', 'prevent', 'light', 'twoHigh'], beatenBy: ['box', 'heavy'], for: 'the base run: downhill at a light box', flip: 'outsideZone', te: 'reach', back: 'lead', weak: true }),
  outsideZone: RUN('Outside Zone', 'stretch', 'D', 'spd', 'stretch', { beats: ['man', 'blitz', 'box'], beatenBy: ['prevent', 'zone'], for: 'to the edge against a front that slants and blitzes', flip: 'counter', te: 'reach', back: 'lead' }),
  duo: RUN('Duo', 'duo', 'A', 'pow', 'duo', { beats: ['zone', 'light', 'twoHigh', 'prevent'], beatenBy: ['box', 'heavy'], for: 'two double teams straight at the backers', flip: 'trap', te: 'down', back: 'lead', weak: true }),
  power: RUN('Power', 'power', 'B', 'pow', 'power', { beats: ['zone', 'light', 'prevent'], beatenBy: ['box', 'heavy'], for: 'short yardage and the four-minute drill: a guard round, the end kicked out', flip: 'counter', te: 'down', back: 'kick', needKick: true, weak: true }),
  counter: RUN('Counter', 'counter', 'C', 'agi', 'counter', { beats: ['box', 'blitz', 'singleHigh', 'heavy'], beatenBy: ['zone'], for: 'the backers flowing: a step one way, two pullers the other', flip: 'power', te: 'down', back: 'fake' }),
  trap: RUN('Trap', 'trap', 'B', 'agi', 'trap', { beats: ['box', 'blitz'], beatenBy: ['zone'], for: 'an end or a tackle getting up the field: let him in and kick him out', flip: 'duo', te: 'down', back: 'lead' }),
  iso: RUN('Iso', 'iso', 'A', 'pow', 'iso', { beats: ['zone', 'light', 'prevent'], beatenBy: ['box', 'heavy'], for: 'the lead back on the middle backer', flip: 'counter', te: 'man', back: 'lead', needLead: true, weak: true }),
  dive: RUN('Dive', 'dive', 'A', 'pow', 'dive', { beats: ['light', 'prevent', 'zone'], beatenBy: ['box', 'heavy'], for: 'a yard to go: quick, straight ahead', flip: 'counter', te: 'man', back: 'lead', short: true, weak: true }),
  fbDive: RUN('Fullback Dive', 'dive', 'A', 'pow', 'dive', { beats: ['light', 'heavy'], beatenBy: ['box'], for: 'third and inches: the fullback behind the wedge', flip: 'toss', te: 'man', carrier: 4, needFb: true, short: true, inches: true }),
  sweep: RUN('Sweep', 'sweep', 'E', 'spd', 'sweep', { beats: ['man', 'blitz', 'box', 'heavy'], beatenBy: ['prevent', 'zone'], for: 'round the end behind a pulling guard', flip: 'counter', te: 'reach', back: 'lead', edge: true }),
  toss: RUN('Toss', 'toss', 'E', 'spd', 'toss', { beats: ['man', 'blitz', 'box', 'heavy'], beatenBy: ['prevent'], for: 'the ball pitched out to beat a heavy front to the edge', flip: 'trap', te: 'reach', back: 'lead', edge: true }),
  jetSweep: RUN('Jet Sweep', 'jet', 'E', 'spd', 'jet', { beats: ['man', 'box', 'blitz'], beatenBy: ['prevent', 'zone'], for: 'a receiver in full motion handed it at the snap: the corner outrun', flip: 'insideZone', te: 'reach', back: 'fake', jet: true, edge: true }),
  draw: RUN('Draw', 'draw', 'A', 'agi', 'draw', { beats: ['blitz', 'man', 'box'], beatenBy: ['zone'], for: 'a pass look against a rush pinning its ears back', flip: 'screen', te: 'pro', back: null, passLook: true, gunOnly: true }),
  // the quarterback's own runs (GK-38): the sneak behind the centre for a yard or less, any passer; the draw and the
  // power read with him carrying, only for a team whose passer is a runner
  qbSneak: RUN('QB Sneak', 'sneak', 'A', 'pow', 'wedge', { beats: ['light', 'box', 'zone'], beatenBy: ['heavy'], for: 'a yard or less: the passer straight in behind his centre', flip: 'paShot', te: 'man', carrier: 0, underOnly: true, short: true, inches: true, every: true }), /* (GK-38 every staff has it: a yard or less with the passer under centre, any passer) */
  qbDraw: RUN('QB Draw', 'draw', 'A', 'agi', 'draw', { beats: ['man', 'blitz', 'prevent'], beatenBy: ['zone', 'box'], for: 'the passer shows pass and runs it: the coverage turned and running with its men', flip: 'screen', te: 'pro', back: 'lead', carrier: 0, passLook: true, gunOnly: true, qbRun: true }),
  qbPower: RUN('QB Power', 'power', 'B', 'pow', 'power', { beats: ['zone', 'light', 'man'], beatenBy: ['box', 'heavy'], for: 'a running passer behind a pulling guard and his back as a lead blocker: one more man in the run game', flip: 'paBoot', te: 'down', back: 'lead', carrier: 0, gunOnly: true, qbRun: true }),
  // the quick game (three steps; from the gun one)
  slantFlat: PASS('Slant-Flat', 'tec', 3, { s1: 'slant', s2: 'flat', s3: 'slant', w1: 'slant', w2: 'hitch', b: 'check' }, ['s1', 's2'], { beats: ['zone', 'box', 'singleHigh'], beatenBy: ['man', 'blitz'], for: 'the ball out quick against a soft corner', flip: 'mesh', short: true }),
  stick: PASS('Stick', 'tec', 3, { s1: 'go', s2: 'stick', s3: 'flat', w1: 'hitch', w2: 'stick', b: 'check' }, ['s2', 's3'], { beats: ['zone', 'box'], beatenBy: ['man'], for: 'third and short through the air: the stick at the sticks', flip: 'shallow', short: true }),
  snag: PASS('Snag', 'tec', 3, { s1: 'hitch', s2: 'corner', s3: 'flat', w1: 'slant', w2: 'hitch', b: 'check' }, ['s1', 's2'], { beats: ['zone', 'twoHigh'], beatenBy: ['man'], for: 'a triangle on the flat defender', flip: 'mesh', need: ['s3|b'] }),
  spacing: PASS('Spacing', 'tec', 3, { s1: 'hitch', s2: 'hitch', s3: 'hitch', w1: 'hitch', w2: 'hitch', b: 'flat' }, ['s2', 'w2'], { beats: ['zone', 'box'], beatenBy: ['man', 'blitz'], for: 'five across, sitting in the holes of a zone', flip: 'yCross', short: true }),
  quickOut: PASS('Quick Outs', 'tec', 3, { s1: 'quickout', s2: 'quickout', w1: 'quickout', w2: 'quickout', b: 'check' }, ['s1', 'w1'], { beats: ['zone', 'prevent'], beatenBy: ['man'], for: 'the two-minute drill: out of bounds to stop the clock', flip: 'fourVerts', sideline: true }),
  // the drop-back game (five steps)
  smash: PASS('Smash', 'tec', 5, { s1: 'hitch', s2: 'corner', w1: 'hitch', w2: 'corner', b: 'check' }, ['s2', 's1'], { beats: ['zone', 'twoHigh', 'box'], beatenBy: ['man', 'singleHigh'], for: 'the corner over a cover two corner sitting on the hitch', flip: 'postWheel' }),
  flood: PASS('Flood', 'tec', 5, { s1: 'go', s2: 'out', s3: 'flat', w1: 'post', w2: 'dig', b: 'check' }, ['s2', 's3'], { beats: ['zone', 'singleHigh', 'box'], beatenBy: ['man', 'blitz'], for: 'three levels on one side against a three-deep zone', flip: 'mesh', need: ['s3|b'] }),
  mesh: PASS('Mesh', 'spd', 5, { s1: 'corner', s2: 'drag', w1: 'dig', w2: 'drag', b: 'wheel' }, ['s2', 'w2'], { beats: ['man', 'blitz'], beatenBy: ['prevent', 'zone'], for: 'two drags crossing under man coverage: the rub', flip: 'smash', need: ['w2'] }),
  shallow: PASS('Shallow Cross', 'spd', 5, { s1: 'dig', s2: 'drag', w1: 'go', w2: 'curl', b: 'check' }, ['s2', 's1'], { beats: ['man', 'blitz'], beatenBy: ['prevent'], for: 'the drag under, the dig behind it: a man beater', flip: 'flood' }),
  dagger: PASS('Dagger', 'tec', 5, { s1: 'dig', s2: 'seam', w1: 'go', w2: 'hitch', b: 'check' }, ['s1', 's2'], { beats: ['zone', 'singleHigh', 'box'], beatenBy: ['man'], for: 'the seam clears the hook, the dig comes in behind it', flip: 'mesh' }),
  levels: PASS('Levels', 'tec', 5, { s1: 'dig', s2: 'hitch', s3: 'drag', w1: 'curl', w2: 'hitch', b: 'check' }, ['s2', 's1'], { beats: ['zone', 'box'], beatenBy: ['man'], for: 'two in-breakers stacked on the hook defender', flip: 'shallow' }),
  curlFlat: PASS('Curl-Flat', 'tec', 5, { s1: 'curl', s2: 'flat', w1: 'curl', w2: 'flat', b: 'check' }, ['s1', 's2'], { beats: ['zone', 'singleHigh', 'box'], beatenBy: ['man', 'twoHigh'], for: 'a high-low on the flat defender in a three-deep zone', flip: 'smash' }),
  yCross: PASS('Y-Cross', 'spd', 7, { s1: 'go', s2: 'cross', w1: 'post', w2: 'drag', b: 'check' }, ['s2', 'w1'], { beats: ['man', 'singleHigh', 'blitz'], beatenBy: ['prevent', 'twoHigh'], for: 'the deep cross away from a single safety', flip: 'dagger' }),
  fourVerts: PASS('Four Verticals', 'spd', 7, { s1: 'go', s2: 'seam', s3: 'seam', w1: 'go', w2: 'seam', b: 'check' }, ['s2', 'w2'], { beats: ['singleHigh', 'man', 'blitz'], beatenBy: ['prevent', 'twoHigh'], for: 'four deep against three: a shot', flip: 'curlFlat', deep: true }),
  postWheel: PASS('Post-Wheel', 'spd', 7, { s1: 'post', s2: 'wheel', w1: 'dig', w2: 'curl', b: 'check' }, ['s2', 's1'], { beats: ['man', 'singleHigh', 'blitz'], beatenBy: ['prevent'], for: 'the wheel up the sideline behind a corner squatting on the flat', flip: 'stick', deep: true }),
  // play action (a run to fake: under centre, the pistol, the I)
  paBoot: PASS('Boot', 'agi', 5, { s1: 'go', s2: 'drag', s3: 'flat', w1: 'dig', w2: 'cross', b: 'flat' }, ['s2', 'b'], { pa: true, boot: 'boot', beats: ['box', 'heavy', 'man'], beatenBy: ['zone'], for: 'the run faked one way, the passer out the other with a flat and a cross', flip: 'insideZone' }),
  paShot: PASS('Play Action Shot', 'agi', 7, { s1: 'post', s2: 'dig', w1: 'go' }, ['s1', 'w1'], { pa: true, max: true, beats: ['box', 'singleHigh', 'heavy'], beatenBy: ['zone', 'prevent'], for: 'the safety bites on the run: over the top of him', flip: 'power', deep: true }),
  paCross: PASS('Play Action Cross', 'agi', 7, { s1: 'go', s2: 'cross', w1: 'dig', b: 'flat' }, ['s2', 's1'], { pa: true, beats: ['box', 'man', 'heavy'], beatenBy: ['zone'], for: 'the backers step up to the run and the cross goes behind them', flip: 'counter' }),
  // the moving pocket (GK-39): the launch point moved to the edge, away from where the rush is expected, for a free look
  sprintOut: PASS('Sprint Out', 'spd', 5, { s1: 'corner', s2: 'curl', s3: 'flat', w1: 'dig', w2: 'go', b: 'flat' }, ['s2', 's3'], { boot: 'sprint', beats: ['blitz', 'man', 'box'], beatenBy: ['zone', 'prevent'], for: 'the pocket moved to the strong side: a free look away from the rush, the corner and the flat on one defender', flip: 'flood' }),
  // the screen (to the back)
  screen: PASS('Screen', 'agi', 3, { s1: 'go', s2: 'go', w1: 'slant', b: 'screen' }, ['b', 'b'], { screen: true, beats: ['blitz', 'box', 'man'], beatenBy: ['zone'], for: 'let the rush through and dump it over them', flip: 'fourVerts', need: ['b'] }),
};

// ---- GK-23 a concept from a formation → the design the engine plays (sided: dir the call's side, ±1) ----
const ROUTE_DEPTH = (rt) => Math.max(...(ROUTES[rt] || [[0, 0]]).map((p) => p[0]));
// can this concept be run from this formation? (its carrier, its lead or kick-out man, its receivers)
function canRun(c, fid) {
  const f = FORMATIONS[fid], P = placesOf(fid), ro = f.roles, back = P.b.includes(1) && ro[1] === 'rb';
  if (c.kind === 'run') {
    if (!back) return false; // (empty: nobody to hand it to)
    if (c.needFb && !(ro[4] === 'fb' && P.b.includes(4))) return false;
    if (c.needLead && !P.b.some((s) => s !== 1)) return false;
    if (c.needKick && !P.b.some((s) => s !== 1) && !P.inline.size && !P.wing.size) return false;
    if (c.gunOnly && f.base !== 'gun' && f.base !== 'pistol') return false;
    if (c.underOnly && (f.base === 'gun' || f.base === 'pistol')) return false; // (the sneak: the passer under centre)
    if (c.jet && !jetMan(fid)) return false;
    return true; }
  if (c.pa && !(['under', 'pistol', 'iform', 'jumbo'].includes(f.base) && back)) return false;
  if (c.screen && !back) return false;
  for (const n of c.need || []) if (!n.split('|').some((k) => slotAt(P, k) != null)) return false;
  return c.reads.every((k) => slotAt(P, k) != null || (k[0] === 's' && P.b.length));
}
// the jet's man: a receiver off the line on the weak side, nearest in
function jetMan(fid) { const f = FORMATIONS[fid], P = placesOf(fid); return [...P.w].reverse().find((s) => f.spots[s][0] <= -1.5 && f.roles[s] === 'wr') ?? null; }

// the design: { side, name, pers, form (the engine's base), formation, kind, call, dir: 'call', strong (±1), run | pass,
// jobs, pre: { motion }, spots (unsided), beats, beatenBy, for }
function build(cid, fid, strong, motion) {
  const c = CONCEPTS[cid], f = FORMATIONS[fid], P = placesOf(fid), ro = f.roles, jobs = {}, J = (job, o = {}) => ({ job, ...o });
  const dz = { side: 'off', gen: true, name: `${c.name} · ${f.name}${strong < 0 ? ' weak' : ''}${motion ? ' (motion)' : ''}`, concept: cid, pers: f.pers, form: f.base, formation: fid, kind: c.kind, call: c.call, dir: 'call', strong, spots: f.spots, beats: c.beats, beatenBy: c.beatenBy, for: c.for, jobs };
  if (c.kind === 'run') {
    const carrier = c.jet ? jetMan(fid) : c.carrier ?? 1; dz.run = { carrier, gap: c.gap, type: c.type, ...(c.jet || c.carrier != null ? { fixed: true } : {}) };
    dz.line = LINE[c.line];
    for (let slot = 1; slot <= 5; slot++) { if (slot === carrier) { jobs[slot] = J('carry'); continue; }
      const [, w] = f.spots[slot], ps = w * strong > 0, role = ro[slot]; // (ps: on the play's side)
      if (P.b.includes(slot)) jobs[slot] = slot === 1 ? J(c.jet || c.carrier ? 'fake' : 'lead') : c.back === 'kick' || (c.needKick && !P.inline.size) ? J('kick') : c.back === 'fake' ? J('fake') : c.back ? J('lead') : J('pro');
      else if (P.inline.has(slot) || P.wing.has(slot)) jobs[slot] = c.needKick && P.wing.has(slot) && ps && !P.b.some((s) => s !== 1) ? J('kick') : J(ps ? (c.te || 'man') : c.type === 'counter' && role === 'te' && !ps ? 'man' : 'man');
      else jobs[slot] = J('stalk'); }
    if (motion && c.jet) dz.pre = { motion: { slot: carrier, jet: true } };
  } else {
    const reads = [], used = new Set();
    for (const [key, rt] of Object.entries(c.routes)) { let slot = slotAt(P, key); if (slot == null && key[0] === 's' && !(key === 's1' || key === 's2')) slot = P.b.find((s) => !used.has(s)); if (slot == null || used.has(slot)) continue; used.add(slot);
      jobs[slot] = P.b.includes(slot) && rt === 'check' ? J('check', { route: 'check' }) : J('route', { route: P.b.includes(slot) && !['check', 'flat', 'swing', 'wheel', 'screen', 'angle'].includes(rt) ? 'flat' : rt }); }
    for (const key of c.reads) { const s0 = slotAt(P, key) ?? P.b.find((s) => jobs[s]?.route); if (s0 != null && jobs[s0]?.job === 'route' && !reads.includes(s0)) reads.push(s0); }
    for (let slot = 1; slot <= 5; slot++) if (jobs[slot]?.job === 'route' && !reads.includes(slot) && !P.b.includes(slot)) reads.push(slot); // (PC-4 his progression: the concept's reads, then the rest of the routes)
    for (let slot = 1; slot <= 5; slot++) if (jobs[slot]?.job === 'route' && !reads.includes(slot)) reads.push(slot); // (the backs' routes, the check-down, last)
    for (let slot = 1; slot <= 5; slot++) if (!jobs[slot]) jobs[slot] = P.b.includes(slot) ? (c.max || c.pa ? J('pro') : J('check', { route: 'check' })) : P.inline.has(slot) && (c.max || ro[slot] === 'te') ? J('pro') : J('route', { route: 'go' });
    if (c.max) for (const s of P.b) jobs[s] = J('pro'); // (max protection: the backs stay in)
    if (c.pa) for (const s of P.b) if (jobs[s].job === 'pro' || jobs[s].route === 'check') jobs[s] = J('fake');
    dz.pass = { drop: f.base === 'gun' || f.base === 'pistol' ? Math.max(1, c.drop - 2) : c.drop, timing: c.drop, reads, /* (PC-2 from the gun the drop is shorter, the concept's timing the same) */ ...(c.pa ? { pa: true } : {}), ...(c.screen ? { screen: true } : {}), ...(c.boot ? { boot: c.boot } : {}) };
    if (motion) { const m = [...P.w].reverse().find((s) => f.spots[s][0] <= -1.5); if (m != null) dz.pre = { motion: { slot: m } }; }
    if (!c.screen) { const hot = reads.find((s) => !P.b.includes(s)); if (hot != null) dz.post = { hot }; }
    const deep = Math.max(0, ...reads.map((sl) => jobs[sl]).filter((j) => j?.job === 'route').map((j) => ROUTE_DEPTH(j.route))); // (how far it goes: where the passer looks, not the clear-outs)
    dz.deepest = deep; }
  for (const k of ['pt', 'pg', 'c', 'bg', 'bt']) jobs[k] = J(c.kind === 'run' ? dz.line[k] : 'pro');
  return dz;
}
// the design sided for the call: the line's jobs on its slots by the play's side, the spots across by the strength
// (the line's slots left to right: 6 LT, 7 LG, 8 C, 9 RG, 10 RT)
const SIDED = new Map();
export function sided(dz, dir) {
  const key = `${dz.formation}:${dz.concept}:${dz.strong}:${dz.pre?.motion ? 1 : 0}:${dir}`; let o = SIDED.get(key); if (o) return o;
  const s = dir * dz.strong, jobs = {}, L = dir > 0 ? { pt: 10, pg: 9, c: 8, bg: 7, bt: 6 } : { pt: 6, pg: 7, c: 8, bg: 9, bt: 10 };
  for (const [k, j] of Object.entries(dz.jobs)) jobs[L[k] ?? k] = j;
  const spots = {}; for (const [slot, [d, w]] of Object.entries(dz.spots)) spots[slot] = [d, w * s];
  o = { ...dz, jobs, spots, dir: dir > 0 ? 'right' : 'left', ...(dz.pre?.motion ? { pre: { ...dz.pre, motion: { ...dz.pre.motion, dir } } } : {}) }; SIDED.set(key, o); return o;
}

// ---- GK-24 the variations: every concept from every formation that can run it, to the strength and (the inside runs,
// where there is an end in tight to run away from) away from it; with its motion and without ----
const tagsOfC = (c, dz) => c.kind === 'run'
  ? { o: c.gap === 'A' || c.gap === 'B' ? 'in' : 'out', short: !c.edge && !c.passLook, edge: !!c.edge, passLook: !!c.passLook, ...(c.qbRun ? { qbRun: true } : {}), ...(c.every ? { every: true } : {}), ...(c.inches || (c.short && ['13', '22', '23', '31'].includes(dz.pers)) ? { inches: !!c.inches, goal: true } : {}) }
  : { o: c.screen ? 'out' : c.pa ? 'pa' : dz.deepest >= 18 ? 'deep' : 'quick', short: dz.deepest <= 7, ...(dz.deepest >= 18 ? { room: Math.round(dz.deepest * 0.8) } : {}), ...(c.sideline ? { sideline: true } : {}) };
let GEN = null;
export function offenceBook() {
  if (GEN) return GEN; const out = [];
  for (const [cid, c] of Object.entries(CONCEPTS)) for (const fid of Object.keys(FORMATIONS)) {
    if (!canRun(c, fid)) continue; const P = placesOf(fid);
    if (c.kind === 'pass' && ['13', '22', '23', '30', '31'].includes(FORMATIONS[fid].pers) && !(c.pa || ['stick', 'slantFlat', 'flood', 'screen', 'quickOut'].includes(cid))) continue; // (the big groups: play action and the short game)
    const vars = [[1, false]];
    if (c.kind === 'run' && c.weak && (P.inline.size || P.wing.size || P.b.length > 1)) vars.push([-1, false]);
    if (c.jet) vars[0][1] = true; // (the jet is its motion)
    else if (c.kind === 'pass' && !c.screen && P.w.some((s) => FORMATIONS[fid].spots[s][0] <= -1.5) && ['flood', 'mesh', 'smash', 'yCross', 'paBoot', 'dagger', 'stick', 'snag'].includes(cid)) vars.push([1, true]);
    for (const [strong, motion] of vars) { const dz = build(cid, fid, strong, motion), id = `bk/${cid}/${fid}${strong < 0 ? '/wk' : ''}${motion && !c.jet ? '/mo' : ''}`;
      out.push({ id, sim: `c:${cid}`, concept: cid, pers: dz.pers, form: dz.form, formation: fid, call: c.call, flip: c.flip ? `c:${c.flip}` : null, design: dz, name: dz.name, gen: true, beats: c.beats, beatenBy: c.beatenBy, for: c.for, ...tagsOfC(c, dz) }); } }
  return (GEN = out);
}

// ---- GK-25 GK-31 the defence's book ----
// fronts, each its package's: where each of the eleven lines up ([yards off, across], null: where the book's own line-up
// has him, the corners over their receivers), who rushes and through what (place: [gap, side]); a lineman not rushing
// two-gaps (reads and plays the run where he is: the box), and the family a front with eight up is called as
const FR = (name, pkg, spots, rush, o = {}) => ({ name, pkg, pers: pkg, spots, rush, ...o });
const CB = null, R4 = { 0: ['C', 'L'], 1: ['A', 'L'], 2: ['B', 'R'], 3: ['C', 'R'] }, R34 = { 0: ['D', 'L'], 1: ['B', 'L'], 2: ['A', 'R'], 3: ['B', 'R'] }, S2 = [[12, -6], [11, 6]], S2N = [[12, -6], [12, 6]];
export const FRONTS = {
  // base 4-3
  over43: FR('4-3 Over', 'base43', [[1, -4.9], [1, -1], [1, 1.2], [1, 5.6], [4.5, -4], [4.5, 0.5], [4.5, 4.5], CB, CB, ...S2], R4),
  under43: FR('4-3 Under', 'base43', [[1, -5.6], [1, -2.3], [1, 0.6], [1, 4.9], [4.5, -4], [4.5, 0], [1.2, 6.8], CB, CB, ...S2], R4),
  wide9: FR('Wide Nine', 'base43', [[1, -7], [1, -1.6], [1, 1.6], [1, 7], [4.5, -4], [4.5, 0], [4.5, 4], CB, CB, ...S2], R4),
  bear46: FR('Bear', 'base43', [[1, -5.6], [1, -2.3], [1, 0], [1, 2.3], [4.5, -3], [4.5, 1], [1.2, 5.6], CB, CB, [12, 0], [5, 4]], R4, { box: true }),
  // base 3-4 (the outside backers stood up on the edge; one rushes, one drops)
  okie34: FR('3-4 Okie', 'base34', [[1.2, -6.6], [1, -3.4], [1, 0], [1, 3.4], [4.5, -2], [4.5, 2], [1.2, 6.6], CB, CB, ...S2], R34),
  tite34: FR('3-4 Tite', 'base34', [[1.2, -6], [1, -2.3], [1, 0], [1, 2.3], [4.5, -2.2], [4.5, 2.2], [1.2, 6], CB, CB, ...S2], R34),
  // the big fronts
  fiveTwo: FR('5-2', 'fiveTwo', [[1, -6], [1, -3], [1, 0], [1, 6], [1, 3], [4, -2], [4, 2], CB, CB, ...S2], R4, { box: true, read: { 4: 'R' } }),
  fourFour: FR('4-4', 'fourFour', [[1, -5.6], [1, -1.5], [1, 1.5], [1, 5.6], [4, -4.5], [4, -1], [4, 2.5], CB, CB, [12, 0], [4, 5]], R4, { box: true }),
  goal623: FR('Goal Line 6-2', 'goal623', [[1, -5.6], [1, -1.5], [1, 1.5], [1, 5.6], [3, -3], [3, 1], [1, 3.4], CB, CB, [6, 0], [1, 7.4]], R4, { box: true, heavy: true, read: { 6: 'R', 10: 'R' } }),
  goal533: FR('Goal Line 5-3', 'goal533', [[1, -5.6], [1, -2.3], [1, 0], [1, 5.6], [3, -3.5], [3, 0], [3, 3.5], CB, CB, [6, 0], [1, 2.3]], R4, { box: true, heavy: true, read: { 10: 'R' } }),
  // nickel
  over425: FR('Nickel Over', 'nickel425', [[1, -5.6], [1, -1.2], [1, 1.2], [1, 5.6], [4.5, -2.5], [4.5, 2.5], [5, 9], CB, CB, ...S2N], R4),
  wide425: FR('Nickel Wide Nine', 'nickel425', [[1, -7], [1, -1.6], [1, 1.6], [1, 7], [4.5, -2.5], [4.5, 2.5], [5, 9], CB, CB, ...S2N], R4),
  stack335: FR('3-3-5 Stack', 'nickel335', [[4, -4], [1, -3.4], [1, 0], [1, 3.4], [4.5, 0.2], [4.2, 4], [5, 9], CB, CB, ...S2N], { 1: ['B', 'L'], 2: ['A', 'R'], 3: ['B', 'R'] }),
  tite335: FR('3-3-5 Tite', 'nickel335', [[1.2, -6.2], [1, -2.3], [1, 0], [1, 2.3], [4.5, -1.5], [4.5, 2.5], [5, 9], CB, CB, ...S2N], R34),
  okie245: FR('2-4-5 Okie', 'nickel245', [[1.2, -6.4], [1, -1.6], [1, 1.6], [1.2, 6.4], [4.5, -2.5], [4.5, 2.5], [5, 9], CB, CB, ...S2N], { 0: ['D', 'L'], 1: ['A', 'L'], 2: ['B', 'R'], 3: ['D', 'R'] }),
  // dime and quarter
  dime416: FR('Dime', 'dime416', [[1, -6.4], [1, -1.2], [1, 1.2], [1, 6.4], [6, -6], [5, 0], [5, 9], CB, CB, ...S2N], R4),
  dime326: FR('Dime 3-2', 'dime326', [[1.2, -6.4], [1, -2.3], [1, 0.6], [1, 3.6], [6, -6], [5, 1], [5, 9], CB, CB, ...S2N], R34),
  quarter: FR('Quarter', 'quarter317', [[1, -4], [1, 0], [1, 4], [7, 6], [8, -6], [7, 0], [6, 9], CB, CB, [16, -8], [16, 8]], { 0: ['C', 'L'], 1: ['A', 'L'], 2: ['C', 'R'] }, { drop: { 3: 'curl' } }),
};
// the coverages: each place's job (4 WILL, 5 MIKE, 6 SAM or the nickel, 7 and 8 the corners, 9 the free safety, 10 the
// strong safety or the heavy front's end); man on the offence's slots (2 X, 3 Z, 4 the slot, 5 the end, 1 the back)
const Z = (area, at) => ({ job: 'zone', area, at }), M = (on) => ({ job: 'man', on }), RU = (gap, at) => ({ job: 'rush', gap, at });
// GK-25b each man call carries its technique: press (on the receiver at the line, a jam inside five yards), trail (press
// and run on his hip, underneath, two deep over the top), off (a cushion, reading the route)
export const COVERS = {
  c0: { name: 'Cover 0', man: true, press: 'press', shell: 'none', jobs: { 4: M(1), 5: RU('A', 'L'), 6: RU('D', 'R'), 7: M(2), 8: M(3), 9: M(5), 10: M(4) } },
  c1: { name: 'Cover 1', man: true, press: 'press', shell: 'singleHigh', jobs: { 4: M(1), 5: Z('hook', 'M'), 6: M(5), 7: M(2), 8: M(3), 9: Z('deepmid', 'M'), 10: M(4) } },
  c1r: { name: 'Cover 1 Robber', man: true, press: 'off', shell: 'singleHigh', jobs: { 4: M(1), 5: M(5), 6: M(4), 7: M(2), 8: M(3), 9: Z('deepmid', 'M'), 10: Z('robber', 'M') } },
  c2: { name: 'Cover 2', shell: 'twoHigh', jobs: { 4: Z('hook', 'L'), 5: Z('middle', 'M'), 6: Z('hook', 'R'), 7: Z('flat', 'L'), 8: Z('flat', 'R'), 9: Z('deep2', 'L'), 10: Z('deep2', 'R') } },
  c2m: { name: '2 Man', man: true, press: 'trail', shell: 'twoHigh', jobs: { 4: M(1), 5: M(5), 6: M(4), 7: M(2), 8: M(3), 9: Z('deep2', 'L'), 10: Z('deep2', 'R') } },
  t2: { name: 'Tampa 2', shell: 'twoHigh', jobs: null }, // (cover 2 with the middle backer running down the middle: below)
  c3: { name: 'Cover 3', shell: 'singleHigh', jobs: { 4: Z('curl', 'L'), 5: Z('hook', 'L'), 6: Z('hook', 'R'), 7: Z('deep3', 'L'), 8: Z('deep3', 'R'), 9: Z('deepmid', 'M'), 10: Z('curl', 'R') } },
  c3b: { name: 'Cover 3 Buzz', shell: 'singleHigh', jobs: { 4: Z('curl', 'L'), 5: Z('middle', 'M'), 6: Z('flat', 'R'), 7: Z('deep3', 'L'), 8: Z('deep3', 'R'), 9: Z('deepmid', 'M'), 10: Z('hook', 'R') } },
  c4: { name: 'Cover 4', shell: 'twoHigh', jobs: { 4: Z('curl', 'L'), 5: Z('hook', 'M'), 6: Z('curl', 'R'), 7: Z('quarter', 'L'), 8: Z('quarter', 'R'), 9: Z('quarterIn', 'L'), 10: Z('quarterIn', 'R') } },
  c6: { name: 'Cover 6', shell: 'twoHigh', jobs: { 4: Z('hook', 'L'), 5: Z('middle', 'M'), 6: Z('curl', 'R'), 7: Z('quarter', 'L'), 8: Z('flat', 'R'), 9: Z('quarterIn', 'L'), 10: Z('deep2', 'R') } },
  prev: { name: 'Prevent', shell: 'twoHigh', prevent: true, jobs: { 4: Z('curl', 'L'), 5: Z('middle', 'M'), 6: Z('curl', 'R'), 7: Z('deep3', 'L'), 8: Z('deep3', 'R'), 9: Z('deepmid', 'M'), 10: Z('deep2', 'R') } },
};
COVERS.t2.jobs = { ...COVERS.c2.jobs, 5: Z('deepmid', 'M') };
// the pressures: who comes (place: [gap, side]); the man he would have covered is picked up by a zone player or left to
// the passer's hot read; the fire zone drops an end into the flat
export const PRESSURES = {
  none: { name: '', rush: {} },
  mikeA: { name: 'Mike A', rush: { 5: ['A', 'L'] } },
  will: { name: 'Will Edge', rush: { 4: ['D', 'L'] }, need: [[4, 'OLB']] },
  sam: { name: 'Sam Edge', rush: { 6: ['D', 'R'] }, need: [[6, 'OLB']] },
  nickel: { name: 'Nickel Blitz', rush: { 6: ['E', 'R'] }, need: [[6, 'CB']] },
  dime: { name: 'Dime Blitz', rush: { 4: ['D', 'L'] }, need: [[4, 'SS']] },
  corner: { name: 'Corner Blitz', rush: { 7: ['E', 'L'] }, rotate: { 9: Z('deep3', 'L'), 10: Z('deepmid', 'M') } },
  safety: { name: 'Safety Blitz', rush: { 10: ['C', 'R'] } },
  doubleA: { name: 'Double A', rush: { 4: ['A', 'L'], 5: ['A', 'R'] }, need: [[4, 'OLB']] },
  fire: { name: 'Fire Zone', rush: { 4: ['B', 'L'], 5: ['A', 'L'] }, drop: { 0: Z('flat', 'L') }, need: [[4, 'OLB']] },
  sim: { name: 'Sim Pressure', rush: { 5: ['A', 'R'] }, drop: { 3: Z('hook', 'R') } }, // (four come, but not the four he counted: an end drops, a backer comes)
  spy: { name: 'Spy', rush: {}, spy: 5 }, // (the middle backer on the passer: he does not get out of it running)
};
// what goes with what (a coverage's own pressures; the fronts that run it)
const OKP = { c0: ['none'], c1: ['none', 'mikeA', 'will', 'sam', 'nickel', 'dime', 'safety', 'doubleA', 'corner', 'spy'], c1r: ['none', 'will', 'sam', 'nickel', 'spy'], c2: ['none', 'sam', 'will', 'sim'], c2m: ['none', 'mikeA', 'spy'], t2: ['none', 'sim'], c3: ['none', 'mikeA', 'will', 'sam', 'nickel', 'dime', 'corner', 'fire', 'safety', 'sim', 'spy'], c3b: ['none', 'will', 'mikeA', 'sim'], c4: ['none', 'mikeA', 'sam', 'will', 'sim', 'dime'], c6: ['none', 'will', 'sim'], prev: ['none', 'spy'] };
// (each package's coverages: the big fronts play man behind eight up; the dime and the quarter keep a lid on it)
const ALL_C = Object.keys(COVERS).filter((c) => c !== 'prev');
const OKC = { base43: ALL_C, base34: ['c0', 'c1', 'c1r', 'c2', 'c3', 'c3b', 'c4', 'c6'], fiveTwo: ['c0', 'c1', 'c1r', 'c3'], fourFour: ['c0', 'c1', 'c1r', 'c3'], goal623: ['c0', 'c1'], goal533: ['c0', 'c1', 'c1r'],
  nickel425: ALL_C, nickel335: ['c0', 'c1', 'c2', 'c3', 'c4', 'c6', 'c2m'], nickel245: ['c1', 'c2', 'c3', 'c4', 'c2m'], dime416: ['c1', 'c2', 'c2m', 't2', 'c3', 'c4', 'c6', 'prev'], dime326: ['c1', 'c2', 'c3', 'c4', 'c6'], quarter317: ['prev', 'c4', 'c2'] };
function defBuild(fr, cv, pr) {
  const F2 = FRONTS[fr], C = COVERS[cv], P2 = PRESSURES[pr], jobs = {}, line = new Set([...Object.keys(F2.rush), ...Object.keys(F2.read || {})].map(Number));
  for (const [n, j] of Object.entries(C.jobs)) if (!line.has(+n)) jobs[n] = j;
  for (const [n, [gap, at]] of Object.entries(F2.rush)) jobs[n] = RU(gap, at); // (the front's own rush)
  for (const [n, at] of Object.entries(F2.read || {})) jobs[n] = Z('box', at); // (a two-gap lineman: he plays the run where he is)
  for (const [n, area] of Object.entries(F2.drop || {})) jobs[n] = Z(area, 'R');
  for (let n = 0; n < 11; n++) if (!jobs[n]) jobs[n] = n < 4 ? RU('B', n < 2 ? 'L' : 'R') : Z('hook', 'M');
  const freed = [];
  for (const [n, [gap, at]] of Object.entries(P2.rush)) { if (jobs[n]?.job === 'man') freed.push(jobs[n].on); jobs[n] = RU(gap, at); }
  for (const [n, j] of Object.entries(P2.rotate || {})) jobs[n] = j;
  for (const [n, j] of Object.entries(P2.drop || {})) jobs[n] = j;
  if (P2.spy != null) { if (jobs[P2.spy]?.job === 'man') freed.push(jobs[P2.spy].on); jobs[P2.spy] = { job: 'spy' }; }
  for (const on of freed) { const pick = [5, 10, 6, 4].find((n) => jobs[n]?.job === 'zone' && ['hook', 'robber', 'middle', 'curl'].includes(jobs[n].area)); if (pick != null) jobs[pick] = M(on); } // (his man to the hook or the robber, else the hot read)
  const rushers = Object.values(jobs).filter((j) => j.job === 'rush').length, man = Object.values(jobs).filter((j) => j.job === 'man').length >= 3;
  const big = ['base43', 'base34', 'fourFour'].includes(F2.pkg), inBox = (F2.box || (cv === 'c1r' && big)) && !!C.man; // (eight in the box and man on everyone else: the bear, the big fronts, the goal line, the base front with its robber down)
  const call = C.prevent ? 'prevent' : inBox && rushers <= 4 ? 'box' : rushers >= 5 ? 'blitz' : man ? 'man' : 'zone';
  const shell = C.shell, light = ['nickel425', 'nickel335', 'nickel245', 'dime416', 'dime326', 'quarter317'].includes(F2.pkg), beats = [...(F2.box || F2.heavy ? ['in', 'short', 'inches'] : []), ...(rushers >= 5 ? ['deep', 'pa'] : []), ...(rushers <= 3 ? ['deep', 'quick'] : []), ...(man ? ['quick', 'tec'] : []), ...(shell === 'twoHigh' ? ['deep', 'out'] : []), ...(shell === 'singleHigh' ? ['in', 'quick'] : []), ...(C.prevent ? ['deep', 'sideline'] : []), ...(light ? ['spread'] : [])];
  const beatenBy = [...(rushers >= 5 ? ['screen', 'quick', 'draw'] : []), ...(rushers <= 3 ? ['in', 'scramble'] : []), ...(shell === 'twoHigh' ? ['in'] : []), ...(shell === 'singleHigh' ? ['deep'] : []), ...(man ? ['agi', 'mesh'] : []), ...(F2.box ? ['pa', 'out'] : []), ...(light ? ['power', 'heavy'] : []), ...(C.prevent ? ['in', 'short'] : [])];
  if (call === 'box' && !F2.heavy && jobs[10]?.job === 'zone') jobs[10] = Z('box', 'R'); // (the eighth man: the strong safety down in the box, on the run first)
  const spots = call === 'box' && !F2.box ? F2.spots.map((x, n) => (n === 10 ? [5, 4] : n >= 4 && n <= 6 && x ? [Math.min(x[0], 3.8), x[1]] : x)) : F2.spots; // (eight in the box: the strong safety down, the backers up)
  return { side: 'def', gen: true, name: [F2.name, C.name, P2.name].filter(Boolean).join(' · '), front: fr, cover: cv, pressure: pr, pkg: F2.pkg, pers: F2.pkg, call, shell, rushers, jobs, spots, press: C.press ?? null, /* (GK-25b the man calls' technique: press at the line (cover 0, cover 1), press and trail underneath with two deep (2 man), off and read with a robber down (cover 1 robber)) */ beats: [...new Set(beats)], beatenBy: [...new Set(beatenBy)],
    for: C.prevent ? 'the end of a half: nothing over the top' : F2.heavy ? 'the goal line and a yard to go' : rushers >= 6 ? 'all out: get home before the ball is out' : rushers >= 5 ? `pressure from ${P2.name.toLowerCase()} behind ${C.name}` : rushers <= 3 ? `three rush, eight drop into ${C.name}` : F2.box ? 'eight in the box against the run' : man ? 'tight on every receiver' : `${C.name}: everyone his area, the ball in front` };
}
let DGEN = null;
export function defenceBook() {
  if (DGEN) return DGEN; const out = [];
  for (const fr of Object.keys(FRONTS)) for (const cv of OKC[FRONTS[fr].pkg]) for (const pr of OKP[cv]) {
    const P2 = PRESSURES[pr], pl = PACKAGES[FRONTS[fr].pkg].places; if (P2.need && !P2.need.every(([n, pos]) => pl[n] === pos)) continue;
    if (FRONTS[fr].heavy && ['corner', 'safety', 'fire', 'sim'].includes(pr)) continue; if (Object.keys(P2.rush).some((n) => FRONTS[fr].rush[n] || FRONTS[fr].read?.[n])) continue; // (a man already rushing cannot be the blitzer)
    const dd = defBuild(fr, cv, pr); out.push({ id: `bd/${fr}/${cv}/${pr}`, ...dd }); }
  return (DGEN = out);
}
// a defensive call sided: as written (its L and R are the field's)
export const defById = (id) => defenceBook().find((d) => d.id === id);
