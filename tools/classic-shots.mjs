// The classics and the slowed highlights as the shows air them (docs/HIGHLIGHTS.md HL-14): a league game's best plays,
// each as a classic (at speed, then slowed), frames through it, on one contact sheet.
//   node tools/classic-shots.mjs gridiron out.png [seed] [plays]
import { screen, TV_W, TV_H } from '../js/ui/pix.js';
import { sheet } from './tv-shots.mjs';
const [sp = 'gridiron', out = 'classics.png', seed = '11', n = '2'] = process.argv.slice(2);
const LAB = await import('../js/ui/channels/labgame.js'), HC = await import('../js/ui/channels/highlights.js');
const rec = LAB.leagueRec(sp, +seed), g = HC.readGame(rec, (ms) => ms.filter((m) => m.kind !== 'celebrate').sort((a, b) => (b.w ?? 0) - (a.w ?? 0)).slice(0, +n));
const frames = [];
for (const m of g.clips) {
  const seg = HC.classicSeg(g.ch, m, HC.labelOf(m, g.names, g.rec), HC.anglesOf(g, m));
  for (let i = 0; i < 8; i++) { const s = screen(TV_W, TV_H), u = ((i + 0.5) / 8) * seg.dur; seg.draw(s, u, u); frames.push(s); }
}
sheet(frames, out, 4, 3); console.log(`${frames.length} frames of ${g.clips.length} plays → ${out}`);
