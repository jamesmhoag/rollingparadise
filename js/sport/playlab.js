// Build → Play sim (docs/PLAYSIM.md): one snap from the playbook, played by the game's own engine (sport/gridsim.js
// playSnap, the very call a game makes), against any defensive front, the matchups rolled fresh every run. What it
// returns is everything the engine recorded, every tenth of a second: where each man was, his state, his job and the
// matchup he was in, who he was in contact with, where he was steering, the ball; and every roll of every matchup
// (who, what each brought to it, the result, where). The X's and O's are drawn from that record, and the same record
// is handed to the broadcast's own renderer (ui/channels/gridiron.js) as one snap, so the bodies and the cameras show
// the same play, not another one made to look like it.
//
// One play sim is kept at a time (current()): a new run replaces it, dump() lets it go.
import { playSnap, MID, RUNS } from './gridsim.js';
import { HASH, lineupFor } from './gridiron.js';
import { PACKAGES } from '../content/gridbook.js';
import { TUNING } from '../content/tuning.js';
import { DESIGNS } from '../content/griddesigns.js';
import { PLAYBOOK } from '../content/gridplaybook.js';
import { offenceBook, defenceBook, sided } from '../content/gridbook.js';
import { GRID } from '../content/gridteams.js';
import { RNG } from '../util.js';

export const FAMS = ['box', 'zone', 'man', 'blitz', 'prevent'];
export const ALL = Array.from({ length: 22 }, (_, i) => i);

// ---- what can be run: the offence's plays and the defence's fronts, each { key, name, group } ----
// key 'dz:<id>' a play drawn up in Build → Playbook; 'bk:<id>' the book every team runs; 'base:<id>' the engine's own
// schemes as the base book lines them up; a defence 'fam:<call>' the family's own alignment, 'dz:'/'bd:' a drawn or a
// book front
export function offenceChoices() {
  const mine = Object.entries(DESIGNS).filter(([, d]) => d?.side === 'off').map(([id, d]) => ({ key: `dz:${id}`, name: d.name || id, group: 'Your plays' }));
  const book = offenceBook().map((p) => ({ key: `bk:${p.id}`, name: `${p.name} (${p.pers} ${p.formation})`, group: `Book: ${p.concept}` }));
  const base = PLAYBOOK.map((p) => ({ key: `base:${p.id}`, name: `${p.sim} (${p.pers} ${p.form})`, group: 'Engine schemes' }));
  return [...mine, ...base, ...book];
}
export function defenceChoices() {
  const fams = FAMS.map((f) => ({ key: `fam:${f}`, name: f, group: 'Families' }));
  const mine = Object.entries(DESIGNS).filter(([, d]) => d?.side === 'def').map(([id, d]) => ({ key: `dz:${id}`, name: d.name || id, group: 'Your fronts' }));
  const book = defenceBook().map((d) => ({ key: `bd:${d.id}`, name: d.name || d.id, group: `Book: ${d.front || d.call}` }));
  return [...fams, ...mine, ...book];
}

// the offence's call as the engine takes it: { play, design, form, pers, dir, run, name }
export function offenceOf(key, side = 'call') {
  const dir = side === 'left' ? -1 : side === 'right' ? 1 : undefined, [kind, ...rest] = String(key).split(':'), id = rest.join(':');
  if (kind === 'dz' && DESIGNS[id]) { const z = DESIGNS[id]; return { fill: { pers: String(z.pers || '11') }, play: z.kind === 'run' ? 'dive' : 'quick', design: z, form: z.form || 'gun', pers: String(z.pers || '11'), dir: dir ?? (z.dir === 'left' ? -1 : z.dir === 'right' ? 1 : undefined), run: z.kind === 'run', name: z.name || id }; }
  if (kind === 'bk') { const p = offenceBook().find((x) => x.id === id); if (p) { const z = sided(p.design, dir ?? 1); const run = p.design.kind === 'run'; return { fill: p, play: run ? 'dive' : 'quick', design: z, form: z.form || 'gun', pers: String(z.pers || p.pers || '11'), dir: dir ?? 1, run, name: p.name }; } }
  const p = PLAYBOOK.find((x) => x.id === id) || PLAYBOOK[0], run = !!RUNS[p.sim];
  return { fill: { pers: p.pers }, play: p.sim, design: null, form: p.form, pers: p.pers, dir, run, name: `${p.sim} (${p.pers} ${p.form})` };
}
// the defence's call: { def (its family), ddesign (its drawn or book front), name }
export function defenceOf(key) {
  const [kind, ...rest] = String(key).split(':'), id = rest.join(':');
  if (kind === 'dz' && DESIGNS[id]) return { def: DESIGNS[id].call || 'zone', ddesign: DESIGNS[id], pkg: DESIGNS[id].pkg || 'base43', name: DESIGNS[id].name || id };
  if (kind === 'bd') { const d = defenceBook().find((x) => x.id === id); if (d) return { def: d.call, ddesign: d, pkg: d.pkg || 'base43', name: d.name || d.id }; }
  return { def: FAMS.includes(id) ? id : 'zone', ddesign: null, pkg: 'base43', name: FAMS.includes(id) ? id : 'zone' };
}
// the place that cannot be left off the field: the passer, the ball is snapped to him (nor can a run's carrier: the
// engine keeps him on, sim.absent says who was left off)
export const locked = () => new Set([0]);

// PS-9 the men a game would put on for it: the play's personnel from the offence's depth chart, the front's package from
// the defence's (a nickel back, a second end, the fullback off the bench), nobody hurt. → { luO, luD (place → roster
// index), off, dfn (the eleven a side, by place), places (the defence's places by name) }
export function whoPlays(o, d, offTeam = 0, defTeam = 1) {
  const roster = (k) => [...GRID[k].squad, ...GRID[k].bench], luO = lineupFor(offTeam, o.fill), luD = lineupFor(defTeam, null, d.pkg);
  return { luO, luD, off: Array.from({ length: 11 }, (_, i) => roster(offTeam)[luO[i]]), dfn: Array.from({ length: 11 }, (_, i) => roster(defTeam)[luD[11 + i]]), places: PACKAGES[d.pkg]?.places || null };
}
// ---- one run ----
// spec: { off (a key), side ('call' | 'left' | 'right'), dfn (a key), offTeam, defTeam (GRID indices), down, togo, yl,
// hash ('L' | 'M' | 'R'), absent ([places 0 … 21]), seed (a number, or null for a new one) }
let CUR = null;
export const current = () => CUR;
export const dump = () => { CUR = null; };
export function runPlay(spec) {
  const o = offenceOf(spec.off, spec.side), d = defenceOf(spec.dfn), seed = spec.seed ?? ((Math.random() * 2 ** 31) >>> 0);
  const keep = locked(), absent = (spec.absent || []).filter((n) => !keep.has(n)), w0 = spec.hash === 'L' ? HASH[0] : spec.hash === 'R' ? HASH[1] : MID;
  const offTeam = spec.offTeam ?? 0, defTeam = spec.defTeam ?? 1, yl = spec.yl ?? 35, down = spec.down ?? 1, togo = spec.togo ?? 10;
  // PS-9 the men a game would put on for it: the play's personnel from the offence's depth chart, the front's package from
  // the defence's (a nickel back, a second end, the fullback off the bench), nobody hurt
  const { luO, luD, off, dfn } = whoPlays(o, d, offTeam, defTeam), log = [];
  const r = playSnap({ rng: new RNG(seed), T: TUNING.gridiron, play: o.play, design: o.design, ddesign: d.ddesign, def: d.def, yl, w0, form: o.form, pers: o.pers, dir: o.dir, down, togo, off, dfn, num: () => 1, absent, log, trace: true });
  const men = [...off, ...dfn];
  CUR = { spec: { ...spec, seed, absent: r.ghosts || [] }, seed, o: { name: o.name, play: o.play, form: o.form, pers: o.pers, run: o.run }, d: { name: d.name, def: d.def, pkg: d.pkg, places: PACKAGES[d.pkg]?.places || null }, lu: [luO, luD], w0, yl, down, togo, offTeam, defTeam, men, absent: new Set(r.ghosts || []), r, log, e: eventOf(r, { lu: [luO, luD], yl, w0, down, togo, form: o.form, pers: o.pers, def: d.def, name: o.name }), made: Date.now() };
  return CUR;
}

// ---- the same snap as a game's event, for the broadcast's renderer (sport/gridiron.js play's outcome) ----
function eventOf(r, c) {
  const fum = r.moves.find((m) => m.kind === 'fumble'), lost = r.poss === 1 ? (r.thr?.res === 'int' ? 0 : fum ? fum.of : 0) : r.car, yds = Math.round(r.d);
  return { act: 'snap', q: 1, t: 300, dt: 0, rt: Math.round((r.tt + 0.6) * 100) / 100, off: 0, down: c.down, togo: c.togo, yl: c.yl, w: c.w0, o: c.name, def: c.def, form: c.form, play: r.play, pers: c.pers,
    kind: r.kind, res: r.res, d: r.d, tt: r.tt, car: lost, carSide: r.carSide, runner: r.car, poss: r.poss, tk: fum && r.res === 'fum' ? fum.by : r.tk, thr: r.thr, moves: r.moves, picked: r.picked, caught: r.caught,
    tracks: r.tracks, states: r.states.map((x) => x.join('')), links: r.links, ball: r.ball, aims: r.aims, reads: r.reads, rings: r.rings, ringT: r.ringT, yds, td: r.res === 'td',
    score: [r.res === 'td' && r.poss === 0 ? 6 : 0, r.res === 'td' && r.poss === 1 ? 6 : 0], tos: [3, 3], spot: c.yl + Math.max(0, yds), next: r.poss, nw: r.w, down1: yds >= c.togo ? 1 : Math.min(4, c.down + 1), togo1: yds >= c.togo ? 10 : c.togo - yds, lu: c.lu };
}
// the cameras the snap can be seen from (the broadcast's own): main (the game's camera), the end zone's, the replays'
// chase (behind and over the play) and sideline (the field's level), the field-level replay, the feet, and overhead
export const CAMS = ['sky', 'main', 'endzone', 'chase', 'sideline', 'low', 'feet'];
// → { bc, who, opts } for gridironChannel(bc, who, opts): one beat, the snap, from that camera
export function snapShow(sim, cam = 'main') {
  const e = sim.e, dur = e.rt + 2.5, rp = cam === 'low' ? { i: 0, t0: 0, dur, from: 0, to: dur } : null;
  const beat = { kind: 'snap', t: 0, dur, scene: 'field', cam: cam === 'chase' || cam === 'sideline' ? 'main' : cam, call: null, hype: 0.3, cheer: -1, clock: [e.t, e.t], q: 1, score: [0, 0], down: e.down, togo: e.togo, yl: e.yl, off: 0, tos: [3, 3], flag: false, w: e.w, lu: e.lu, e, i: 0, ...(rp ? { rp } : {}) };
  const teams = [sim.offTeam, sim.defTeam], who = { teams, records: teams.map((i) => [GRID[i].w ?? 0, GRID[i].l ?? 0]), forms: teams.map((i) => GRID[i].form ?? 0) };
  return { bc: { beats: [beat], total: dur, finale: 0, match: { seed: sim.seed, teams, ev: [e], score: [0, 0] }, cast: null, clips: [] }, who, opts: cam === 'chase' || cam === 'sideline' ? { cams: true, angle: cam === 'sideline' ? 1 : 0 } : {} };
}

// ---- reading the record ----
export const ticks = (sim) => sim.r.tracks[0].length / 2;
// a man's [d, w] at t seconds after the snap (eased between tenths), his state and job then
export function manAt(sim, n, t) {
  const tr = sim.r.tracks[n], k = tr.length / 2, u = Math.max(0, Math.min(k - 1, t / 0.1)), i0 = Math.floor(u), i1 = Math.min(k - 1, i0 + 1), f = u - i0;
  return { d: tr[i0 * 2] + (tr[i1 * 2] - tr[i0 * 2]) * f, w: tr[i0 * 2 + 1] + (tr[i1 * 2 + 1] - tr[i0 * 2 + 1]) * f, i: i0, state: sim.r.states[n][i0], job: sim.r.jobs?.[n]?.[i0] ?? '', link: (sim.r.links[n][i0] ?? 0) - 1, aim: [sim.r.aims[n][i0 * 2], sim.r.aims[n][i0 * 2 + 1]], read: +(sim.r.reads?.[n]?.[i0] ?? 0) };
}
export function ballAt(sim, t) {
  const B = sim.r.ball, k = B.length / 3, u = Math.max(0, Math.min(k - 1, t / 0.1)), i0 = Math.floor(u), i1 = Math.min(k - 1, i0 + 1), f = u - i0, L = (j) => B[i0 * 3 + j] + (B[i1 * 3 + j] - B[i0 * 3 + j]) * f;
  return [L(0), L(1), L(2)];
}
// PS-10 his rings at t, as the engine recorded them that tenth: body (the collision radius: half his shoulders), reach,
// look, dive, turn (radians in half a second), read (0 … 1), react (seconds)
export function ringsAt(sim, n, t) {
  const R = sim.r.ringT?.[n], rr = sim.r.rings?.[n] || [], k = R ? R.length / 5 : 0, i = Math.max(0, Math.min(k - 1, Math.round(t / 0.1)));
  return R ? { body: rr[0], reach: R[i * 5], look: R[i * 5 + 1], dive: R[i * 5 + 2], turn: R[i * 5 + 3], read: R[i * 5 + 4], react: sim.r.react?.[n] ?? null, i } : null;
}
// PS-10 what his rings meet at t: every other man in his look, how far, and which rings overlap (bodies touching, his
// reach on the other's body, the other's reach on his, his dive). → [{ m, dist, touch, reaches, reached, dive, sees, seen }]
export function aroundAt(sim, n, t) {
  const me = manAt(sim, n, t), mr = ringsAt(sim, n, t); if (!mr) return [];
  const out = []; for (let m = 0; m < 22; m++) { if (m === n || sim.absent.has(m)) continue; const o = manAt(sim, m, t), or = ringsAt(sim, m, t), dist = Math.hypot(o.d - me.d, o.w - me.w);
    if (dist > Math.max(mr.look, or.look) + 1) continue; const foe = (m < 11) !== (n < 11);
    out.push({ m, dist, foe, touch: dist <= mr.body + or.body, reaches: dist <= mr.reach + or.body, reached: dist <= or.reach + mr.body, dive: foe && dist <= mr.dive + or.body, sees: dist <= mr.look, seen: dist <= or.look }); }
  return out.sort((a, b) => a.dist - b.dist);
}
// his speed then (yards a second, from the tenths either side)
export function speedAt(sim, n, t) { const a = manAt(sim, n, Math.max(0, t - 0.05)), b = manAt(sim, n, t + 0.05); return Math.hypot(b.d - a.d, b.w - a.w) / 0.1; }

// ---- kept to be shared: everything that made it and everything it recorded, as JSON ----
export function saveFile(sim = CUR) {
  if (!sim) return null; const { r, log, spec, o, d, men } = sim;
  return JSON.stringify({ kind: 'gridiron-play-sim', version: 1, made: new Date(sim.made).toISOString(), spec, offence: o, defence: d, teams: [GRID[sim.offTeam]?.name, GRID[sim.defTeam]?.name],
    men: men.map((p, i) => ({ place: i, name: p.name, num: p.num, pos: p.pos, absent: sim.absent.has(i), p })), result: { res: r.res, kind: r.kind, d: r.d, tt: r.tt, car: r.car, tk: r.tk, thr: r.thr, poss: r.poss, td: r.td },
    rolls: log, moves: r.moves, pens: r.pens, record: { dt: 0.1, tracks: r.tracks, states: r.states.map((x) => x.join('')), jobs: r.jobs, links: r.links, aims: r.aims, reads: r.reads, ball: r.ball, rings: r.rings } });
}
