// Build mode → Animations (ui/animlib.js): every animation in the list draws at its start, middle and end, says which
// drawing or key it shows, and runs into another it can blend with, and back, without an error.
import { library, frameOf, transition, canBlend, FPS } from '../js/ui/animlib.js';

const fails = [], L = library();
if (L.entries.length < 500) fails.push(`only ${L.entries.length} animations in the list`);
for (const s of ['Close-ups (Globall, Kickball)', 'Kickball', 'Grid Iron', 'Prize Packing', 'DribbleHoops', 'Beast Racing', 'Kickball high camera']) if (!L.sports.includes(s)) fails.push(`no ${s} in the list`);
if (new Set(L.entries.map((e) => e.id)).size !== L.entries.length) fails.push('two animations share an id');
let n = 0;
for (const e of L.entries) {
  if (!(e.frames >= 1) || Math.abs(e.frames - Math.max(1, Math.round(e.secs * FPS))) > 0) fails.push(`${e.id}: its frame count`);
  for (const t of [0, e.secs / 2, Math.max(0, e.secs - 1 / FPS)]) { try { frameOf(e, t); if (typeof e.idAt(t) !== 'string') fails.push(`${e.id}: no id at ${t}`); } catch (err) { fails.push(`${e.id} at ${t.toFixed(2)} s: ${err.message}`); break; } }
  const to = L.entries.filter((b) => canBlend(e, b)); if (!to.length) continue;
  const b = to[(n++ * 7919) % to.length];
  try { const tr = transition(e, b, { nA: 1, nB: 1, back: true }); for (const s of tr.segs) for (const d of [0, tr.blend / 2]) { const t = Math.min(tr.total - 0.01, s.t + d); frameOf({ ...e, at: tr.at }, t); tr.idAt(t); } } catch (err) { fails.push(`${e.id} into ${b.id}: ${err.message}`); }
}
if (fails.length) { console.log(`FAIL animation viewer:\n  ${fails.slice(0, 30).join('\n  ')}`); process.exit(1); }
console.log(`ok, the animation viewer: ${L.entries.length} animations draw, and ${n} transitions`);
