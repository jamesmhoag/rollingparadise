// node tools/fastcar-cams.mjs [track|all] [step] [families] → every FastCar camera of every kind checked round the lap
// by drawing its picture with and without a car in it (docs/FASTCAR.md FB-7): a car in the picture with less than 30%
// of it seen is listed. A far car on the road's own tone, or one just coming into the frame, can be listed too: look
// at the ones listed (tv.html, or tools/tv-shots.mjs).
// families: chase,side,wreck,static,pit,tour,line (default all of them). step: increments between the cars (1).
import { screen, TV_W, TV_H } from '../js/ui/pix.js';
import * as TR from '../js/sport/track.js';
import * as C from '../js/ui/channels/fastcar.js';
import { PITTING } from '../js/sport/fastcar.js';
import { onScreen } from '../js/ui/pix3d.js';
const [which = 'all', stepS = '1', only = ''] = process.argv.slice(2), step = +stepS;
const fams = only ? only.split(',') : ['chase', 'side', 'wreck', 'static', 'pit', 'tour', 'line'], wp = C.wp;
const draw = (c, cars) => { const s = screen(TV_W, TV_H); C.scene(s, c, cars, 3.3, { hype: 0.3 }); return s.px; };
const car = (p, lane, st = 0) => ({ i: 0, dr: 0, p, lane, st, pitch: 0, lean: 0 });
// how much of the car is seen: the pixels that change when it is put in, against its box on the screen (clipped to the
// picture over the bar)
function seen(c, tgt) {
  const { pos, h } = C.placeCar(tgt), f = [Math.cos(h), 0, -Math.sin(h)], r = [Math.sin(h), 0, Math.cos(h)];
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const a of [-0.45, 0.45]) for (const b of [-0.2, 0.2]) for (const y of [0, 0.28]) { const q = onScreen(c, [pos[0] + f[0] * a + r[0] * b, y, pos[2] + f[2] * a + r[2] * b]); if (!q) return null; x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
  const cx0 = Math.max(0, x0), cx1 = Math.min(TV_W, x1), cy0 = Math.max(0, y0), cy1 = Math.min(104, y1);
  if (cx1 <= cx0 || cy1 <= cy0) return null; const area = (cx1 - cx0) * (cy1 - cy0); if (area < 8) return null;
  const a = draw(c, []), b = draw(c, [tgt]); let d = 0;
  for (let y = 0; y < 104; y++) for (let x = 0; x < TV_W; x++) if (a[y * TV_W + x] !== b[y * TV_W + x]) d++;
  return { v: d / (area * 0.55), area: Math.round(area), d };
}
let total = 0;
for (const track of which === 'all' ? TR.CIRCUIT : [which]) {
  TR.useTrack(track); const bad = [], log = (fam, p, lane, info, extra = '') => { n++; if (info && info.v < 0.3) bad.push(`${track} ${fam} p ${p.toFixed(1)} lane ${lane}: ${(info.v * 100).toFixed(0)}% seen ${extra}`); };
  let n = 0;
  for (let p = 0; p < TR.LAP; p += step) {
    const w = TR.sectionAt(p).width;
    for (const lane of [...new Set([2, Math.ceil(w / 2), w - 1])]) {
      const cr = car(p, lane), look = wp(p + 0.6, TR.laneLat(lane), 0.05);
      if (fams.includes('chase')) log('chase', p, lane, seen(C.chaseCam(p, lane), cr));
      if (fams.includes('side')) log('side', p, lane, seen(C.sideCam(p, lane), cr));
      if (fams.includes('wreck')) log('wreck', p, lane, seen(C.wreckCam(cr), cr));
      if (fams.includes('static')) for (const cam of TR.CAMERAS) if (cam.id !== 'pits' && TR.camCovers(cam, p)) log(`camera ${cam.id}`, p, lane, seen(C.staticCam(cam.id, look), cr));
    }
  }
  if (fams.includes('pit')) for (let p = TR.PIT.from; p < TR.PIT.to; p += 0.5) { const cr = car(p, TR.PIT_BOX, PITTING); log('pit', p, 'box', seen(C.pitCam(cr), cr)); }
  if (fams.includes('tour')) for (const sec of TR.SECTIONS) for (const u of [0, 0.5, 1]) for (const k of [0.15, 0.5, 0.85]) log(`guide ${sec.id}`, sec.from + sec.len * k, 'mid', seen(C.sectionCam(sec, u), car(sec.from + sec.len * k, TR.MID_LANE)), `(u ${u})`);
  if (fams.includes('line')) for (let p = TR.LAP - 12; p < TR.LAP + 3; p += 0.5) { const cr = car(p, TR.MID_LANE), look = wp(p + 0.6, 0, 0.05); log('gantry', p, 'mid', seen(C.staticCam('gantry', look), cr)); if (TR.CAMERAS.some((x) => x.id === 'line')) log('line', p, 'mid', seen(C.staticCam('line', look), cr)); }
  console.log(`${track}: ${n} pictures, ${bad.length} listed`); for (const b of bad) console.log(`  ${b}`); total += bad.length;
}
