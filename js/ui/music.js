// The lounge's music: the band's set list (content/music.js, eight kinds of jazz, three tunes each), quietly under
// the game. The set is shuffled so no two tunes of the same kind play back to back, and loops. Browsers only let
// sound start after the player touches the page, so it begins on the first click. The tune's key is shared
// (musicKey), so the table's sounds play in the key the band is in.
//
// The band takes requests, for a price, from the buttons at the foot of the screen, paid from the purse (greyed
// when it cannot cover them; each price is in the button's hover): ♥ hearts the tune playing (free; favorites top
// the setlist), ⏭ tips them on to the next tune, ♫ tips for a request from the setlist, ⇄ pays them to swap their
// instruments for 8-bit chips and back (every tune and loop again on chip voices, tools/jazz/chiptune.py; the place
// in the tune is kept), and ✕ / ▶ pays them to stop or to start again. While they are stopped only ▶ works. What the band is doing belongs to the run (run.band); the favorites to this browser.
//
// At a table the band plays the floor's bout loop instead (content/loops.js; the High Roller and the Ascent's last
// climb have their own). A loop is six layers played together through Web Audio, sample for sample:
//   the groove, always;
//   two tunes over the same changes, one at a time: each time round the band plays the theme, its second tune, or
//   neither (TURNS), handed over on the bar line, so a long bout does not hear one melody over and over;
//   the drive, faded in as either Roller's Worth runs down (tensionOf), so the music tightens as the bout does;
//   the peril, when YOU are close to broke, and the surge, when your OPPONENT is (stakesOf): losing and winning
//   do not sound alike.
// The lounge band fades out as a bout's loop comes in, and when the bout is over the loop fades and the band eases
// back in behind it, so two tunes are never loud at once.
//
// Out front (the title and the Roller you walk in as; titleMusic) the band plays the game's themes, "Rolling
// Paradise" and "Lucky Lagoon" (content/theme.js): each tune in each of the band's fifteen styles, eight kinds of
// jazz and seven from the tropics. A visit opens on the tune the last one did not, in a different style, and when a
// version ends the next style takes the same tune up (jazz and the tropics by turns); after its last style, the other
// tune. There is no run and no purse there, so the band's buttons are free: ▶ / ✕ starts and stops it, ⇄ swaps it to
// chips and back at the same place in the tune, ⏭ moves on to the next style, ♫ changes to the other tune in the
// style that is playing. Until the page has been touched nothing can sound (browsers do not allow it), so the
// switch shows ▶ and a press on it starts the band, whatever it was last doing.
import { MUSIC, LOOPS, THEME } from '../content/assets.js';
import { btn, h, toast, openPanel, closePanel, setOn } from './core.js';
import { t } from '../text.js';
import { worth } from '../bout.js';
import { TUNING } from '../content/tuning.js';
import { cents } from '../util.js';

const FAVS = 'rollingparadise.favorites', VOL = 0.3, LOOP_VOL = 0.36, LAYERS = ['base', 'theme', 'alt', 'drive', 'peril', 'surge'];
let current = null, playing = false, loop = null;
let front = false; // out front (the title): the band plays the theme, and there is no run to pay it
const THEME_AT = 'rollingparadise.theme'; // the style the theme last opened in, so the next visit opens in another
const lounge = { play: () => {}, pause: () => {}, on: () => false, touched: false, front: () => {} };
// the game's side: the run (whose purse pays and whose band this is) and how to take a tip from it
const game = { run: () => null, tip: () => false };
// what the band is doing: playing on its instruments ('band') or chips ('chip'), or silent
// What the band was last doing is also kept in this browser: it is what plays where there is no run to ask (the title,
// Build mode, the test table) and what a new run's band starts as, so music you switched off stays off.
const BAND = 'rollingparadise.band';
const lastBand = () => { try { const b = JSON.parse(localStorage.getItem(BAND) || 'null'); return { mode: b?.mode === 'chip' ? 'chip' : 'band', silent: !!b?.silent }; } catch { return { mode: 'band', silent: false }; } };
const keepBand = (b) => { try { localStorage.setItem(BAND, JSON.stringify({ mode: b.mode, silent: !!b.silent })); } catch { /* storage unavailable */ } };
const free = { band: null }; // the band with no run: yours to switch for nothing
export const bandOf = (run) => (run ? (run.band ||= lastBand()) : (free.band ||= lastBand()));
const theRun = () => (front ? null : game.run()); // whose band it is: out front, nobody's
const mode = () => { const b = bandOf(theRun()); return b.silent ? 'off' : b.mode; };
// a tune's or a loop layer's file in a sound
export const srcOf = (tune, m = mode()) => (m === 'chip' && tune.chip ? tune.chip : tune.src);
const layerSrc = (L, k, m = mode()) => (m === 'chip' && L.chip ? L.chip[k] : L.layers[k]);
// favorites, by title (tunes and loops alike), kept in this browser
export const favorites = () => { try { return new Set(JSON.parse(localStorage.getItem(FAVS) || '[]')); } catch { return new Set(); } };
const setFavorite = (title, on) => { const f = favorites(); if (on) f.add(title); else f.delete(title); try { localStorage.setItem(FAVS, JSON.stringify([...f])); } catch { /* storage unavailable */ } };
// the setlist for a request: favorites first, then the rest, each in its listed order
export const setlist = (list, favs = favorites()) => [...list.filter((x) => favs.has(x.title)), ...list.filter((x) => !favs.has(x.title))];
// the key the band is playing in (0 = C ... 11 = B), or C when it is quiet
export const musicKey = () => (loop?.live ? loop.L.key : playing && current ? current.key || 0 : 0);
// and its mode ('major', 'minor', or 'blues': a major 3rd with a flat 7th), so the sounds take the 3rd and 7th that fit
export const musicMode = () => (loop?.live ? loop.L.mode : playing && current ? current.mode : null) || 'major';

// the title is showing (or the game has moved on from it): the theme, or the lounge's set
export function titleMusic(on) { lounge.front(!!on); }
// the themes' running order: one tune in every style, then the next tune. The styles are shuffled, jazz and the
// tropics taking turns for as long as both last. `not` is what opened the last visit ('tune:style'): this one opens
// on another tune, and in another style.
const shuffled = (list, rnd) => list.slice().sort(() => rnd() - 0.5);
export const themeKey = (x) => `${x.tune || ''}:${x.genre}`;
export function themeOrder(list = THEME, not = null, rnd = Math.random) {
  const [notTune, notGenre] = String(not ?? ':').split(':');
  const tunes = shuffled([...new Set(list.map((x) => x.tune))], rnd);
  if (tunes.length > 1 && tunes[0] === notTune) tunes.push(tunes.shift());
  const out = [];
  tunes.forEach((tune, n) => {
    const fams = shuffled([...new Set(list.map((x) => x.family))], rnd).map((f) => shuffled(list.filter((x) => x.tune === tune && x.family === f), rnd));
    const mine = []; while (fams.some((f) => f.length)) for (const f of fams) if (f.length) mine.push(f.shift());
    if (n === 0 && mine[0]?.genre === notGenre) { const k = mine.length > 2 ? 2 : mine.length - 1; [mine[0], mine[k]] = [mine[k], mine[0]]; } // (its like two on: the turns stay)
    out.push(...mine);
  });
  return out;
}

// a running order: shuffled, then nudged so a kind of jazz never follows itself
export function setOrder(list = MUSIC, rnd = Math.random) {
  const pool = list.slice().sort(() => rnd() - 0.5), out = [];
  while (pool.length) { const i = pool.findIndex((x) => x.genre !== out[out.length - 1]?.genre); out.push(pool.splice(i < 0 ? 0 : i, 1)[0]); }
  return out;
}

// ---------- bout loops ----------
// How close each Roller is to broke, 0 to 1: how far they have fallen from the Worth they sat down with, full at a
// quarter of it left.
export function stakesOf(bout) {
  const low = (s) => (s?.startWorth ? Math.min(1, Math.max(0, (1 - worth(s) / s.startWorth) / 0.75)) : 0);
  const [me, opp] = bout.sides;
  return { mine: low(me), theirs: low(opp) };
}
// How tense a bout is, 0 to 1: the lower Roller's fall. Your own Worth counts in full, your opponent's a little less.
export function tensionOf(bout) { const s = stakesOf(bout); return Math.max(s.mine, 0.85 * s.theirs); }
// each layer's level: the groove always; the drive by the bout's tension x, from a fifth of the way down, full by
// half; the peril as YOUR Worth nears broke and the surge as your OPPONENT's does, each from a little past half, full
// near broke (the tune steps back a touch to make room). With only x given, the stakes are taken as yours.
export function layerMix(x, stakes = { mine: x, theirs: 0 }) {
  const ramp = (v, a, b) => { const u = Math.min(1, Math.max(0, (v - a) / (b - a))); return u * u * (3 - 2 * u); };
  const tune = 1 - 0.15 * Math.max(ramp(stakes.mine, 0.7, 1), ramp(stakes.theirs, 0.7, 1));
  return { base: 1, theme: tune, alt: tune, drive: ramp(x, 0.2, 0.5), peril: ramp(stakes.mine, 0.55, 0.85), surge: ramp(stakes.theirs, 0.55, 0.85) };
}
// Which tune the band plays each time round a loop: the theme twice so it lands, its second tune, a round where they
// just vamp, and on through both. No melody is heard more than twice running.
export const TURNS = ['theme', 'theme', 'alt', 'rest', 'theme', 'alt', 'alt', 'rest'];
export const turnOf = (pass) => TURNS[((pass % TURNS.length) + TURNS.length) % TURNS.length];
// the loop for a floor's tables or its High Roller (floor 5 is the Ascent)
export const loopFor = (floor, boss, list = LOOPS) => list.find((L) => L.floor === floor && L.kind === (boss ? 'boss' : 'bout')) || list.find((L) => L.kind === (boss ? 'boss' : 'bout'));

// What the browser holds of the loops (docs: claude/browser-memory-audit.md). A layer decoded for Web Audio is about
// 13 MB (half a minute of stereo samples as floats); as it travels it is under half a megabyte. So:
//   - decoded: ONE loop only, the one at the table (or last at one). Starting another lets the last one go.
//   - in hand as bytes: that loop and its direct switches (switchesOf): the same loop in the other sound (⇄), the
//     next loop of its kind (⏭), and the floor's other loop (its High Roller, or its tables). Anything else is let go.
// A switch to a loop in hand is a short decode; a request from the setlist may be a fetch as well. Either way the band
// is heard changing over (cue 'changeover', then 'tuning' until it is ready), not a silence.
let ac = null; const buffers = new Map();
const AC = () => globalThis.AudioContext || globalThis.webkitAudioContext;
const audioCtx = () => ac || (ac = new (AC())());
// a file's bytes, fetched once (prefetch, from the title's idle time, fetches ahead of need; decoding waits for the bout)
const bytes = new Map();
const fetched = (src, low) => { if (!bytes.has(src)) bytes.set(src, fetch(src, low ? { priority: 'low' } : undefined).then((r) => r.arrayBuffer())); return bytes.get(src); };
// (decoding is given a copy: browsers empty the buffer they decode, and the bytes are kept for the next switch back)
const decode = (src) => {
  if (!buffers.has(src)) buffers.set(src, fetched(src).then((b) => audioCtx().decodeAudioData(b.slice(0))).catch((e) => { buffers.delete(src); bytes.delete(src); throw e; }));
  return buffers.get(src);
};
// a loop's files in a sound
export const loopSrcs = (L, m) => (L ? LAYERS.map((k) => layerSrc(L, k, m)).filter(Boolean) : []);
// the loops one press away from L in sound m: [loop, sound] pairs, L itself first
export function switchesOf(L, m, list = LOOPS) {
  if (!L) return [];
  const same = list.filter((x) => x.kind === L.kind), next = same[(same.indexOf(L) + 1) % same.length];
  const partner = list.find((x) => x.floor === L.floor && x.kind !== L.kind);
  const other = m === 'chip' ? 'band' : 'chip';
  const out = [[L, m], ...(L.chip ? [[L, other]] : []), [next, m], ...(partner ? [[partner, m]] : [])];
  return out.filter(([x, s], i) => x && out.findIndex(([y, t]) => y === x && t === s) === i);
}
// keep decoded only these files
function keepDecoded(srcs) { const want = new Set(srcs); for (const k of [...buffers.keys()]) if (!want.has(k)) buffers.delete(k); }
// keep in hand only L's switches, and fetch the ones not in hand yet, quietly, one at a time
async function stockUp(L, m) {
  const want = new Set(switchesOf(L, m).flatMap(([x, s]) => loopSrcs(x, s)));
  for (const k of [...bytes.keys()]) if (!want.has(k)) bytes.delete(k);
  for (const src of want) { if (loop?.L !== L) return; await fetched(src, true).catch(() => bytes.delete(src)); }
}
// the band changing over while the next loop gets ready: the changeover, then a tuning figure now and then until it is
let cue = () => {};
export const setBandCue = (fn) => { cue = fn; };
function changeOver(ready) {
  let done = false; ready.then(() => { done = true; }, () => { done = true; });
  cue('changeover'); let n = 0;
  const id = setInterval(() => { if (done || ++n > 10) return clearInterval(id); cue('tuning'); }, 1500);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// Fetch, one at a time and at low priority, the loop the player is most likely to hear first (their saved run's floor,
// or the first), in the sound the band was last playing in, so the first bout's music starts with the bout.
export async function prefetchLoops(floor = 1) {
  if (typeof fetch === 'undefined') return 0;
  const m = lastBand().mode, L = loopFor(floor, false); let n = 0;
  for (const k of L ? LAYERS : []) { const src = layerSrc(L, k, m); if (src) { await fetched(src, true).catch(() => bytes.delete(src)); n++; } }
  return n;
}

// a bout is starting: play its floor's loop (where: how the hover names the place)
export function boutMusic(bout, { floor, boss, where } = {}) {
  endLoop(0.3, false);
  const L = loopFor(floor, boss); if (!L || !AC() || typeof fetch === 'undefined') return;
  loop = { L, bout, where, x: tensionOf(bout), ...stakesOf(bout), live: false };
  if (lounge.on() && lounge.touched) startLoop(loop);
}
// the bout is over or left: the loop fades, and the lounge band comes back
export function endBoutMusic() { endLoop(2.5, true); }

// at: where in the loop to come in, in seconds (a switch of sound keeps its place); change: the player switched it (a
// skip, a request, a swap): the band is heard changing over until the new loop comes in
async function startLoop(lp, at = 0, change = false) {
  const a = audioCtx(); if (a.state === 'suspended') a.resume().catch(() => {});
  const m = mode(), ks = LAYERS.filter((k) => layerSrc(lp.L, k, m)), srcs = ks.map((k) => layerSrc(lp.L, k, m));
  keepDecoded(srcs); // (the loop before this one is let go: only one is ever held decoded)
  const ready = Promise.all(srcs.map(decode));
  if (change) changeOver(ready);
  const [bufs] = await Promise.all([ready.catch(() => null), change ? wait(1100) : null]); // (the loop comes in after the changeover, not over it)
  if (!bufs || loop !== lp || lp.live || !lounge.on() || mode() !== m) return;
  lounge.pause(at ? 0 : 0.6); // the lounge band fades out under the loop's first bar
  const master = a.createGain(), when = a.currentTime + 0.08, mix = layerMix(lp.x, lp);
  master.gain.value = 0; master.connect(a.destination); master.gain.setTargetAtTime(LOOP_VOL, when, at ? 0.15 : 0.6);
  lp.pass = Math.floor(at / lp.L.length); // how many times round so far: it picks the tune (turnOf)
  lp.nodes = ks.map((k, i) => {
    const g = a.createGain(), s = a.createBufferSource(); g.gain.value = mix[k]; g.connect(master);
    // the two tunes each pass through a gate of their own, opened and shut on the bar line
    const turn = k === 'theme' || k === 'alt' ? a.createGain() : null;
    if (turn) { turn.gain.value = turnOf(lp.pass) === k ? 1 : 0; turn.connect(g); }
    s.buffer = bufs[i]; s.loop = true; s.loopStart = lp.L.start; s.loopEnd = lp.L.start + lp.L.length; s.connect(turn || g); s.start(when, lp.L.start + (at % lp.L.length));
    return { k, g, s, turn };
  });
  lp.master = master; lp.live = true; lp.began = when - at;
  lp.timer = setInterval(() => follow(lp), 250);
  stockUp(lp.L, m).catch(() => {}); // (its switches in hand, everything else let go)
}
// four times a second: ease toward the bout's tension and each Roller's stakes (about two seconds to catch up), set
// the layers, and, just before the loop comes round, hand the tune over for the next time through
function follow(lp) {
  if (loop !== lp) return;
  if (lp.bout.over || !document.querySelector('.bout')) return endBoutMusic();
  const st = stakesOf(lp.bout);
  lp.x += (tensionOf(lp.bout) - lp.x) * 0.12; lp.mine += (st.mine - lp.mine) * 0.12; lp.theirs += (st.theirs - lp.theirs) * 0.12;
  const mix = layerMix(lp.x, lp), now = ac.currentTime;
  for (const n of lp.nodes) n.g.gain.setTargetAtTime(mix[n.k], now, 0.4);
  const len = lp.L.length, pass = Math.floor((now - lp.began) / len), edge = lp.began + (pass + 1) * len;
  if (edge - now < 0.7 && lp.pass !== pass + 1) {
    lp.pass = pass + 1; const who = turnOf(lp.pass);
    // the tune coming in opens just ahead of the bar line; the one going out lets its last note ring a moment past it
    for (const n of lp.nodes) if (n.turn) { if (n.k === who) n.turn.gain.setTargetAtTime(1, edge - 0.04, 0.012); else n.turn.gain.setTargetAtTime(0, edge, 0.09); }
  }
}
function silence(lp, secs) {
  clearInterval(lp.timer); if (!lp.live) return;
  const now = ac.currentTime; lp.master.gain.cancelScheduledValues(now); lp.master.gain.setValueAtTime(lp.master.gain.value, now); lp.master.gain.setTargetAtTime(0, now, secs / 4);
  for (const n of lp.nodes) n.s.stop(now + secs);
  lp.live = false; lp.nodes = null;
}
// (the lounge band waits for the loop to die away, then eases back in: two tunes are never loud at once)
let returning = null;
function endLoop(secs, back) {
  const lp = loop, was = !!lp?.live; loop = null; clearTimeout(returning); if (lp) silence(lp, secs);
  if (back && lp && lounge.on()) returning = setTimeout(() => { if (!loop && lounge.on()) lounge.play(was ? 1.5 : 0); }, was ? secs * 520 : 0);
}

// ---------- the lounge band, and the tip buttons ----------
// run: () => the run in play (or null); tip: (what, title) => true if the purse paid for it
export function initMusic(stage, { run = () => null, tip = () => false } = {}) {
  if (!MUSIC.length || typeof Audio === 'undefined') return;
  Object.assign(game, { run, tip });
  let order = setOrder(), at = 0, audio = null, sounding = null;
  let away = false; // the tab is hidden
  // the theme's styles, in this visit's order; which one opened it is remembered for next time
  const lastOpen = () => { try { return localStorage.getItem(THEME_AT); } catch { return null; } };
  let tOrder = themeOrder(THEME, lastOpen()), tAt = 0;
  try { if (tOrder.length) localStorage.setItem(THEME_AT, themeKey(tOrder[0])); } catch { /* storage unavailable */ }
  const themed = () => front && tOrder.length > 0;
  const on = () => mode() !== 'off', now = () => (themed() ? tOrder[tAt] : order[at]);
  // on to the next: out front, the same tune in the next style; in the lounge, the next tune of the set
  const step = () => {
    if (themed()) { tAt++; if (tAt >= tOrder.length) { tOrder = themeOrder(THEME, themeKey(tOrder[tOrder.length - 1])); tAt = 0; } }
    else { at++; if (at >= order.length) { order = setOrder(); at = 0; } }
  };
  // out front: the other tune, in the style that is playing (then on through that tune's styles, and back to this one)
  const otherTheme = () => {
    const was = now(); tOrder = themeOrder(THEME, themeKey(was)); tAt = 0;
    const i = tOrder.findIndex((x) => x.tune === tOrder[0].tune && x.genre === was.genre); if (i > 0) tOrder.unshift(tOrder.splice(i, 1)[0]);
    if (audio) { current = now(); audio.src = srcOf(current); if (on() && !away) audio.play().catch(() => {}); } else play();
  };
  const otherTitle = () => THEME.find((x) => x.tune !== now()?.tune)?.title;
  const next = () => { step(); current = now(); audio.src = srcOf(current); if (on() && !away) audio.play().catch(() => {}); };
  // the band's volume, eased over `secs` (then: what to do once it gets there); any fade under way is dropped
  let fading = null;
  const settle = () => { clearInterval(fading); fading = null; };
  const fadeTo = (to, secs, then) => {
    settle(); const from = audio.volume, t0 = Date.now();
    fading = setInterval(() => { const u = Math.min(1, (Date.now() - t0) / (secs * 1000)); audio.volume = Math.min(1, Math.max(0, from + (to - from) * u)); if (u >= 1) { settle(); then?.(); } }, 40);
  };
  // stop the band: at once, or faded out over `secs` (a bout's loop is coming in over it)
  const pause = (secs = 0) => {
    if (!audio) return;
    if (!secs || audio.paused) { settle(); audio.pause(); audio.volume = VOL; return; }
    fadeTo(0, secs, () => { audio.pause(); audio.volume = VOL; });
  };
  function play(fadeIn = 0) {  // fadeIn: seconds to ease in over (coming back after a bout), or 0 to start at full
    if (!on() || away) return; // never start a band that is switched off, or one nobody is in the room to hear
    if (!audio) { audio = new Audio(); audio.volume = VOL; audio.preload = 'auto'; audio.addEventListener('ended', next);
      audio.addEventListener('playing', () => { playing = true; }); audio.addEventListener('pause', () => { playing = false; }); }
    current = now(); const src = srcOf(current);
    if (!audio.src.endsWith(src)) {  // a new tune, or the same one in the other sound: carry on from the same place
      const pos = audio.src && audio.src.split('/').pop().replace('.mp3', '') === src.split('/').pop().replace('.mp3', '') ? audio.currentTime : 0; audio.src = src;
      if (pos) audio.addEventListener('loadedmetadata', () => { audio.currentTime = Math.min(pos, (audio.duration || pos) - 0.5); }, { once: true });
    }
    settle(); audio.volume = fadeIn ? 0 : VOL;
    audio.play().catch(() => {});
    if (fadeIn) fadeTo(VOL, fadeIn);
  }
  // the title comes up or is left: the band changes over between the theme and its set, one fading out and the other in
  function setFront(v) {
    if (v === front) return;
    front = v; if (v) { free.band = lastBand(); if (current && THEME.includes(current)) step(); } // (back at the title: the tune, in its next style)
    sounding = lounge.touched ? mode() : sounding;
    if (!lounge.touched || loop) return mark();
    if (!on()) { pause(); return mark(); }
    // (walking in to a table from the title: its loop is already on the way, and the band stays out)
    if (audio && !audio.paused) fadeTo(0, 0.45, () => { if (loop) { audio.pause(); audio.volume = VOL; } else play(0.5); }); else play(0.5);
    mark();
  }
  Object.assign(lounge, { play, pause, on, front: setFront });
  const start = () => { if (!on() || away) return; return loop ? startLoop(loop) : play(); }; // whatever should be playing: the bout's loop, or the band
  // make what is sounding match what the band is doing (after a tip, or when a new run brings a fresh band)
  function sync() {
    if (!lounge.touched) return mark();
    const m = mode(); if (m === sounding) return mark();
    const was = sounding; sounding = m;
    if (m === 'off') { pause(); if (loop) silence(loop, 0.4); }
    else if (loop) { const pos = loop.live ? ac.currentTime - loop.began : 0; silence(loop, 0.15); startLoop(loop, was === 'off' ? 0 : Math.max(0, pos), was !== 'off'); }
    else play();
    mark();
  }
  setInterval(sync, 1000);
  // Leaving the tab pauses whatever is sounding; coming back starts only what should be playing now. (Browsers hold
  // timers and audio differently in a hidden tab: without this a switched-off band could come back on return.)
  document.addEventListener('visibilitychange', () => {
    away = document.hidden;
    if (away) { pause(); if (loop?.live) silence(loop, 0.2); if (ac?.state === 'running') ac.suspend().catch(() => {}); return; }
    if (!lounge.touched) return;
    sounding = mode(); if (sounding !== 'off') start(); else { pause(); if (loop?.live) silence(loop, 0.1); }
    mark();
  });

  // the buttons: what each costs, greyed when the purse cannot cover it (or there is no run to pay from)
  const P = TUNING.band, purse = () => theRun()?.purse ?? -1;
  const nowTitle = () => (loop ? loop.L.title : now().title);
  const playingLine = () => (!on() ? t('music.silent') : (loop ? t('music.bout', { title: loop.L.title, where: loop.where || '' }) : t('music.playing', { title: now().title, style: now().by })) + (mode() === 'chip' ? t('music.chipNote') : ''));
  const why = (price) => (!theRun() ? t('music.noRun') : purse() < price ? t('music.broke') : '');
  function pay(what, title) {
    if (!theRun() || purse() < P[what] || !game.tip(what, title)) { toast(t('music.cantTip'), 'warn'); return false; }
    document.dispatchEvent(new Event('rp:purse')); return true;
  }
  // each button's price is in its hover; requests, skips and swaps need the band playing (starting them is its own tip)
  const cost = (what, ok = true) => t('music.price', { price: cents(P[what]) }) + (ok ? why(P[what]) : t('music.onBreak'));
  const can = (what, playingToo = true) => !!theRun() && purse() >= P[what] && (!playingToo || on());
  // with no run (the title, Build mode) there is no purse to tip from: stopping, starting, swapping and moving on are free there
  const charge = (what, title = '') => !theRun() || pay(what, title);
  // hearting a tune is free unless the band charges for it (TUNING.band.favorite); taking a heart off is always free
  const favCost = () => P.favorite || 0;
  const heart = (ti) => { const on = !favorites().has(ti); if (on && favCost() > 0 && !pay('favorite', ti)) return false; setFavorite(ti, on); return true; };
  const fav = btn('♡', () => { heart(nowTitle()); mark(); },
    () => t(favorites().has(nowTitle()) ? 'music.unfav' : 'music.fav', { title: nowTitle(), playing: playingLine() }) + (!favorites().has(nowTitle()) && favCost() > 0 ? cost('favorite') : ''), 'small band-btn fav-btn');
  // skip: in the lounge, on to the next tune; at a table, on to the next loop of its kind (tables' or High Rollers')
  const nextLoop = () => { const same = LOOPS.filter((L) => L.kind === loop.L.kind); return same[(same.indexOf(loop.L) + 1) % same.length]; };
  const upNext = () => (loop ? nextLoop() : themed() ? tOrder[(tAt + 1) % tOrder.length] : order[(at + 1) % order.length]);
  const nameOf = (x) => (themed() && !loop ? `${x.title}, ${x.by}` : x.title);
  const skip = btn('⏭', () => {
    if (!on()) return; const x = upNext(); if (!charge('skip', x.title)) return;
    if (loop) { const lp = { ...loop, L: x, live: false }; silence(loop, 0.3); loop = lp; startLoop(lp, 0, true); } else if (audio) next(); else { step(); play(); }
    mark();
  }, () => t('music.skip', { title: nameOf(upNext()) }) + (theRun() ? cost('skip', on()) : t('music.freeHere')), 'small band-btn');
  // ♫: a request from the setlist; out front, where there are only the themes, the other one of them
  const req = btn('♫', () => { if (theRun()) return openSetlist(); if (on() && themed() && otherTitle()) { otherTheme(); mark(); } },
    () => (theRun() || !themed() || !otherTitle() ? t('music.request', { playing: playingLine() }) + cost('request', on()) : t('music.otherTheme', { title: otherTitle() }) + t('music.freeHere')), 'small band-btn');
  const swap = btn('⇄', () => {
    if (!on() || !charge('swap')) return; const b = bandOf(theRun()); b.mode = b.mode === 'chip' ? 'band' : 'chip'; keepBand(b);
    toast(t(b.mode === 'chip' ? 'music.toChips' : 'music.toBand')); sync();
  }, () => t(bandOf(theRun()).mode === 'chip' ? 'music.swapToBand' : 'music.swapToChip') + (theRun() ? cost('swap', on()) : t('music.freeHere')), 'small band-btn');
  // the band on and off: each way is a tip
  // Before the page has been touched nothing is sounding, whatever the band was last doing, so the switch shows ▶ and
  // the press that wakes the page starts the band (`waking`: that press is not a tip to stop it).
  let waking = false;
  const sounds = () => on() && lounge.touched;
  const power = btn('▶', () => {
    if (waking) { waking = false; const b = bandOf(theRun()); b.silent = false; keepBand(b); sync(); return; }
    const what = on() ? 'stop' : 'start'; if (!charge(what)) return;
    const b = bandOf(theRun()); b.silent = what === 'stop'; keepBand(b); toast(t(what === 'stop' ? 'music.hushed' : 'music.back')); sync();
  }, () => t(sounds() ? 'music.stop' : 'music.start', { playing: playingLine() }) + (theRun() ? cost(on() ? 'stop' : 'start') : t('music.freeHere')), 'small band-btn');
  function mark() {
    const gratis = !theRun();
    setOn(skip, gratis ? on() : can('skip')); setOn(req, gratis ? on() && themed() && !loop && !!otherTitle() : can('request')); setOn(swap, gratis ? on() : can('swap')); setOn(power, gratis || can(on() ? 'stop' : 'start', false));
    power.textContent = sounds() ? '✕' : '▶';
    const f = favorites().has(nowTitle()); fav.textContent = f ? '♥' : '♡'; fav.classList.toggle('on', f);
    swap.classList.toggle('chiptune', bandOf(theRun()).mode === 'chip');
  }
  // a request: the setlist (the lounge band's tunes, or at a table the bout loops), favorites first
  function openSetlist() {
    if (!can('request')) return toast(t('music.cantTip'), 'warn');
    const list = setlist(loop ? LOOPS : MUSIC), favs = favorites();
    const rowOf = (x) => h('div', { class: 'row between setlist-row' },
      btn(favs.has(x.title) ? '♥' : '♡', (e) => { const el = e.currentTarget; if (!heart(x.title)) return; const f = favorites().has(x.title); el.textContent = f ? '♥' : '♡'; el.classList.toggle('on', f); mark(); }, null, 'small fav-btn' + (favs.has(x.title) ? ' on' : '')),
      btn(h('span', {}, h('b', { text: x.title }), ' ', h('span', { class: 'dim', text: loop ? t(x.kind === 'boss' ? 'music.kindBoss' : 'music.kindBout') : x.by })), () => request(x), null, 'setlist-pick'));
    openPanel(h('div', {}, h('h2', { text: t('music.setlist') }), h('p', { class: 'sub', text: t('music.setlistSub', { price: cents(P.request) }) }),
      h('div', { class: 'col setlist' }, ...list.map(rowOf))));
  }
  function request(x) {
    if (!on() || !pay('request', x.title)) return; closePanel();
    if (loop) { const lp = { ...loop, L: x, live: false }; silence(loop, 0.3); loop = lp; startLoop(lp, 0, true); }
    else { order.splice(at + 1, 0, x); if (!audio) { at++; play(); } else next(); }
    toast(t('music.tipped', { title: x.title })); mark();
  }
  const group = h('div', { class: 'band-btns' }, fav, skip, req, swap, power);
  mark(); stage.append(group);
  document.addEventListener('rp:purse', mark);
  // the first touch wakes the page's sound. Anywhere but the switch, the band starts if it is not switched off; on
  // the switch itself, the click that follows starts it (see `waking`).
  const first = (e) => {
    document.removeEventListener('pointerdown', first, true); lounge.touched = true;
    if (power.contains(e.target)) { waking = true; sounding = 'off'; return; }
    sounding = mode(); if (on()) start(); mark();
  };
  document.addEventListener('pointerdown', first, true);
}
