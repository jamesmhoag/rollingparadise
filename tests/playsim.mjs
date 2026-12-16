// Build's sims (docs/PLAYSIM.md): the play sim runs the game's own engine and nothing else, its record drives both the
// X's and O's and the broadcast's renderer, a man left off is no man at all, and the match sim's parts are told apart.
import { playSnap, MID } from '../js/sport/gridsim.js';
import * as GI from '../js/sport/gridiron.js';
import * as L from '../js/sport/playlab.js';
import { TUNING } from '../js/content/tuning.js';
import { RNG } from '../js/util.js';
import { gridironChannel } from '../js/ui/channels/gridiron.js';
import { screen, TV_W, TV_H } from '../js/ui/pix.js';

const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const T = TUNING.gridiron, men = (k, o) => Array.from({ length: 11 }, (_, i) => GI.playerOf(k, o + i));
const snap = (o = {}) => playSnap({ rng: new RNG(o.seed ?? 5), T, play: o.play ?? 'smash', def: o.def ?? 'zone', yl: 35, w0: MID, form: 'gun', pers: '11', down: 1, togo: 10, off: men(0, 0), dfn: men(1, 11), num: () => 1, ...o });

// PS-2 the hooks change nothing: a game's snap is the same with the log, the trace and an empty barebones as without
{ const a = snap(), b = snap({ log: [], trace: true, absent: [] }); ok(JSON.stringify(a.tracks) === JSON.stringify(b.tracks) && a.res === b.res && a.d === b.d, 'PS-2 the play sim\'s hooks leave the engine\'s play as it is'); }
// PS-3 every roll logged, who and where; PS-4 each man's job every tenth
{ const log = [], r = snap({ log, trace: true }); ok(log.length > 5 && log.every((x) => x.kind && x.a.length && x.b.length && x.res && x.at.length === 2), 'PS-3 every roll is logged with both sides, the result and where');
  ok(r.jobs?.length === 22 && r.jobs[0].length === r.tracks[0].length / 2, 'PS-4 each man\'s job is traced every tenth'); }
// PS-6 a man left off never moves and is in nobody's matchup; the passer stays; the plays still finish
for (const [play, def] of [['smash', 'zone'], ['dive', 'man'], ['sweep', 'blitz'], ['verticals', 'prevent']]) for (const absent of [[11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [2, 3, 15, 16]]) {
  const log = [], r = snap({ play, def, absent, log, seed: 9 }), gone = new Set(r.ghosts || []);
  ok(Number.isFinite(r.d) && r.res, `PS-6 ${play} v ${def} with men off finishes (${r.res})`);
  ok(!gone.has(0), 'PS-6 the passer is never left off');
  for (const n of gone) { const tr = r.tracks[n]; ok(tr.every((v, i) => v === tr[i % 2]), `PS-6 ${play}: place ${n} off the field never moves`); }
  ok(log.every((x) => !x.a.some((n) => gone.has(n)) && !x.b.some((n) => gone.has(n))), `PS-6 ${play}: nobody off the field is in a matchup`);
}
// PS-1 a run: the same record for the X's and O's and the broadcast's event; every camera draws it
{ const sim = L.runPlay({ off: 'base:smash/11/gun', dfn: 'fam:zone', seed: 11 }), sim2 = L.runPlay({ off: 'base:smash/11/gun', dfn: 'fam:zone', seed: 11 });
  ok(sim2 === L.current() && JSON.stringify(sim.r.tracks) === JSON.stringify(sim2.r.tracks), 'PS-1 a kept seed runs the same snap; one play sim is kept');
  ok(sim.e.tracks === sim.r.tracks && sim.e.ball === sim.r.ball, 'PS-5 the broadcast is handed the very record the X\'s and O\'s are drawn from');
  for (const cam of L.CAMS) { const s = L.snapShow(sim, cam), ch = gridironChannel(s.bc, s.who, s.opts), scr = screen(TV_W, TV_H); scr.notes = []; let threw = null; try { for (const x of [0, 1, sim.e.rt]) ch.draw(scr, x); } catch (e) { threw = e.message; } ok(!threw && scr.notes.some((n) => n.kind === 'actor'), `PS-5 the ${cam} camera draws the snap (${threw})`); }
  ok(L.offenceChoices().length > 50 && L.defenceChoices().length > 20, 'PS-1 the whole playbook and every front can be run');
  const bk = L.offenceChoices().find((x) => x.key.startsWith('bk:')), bd = L.defenceChoices().find((x) => x.key.startsWith('bd:')), s3 = L.runPlay({ off: bk.key, dfn: bd.key });
  ok(Number.isFinite(s3.r.d), 'PS-1 a book play runs against a book front');
  ok(JSON.parse(L.saveFile(s3)).record.tracks.length === 22, 'PS-7 a run saves to a file with its whole record'); L.dump(); ok(!L.current(), 'PS-7 dumped');
}
if (fails.length) { console.log('FAIL ' + fails.join('\nFAIL ')); process.exit(1); }
console.log('ok, play sim');
