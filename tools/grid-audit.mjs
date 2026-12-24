// Grid Iron's broadcast audited frame by frame against the animation and camera specs (docs/ANIMATION.md AN-40 to
// AN-48, docs/BROADCAST-POLISH.md CC-1 to CC-4, the watching notes' WN-2): every frame at 24 a second, every figure's
// pose and every camera's aim taken as drawn (DEBUG.tap in the channel's paint), and what breaks the specs counted.
//   node tools/grid-audit.mjs [seed] [from s] [to s] [out.json]
// Figures: a pose that changes faster than a body can (a joint over its speed, animcheck SPEED), a single-frame pose
// (A-B-A), a pose key switched with no blend, a man jumping across the field or turning on the spot in a frame, a pose
// frozen while he moves. Cameras, inside one shot: a jump (aim or place moving faster than a camera can), a start or
// stop with no easing (the aim's speed changing in a frame), reversals. Shots: lengths (ED-2), and variety (what
// follows what).
import { screen, TV_W, TV_H, HEAD, NECK, HIP, EB, HB, EF, HF, KB, FB, KF, FF } from '../js/ui/pix.js';
import { DEBUG } from '../js/ui/debugflags.js';
import { leagueRec } from '../js/ui/channels/labgame.js';
import { showOf, channelOf } from '../js/ui/channels/highlights.js';
import { SPEED, M_UNIT } from '../js/ui/animcheck.js';
import fs from 'fs';

const [seedS = '101', fromS = '0', toS = '1e9', out = ''] = process.argv.slice(2);
const FPS = 24, rec = leagueRec('gridiron', +seedS), show = showOf(rec), ch = channelOf(rec, show, null, {});
const beats = show.beats, idx = new Map(beats.map((b, i) => [b, i]));
const J = [[HEAD, 'head'], [NECK, 'neck'], [EB, 'far elbow'], [HB, 'far hand'], [EF, 'near elbow'], [HF, 'near hand'], [KB, 'far knee'], [FB, 'far foot'], [KF, 'near knee'], [FF, 'near foot']];
const LIM = Object.fromEntries(J.map(([j, n]) => [j, SPEED[n] / M_UNIT / FPS])); // (units a frame, relative to the hips)
const kindOf = (b) => (b ? `${b.scene}/${b.cam ?? b.close ?? b.kind}` : '?');
const bid = (b) => { if (!idx.has(b)) { idx.set(b, beats.length + idx.size); extra.set(idx.get(b), b); } return idx.get(b); }, extra = new Map(), beatOf = (k) => beats[k] ?? extra.get(k);

const T = {}; // findings by type: { n (frames), secs (weighted by being seen), byKey: {}, ex: [] }
const hit = (type, key, w, ex) => { const o = (T[type] ??= { n: 0, w: 0, byKey: {}, ex: [] }); o.n++; o.w += w; o.byKey[key] = (o.byKey[key] || 0) + 1; if (o.ex.length < 400) o.ex.push(ex); };
let frames = 0, figFrames = 0, figW = 0, ballPrev = null;
const camSeries = new Map(); // beat → [{ t, at, f }]
let prevFig = new Map(), curFig = new Map(), prev2Fig = new Map(), frameBeat = null, sec = 0;

DEBUG.tap = (o) => {
  if (o.cam) { const k = bid(o.b); frameBeat = k; const L = camSeries.get(k) || []; L.push({ t: o.sec, at: [...o.cam.at], f: [...o.cam.f], F: o.cam.F }); camSeries.set(k, L);
    if (o.ball) { const pb = ballPrev; if (pb && pb.k === k && o.sec - pb.t < 0.06) { const d = Math.hypot(o.ball[0] - pb.b[0], o.ball[1] - pb.b[1], (o.ball[2] ?? 0) - (pb.b[2] ?? 0)); if (d > 1.6) hit('ball jumped', kindOf(beatOf(k)), 1 / FPS, { beat: k, kind: kindOf(beatOf(k)), t: +o.sec.toFixed(3), yd: +d.toFixed(2) }); } ballPrev = { k, t: o.sec, b: [...o.ball] }; }
    return; }
  const a = o.a; if (a.team == null || a.i == null) return;
  const id = `${bid(o.b)}:${a.team}:${a.i}:${a.key === 'horn' || a.key === 'clap' ? 'x' : ''}`;
  curFig.set(id, { ps: o.ps.map((p) => [p[0] - o.ps[HIP][0], p[1] - o.ps[HIP][1]]), hip: [...o.ps[HIP]], at: [...a.at], hd: Math.atan2(o.hd[1], o.hd[0]), key: a.key, tall: o.tall, sec: o.sec, beat: bid(o.b), team: a.team, i: a.i, v: a.v ?? 0 });
};

const ang = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); };
const poseD = (p, q) => { let m = 0, who = null; for (const [j, n] of J) { const d = Math.hypot(p.ps[j][0] - q.ps[j][0], p.ps[j][1] - q.ps[j][1]); const r = d / LIM[j]; if (r > m) { m = r; who = [n, d]; } } return [m, who]; };
const poseMax = (p, q) => { let m = 0; for (const [j] of J) m = Math.max(m, Math.hypot(p.ps[j][0] - q.ps[j][0], p.ps[j][1] - q.ps[j][1])); return m + Math.abs(p.hip[1] - q.hip[1]); };
const frozenRun = new Map();

function judgeFigures() {
  for (const [id, c] of curFig) {
    const p = prevFig.get(id); const w = c.tall / 20 / FPS; figFrames++; figW += w; if (!p) continue;
    const ex = { beat: c.beat, kind: kindOf(beatOf(c.beat)), t: +c.sec.toFixed(3), team: c.team, i: c.i, key: c.key, from: p.key, tall: +c.tall.toFixed(1) };
    const [r, who] = poseD(c, p);
    if (r > 1) hit('joint over its speed', `${p.key}>${c.key}`, w, { ...ex, joint: who[0], units: +who[1].toFixed(2), x: +r.toFixed(2) });
    const dm = poseMax(c, p);
    if (c.key !== p.key && dm > 1.5) hit('key switched with no blend', `${p.key}>${c.key}`, w, { ...ex, units: +dm.toFixed(2) });
    const q = prev2Fig.get(id); if (q) { const d1 = poseMax(p, q), d2 = dm, d0 = poseMax(c, q); if (d1 > 1 && d2 > 1 && d0 < 0.35 * Math.min(d1, d2)) hit('single-frame pose (A-B-A)', p.key, w, { ...ex, key: p.key, units: +Math.min(d1, d2).toFixed(2) }); }
    const dAt = Math.hypot(c.at[0] - p.at[0], c.at[1] - p.at[1]); if (dAt > 0.6) hit('jumped across the field', c.key, w, { ...ex, yd: +dAt.toFixed(2) });
    if (c.tall > 8 && ang(c.hd, p.hd) > (40 * Math.PI) / 180 && dAt < 0.6) hit('turned on the spot in a frame', c.key, w, { ...ex, deg: Math.round((ang(c.hd, p.hd) * 180) / Math.PI) });
    const moving = dAt > 0.03, still = dm < 0.005; const fr = still && moving ? (frozenRun.get(id) || 0) + 1 : 0; frozenRun.set(id, fr); if (fr === 6) hit('pose frozen while moving', c.key, w * 6, ex);
  }
  prev2Fig = prevFig; prevFig = curFig; curFig = new Map();
}

const t0 = Math.max(0, +fromS), t1 = Math.min(+toS, beats.at(-1).t + beats.at(-1).dur);
const scr = screen(TV_W, TV_H); const start = Date.now();
for (let t = t0; t < t1; t += 1 / FPS) {
  ch.draw(scr, t); frames++; judgeFigures();
  if (frames % 2400 === 0) console.error(`${(t - t0).toFixed(0)} s of ${(t1 - t0).toFixed(0)}, ${((Date.now() - start) / 1000).toFixed(0)} s`);
}

// cameras, shot by shot
const cam = { shots: 0, secs: 0, jumps: [], jerks: [], rev: 0, byKind: {} };
for (const [k, L] of camSeries) {
  const b = beatOf(k), kind = kindOf(b); const K = (cam.byKind[kind] ??= { shots: 0, secs: 0, jumps: 0, jerks: 0, rev: 0 }); K.shots++; cam.shots++;
  const secs = L.length / FPS; K.secs += secs; cam.secs += secs;
  const yaw = (f) => Math.atan2(f[0], -f[2]), pit = (f) => Math.asin(f[1]);
  const rate = []; for (let i = 1; i < L.length; i++) { const a = L[i - 1], c = L[i], dt = c.t - a.t; if (dt <= 0 || dt > 0.1) { rate.push(null); continue; }
    const da = Math.hypot(ang(yaw(c.f), yaw(a.f)), pit(c.f) - pit(a.f)) * 180 / Math.PI / dt, dp = Math.hypot(c.at[0] - a.at[0], c.at[1] - a.at[1], c.at[2] - a.at[2]) / dt, dz = Math.abs(Math.log(c.F / a.F)) / dt;
    const sy = Math.sign(((yaw(c.f) - yaw(a.f) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI); rate.push({ da, dp, dz, sy, t: c.t }); }
  let lastSign = 0, lastTurn = -9;
  for (let i = 0; i < rate.length; i++) { const r = rate[i]; if (!r) continue;
    if (r.da > 90 || r.dp > 40 || r.dz > 3) { K.jumps++; cam.jumps.push({ beat: k, kind, t: +r.t.toFixed(3), degS: +r.da.toFixed(0), ydS: +r.dp.toFixed(1), zoomS: +r.dz.toFixed(2) }); }
    const p = rate[i - 1]; if (p) { const acc = Math.abs(r.da - p.da) * FPS, accP = Math.abs(r.dp - p.dp) * FPS; if (acc > 400 || accP > 150) { K.jerks++; cam.jerks.push({ beat: k, kind, t: +r.t.toFixed(3), degS2: +acc.toFixed(0), ydS2: +accP.toFixed(0) }); } }
    if (r.da > 3) { if (lastSign && r.sy !== lastSign && r.t - lastTurn < 2) { K.rev++; cam.rev++; } if (r.sy !== lastSign) lastTurn = r.t; lastSign = r.sy; }
  }
}
// the cut: shot lengths and what follows what, over the span
const span = beats.filter((b) => b.t + b.dur > t0 && b.t < t1), lens = { under15: [], over8stop: [] }, follows = {};
for (let i = 0; i < span.length; i++) { const b = span[i], k = kindOf(b); if (b.dur < 1.5) lens.under15.push({ beat: idx.get(b), kind: k, dur: +b.dur.toFixed(2) }); if (i) { const f = `${kindOf(span[i - 1])} > ${k}`; follows[f] = (follows[f] || 0) + 1; } }

const report = { seed: +seedS, from: t0, to: t1, frames, figFrames, figSecsSeen: +figW.toFixed(1), figures: Object.fromEntries(Object.entries(T).map(([k, o]) => [k, { frames: o.n, perMinFig: +(o.n / (figFrames / FPS / 60)).toFixed(2), weighted: +o.w.toFixed(2), byKey: Object.fromEntries(Object.entries(o.byKey).sort((a, b) => b[1] - a[1]).slice(0, 25)), ex: o.ex }])),
  cameras: { shots: cam.shots, secs: +cam.secs.toFixed(0), jumps: cam.jumps.length, jerks: cam.jerks.length, reversalsPerMin: +(cam.rev / (cam.secs / 60)).toFixed(2), byKind: cam.byKind, jumpEx: cam.jumps.slice(0, 300), jerkEx: cam.jerks.slice(0, 300) },
  cut: { shots: span.length, under15: lens.under15, follows: Object.fromEntries(Object.entries(follows).sort((a, b) => b[1] - a[1]).slice(0, 40)) } };
if (out) fs.writeFileSync(out, JSON.stringify(report, null, 1));
console.log(`frames ${frames}, figure-frames ${figFrames}`);
for (const [k, o] of Object.entries(report.figures)) console.log(`${k.padEnd(32)} ${String(o.frames).padStart(6)} frames, ${o.perMinFig} a figure-minute; ${Object.entries(o.byKey).slice(0, 6).map(([a, n]) => `${a} ${n}`).join(', ')}`);
console.log(`cameras: ${cam.shots} shots ${cam.secs.toFixed(0)} s; jumps ${cam.jumps.length}, unblended starts/stops ${cam.jerks.length}, reversals ${report.cameras.reversalsPerMin}/min`);
for (const [k, o] of Object.entries(cam.byKind).sort((a, b) => b[1].secs - a[1].secs)) console.log(`  ${k.padEnd(18)} ${o.shots} shots ${o.secs.toFixed(0)} s, jumps ${o.jumps}, jerks ${o.jerks}, rev ${o.rev}`);
console.log(`cut: ${span.length} shots, ${lens.under15.length} under 1.5 s`);
