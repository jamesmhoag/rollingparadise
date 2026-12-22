// Grid Iron's save (docs/GRIDIRON.md Stage 34, GL-6 … GL-9): what the browser keeps of the league from season to season.
//   - each season's rosters as they were made (the men, their numbers and their ratings, exactly), so next season's
//     off-season starts from this browser's last season (gridyear.js rostersFor), and each season's table (won, lost,
//     points for and against), which sets the next draft's order (GL-6);
//   - every game played: its seed, its sides, its season and the staff it was played with (each team's book and the
//     week's plan, as a pin), so any game can be played again exactly (gridiron.js replayGame), and its highlight reel:
//     the plays worth seeing again (the dull ones are not kept), each found again in the replay by its place (GL-7);
//   - every game's calls: for each snap and kick, the situation (quarter, clock, down, distance, the spot, the score),
//     the offence's play (its concept, formation and personnel come with its id), the defence's call (its package), the
//     special teams' calls, and what came of it, for the tests and for the practice squad's tape (GL-8, GL-9).
// One store (localStorage, or memory where there is none: the tests and the tools). The strings are kept short: every
// play id once in a dictionary, the numbers in base 36. Old seasons' calls go first when it is full; the tables, the
// games and their reels stay.
import { GRID, KEYS, skillsOf } from '../content/gridteams.js';
import { FORMATIONS } from '../content/gridbook.js';
import { archive } from '../archive.js';

const KEY = 'rollingparadise.grid.save.v1', CALL_GAMES = 150, MAX_GAMES = 2000, ROSTER_SEASONS = 2;
const store = archive; // (history: IndexedDB in a page, js/archive.js)
let MEM = null, SV = null;
const blank = () => ({ v: 1, dict: [], seasons: {}, games: {}, books: {}, plans: {} });
function read() {
  if (SV) return SV; const s = store();
  if (!s) return (SV = MEM ||= blank());
  try { SV = JSON.parse(s.getItem(KEY) || 'null'); } catch { SV = null; }
  if (!SV || SV.v !== 1) SV = blank(); return SV;
}
function write() { const s = store(); if (!s) return; for (let k = 0; k < 4; k++) { try { s.setItem(KEY, JSON.stringify(SV)); return; } catch { if (!shed()) return; } } }
// (full: the oldest calls let go, then the oldest games)
function shed() { const G = Object.entries(SV.games).sort((a, b) => a[1].n - b[1].n || a[1].d - b[1].d), withCalls = G.filter(([, g]) => g.c);
  if (withCalls.length > 20) { for (const [, g] of withCalls.slice(0, Math.ceil(withCalls.length / 4))) delete g.c; return true; }
  if (G.length > 50) { for (const [k] of G.slice(0, Math.ceil(G.length / 4))) delete SV.games[k]; tidy(); return true; } return false; }
export const resetSave = () => { SV = null; MEM = null; try { store()?.removeItem(KEY); } catch { /* storage unavailable */ } };
const b36 = (n) => Math.round(n).toString(36), un36 = (s) => (s === '' ? null : parseInt(s, 36));
const sn = (n) => (n < 0 ? '-' + b36(-n) : b36(n)), unsn = (s) => (s[0] === '-' ? -un36(s.slice(1)) : un36(s));
let DIX = null;
const idx = (v) => { if (v == null) return ''; const sv = read(); if (!DIX || DIX.size !== sv.dict.length) DIX = new Map(sv.dict.map((x, i) => [x, i])); let i = DIX.get(v); if (i == null) { i = sv.dict.length; sv.dict.push(v); DIX.set(v, i); } return b36(i); };
const word = (s) => (s === '' || s == null ? null : read().dict[un36(s)] ?? null);
const hashOf = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };

// ---------- GL-6 the rosters and the tables ----------
const SC = (v) => b36(v * 100);
const encMan = (p) => [p.name, p.num, p.animal, p.pos, p.age, p.exp, p.yrs, p.salt ?? 0, SC(p.steady ?? 0), SC(p.el ?? 0), p.drafted ? `${p.drafted.season}.${p.drafted.round}${p.drafted.pick != null ? '.' + p.drafted.pick : ''}` : '', p.bench ?? '', ...KEYS.map((k) => SC(p[k])), p.legs ?? '', p.tier ?? '', (p.strong || []).join('+'), (p.weak || []).join('+'), p.signed ?? '', p.ir ?? '', p.id ?? '', p.pay ?? ''].join(','); // (PR-2 PR-3 his tier and his strengths and holes after) // (GK-38 a passer's legs: last, and only a passer's)
// (a man as the save will have him: his skills worked out again from what it keeps)
export const asSaved = (p) => decMan(encMan(p));
function decMan(s, ps) {
  const f = s.split(','), p = { name: f[0], num: +f[1], animal: f[2], pos: f[3], age: +f[4], exp: +f[5], yrs: +f[6], salt: +f[7], steady: un36(f[8]) / 100, el: un36(f[9]) / 100 };
  if (f[10]) { const [a, b, c] = f[10].split('.'); p.drafted = { season: +a, round: +b, ...(c != null ? { pick: +c } : {}) }; } if (f[11]) p.bench = f[11];
  KEYS.forEach((k, j) => { p[k] = un36(f[12 + j]) / 100; }); if (f[12 + KEYS.length]) p.legs = f[12 + KEYS.length]; if (f[13 + KEYS.length]) p.tier = f[13 + KEYS.length]; if (f[14 + KEYS.length] != null) p.strong = f[14 + KEYS.length] ? f[14 + KEYS.length].split('+') : []; if (f[15 + KEYS.length] != null) p.weak = f[15 + KEYS.length] ? f[15 + KEYS.length].split('+') : []; if (f[16 + KEYS.length]) p.signed = +f[16 + KEYS.length]; if (f[17 + KEYS.length]) p.ir = +f[17 + KEYS.length]; /* (PI-3 PI-4 signed in season; on injured reserve) */ if (f[18 + KEYS.length]) p.id = f[18 + KEYS.length]; /* (OS-11 his own id, for his career) */ if (f[19 + KEYS.length]) p.pay = +f[19 + KEYS.length]; /* (OS-14 his pay) */ p.sk = skillsOf(p, p.salt); if (ps) p.ps = true; return p;
}
export const encRosters = (R) => R.map((t) => [t.squad, t.bench, t.ps].map((L, j) => L.map(encMan).join(';')).join('|')).join('#');
export const decRosters = (s) => s.split('#').map((t) => { const [a, b, c] = t.split('|').map((x) => (x ? x.split(';') : [])); return { squad: a.map((x) => decMan(x)), bench: b.map((x) => decMan(x)), ps: c.map((x) => decMan(x, true)) }; });
// OS-7 the season's free agents (what is left of the pool after the off-season: the in-season signings come from it)
export const poolOf = (n) => { const s = read().seasons[n]?.pool; if (s == null) return null; try { return s ? s.split(';').map((x) => decMan(x)) : []; } catch { return null; } };
export function savePool(n, men) { const sv = read(); (sv.seasons[n] ||= {}).pool = men.map(encMan).join(';'); for (const k of Object.keys(sv.seasons)) if (+k < n - 1) delete sv.seasons[k].pool; write(); }
// OS-15 each team's plan after season n's off-season ({ measure: weight } a team, or null)
export const planOf = (n) => read().seasons[n]?.plan ?? null;
export function savePlan(n, plan) { const sv = read(); (sv.seasons[n] ||= {}).plan = plan; write(); }
// OS-5 the 90 at camp, before the cutdown (the league server's off-season: camp is played with them)
export const campOf = (n) => { const s = read().seasons[n]?.camp; if (!s) return null; try { return decRosters(s); } catch { return null; } };
export function saveCamp(n, R) { const sv = read(), S = (sv.seasons[n] ||= {}); if (R) S.camp = encRosters(R); else delete S.camp; write(); }
// OS-1 a season's team numbers, from its games counted: { [team]: { g, own: {…}, vs: {…} } } (own: its offence's and
// defence's makes; vs: the same of the teams it played, so what it gave up); null where none were kept
export const LINE = ['att', 'cmp', 'pyd', 'car', 'ryd', 'to', 'sacks', 'prs', 'pick', 'ff', 'tfl', 'third', 'thirdAtt', 'pts'];
export function seasonStats(n) { const S = read().seasons[n]?.st; if (!S) return null; const ob = (a) => Object.fromEntries(LINE.map((k, i) => [k, a[i] || 0]));
  return Object.fromEntries(Object.entries(S).map(([ti, [g, own, vs]]) => [ti, { g, own: ob(own), vs: ob(vs) }])); }
// OS-2 each man's season (what the league saw him do): { [team]: { [roster index]: { g, pyd, ryd, cyd, td, tkl, sk, pick, pd, tfl } } }
export const PROD = ['g', 'att', 'cmp', 'pyd', 'ptd', 'int', 'car', 'ryd', 'rtd', 'rec', 'tgt', 'cyd', 'ctd', 'tkl', 'tfl', 'sk', 'pick', 'pd', 'ff', 'fgm', 'fga', 'xp', 'prs', 'qbh', 'bt', 'yco', 'mt', 'ay', 'yac', 'plw', 'plo', 'pst', 'pkt', 'pa', 'sa', 'bst', 'bw', 'bl', 'b2', 'pan', 'stop', 'tgtA', 'cmpA', 'ydsA', 'tdA', 'intA', 'rcv', 'pun', 'pny', 'epa', 'epaN', 'qbEpa', 'qbN', 'wpa']; // (OS-2r every line a man keeps; WN-7 his EPA and the passer's, in tenths; his WPA in thousandths)
const SCALE = { epa: 10, qbEpa: 10, wpa: 1000 }, sc = (f) => SCALE[f] || 1;
export function seasonProd(n) { const S = read().seasons[n]?.pp; if (!S) return null; return Object.fromEntries(Object.entries(S).map(([ti, M]) => [ti, Object.fromEntries(Object.entries(M).map(([w, a]) => [w, Object.fromEntries(PROD.map((k, i) => [k, (a[i] || 0) / sc(k)]))]))])); }
// (a game's team lines and its men's lines, kept compact: OS-1, OS-2)
const lineOf = (m, k) => { const P = m.players?.[k] || [], D = m.players?.[1 - k] || [], sum = (L, f) => L.reduce((a, x) => a + (x[f] || 0), 0), st = m.stats?.[k] || {};
  return [sum(P, 'att'), sum(P, 'cmp'), sum(P, 'pyd'), sum(P, 'car'), sum(P, 'ryd'), st.to || 0, st.sacks || 0, st.prs || 0, sum(P, 'pick'), sum(P, 'ff'), sum(P, 'tfl'), st.third || 0, st.thirdAtt || 0, m.score?.[k] || 0]; };
const prodOf = (m, k) => (m.players?.[k] || []).map((x, w) => [w, 1, ...PROD.slice(1).map((f) => Math.round((x[f] || 0) * sc(f)))]).filter((a) => a.slice(2).some((v) => v)).map((a) => a.map(sn).join(':')).join(' ');
export function savedRosters(n) { const s = read().seasons[n]?.rosters; if (!s) return null; try { return decRosters(s); } catch { return null; } }
export function saveRosters(n, R) {
  const sv = read(), S = (sv.seasons[n] ||= {}); S.rosters = encRosters(R);
  const keep = Object.keys(sv.seasons).map(Number).filter((k) => sv.seasons[k].rosters).sort((a, b) => b - a).slice(ROSTER_SEASONS);
  for (const k of keep) delete sv.seasons[k].rosters; write();
}
// a season's table: { [team index]: { w, l, pf, pa, t } } (null: the browser has none for it; t: ties, GR-19a)
export function tableOf(n) { const T = read().seasons[n]?.table; if (!T) return null; return Object.fromEntries(Object.entries(T).map(([k, [w, l, pf, pa, t = 0]]) => [k, { w, l, pf, pa, t }])); }
// PI-2 the league's injured list: each season's, by team, each man out (his roster index) and the games he has left
// to miss. A game counted: everyone on it one game nearer; the men hurt in it for weeks on it (PI-3: the hook signs a
// free agent for a man out long enough)
let HOOK = null; export const onInjured = (f) => { HOOK = f; };
export function outOf(n, ti) { const O = read().out?.[`${n}:${ti}`] || {}; return new Set(Object.entries(O).filter(([, x]) => x > 0).map(([i]) => +i)); }
const injured = (sv, g) => { const O = (sv.out ||= {}); g.t.forEach((ti, i) => { const L = (O[`${g.n}:${ti}`] ||= {}); for (const k of Object.keys(L)) if (--L[k] <= 0) delete L[k];
  for (const [side, who, weeks] of g.inj || []) if (side === i && weeks > 0) { L[who] = Math.max(L[who] ?? 0, weeks); if (HOOK) HOOK(g.n, ti, who, weeks); } }); };
const count = (sv, g) => { if (g.counted || !g.done) return; injured(sv, g); const T = ((sv.seasons[g.n] ||= {}).table ||= {});
  g.t.forEach((ti, i) => { const x = (T[ti] ||= [0, 0, 0, 0]); if (g.w == null || g.w < 0) x[4] = (x[4] || 0) + 1; else x[g.w === i ? 0 : 1]++; x[2] += g.sc[i]; x[3] += g.sc[1 - i]; });
  // (OS-1 OS-2 the season's team lines and men's lines; the men's for the last two seasons only)
  if (g.st) { const S = (sv.seasons[g.n].st ||= {}); g.t.forEach((ti, i) => { const x = (S[ti] ||= [0, [], []]); x[0]++; g.st[i].forEach((v, j) => { x[1][j] = (x[1][j] || 0) + v; }); g.st[1 - i].forEach((v, j) => { x[2][j] = (x[2][j] || 0) + v; }); }); }
  if (g.pp) { const S = (sv.seasons[g.n].pp ||= {}); g.t.forEach((ti, i) => { const M = (S[ti] ||= {}); for (const r of g.pp[i] ? g.pp[i].split(' ') : []) { const a = r.split(':').map(unsn), w = a[0], x = (M[w] ||= []); a.slice(1).forEach((v, j) => { x[j] = (x[j] || 0) + v; }); } });
    for (const k of Object.keys(sv.seasons)) if (+k < g.n - 1) delete sv.seasons[k].pp; delete g.pp; }
  g.counted = 1; };

// ---------- GL-7 a game, its pin and its reel ----------
export const gameKey = (n, seed, teams) => `${n}:${(seed >>> 0).toString(36)}:${teams.join('.')}`;
const encSet = (S) => [...S].map(idx).join(' '), decSet = (s) => new Set(s ? s.split(' ').map(word).filter(Boolean) : []);
const encW = (W) => Object.entries(W || {}).map(([id, w]) => `${idx(id)}:${sn(w * 100)}`).join(' '), decW = (s) => Object.fromEntries((s ? s.split(' ') : []).map((x) => { const [a, b] = x.split(':'); return [word(a), unsn(b) / 100]; }));
// PD-4 a staff's record of its men, kept compact (it is most of a pin): its keys once (a skill, or a skill and the need it
// was kept under), then each man's worths in thousandths, base 36, in the keys' order (blank where he has none). Decodes
// to the same numbers it was given (each was rounded to the thousandth when it was worked out)
function encSeen(S) {
  const K = [...new Set(Object.values(S).flatMap((o) => Object.keys(o)))];
  return 'Z' + K.join(',') + '\n' + Object.entries(S).map(([i, o]) => `${i}:` + K.map((k) => (o[k] == null ? '' : Math.round(o[k] * 1000).toString(36))).join(',').replace(/,+$/, '')).join('\n');
}
function decSeen(z) {
  const [head, ...men] = z.slice(1).split('\n'), K = head.split(','), S = {};
  for (const line of men) { const j = line.indexOf(':'), o = {}; line.slice(j + 1).split(',').forEach((v, n) => { if (v !== '') o[K[n]] = parseInt(v, 36) / 1000; }); S[line.slice(0, j)] = o; }
  return S;
}
function reg(box, enc) { const sv = read(), h = hashOf(enc); sv[box][h] = enc; return h; }
// the pin as kept: the season, each side's book and its plan against the other (gridstaff.js staffPin)
function keepPin(pin) {
  return { n: pin.season, b: pin.teams.map((ti) => reg('books', encSet(pin.books[ti].off) + '|' + encSet(pin.books[ti].def))),
    p: pin.teams.map((ti, k) => { const P = pin.plans[`${ti}:${pin.teams[1 - k]}`]; return P ? reg('plans', encW(P.off) + '|' + encW(P.def) + (P.read ? '|' + JSON.stringify(P.read) : '')) : null; }), /* (GK-40 the read: its outcomes against them and their film) */
    l: pin.teams.map((ti) => { const L = pin.learn?.[ti]; return L ? reg('plans', `L${JSON.stringify({ b: L.bad, t: L.tweak })}`) : null; }), /* (GK-37 what its staff had learnt of its own plays) */
    s: pin.teams.map((ti) => (pin.seen?.[ti] ? reg('plans', encSeen(pin.seen[ti])) : null)), /* (PD-4 what its staff had seen of its men) */
    o: pin.teams.map((ti) => (pin.out?.[ti] || []).join(' ')), /* (PI-2 who was out hurt) */
    rn: pin.teams.map((ti) => pin.rn?.[ti] ?? 0) }; // (PI-4 how many men each had)
}
export function pinOf(key) {
  const sv = read(), g = sv.games[key]; if (!g?.pin) return null; const { n, b, p } = g.pin, books = {}, plans = {};
  for (const [k, ti] of g.t.entries()) { const B = sv.books[b[k]]; if (B == null) return null; const [o, d] = B.split('|'); books[ti] = { off: decSet(o), def: decSet(d) };
    const P = p[k] != null ? sv.plans[p[k]] : null; if (P != null) { const [o2, d2, ...r2] = P.split('|'); let read = null; if (r2.length) { try { read = JSON.parse(r2.join('|')); } catch { read = null; } } plans[`${ti}:${g.t[1 - k]}`] = { off: decW(o2), def: decW(d2), ...(read ? { read } : {}) }; } }
  const learn = {}; for (const [k, ti] of g.t.entries()) { const L = g.pin.l?.[k] != null ? sv.plans[g.pin.l[k]] : null; if (L?.[0] === 'L') { try { const o = JSON.parse(L.slice(1)); learn[ti] = { bad: o.b || {}, tweak: o.t || {}, v: 0 }; } catch { /* (an old save) */ } } }
  const seen = {}; for (const [k, ti] of g.t.entries()) { const S = g.pin.s?.[k] != null ? sv.plans[g.pin.s[k]] : null; if (S?.[0] === 'Z') seen[ti] = decSeen(S); else if (S?.[0] === 'S') { try { seen[ti] = JSON.parse(S.slice(1)); } catch { /* (an old save) */ } } }
  const out = {}; for (const [k, ti] of g.t.entries()) out[ti] = g.pin.o?.[k] ? g.pin.o[k].split(' ').map(Number) : [];
  const rn = {}; for (const [k, ti] of g.t.entries()) if (g.pin.rn?.[k]) rn[ti] = g.pin.rn[k];
  return { season: n, teams: g.t, books, plans, learn, seen, out, rn };
}
// GL-7 the reel: the plays worth seeing again (as the highlights pick them: a touchdown, a takeaway, a sack, a long kick,
// a stop on downs, a big gain, a fake, a block), the best few, each kept with its place in the game and what it was
const REEL = 8, REEL_MIN = 3;
function reelOf(ev) {
  const out = [];
  ev.forEach((e, i) => { if (!['snap', 'punt', 'fg', 'kick'].includes(e.act)) return; let w = 0, k = null;
    if (e.td) { w = 5 + (e.yds >= 40 ? 1 : 0); k = 'td'; } else if (e.res === 'int') { w = 4; k = 'pick'; } else if (e.res === 'fum' && e.lost) { w = 3; k = 'fumble'; }
    else if (e.blocked) { w = 3; k = 'block'; } else if (e.fake) { w = 3; k = 'fake'; } else if (e.act === 'kick' && e.res === 'onside') { w = 3; k = 'onside'; }
    else if (e.res === 'sack') { w = 2; k = 'sack'; } else if (e.act === 'fg' && e.good && e.dist >= 45) { w = 2.5; k = 'fg'; } else if (e.downs) { w = 2.5; k = 'stop'; }
    else if (e.act === 'snap' && e.yds >= 20) { w = 2 + (e.yds >= 40 ? 1 : 0); k = 'big'; }
    const any = e.act === 'snap' ? Math.abs(e.yds ?? 0) / 10 : 0; out.push({ i, k: k || 'play', w: w || any * 0.1, pid: e.pid ?? e.st ?? null, yds: e.yds ?? e.dist ?? 0 }); });
  const best = out.slice().sort((a, b) => b.w - a.w || a.i - b.i), kept = best.filter((x) => x.w >= 2).slice(0, REEL);
  for (const x of best) { if (kept.length >= REEL_MIN) break; if (!kept.includes(x)) kept.push(x); } // (every game has its reel)
  return kept.sort((a, b) => a.i - b.i);
}
// GL-8 the calls: one row a snap or kick
const ACT = { snap: 's', punt: 'p', fg: 'f', kick: 'k' }, ACT_OF = Object.fromEntries(Object.entries(ACT).map(([a, b]) => [b, a]));
// (sc: the score as the play began)
const encCall = (e, i, sc) => [b36(i), ACT[e.act] + e.off + e.q + Math.min(4, e.down ?? 1), b36(e.togo ?? 0), b36(e.yl ?? 0), b36(e.t ?? 0), sn(sc[e.off] - sc[1 - e.off]),
  idx(e.pid ?? e.st ?? null), idx(e.dplay ?? e.rst ?? null), sn(e.yds ?? e.dist ?? 0), idx(e.res ?? (e.good != null ? (e.good ? 'good' : 'miss') : null)), e.fake ? 1 : '', e.td ? 1 : '', idx(e.dpers ?? null)].join('.');
function decCall(r) {
  const f = r.split('.'), a = f[1], e = { i: un36(f[0]), act: ACT_OF[a[0]], off: +a[1], q: +a[2], down: +a[3], togo: un36(f[2]), yl: un36(f[3]), t: un36(f[4]), lead: unsn(f[5]), call: word(f[6]), dcall: word(f[7]), yds: unsn(f[8]), res: word(f[9]), fake: !!f[10], td: !!f[11] };
  if (e.act === 'snap' && e.call) { const [, concept, form] = e.call.split('/'); e.concept = concept; e.formation = form; e.pers = FORMATIONS[form]?.pers ?? null; }
  if (e.act === 'snap') e.dpkg = word(f[12] ?? '') ?? (e.dcall?.startsWith('bd/') ? e.dcall.split('/')[1] : null); return e;
}
const callRows = (ev) => { let sc = [0, 0]; const rows = []; ev.forEach((e, i) => { if (ACT[e.act]) rows.push(encCall(e, i, sc)); if (e.score) sc = e.score; }); return rows.join(';'); };
// a game played (m: the script's or the simulation's game, with its pin; teams: the league's indexes), kept once.
// done: its result counts in the season's table (a Book game counts when it is settled: settle()). → its key
export function logGame(m, teams, day = 0, done = true) {
  if (!m?.ev || !m.pin) return null; const sv = read(), key = gameKey(m.pin.season, m.seed, teams); let g = sv.games[key];
  if (!g) { g = sv.games[key] = { n: m.pin.season, d: day, seed: m.seed >>> 0, s: m.s, t: teams.slice(), sc: m.score.slice(), w: m.winner, pin: keepPin(m.pin), r: reelOf(m.ev).map((x) => [x.i, x.k, idx(x.pid), x.yds].join('.')), c: callRows(m.ev), st: [lineOf(m, 0), lineOf(m, 1)], pp: [prodOf(m, 0), prodOf(m, 1)], inj: m.ev.filter((e) => e.act === 'inj' && e.sev === 'weeks' && e.weeks > 0).map((e) => [e.team, e.who, e.weeks]) };
    trim(sv); }
  if (done && !g.done) { g.done = 1; count(sv, g); }
  write(); return key;
}
export function settle(n, seed, teams) { const sv = read(), g = sv.games[gameKey(n, seed, teams)]; if (!g || g.done) return; g.done = 1; count(sv, g); write(); }
// (the oldest games' calls let go past CALL_GAMES; games past MAX_GAMES; the books and plans no game keeps)
function trim(sv) {
  const G = Object.entries(sv.games).sort((a, b) => b[1].n - a[1].n || b[1].d - a[1].d);
  G.filter(([, g]) => g.c).slice(CALL_GAMES).forEach(([, g]) => delete g.c);
  if (G.length > MAX_GAMES) { G.slice(MAX_GAMES).forEach(([k]) => delete sv.games[k]); tidy(); }
}
function tidy() { const sv = read(), B = new Set(), P = new Set(); for (const g of Object.values(sv.games)) { g.pin?.b.forEach((h) => B.add(h)); g.pin?.p.forEach((h) => h && P.add(h)); g.pin?.l?.forEach((h) => h && P.add(h)); } /* (the staff's lessons are kept with the plans too) */
  for (const h of Object.keys(sv.books)) if (!B.has(h)) delete sv.books[h]; for (const h of Object.keys(sv.plans)) if (!P.has(h)) delete sv.plans[h]; }
// the games kept: [{ key, n (season), d (day), seed, s, teams, score, winner, done }], newest first (season: just its)
export const gamesKept = (season = null) => Object.entries(read().games).filter(([, g]) => season == null || g.n === season).sort((a, b) => b[1].n - a[1].n || b[1].d - a[1].d)
  .map(([key, g]) => ({ key, n: g.n, d: g.d, seed: g.seed, s: g.s, teams: g.t, score: g.sc, winner: g.w, done: !!g.done }));
// the kept game played from this seed by these sides, in whichever season (its key, or null)
export const findGame = (seed, teams) => { const tail = `:${(seed >>> 0).toString(36)}:${teams.join('.')}`; for (const k of Object.keys(read().games)) if (k.endsWith(tail)) return k; return null; };
export const gameOf = (key) => { const g = read().games[key]; return g ? { key, n: g.n, d: g.d, seed: g.seed, s: g.s, teams: g.t, score: g.sc, winner: g.w, done: !!g.done } : null; };
// a game's reel: [{ i (its place in the game's events), kind, call, yds }]
export const reelKept = (key) => (read().games[key]?.r || []).map((r) => { const f = r.split('.'); return { i: +f[0], kind: f[1], call: word(f[2]), yds: +f[3] }; });
// a game's calls: [{ i, act, off, q, t, down, togo, yl, lead, call, dcall, yds, res, fake, td, concept, formation, pers, dpkg }] (null: let go)
export const callsKept = (key) => { const c = read().games[key]?.c; return c == null ? null : c ? c.split(';').map(decCall) : []; };
// GL-9 a team's tape: its calls in its last n games kept with calls, from its own side ({ off: { id: times }, def: {…} })
// GK-40 a team's calls from its own side, snap by snap, in its last n games kept with calls: [{ mine: 'off' | 'def', down,
// togo, yl, call, dcall, yds }] (the film a staff reads for what it calls in each kind of situation)
const filmGames = (ti, n, before) => Object.entries(read().games).filter(([, g]) => g.c && g.t.includes(ti) && g.n * 1000 + g.d < before).sort((a, b) => b[1].n - a[1].n || b[1].d - a[1].d).slice(0, n); // (a team's last n games kept with calls)
export function snapsOf(ti, n = 3, before = Infinity) {
  const G = filmGames(ti, n, before), out = [];
  for (const [key, g] of G) { const k = g.t.indexOf(ti); for (const e of callsKept(key)) if (e.act === 'snap') out.push({ ...e, mine: e.off === k ? 'off' : 'def' }); }
  return out;
}
export function tapeOf(ti, n = 3, before = Infinity) {
  const G = filmGames(ti, n, before), off = {}, def = {};
  for (const [key, g] of G) { const k = g.t.indexOf(ti); for (const e of callsKept(key)) { if (e.act !== 'snap') continue; if (e.off === k && e.call) off[e.call] = (off[e.call] || 0) + 1; else if (e.off !== k && e.dcall) def[e.dcall] = (def[e.dcall] || 0) + 1; } }
  return { games: G.length, off, def };
}
