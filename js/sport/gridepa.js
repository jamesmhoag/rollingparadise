// WN-7 EPA, expected points added: what each play was worth in points, from the league's own expected points
// (content/gridep.js, fitted by tools/grid-ep.mjs from its games). A play's EPA is the expected points of the state it
// left (down, distance, spot, and whose ball) less those of the state it began from; a score is its points (a
// touchdown with its try), the half's end nothing. Each play's EPA goes to the men in on it (gridiron.js, e.inv): the
// offence's men get it, the defence's men the other way round (DEPA), so a man's EPA is what the plays he was in on
// were worth to his side. The passer's own (his drop-backs and his runs) makes his QBR.
import { EP_FIT, QBR_MU, QBR_S } from '../content/gridep.js';

export const epOf = (down, togo, yl) => { const b = EP_FIT[Math.max(1, Math.min(4, down)) - 1], y = Math.max(1, Math.min(99, yl)) / 100; return b[0] + b[1] * y + b[2] * y * y + b[3] * Math.log(Math.max(1, Math.min(99, togo))); };
const half = (q) => (q <= 2 ? 1 : q <= 4 ? 2 : 3);
// each scrimmage play's EPA to the side that snapped it: a Map(event → epa)
export function epaOf(ev) {
  const out = new Map(); let last = [0, 0];
  const scoreAt = ev.map((e) => { const was = last; if (e.score && (e.score[0] !== last[0] || e.score[1] !== last[1])) last = e.score.slice(); return was; });
  ev.forEach((e, i) => {
    if (e.act !== 'snap' || e.try || e.res === 'pen' || !e.down || e.yl == null) return;
    const before = epOf(e.down, e.togo, e.yl), h = half(e.q || 1), s0 = scoreAt[i];
    // (the next state: a score first (its points, with the try that follows it), else the next snap of the half, else the end of it)
    let after = 0;
    for (let j = i; j < ev.length; j++) {
      const f = ev[j], s = f.score;
      if (s && (s[0] !== s0[0] || s[1] !== s0[1])) { const k = s[0] > s0[0] ? 0 : 1; let pts = s[k] - s0[k]; if (pts === 6) { for (let x = j + 1; x < Math.min(ev.length, j + 6); x++) { const g = ev[x]; if (g.score && g.score[k] > s[k]) { pts += g.score[k] - s[k]; break; } } } after = k === e.off ? pts : -pts; break; }
      if (j > i && half(f.q || 1) !== h) { after = 0; break; }
      if (j > i && f.act === 'snap' && !f.try && f.down && f.yl != null) { const v = epOf(f.down, f.togo, f.yl); after = f.off === e.off ? v : -v; break; }
      if (j > i && (f.act === 'punt' || (f.act === 'fg' && f.kind === 'fg')) && f.off === e.off) { const yl2 = f.yl ?? e.yl + (e.yds || 0); after = epOf(4, Math.max(1, (e.togo || 10) - (e.yds || 0)), yl2); break; } // (to fourth down: the kick is its own play)
    }
    out.set(e, after - before);
  });
  return out;
}
// (into each man's line: epa, the plays he was in on (epaN); the passer's own: qbEpa, qbN)
export function epaInto(ev, PL) {
  const E = epaOf(ev);
  for (const [e, v] of E) { const inv = e.inv; if (!inv) continue; const k = e.off;
    for (const ri of inv[0]) { const x = PL[k]?.[ri]; if (x) { x.epa += v; x.epaN++; } }
    for (const ri of inv[1]) { const x = PL[1 - k]?.[ri]; if (x) { x.epa -= v; x.epaN++; } }
    if (e.kind === 'pass' || e.kind === 'sack' || e.kind === 'scramble' || (e.kind === 'run' && e.qbRun)) { const qb = PL[k]?.[e.qbI ?? 0]; if (qb) { qb.qbEpa += v; qb.qbN++; } } }
  for (const L of PL) for (const x of L) { x.epa = Math.round(x.epa * 100) / 100; x.qbEpa = Math.round(x.qbEpa * 100) / 100; }
}
// the QBR (ours, as ESPN's is built: on the passer's EPA a play): 0 … 100, 50 at the league's own passers' average
// (QBR_MU, content/gridep.js) and 75 a game's spread better (QBR_S)
export const qbrOf = (epa, n) => (n > 0 ? Math.round(1000 / (1 + Math.exp(-((epa / n) - QBR_MU) / QBR_S))) / 10 : null);
// and the NFL's passer rating
export const ratingOf = (cmp, att, yds, td, int) => { if (!att) return null; const c = (v) => Math.max(0, Math.min(2.375, v)); return Math.round(((c((cmp / att - 0.3) * 5) + c((yds / att - 3) * 0.25) + c((td / att) * 20) + c(2.375 - (int / att) * 25)) / 6) * 1000) / 10; };
