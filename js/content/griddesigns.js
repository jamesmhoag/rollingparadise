// GK-17 the designed plays (Build → Playbook, the DESIGNS table): plays drawn up as a coach draws them, each player's
// assignment set by hand, saved into the book every team runs (the situation's filter decides when, as for every play:
// content/gridplaybook.js fits). The engine (sport/gridsim.js) starts every man on his assignment: a lineman's block
// (on the man across, a double on the point of attack, a down block, a reach, a pull to lead, kick out or trap, a climb
// to the backers, pass protection), a back's or an end's (the carry through a gap, a fake, a lead or kick-out block,
// a stalk block downfield, a route from the route tree, a check release), a defender's (a rush through a gap, man on a
// receiver, a zone, a spy on the passer). What happens after is the matchups: a route is run as the man can run it,
// read as the passer can read it, and the ball goes only where a receiver of his is.
//
// offence: { side: 'off', name, pers, form, kind: 'run' | 'pass', call (pow | agi | spd | tec, its trait in the play
// call), dir ('call': the field's side | 'left' | 'right'), run: { carrier, gap (A … E), type }, pass: { drop, reads:
// [slot, slot], pa, screen }, jobs: { slot: { job, … } }, pre: { flip (a play id), motion: { slot, dir }, checks: {
// defence: play id } }, post: { hot: slot, sight: { slot, zone: route, man: route } } }
// defence: { side: 'def', name, call (box | zone | man | blitz | prevent: the family it is called as), jobs: { place
// (0 … 10: DE, DT, DT, DE, OLB, MLB, OLB, CB, CB, FS, SS): { job: 'rush', gap, at: L | R } | { job: 'man', on: slot } |
// { job: 'zone', area, at: L | M | R } | { job: 'spy' } } }

// the offence's places (squad order) and what each is called in a personnel group and formation
export const OFF_SLOTS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
export const offName = (slot, pers = '11', form = 'gun') => slot === 4 ? (form === 'iform' || form === 'jumbo' || pers === '21' || pers === '22' ? 'FB' : pers === '20' ? 'RB2' : pers === '12' || pers === '13' ? 'TE2' : 'SLOT') : slot === 5 ? (pers === '10' || pers === '20' ? 'WR4' : 'TE') : slot === 3 && (pers === '13' || pers === '22') ? (pers === '13' ? 'TE3' : 'TE2') : ['QB', 'RB', 'X', 'Z', '', '', 'LT', 'LG', 'C', 'RG', 'RT'][slot]; // (GK-20 by the personnel: the big groups' extra ends in the receivers' places)
export const DEF_NAMES = ['DE', 'DT', 'DT', 'DE', 'WILL', 'MIKE', 'SAM', 'CB', 'CB', 'FS', 'SS'];
// GK-17a the gaps, in yards across from the ball: A between centre and guard, B guard and tackle, C outside the
// tackle, D outside the tight end, E the edge (round the end, the perimeter)
export const GAPS = { A: 0.8, B: 2.3, C: 3.6, D: 5.2, E: 9.5 };
// GK-17b the run types: how the line blocks it and how the back takes it (football's own schemes)
export const RUN_TYPES = {
  dive: { hand: 0.55 }, iso: { hand: 0.65, fb: 'lead' }, zone: { hand: 0.6, reach: true }, stretch: { hand: 0.7, reach: true }, power: { hand: 0.7, down: true, fb: 'kick' },
  counter: { hand: 0.8, counter: true, down: true }, trap: { hand: 0.6, trap: true }, sweep: { hand: 0.75, toss: true, reach: true, fb: 'lead' }, toss: { hand: 0.45, toss: true, reach: true }, draw: { hand: 1.1, passLook: true },
  duo: { hand: 0.6, down: false }, jet: { hand: 0.3, toss: false, reach: true },
  sneak: { hand: 0, wedge: true }, // (GK-38 the sneak: the passer keeps it off the snap behind a wedge, every lineman driving the man over him, the spare ones in on the nearest)
};
// GK-17c the route tree (yards up the field, yards out toward his sideline; negative: in), as receivers run them
export const ROUTES = {
  flat: [[1, 3], [3, 9]], slant: [[2, 0], [7, -5]], quickout: [[5, 0], [5, 6]], hitch: [[6, 0], [5, 0]], stick: [[6, 0], [6, 1]], curl: [[12, 0], [10, -1.5]], comeback: [[14, 0], [11, 4]],
  out: [[10, 0], [10, 6]], dig: [[12, 0], [13, -10]], drag: [[1.5, -1], [3, -18]], cross: [[2, -2], [5, -22]], corner: [[10, 0], [18, 7]], post: [[10, 0], [22, -7]], go: [[6, 0], [30, 1]], fade: [[6, 1], [28, 4]], seam: [[8, 0], [26, 0]],
  wheel: [[2, 5], [20, 7]], swing: [[0, 4], [1, 9]], angle: [[2, 4], [5, -2]], arrow: [[1, 2], [4, 8]], check: [[2, -2], [4, -3]], screen: [[1, 3], [2, 7]],
};
// GK-17d the zones a defender can take: [yards off the ball, yards across toward his side (L −, R +)]
export const AREAS = { box: [4, 3], flat: [4, 17], curl: [9, 12], hook: [7, 6], middle: [8, 0], robber: [10, 0], deep3: [15, 16], deepmid: [16, 0], deep2: [15, 10], quarter: [14, 18], quarterIn: [14, 6] };
export const OL_JOBS = ['man', 'double', 'down', 'reach', 'pull-lead', 'pull-kick', 'pull-trap', 'climb', 'pro'];
export const BACK_JOBS = ['route', 'carry', 'fake', 'lead', 'kick', 'stalk', 'pro', 'check'];
// the drops: the read timing they give (seconds to the first read and the second)
const READS_AT = { 1: [1.1, 1.6], 3: [1.4, 1.9], 5: [2.2, 2.8], 7: [2.8, 3.4] };

// a design → the engine's play: the run's hole, flags and handoff, or the pass's drop, routes, reads and their timing
export function engineOf(dz) {
  if (dz.kind === 'run') { const R = dz.run || {}, ty = RUN_TYPES[R.type] || RUN_TYPES.dive, carrier = R.carrier === 0 ? 'qb' : R.carrier === 4 ? 'fb' : R.carrier === 2 || R.carrier === 3 ? 'wr' : null;
    return { run: true, P: { hole: ty.wedge ? 0 : GAPS[R.gap] ?? 0.8, /* (the sneak: straight over the centre) */ counter: !!ty.counter, hand: ty.hand, toss: !!ty.toss, reach: !!ty.reach, down: !!ty.down, trap: !!ty.trap, wedge: !!ty.wedge, pull: [], fb: ty.fb, carrier, needFb: carrier === 'fb', ...(R.fixed && R.carrier != null ? { carrierSlot: R.carrier } : {}) } }; } // (fixed: the carrier is that man wherever he lines up, GK-22)
  const S = dz.pass || {}, routes = {}; for (const [slot, j] of Object.entries(dz.jobs || {})) if (+slot >= 1 && +slot <= 5) routes[slot] = j.job === 'route' || j.job === 'check' ? j.route || 'hitch' : 'block';
  const reads = (S.reads || []).filter((n) => routes[n] && routes[n] !== 'block'); /* (PC-4 his whole progression) */ const first = Object.keys(routes).filter((n) => routes[n] !== 'block').map(Number); while (reads.length < 2 && first.length) { const n = first.shift(); if (!reads.includes(n)) reads.push(n); }
  return { run: false, P: { drop: S.drop ?? 5, protect: 5 + Object.values(routes).filter((x) => x === 'block').length, routes, reads: reads.length ? reads : [2, 3], at: READS_AT[S.timing ?? S.drop ?? 5] || READS_AT[5], /* (PC-2 the concept's timing, whatever the drop's steps) */ fake: !!S.pa, screen: !!S.screen, boot: S.boot ?? null } };
}
// a design's tags for the situation's filter: its family (o), short, room (how far down the field it goes), edge, a pass look
export function tagsOf(dz) {
  if (dz.kind === 'run') { const g = dz.run?.gap || 'A', ty = dz.run?.type || 'dive'; return { o: g === 'A' || g === 'B' ? 'in' : 'out', short: g !== 'E' && ty !== 'draw', edge: g === 'E', passLook: ty === 'draw' }; }
  const deep = Math.max(0, ...Object.values(dz.jobs || {}).filter((j) => j.job === 'route').map((j) => Math.max(...(ROUTES[j.route] || [[0, 0]]).map((p) => p[0]))));
  const o = dz.pass?.screen ? 'screen' : dz.pass?.pa ? 'pa' : deep >= 18 ? 'deep' : 'quick';
  return { o, short: deep <= 7, ...(deep >= 18 ? { room: Math.round(deep * 0.8) } : {}) };
}

// ---- the book's designed plays, to start from (football's own) ----
const J = (job, o = {}) => ({ job, ...o });
export const DESIGNS = {
  powerO: { side: 'off', name: 'Power O', pers: '21', form: 'iform', kind: 'run', call: 'pow', dir: 'call', flip: 'counterGT', run: { carrier: 1, gap: 'B', type: 'power' },
    jobs: { 1: J('carry'), 2: J('stalk'), 3: J('stalk'), 4: J('kick'), 5: J('down'), 6: J('man'), 7: J('pull-lead'), 8: J('down'), 9: J('down'), 10: J('down') } },
  counterGT: { side: 'off', name: 'Counter GT', pers: '12', form: 'under', kind: 'run', call: 'agi', dir: 'call', flip: 'powerO', run: { carrier: 1, gap: 'C', type: 'counter' },
    jobs: { 1: J('carry'), 2: J('stalk'), 3: J('stalk'), 4: J('man'), 5: J('down'), 6: J('pull-lead'), 7: J('pull-kick'), 8: J('down'), 9: J('down'), 10: J('down') } },
  insideZone: { side: 'off', name: 'Inside Zone', pers: '11', form: 'gun', kind: 'run', call: 'pow', dir: 'call', flip: 'smash', run: { carrier: 1, gap: 'A', type: 'zone' },
    jobs: { 1: J('carry'), 2: J('stalk'), 3: J('stalk'), 4: J('stalk'), 5: J('reach'), 6: J('reach'), 7: J('reach'), 8: J('double'), 9: J('double'), 10: J('reach') } },
  smash: { side: 'off', name: 'Smash', pers: '11', form: 'gun', kind: 'pass', call: 'spd', dir: 'call', flip: 'insideZone', pass: { drop: 5, reads: [4, 2] },
    jobs: { 1: J('check', { route: 'flat' }), 2: J('route', { route: 'hitch' }), 3: J('route', { route: 'hitch' }), 4: J('route', { route: 'corner' }), 5: J('route', { route: 'corner' }), 6: J('pro'), 7: J('pro'), 8: J('pro'), 9: J('pro'), 10: J('pro') }, post: { sight: { slot: 3, zone: 'hitch', man: 'fade' } } },
  mesh: { side: 'off', name: 'Mesh', pers: '11', form: 'gun', kind: 'pass', call: 'tec', dir: 'call', flip: 'insideZone', pass: { drop: 3, reads: [4, 5] },
    jobs: { 1: J('route', { route: 'wheel' }), 2: J('route', { route: 'dig' }), 3: J('route', { route: 'corner' }), 4: J('route', { route: 'drag' }), 5: J('route', { route: 'drag' }), 6: J('pro'), 7: J('pro'), 8: J('pro'), 9: J('pro'), 10: J('pro') }, post: { hot: 4 } },
  fourVerts: { side: 'off', name: 'Four Verticals', pers: '10', form: 'gun', kind: 'pass', call: 'spd', dir: 'call', flip: 'mesh', pass: { drop: 5, reads: [4, 5] },
    jobs: { 1: J('check', { route: 'check' }), 2: J('route', { route: 'go' }), 3: J('route', { route: 'go' }), 4: J('route', { route: 'seam' }), 5: J('route', { route: 'seam' }), 6: J('pro'), 7: J('pro'), 8: J('pro'), 9: J('pro'), 10: J('pro') } },
  cover2: { side: 'def', name: 'Cover 2', call: 'zone', jobs: { 0: J('rush', { gap: 'C', at: 'L' }), 1: J('rush', { gap: 'A', at: 'L' }), 2: J('rush', { gap: 'B', at: 'R' }), 3: J('rush', { gap: 'C', at: 'R' }), 4: J('zone', { area: 'hook', at: 'L' }), 5: J('zone', { area: 'middle', at: 'M' }), 6: J('zone', { area: 'hook', at: 'R' }), 7: J('zone', { area: 'flat', at: 'L' }), 8: J('zone', { area: 'flat', at: 'R' }), 9: J('zone', { area: 'deep2', at: 'L' }), 10: J('zone', { area: 'deep2', at: 'R' }) } },
  cover3: { side: 'def', name: 'Cover 3', call: 'zone', jobs: { 0: J('rush', { gap: 'C', at: 'L' }), 1: J('rush', { gap: 'B', at: 'L' }), 2: J('rush', { gap: 'A', at: 'R' }), 3: J('rush', { gap: 'C', at: 'R' }), 4: J('zone', { area: 'curl', at: 'L' }), 5: J('zone', { area: 'hook', at: 'L' }), 6: J('zone', { area: 'hook', at: 'R' }), 7: J('zone', { area: 'deep3', at: 'L' }), 8: J('zone', { area: 'deep3', at: 'R' }), 9: J('zone', { area: 'deepmid', at: 'M' }), 10: J('zone', { area: 'curl', at: 'R' }) } },
  cover1: { side: 'def', name: 'Cover 1 Robber', call: 'man', jobs: { 0: J('rush', { gap: 'C', at: 'L' }), 1: J('rush', { gap: 'B', at: 'L' }), 2: J('rush', { gap: 'B', at: 'R' }), 3: J('rush', { gap: 'C', at: 'R' }), 4: J('man', { on: 1 }), 5: J('zone', { area: 'robber', at: 'M' }), 6: J('man', { on: 5 }), 7: J('man', { on: 2 }), 8: J('man', { on: 3 }), 9: J('zone', { area: 'deepmid', at: 'M' }), 10: J('man', { on: 4 }) } },
  fireZone: { side: 'def', name: 'Fire Zone', call: 'blitz', jobs: { 0: J('zone', { area: 'flat', at: 'L' }), 1: J('rush', { gap: 'A', at: 'R' }), 2: J('rush', { gap: 'B', at: 'R' }), 3: J('rush', { gap: 'C', at: 'R' }), 4: J('rush', { gap: 'B', at: 'L' }), 5: J('rush', { gap: 'A', at: 'L' }), 6: J('zone', { area: 'hook', at: 'R' }), 7: J('zone', { area: 'deep3', at: 'L' }), 8: J('zone', { area: 'deep3', at: 'R' }), 9: J('zone', { area: 'deepmid', at: 'M' }), 10: J('zone', { area: 'flat', at: 'R' }) } },
};
