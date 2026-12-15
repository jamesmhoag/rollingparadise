// Cameras that hold (docs/BROADCAST-POLISH.md, Stage C). A following camera's aim along one axis, worked out once for a
// whole broadcast at fixed steps from where play is, then read at any moment: so it can keep a dead zone and ease its
// moves (which need to remember where it was) and still be a function of the moment alone (a replay or a scrub draws the
// same picture). No DOM.
//
// followTrack(targetAt, t0, t1, o) → aimAt(sec):
//   targetAt(sec): where play is along the axis, or null when there is none to follow (a cut away, an ad): the camera
//     holds there, and when play comes back after a gap it starts on it (a cut may jump; a camera never sweeps across);
//   o.dead: half the dead zone (CC-1): inside it the camera does not move; o.deadAt(sec), if given, the dead zone at
//     that moment (CC-3: shrunk while the play moves fast, a long ball or a shot, so the camera goes with it at once);
//   o.vmax, o.acc: the most it moves a second, and how quickly it gets up to speed and down again (CC-2);
//   o.lo, o.hi: where it can aim; o.step: the step it is worked out at (seconds); o.gap: a gap in play this long is a cut;
//   o.jump: play jumping further than this in one step is a cut too (the next beat starts somewhere else).
export function followTrack(targetAt, t0, t1, o = {}) { const f = followTrackAhead(targetAt, t0, t1, o); f.work(Infinity); return f; }
// the same, worked out ahead a slice at a time (the production's timeline, tv.js's spare time): aim.work(ms) does that
// much more of it and says whether it is done; asked for a moment not yet worked out, the rest is done there and then
export function followTrackAhead(targetAt, t0, t1, o = {}) {
  const step = o.step ?? 0.1, jump = o.jump ?? Infinity, dead0 = o.dead ?? 8, vmax = o.vmax ?? 22, acc = o.acc ?? 28, lo = o.lo ?? -Infinity, hi = o.hi ?? Infinity, gap = o.gap ?? 0.25;
  const n = Math.max(2, Math.ceil((t1 - t0) / step) + 1), X = new Float64Array(n);
  let c = null, v = 0, missing = Infinity, last = null, i = 0;
  const work = (ms, upto = n) => {
    const start = Date.now();
    for (; i < Math.min(n, upto); i++) {
      if ((i & 15) === 0 && Date.now() - start > ms) return false;
      const tx = targetAt(t0 + i * step);
      if (tx == null || !Number.isFinite(tx)) { missing += step; v = 0; last = null; X[i] = c ?? NaN; continue; } // (NaN: no camera yet, nothing to ease from)
      if (c == null || missing >= gap || (last != null && Math.abs(tx - last) > jump)) { c = Math.max(lo, Math.min(hi, tx)); v = 0; } // (back from a cut, or a cut to elsewhere: start on the play)
      missing = 0; last = tx;
      // the spot to be at: only as far as keeps the play inside the dead zone; then ease toward it, slowing to stop on it
      const dead = o.deadAt ? o.deadAt(t0 + i * step) ?? dead0 : dead0, off = Math.max(lo, Math.min(hi, tx)) - c, /* (aimed inside its limits, so it eases to a stop at an end, never stopped dead by one) */ want = Math.abs(off) <= dead ? 0 : off - Math.sign(off) * dead;
      const goal = Math.abs(want) < 1e-6 ? 0 : Math.sign(want) * Math.min(vmax, Math.sqrt(2 * acc * Math.abs(want)));
      const dv = goal - v; v += Math.sign(dv) * Math.min(Math.abs(dv), acc * step);
      if (Math.abs(want) < 1e-6 && Math.abs(v) < acc * step * 0.5) v = 0; // (stopped only once it has slowed to almost nothing: eased to a stop, never dropped to one, CC-2)
      c = Math.max(lo, Math.min(hi, c + v * step)); if (c === lo || c === hi) v = 0;
      X[i] = c;
    }
    return i >= n;
  };
  const aim = (sec) => { const u = (sec - t0) / step; const need = Math.min(n - 1, Math.max(0, Math.floor(u)) + 1); if (need >= i) work(Infinity, need + 1); /* (only as far as this moment: the rest goes on ahead) */ const k = Math.max(0, Math.min(n - 1, Math.floor(u))), j = Math.min(n - 1, k + 1), f = Math.max(0, Math.min(1, u - k)); const a = X[k], z = X[j]; return Number.isNaN(a) ? (Number.isNaN(z) ? 0 : z) : Number.isNaN(z) ? a : a + (z - a) * f; }; // (from no camera to one: it starts on the play, never swept in from nowhere)
  aim.work = work; return aim;
}
// CC-3 how lively a camera is over a span: its direction changes a minute (moves under `still` a second are holding),
// and how far it travels against how far play does
export function liveliness(aimAt, targetAt, t0, t1, step = 0.1, still = 0.6) {
  let rev = 0, dir = 0, cam = 0, play = 0, pa = null, pt = null;
  for (let t = t0; t <= t1; t += step) {
    const a = aimAt(t), p = targetAt(t);
    if (pa != null) { const d = a - pa; cam += Math.abs(d); if (Math.abs(d) / step > still) { const s = Math.sign(d); if (dir && s !== dir) rev++; dir = s; } }
    if (p != null && pt != null) play += Math.abs(p - pt);
    pa = a; pt = p;
  }
  const mins = Math.max(1e-6, (t1 - t0) / 60);
  return { reversals: rev / mins, travel: cam, play };
}
