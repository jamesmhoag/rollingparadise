// The ticker (docs/BROADCAST-POLISH.md, A-4, B3): the play-by-play crawling right to left along its lane in the bar, as
// racing TV runs it. The old ticker ran one line round and round from wherever the clock put it, so a call came on
// halfway through a word, the next call replaced it mid-crawl, and two calls ran into each other. This one has a
// buffer: the calls queue, and each comes on whole from the lane's right-hand end, after the one before has gone a gap
// clear of it, and crawls off the left-hand end, clipped by the lane (its window) and nothing else.
//   crawlPlan(items, o): items [{ t (when it is called), text, pri }] in order → the plan: [{ text, enter, w, pri }],
//     each item's time on (its left edge at the lane's right-hand end). A call that would wait longer than o.lag
//     (MAX_LAG) behind the ones before it is dropped unless it matters (pri >= o.keep): the lane runs at reading speed,
//     the race does not wait for it, and a pass called eight seconds late is wrong. Pure, so a function of the moment.
//   crawlAt(plan, now, x0, x1) → [{ text, x, w, k }] what is in the lane at that moment, and where
//   crawl(scr, plan, now, x0, x1, y, col): draws it, clipped to [x0, x1)
//   crawlLine(scr, text, since, x0, x1, y, col, centre): one line: still when it fits; else on from the right a moment
//     after it comes up and round again after a gap, whole each time
import { textWidth } from './pix.js';

export const SPEED = 24; // pixels a second: a 38-letter call (151 px) crosses a 150 px lane in about 12 s
export const GAP = 20; // pixels between one call's end and the next one's start (a dot in the middle of it)
export const MAX_LAG = 8; // seconds a call may wait in the buffer before it is too stale to run
export const KEEP = 5; // a call this big or bigger is never dropped (a crash, a caution, the white flag, the win)
const PLANS = new WeakMap();
export function crawlPlan(items, o = {}) {
  const ck = o.key ?? items; if (typeof ck === 'object' && PLANS.has(ck)) return PLANS.get(ck);
  const lag = o.lag ?? MAX_LAG, keep = o.keep ?? KEEP, sp = o.speed ?? SPEED, out = [];
  let free = -Infinity; // (when the lane can take the next call: the last one's tail a gap clear of the right-hand end)
  items.forEach((it, i) => {
    const text = String(it.text || '').trim(); if (!text) return;
    const enter = Math.max(it.t, free), late = enter - it.t;
    // (stale: dropped, unless it matters; a bigger call waiting behind it is no reason to keep it either)
    if (late > lag && (it.pri ?? 0) < keep) return;
    const nxt = items[i + 1]; if (nxt && nxt.t <= enter && (nxt.pri ?? 0) > (it.pri ?? 0) && (it.pri ?? 0) < keep && late > lag / 2) return;
    const w = textWidth(text); out.push({ text, enter, w, pri: it.pri ?? 0, t: it.t }); free = enter + (w + GAP) / sp;
  });
  if (typeof ck === 'object') PLANS.set(ck, out);
  return out;
}
export function crawlAt(plan, now, x0, x1, sp = SPEED) {
  const out = [];
  for (let k = 0; k < plan.length; k++) { const p = plan[k]; if (p.enter > now) break; const x = Math.round(x1 - (now - p.enter) * sp); if (x + p.w < x0) continue; out.push({ text: p.text, x, w: p.w, k }); }
  return out;
}
// text at x, its pixels kept inside [x0, x1) (what is under the rest of its band left as it was)
export function clipText(scr, text, x, y, col, x0, x1) {
  if (x >= x0 && x + textWidth(text) <= x1) return scr.text(text, x, y, col);
  const W = scr.w, keep = [];
  for (let yy = y; yy < y + 5; yy++) { if (yy < 0 || yy >= scr.h) continue; keep.push([yy, scr.px.slice(yy * W, yy * W + W)]); }
  scr.text(text, x, y, col);
  for (const [yy, row] of keep) for (let xx = 0; xx < W; xx++) if (xx < x0 || xx >= x1) scr.px[yy * W + xx] = row[xx];
}
export function crawl(scr, plan, now, x0, x1, y, col) {
  const on = crawlAt(plan, now, x0, x1);
  for (const c of on) {
    clipText(scr, c.text, c.x, y, col, x0, x1);
    // (a dot between one call and the next, in the gap)
    const d = c.x + c.w + Math.floor(GAP / 2) - 1; if (d >= x0 && d < x1 && plan[c.k + 1] && plan[c.k + 1].enter <= now) scr.rect(d, y + 2, 1, 1, col);
    if (scr.notes) scr.notes.push({ kind: 'crawl', text: c.text, x: c.x, w: c.w, x0, x1, y });
  }
  return on;
}
export function crawlLine(scr, text, since, x0, x1, y, col, centre = false) {
  text = String(text || ''); if (!text) return;
  const w = textWidth(text);
  if (w <= x1 - x0) { const x = centre ? Math.round((x0 + x1 - w) / 2) : x0; scr.text(text, x, y, col); return; }
  const lap = (x1 - x0 + w + GAP) / SPEED, s = Math.max(0, since - 0.6) % lap; // (on from the right 0.6 s after it is up, round again a gap after it has gone)
  clipText(scr, text, Math.round(x1 - s * SPEED), y, col, x0, x1);
  if (scr.notes) scr.notes.push({ kind: 'crawl', text, x: Math.round(x1 - s * SPEED), w, x0, x1, y });
}
