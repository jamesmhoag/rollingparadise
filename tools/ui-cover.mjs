// The graphics check (docs/BROADCAST-POLISH.md, X-6, A-13): nothing the broadcast lays over the picture (the bug, the
// bar, the ticker, the running order, the track map, a tag, a lower third) may sit on what the picture is about: a
// player, a runner, a car, the ball, a goal. Each moment is drawn twice, as it went out and clean (scr.clean: the
// picture without its interface, HL-14); where the two differ is the interface. Every key thing the channel notes it
// drew (pix.js note(): 'actor', 'ball', 'part', 'goal') that has the interface on it is covered.
//   node tools/ui-cover.mjs [sport|all] [frames] [seeds] [out.png]   per sport and shot: key things, covered, where
// sports: packing globall kickball dribblehoops gridiron fastcar beast
import { screen, TV_W as SW, TV_H as SH } from '../js/ui/pix.js';
import { showOf, channelOf } from '../js/ui/channels/highlights.js';
import { leagueRec } from '../js/ui/channels/labgame.js';

export const SPORTS = ['packing', 'globall', 'kickball', 'dribblehoops', 'gridiron', 'fastcar', 'beast'];
export const KEYS = new Set(['actor', 'ball', 'part', 'goal']);
// what the picture is at second t: the segment, the scene, the camera
export function labelAt(show, t) {
  if (show.beats) { const b = show.beats.findLast((x) => x.t <= t) || show.beats[0]; return [b.kind, b.scene, b.cam].filter((x) => x != null && x !== '').join('/'); }
  const g = show.segs.findLast((x) => x.t <= t) || show.segs[0];
  if (g.kind === 'race' || g.kind === 'flag') { const rs = t - show.t0, s = show.shots?.findLast((x) => x.t0 <= rs); if (s) return `${g.kind}/${s.cam}${s.from != null ? '/replay' : ''}`; }
  return g.kind;
}
const draw = (ch, t, clean) => { const s = screen(SW, SH); s.clean = clean; s.notes = []; ch.draw(s, t); return s; };
// a moment: { mask (the interface's pixels), keys (the key things in the picture), covered (those with the interface on them), full (a
// card or a break: the interface is most of the picture, and what is under it is not the picture any more) }
export function coverAt(ch, t) {
  const a = draw(ch, t, false), b = draw(ch, t, true), mask = new Uint8Array(SW * SH); let n = 0;
  for (let i = 0; i < SW * SH; i++) if (a.px[i] !== b.px[i]) { mask[i] = 1; n++; }
  // (not a bench, a sideline, a band: what is not in play, A-13)
  // (a figure as tall as a third of the picture is a close-up: what must stay clear is its head, a strip across its chest
  // is a lower third as every network does it; its head is checked where the channel notes it, as a 'part')
  const keys = b.notes.filter((q) => KEYS.has(q.kind) && !q.bench && !(q.kind === 'actor' && q.h > 40) && q.x >= 1 && q.x < SW - 1 && q.y >= 1 && q.y < SH - 1);
  // (a key thing is covered when the interface is on it: two or more of the nine pixels round its point)
  const on = (q) => { let c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) c += mask[(Math.round(q.y) + dy) * SW + Math.round(q.x) + dx] || 0; return c >= 2; };
  // (the same thing drawn with its interface: what the interface itself notes it drew, a portrait on a card, is not the picture)
  // (full: a card or a break over it, or the stinger wiping across between shots, which says so: station.js)
  return { a, mask, keys, covered: keys.filter(on), full: n > SW * SH * 0.45 || a.notes.some((q) => q.kind === 'cover') };
}
export function survey(sport, N = 200, seeds = [101]) {
  const shots = new Map(), sum = { frames: 0, keys: 0, covered: 0, full: 0 }, bad = [];
  for (const seed of seeds) {
    const rec = leagueRec(sport, seed), show = showOf(rec), ch = channelOf(rec, show, null, { replay: false }), total = ch.total ?? show.total;
    for (let n = 0; n < N; n++) {
      const t = ((n + 0.5) / N) * total, label = labelAt(show, t), r = coverAt(ch, t);
      const st = shots.get(label) || { frames: 0, keys: 0, covered: 0, at: [] }; shots.set(label, st); st.frames++; sum.frames++;
      if (r.full) { sum.full++; continue; }
      st.keys += r.keys.length; sum.keys += r.keys.length; st.covered += r.covered.length; sum.covered += r.covered.length;
      if (r.covered.length) { if (st.at.length < 4) st.at.push(`${seed}@${t.toFixed(1)}s (${r.covered.map((q) => `${q.kind} ${Math.round(q.x)},${Math.round(q.y)}`).join(' ')})`); bad.push({ seed, t, label, r }); }
    }
  }
  return { shots, sum, bad };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [which = 'all', nS = '200', seedS = '1', out] = process.argv.slice(2), seeds = Array.from({ length: +seedS }, (_, k) => 101 + k * 37), sheetFrames = [];
  for (const sport of which === 'all' ? SPORTS : which.split(',')) {
    const { shots, sum, bad } = survey(sport, +nS, seeds);
    console.log(`\n${sport}: ${sum.frames} pictures (${sum.full} cards or breaks), ${sum.keys} key things in them, ${sum.covered} covered (${((100 * sum.covered) / Math.max(1, sum.keys)).toFixed(1)}%)`);
    for (const [label, v] of [...shots].sort((a, b) => b[1].covered - a[1].covered)) if (v.covered) console.log(`  ${label.padEnd(28)} ${String(v.covered).padStart(4)}/${String(v.keys).padEnd(5)} ${v.at.join('  ')}`);
    for (const b of bad.slice(0, 16)) { const s = b.r.a; for (const q of b.r.covered) { const x = Math.round(q.x), y = Math.round(q.y); for (let k = -3; k <= 3; k++) { s.set(x + k, y - 4, 4); s.set(x + k, y + 4, 4); s.set(x - 4, y + k, 4); s.set(x + 4, y + k, 4); } } const lab = `${sport} ${b.label}`.toUpperCase().slice(0, 38); s.rect(0, SH - 7, 4 * lab.length + 3, 7, 3); s.text(lab, 2, SH - 6, 0); sheetFrames.push(s); }
  }
  if (out && sheetFrames.length) { const argv = process.argv; process.argv = argv.slice(0, 2).concat(['x.png']); const { sheet } = await import('./tv-shots.mjs'); process.argv = argv; sheet(sheetFrames, out, 6, Math.ceil(sheetFrames.length / 6)); }
}
