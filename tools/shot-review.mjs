// The shot review (docs/BROADCAST-POLISH.md, A-11, A-2): every shot of a broadcast, what it is for and whether it shows
// it. Each frame's shot is the first the channel notes (js/ui/intents.js); its targets are checked against what the
// frame actually has in the picture (the ball, a player, the fans), and every stretch with none of them is listed.
//   node tools/shot-review.mjs <sport> [seed] [step]           the table: each shot, its intent, frames, frames on target, the longest miss
//   node tools/shot-review.mjs <sport> [seed] [step] out.png   and a contact sheet of every shot, captioned with its name
// sport: globall | dribblehoops | kickball | gridiron
import { screen, TV_W, TV_H } from '../js/ui/pix.js';
import { intentOf } from '../js/ui/intents.js';

const SETS = { globall: ['globallChannel', { clubs: [0, 1] }], dribblehoops: ['dribblehoopsChannel', { teams: [0, 1] }], kickball: ['kickballChannel', { teams: [0, 1] }], gridiron: ['gridironChannel', { teams: [0, 1] }] };
// what a frame shows of a shot's targets: a note in the picture of a kind the shot is framed on
const IN = (p) => p.x >= -2 && p.x < TV_W + 2 && p.y >= 4 && p.y < TV_H + 40;
export function hits(notes, targets) {
  if (targets.includes('set')) return true;
  return notes.some((p) => p.kind !== 'shot' && IN(p) && ((p.kind === 'ball' && targets.includes('ball')) || (p.kind === 'actor' && targets.includes('actor')) || (p.kind === 'crowd' && targets.includes('crowd'))));
}
// the review of a broadcast: { shots: Map(name → { n, on, worst, intent }), runs: [{ name, t0, t1 }], unknown: Set, missing: frames with no shot noted }
export async function review(sport, seed = 3, step = 0.25, o = {}) {
  const S = await import(`../js/sport/${sport}.js`), C = await import(`../js/ui/channels/${sport}.js`), bc = S.broadcast(S.simulate(seed)), [mk, who] = SETS[sport], ch = C[mk](bc, who);
  const scr = screen(TV_W, TV_H), shots = new Map(), runs = [], unknown = new Set(), frames = []; let run = null, missing = 0;
  const total = o.until ?? bc.total ?? bc.beats.at(-1).t + bc.beats.at(-1).dur;
  for (let t = o.from ?? 0; t < total; t += step) {
    scr.notes = []; scr.noteN = 0; ch.draw(scr, t); const notes = scr.notes; scr.notes = null;
    const first = notes.find((p) => p.kind === 'shot'), name = first?.name ?? '(none)', it = intentOf(sport, name);
    if (!first) missing++; if (!it) unknown.add(name);
    const st = shots.get(name) || { n: 0, on: 0, worst: 0, intent: it?.intent ?? '?', targets: it?.targets ?? [] }; shots.set(name, st); st.n++;
    const ok = it ? hits(notes, it.targets) : false; if (ok) st.on++;
    if (!ok) { if (!run || run.name !== name) { if (run) runs.push(run); run = { name, t0: t, t1: t }; } else run.t1 = t; }
    else if (run) { runs.push(run); run = null; }
    if (o.sheet && (!frames.length || frames.at(-1).name !== name || t - frames.at(-1).t > 6)) { const s = screen(TV_W, TV_H); ch.draw(s, t); frames.push({ name, t, s, ok }); }
  }
  if (run) runs.push(run);
  for (const r of runs) { const st = shots.get(r.name); st.worst = Math.max(st.worst, r.t1 - r.t0 + step); }
  return { shots, runs, unknown, missing, frames, step };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [sport, seedArg = '3', stepArg = '0.25', out] = process.argv.slice(2);
  const r = await review(sport, Number(seedArg), Number(stepArg), { sheet: !!out });
  console.log(`${sport} seed ${seedArg}: ${[...r.shots.values()].reduce((a, s) => a + s.n, 0)} frames, ${r.missing} with no shot noted, ${r.unknown.size ? `no intent for: ${[...r.unknown].join(', ')}` : 'every shot has its intent'}`);
  for (const [name, s] of [...r.shots].sort((a, b) => b[1].n - a[1].n)) console.log(`  ${name.padEnd(16)} ${String(s.n).padStart(5)} frames  ${((100 * s.on) / s.n).toFixed(0).padStart(3)}% on target  longest miss ${s.worst.toFixed(2)}s  ${s.intent}`);
  const long = r.runs.filter((x) => x.t1 - x.t0 + r.step > 0.5).slice(0, 30);
  if (long.length) { console.log('misses over half a second:'); for (const x of long) console.log(`  ${x.t0.toFixed(1)}–${(x.t1 + r.step).toFixed(1)} ${x.name}`); }
  if (out) {
    const argv = process.argv; process.argv = argv.slice(0, 2).concat(['x.png']); const { sheet } = await import('./tv-shots.mjs'); process.argv = argv; // (tv-shots reads its own arguments as it loads)
    for (const f of r.frames) { const lab = `${f.name}${f.ok ? '' : ' X'}`.toUpperCase().slice(0, 38); f.s.rect(0, 0, 4 * lab.length + 3, 8, 3); f.s.text(lab, 2, 1, f.ok ? 0 : 4); }
    sheet(r.frames.map((f) => f.s), out, 8, Math.ceil(r.frames.length / 8));
  }
}
