// The commercials, drawn once into frames (TV-16). A spot (and the station's own promos, a sport's trailer among them)
// has nothing in it that changes from break to break: the same seconds draw the same picture. So each is drawn ahead,
// 24 pictures a second, and kept small: each picture as runs of its tones, every one after the first of each two
// seconds as runs of what changed from the one before (a byte a run: three bits of tone, five of length). Played back,
// a picture costs a few hundredths of a millisecond, against up to twelve to draw.
// They come drawn with the game (assets/tv/reels.bin, made in a browser by `npm run reels`, about 3 MB as it travels),
// fetched as the game loads, and played from the first airing: a spot in the file is never drawn in play, so nothing
// it shows is made for it (a filmed jacket's model, a few seconds' work, is not built for the commercials at all).
// Whether the file is up to date is the checks' business: it notes what each commercial looked like and what the
// browser drew it with (tools/reelsrc.mjs), and `npm test` fails when either has changed since (tests/reels.mjs). In developer mode each spot from
// the file airs drawn live the first time instead, checked picture by picture against the file's (within a few pixels:
// a graphics card may draw a filmed die's edge a pixel apart), and one that does not agree is said so and drawn into
// frames here. A spot the file does not have is drawn into frames here after it first airs (what it shows is loaded by
// then), a few pictures at a time when the page has a moment (ui/channels/soon.js steps()), checked exactly. A spot
// that does not draw the same picture twice (a pack torn on camera stays torn) is always drawn live.
import { steps, WAIT, LIVE } from './soon.js';
import { screen, TV_W, TV_H } from '../pix.js';
import { fontsIdle } from '../brand.js';
import { filmedIdle } from './filmed.js';

const FPS = 24, WHOLE = 48; // (a whole picture every WHOLE: a set tuning in mid-spot starts from the one before it)
const N = TV_W * TV_H, reels = new Map(); // id → { at (each picture's first byte), bytes, frames }
const settled = () => fontsIdle() && filmedIdle();
let asked = false, queue = [];
// draw second u of reel id on scr if it is in → whether it was
export function reelFrame(scr, id, u) {
  const r = reels.get(id); if (!r) return false;
  const f = Math.max(0, Math.min(r.frames - 1, Math.floor(u * FPS))); let p = PLAY.get(scr);
  if (!p) { p = { id: null, f: -1, px: new Uint8Array(N) }; PLAY.set(scr, p); }
  // (from where this screen got to, if it is on the way; else from the whole picture before it)
  let from = p.id === id && p.f <= f && p.f >= f - (f % WHOLE) ? p.f + 1 : f - (f % WHOLE);
  for (; from <= f; from++) unpack(r, from, p.px);
  p.id = id; p.f = f; scr.px.set(p.px); return true;
}
const PLAY = new WeakMap();
function unpack(r, f, px) {
  const whole = f % WHOLE === 0, b = r.bytes; let i = 0;
  for (let k = r.at[f], e = r.at[f + 1]; k < e; k++) { const v = b[k] >> 5, end = i + (b[k] & 31) + 1; if (whole) px.fill(v, i, end); else if (v) for (; i < end; i++) px[i] ^= v; i = end; }
}
// A reel being drawn: step() draws and packs its next picture → the reel once the last is in (not yet kept: keep())
export function reelMaker(id, draw, secs) {
  const scr = screen(TV_W, TV_H), frames = Math.ceil(secs * FPS), at = new Uint32Array(frames + 1), prev = new Uint8Array(N);
  let out = new Uint8Array(1 << 16), len = 0, f = 0;
  const put = (v, n) => { if (len === out.length) { const o = new Uint8Array(out.length * 2); o.set(out); out = o; } out[len++] = (v << 5) | (n - 1); };
  return { step() {
    draw(scr, f / FPS); const cur = scr.px, whole = f % WHOLE === 0; at[f] = len;
    for (let i = 0; i < N;) { const v = whole ? cur[i] : cur[i] ^ prev[i]; if (v > 7) throw new Error(`tone ${cur[i]} cannot be packed`);
      let k = i + 1; while (k < N && k - i < 32 && (whole ? cur[k] : cur[k] ^ prev[k]) === v) k++; put(v, k - i); i = k; }
    prev.set(cur);
    if (++f < frames) return null;
    at[frames] = len; return { id, at, bytes: out.slice(0, len), frames };
  } };
}
export const keep = (r) => reels.set(r.id, r);
// How far reel r is from what draw() draws now, at a few of its pictures: the worst share of pixels apart
const PROBES = [5, 30, 101, 170, 250];
export function apart(r, draw, at = PROBES) {
  const a = screen(TV_W, TV_H), b = screen(TV_W, TV_H), was = reels.get(r.id); reels.set(r.id, r); let worst = 0;
  try { for (const f of at) { if (f >= r.frames) continue; reelFrame(a, r.id, f / FPS); draw(b, f / FPS); let d = 0; for (let i = 0; i < N; i++) if (a.px[i] !== b.px[i]) d++; worst = Math.max(worst, d / N); } }
  finally { if (was) reels.set(r.id, was); else reels.delete(r.id); }
  return worst;
}
// How far apart two reels of one spot are, at a few of their pictures: the worst share of pixels (a spot with a life of
// its own, a drink's fizz, a pack that stays torn, is drawn through twice from its start and kept if the two agree)
export function alike(r1, r2) {
  const a = new Uint8Array(N), b = new Uint8Array(N); let worst = 0;
  for (const f of PROBES) { if (f >= r1.frames || f >= r2.frames) continue; for (let k = f - (f % WHOLE); k <= f; k++) { unpack(r1, k, a); unpack(r2, k, b); }
    let d = 0; for (let i = 0; i < N; i++) if (a[i] !== b[i]) d++; worst = Math.max(worst, d / N); }
  return worst;
}
export const NEAR = 0.02; // (the share of a picture two drawings of one spot may be apart and still be the same spot)
// Whether draw() draws the same pictures twice (a spot that does not, a pack torn on camera staying torn, say, is
// drawn live every time it airs)
export function steady(draw, frames = 288) {
  const a = screen(TV_W, TV_H), b = screen(TV_W, TV_H);
  return PROBES.filter((f) => f < frames).every((f) => { draw(a, f / FPS); draw(b, f / FPS); return a.px.every((v, i) => v === b.px[i]); });
}
// Draw the reels here, once a session: list [[id, draw(scr, u), seconds]], each once it has aired and is not in the
// file (or the file's turned out changed)
const LIVE_ONLY = new Set(), filed = new Map(), due = new Set(); // (live: drawn live; filed: from the file, not yet checked; due: aired, wanted here)
export function drawReels(list) {
  if (asked || !LIVE) return; asked = true; queue = list.filter(([id]) => !LIVE_ONLY.has(id));
  let maker = null, cur = null; const tries = new Map();
  steps('ads:reels', () => {
    if (!maker) {
      queue = queue.filter(([id]) => !reels.has(id) && !LIVE_ONLY.has(id)); if (!queue.length) return reels.size;
      const next = queue.find(([id]) => due.has(id) && !filed.has(id)); if (!next || !settled()) return WAIT;
      if (!steady(next[1], next[2] * FPS)) { LIVE_ONLY.add(next[0]); return undefined; }
      cur = next; maker = reelMaker(next[0], next[1], next[2]);
    }
    try {
      const r = maker.step(); if (!r) return undefined; maker = null;
      // (drawn while something in it was loading: drawn again, once all is in; given up after three)
      if (apart(r, cur[1]) === 0) keep(r); else { const n = (tries.get(r.id) || 0) + 1; tries.set(r.id, n); if (n >= 3) LIVE_ONLY.add(r.id); }
    } catch (e) { console.error('TV: a commercial could not be kept as frames (drawn live)', cur[0], e); LIVE_ONLY.add(cur[0]); maker = null; }
    return undefined;
  });
}
// Second u of commercial id on scr: from its frames if they are in, else drawn live by draw(scr, u) (at the frames' own
// moments), and checked against the file's or wanted here (see the top)
const TMP = new Uint8Array(N), AGREE = 3;
export function airReel(scr, id, u, draw) {
  if (reelFrame(scr, id, u)) return;
  const f = Math.max(0, Math.floor(u * FPS)); draw(scr, f / FPS);
  if (!LIVE || LIVE_ONLY.has(id)) return;
  const r = filed.get(id); if (!r) { due.add(id); return; }
  if (f >= r.frames || !settled()) return;
  for (let k = f - (f % WHOLE); k <= f; k++) unpack(r, k, TMP);
  let d = 0; for (let i = 0; i < N; i++) if (TMP[i] !== scr.px[i]) d++;
  if (d / N <= NEAR) { if ((r.ok = (r.ok || 0) + 1) >= AGREE) { filed.delete(id); keep(r); } return; }
  filed.delete(id); due.add(id); console.info(`TV: commercial ${id} changed since assets/tv/reels.bin was made: drawn here instead (npm run reels)`);
}
export const wantReel = (id) => { const k = queue.findIndex(([x]) => x === id); if (k > 0) queue.unshift(...queue.splice(k, 1)); };
// The reels drawn ahead, from url (gzipped: its header's length, the header as JSON { reels: [{ id, frames, n }], live },
// then each reel's offsets and runs): held until each is checked, as it first airs
// (check: developer mode, each checked as it first airs; else each kept as it is)
export async function loadReels(url, check = false) {
  if (!LIVE || typeof DecompressionStream === 'undefined') return 0;
  // (gzipped as it is kept; a server that unzips it on the way is fine too)
  let buf; try { const res = await fetch(url); if (!res.ok) return 0; buf = new Uint8Array(await res.arrayBuffer());
    if (buf[0] === 0x1f && buf[1] === 0x8b) buf = new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); } catch { return 0; }
  const { reels: file, live } = unpackFile(buf);
  for (const id of live) LIVE_ONLY.add(id);
  for (const r of file) if (!reels.has(r.id)) { if (check) filed.set(r.id, r); else keep(r); }
  return file.length;
}
export function unpackFile(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset), n = dv.getUint32(0, true), head = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + n)));
  let o = 4 + n; return { live: head.live || [], src: head.src ?? null, reels: head.reels.map((r) => { const at = new Uint32Array(buf.slice(o, o + (r.frames + 1) * 4).buffer); o += (r.frames + 1) * 4; const bytes = buf.slice(o, o + r.n); o += r.n; return { id: r.id, at, bytes, frames: r.frames }; }) };
}
// (the file's bytes, for the tool that makes it: tools/reels.mjs; live: the ones drawn live, not kept; src: the
// what they were drawn from: tools/reelsrc.mjs)
export function packFile(live = [], src = null) {
  const all = [...reels], head = new TextEncoder().encode(JSON.stringify({ reels: all.map(([id, r]) => ({ id, frames: r.frames, n: r.bytes.length })), live, src }));
  const size = 4 + head.length + all.reduce((a, [, r]) => a + r.at.byteLength + r.bytes.length, 0), out = new Uint8Array(size);
  new DataView(out.buffer).setUint32(0, head.length, true); out.set(head, 4); let o = 4 + head.length;
  for (const [, r] of all) { out.set(new Uint8Array(r.at.buffer, r.at.byteOffset, r.at.byteLength), o); o += r.at.byteLength; out.set(r.bytes, o); o += r.bytes.length; }
  return out;
}
export const reelsIn = () => reels.size;
export const reelsFiled = () => filed.size;
export const reelBytes = () => [...reels.values()].reduce((a, r) => a + r.bytes.length + r.at.byteLength, 0);
