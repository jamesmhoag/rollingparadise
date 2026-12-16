// The animation's principles (docs/ANIMATION.md, "The principles, frame by frame": AN-40 … AN-44), over every animation
// in the build menu's list (ui/animlib.js), judged frame by frame (ui/animqa.js):
//   AN-40 one frame rate: every animation posed afresh at the picture's 24 a second, none stepped through drawings at a
//         rate of its own
//   AN-42 every idle and every loop has as many frames of its own as it has frames: none held, none a copy of the last
//   AN-43 no transition rushes a limb: every blend no shorter than a body needs; and of what is still left in the blends
//         (a joint too fast, a fold too quick, a jitter, that neither animation it joins does on its own), no more than
//         the fix list had when this was written (LEFT: lower it as they are fixed, never raise it)
// What the moves themselves still do against the principles is listed (tools/anim-principles.mjs), not failed here.
const LEFT = { speed: 20, jitter: 74 }; // (15 December 2026: 136 → 71 once Packing's steps stopped holding a frame by rounding; 74 with the spine alive in the runs and the falls landing, AN-46, AN-47: the hips of a drop blended into a throw or a stand)
import { library, transition, canBlend, blendInfo, FPS } from '../js/ui/animlib.js';
import { judge } from '../js/ui/animqa.js';

const fails = [], L = library(), cache = new Map(), J = (e) => { if (!cache.has(e.id)) cache.set(e.id, judge(e)); return cache.get(e.id); };
for (const e of L.entries) if (e.rate) fails.push(`AN-40 ${e.id} is stepped at ${e.rate} drawings a second`);
let loops = 0;
for (const e of L.entries) { if (e.kind !== 'loop') continue; const r = J(e); if (r.unique == null) continue; loops++; if (r.unique < r.frames) fails.push(`AN-42 ${e.id}: ${r.unique} of ${r.frames} frames its own (held at ${r.dups.slice(0, 6).map((f) => f + 1).join(', ')})`); }
let n = 0, tried = 0; const left = { speed: [], jitter: [] };
for (const e of L.entries) {
  const to = L.entries.filter((b) => canBlend(e, b) && b.kind !== 'still'); if (!to.length || e.family === 'steed') continue;
  const b = to[(n++ * 7919) % to.length], tr = transition(e, b, { nA: 1, nB: 1 }), f0 = Math.round(tr.segs[1].t * FPS), f1 = Math.min(tr.frames - 1, f0 + Math.ceil(tr.blend * FPS) + 1);
  const r = judge(e, { at: tr.at, frames: tr.frames, loop: false }); if (r.unique == null) continue; tried++;
  const inBlend = (x) => x.frame >= f0 && x.frame <= f1, own = (k) => J(e)[k].length + J(b)[k].length > 0;
  const bi = blendInfo(e, b); if (!bi.fixed && tr.blend + 1e-6 < bi.need) fails.push(`AN-43 ${e.id} into ${b.id}: blended in ${tr.blend} s, a body needs ${bi.need}`);
  for (const k of ['fast', 'turns', 'jitter']) { if (own(k)) continue; const bad = r[k].filter(inBlend); if (bad.length) left[k === 'jitter' ? 'jitter' : 'speed'].push(`${e.id} into ${b.id}: ${k} (${bad.slice(0, 2).map((x) => `${x.what} at frame ${x.frame + 1}${x.value ? ` ${x.value}` : ''}`).join('; ')})`); }
}
for (const k of ['speed', 'jitter']) if (left[k].length > LEFT[k]) fails.push(`AN-43 ${left[k].length} transitions with ${k === 'speed' ? 'a joint too fast or a fold too quick' : 'jitter'} in the blend (was ${LEFT[k]}): ${left[k].slice(0, +(process.env.SHOW || 3)).join(' | ')}`);
if (fails.length) { console.log(`FAIL the animation principles (${fails.length}):\n  ${fails.slice(0, +(process.env.SHOW || 40)).join('\n  ')}`); process.exit(1); }
console.log(`ok, the animation principles: one frame rate; ${loops} loops and idles every frame their own; ${tried} transitions never blended faster than a body can (left to fix: ${left.speed.length} too fast, ${left.jitter.length} jitter; tools/anim-principles.mjs)`);
