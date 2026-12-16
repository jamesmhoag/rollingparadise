// The TV: a monitor with curved glass for the Sports Book wall (and wherever else the space needs a screen).
// A channel draws a low-resolution six-tone picture (ui/pix.js); the TV shows it through a CRT pass (curve,
// scanlines, shadow mask, bloom, flicker, vignette), switches on and off like a tube, and throws the picture's
// colour onto the wall around it. Without WebGL it shows the picture scaled up, with scanlines in CSS.
//   const set = tv(); set.tune(channel, () => secondsIn, onEnd); set.power(true);
// A channel is { draw(scr, sec), total }: total is when it ends (onEnd fires once, when the clock passes it).
import { h } from './core.js';
import { screen, TV_W, TV_H } from './pix.js';
import { runIdle } from './spare.js';

const FPS = 24; // the picture's own frame rate: still a step at a time, with twice the in-between frames it had at 12
const VERT = 'attribute vec2 p; varying vec2 uv; void main(){ uv = vec2(p.x, -p.y) * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }';
const FRAG = `precision mediump float;
uniform sampler2D tex; uniform vec2 src; uniform float time, power, flick; varying vec2 uv;
// the glass's curve, overscanned so the picture fills the screen to its corners (as a tube's bezel crops it): the
// corners land on the picture's corners, the middle of each edge loses a sliver
vec2 curve(vec2 q){ q = q * 2.0 - 1.0; q *= 1.0 + vec2(q.y * q.y, q.x * q.x) * 0.045; return q / 1.045 * 0.5 + 0.5; }
float rnd(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 q = curve(uv);
  // switching on: a line across the middle that opens to the picture (off: back down to a line, then a dot)
  vec2 sq = vec2(clamp(power * 5.0, 0.015, 1.0), clamp(power * 1.4 - 0.25, 0.006, 1.0));
  vec2 r = (q - 0.5) / sq + 0.5;
  if (power <= 0.0 || r.x < 0.0 || r.x > 1.0 || r.y < 0.0 || r.y > 1.0 || q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) { gl_FragColor = vec4(0.0); return; }
  vec3 c = texture2D(tex, (floor(r * src) + 0.5) / src).rgb;
  // bloom: the brights spill over their neighbours
  vec3 b = vec3(0.0);
  for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) b += texture2D(tex, r + vec2(float(i), float(j)) * 1.7 / src).rgb;
  b /= 25.0; c += max(b - 0.5, 0.0) * 0.85 + b * 0.07;
  // a scanline between rows, the shadow mask, the corners falling off
  c *= 0.8 + 0.2 * sin(r.y * src.y * 6.2832 + 1.5708);
  c *= 0.9 + 0.1 * step(1.0, mod(gl_FragCoord.x, 3.0));
  vec2 v = q - 0.5; c *= 1.05 - dot(v, v) * 1.35;
  c *= flick; c += (rnd(gl_FragCoord.xy + time) - 0.5) * 0.035;
  // the flash of the tube warming up
  c += vec3(0.82, 0.9, 0.8) * clamp(1.0 - power * 1.25, 0.0, 1.0);
  gl_FragColor = vec4(c, 1.0);
}`;

function glScreen(canvas) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: false, alpha: true }); if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const U = Object.fromEntries(['src', 'time', 'power', 'flick'].map((n) => [n, gl.getUniformLocation(pr, n)]));
  gl.uniform2f(U.src, TV_W, TV_H);
  return {
    src(w, h) { gl.uniform2f(U.src, w, h); }, // (a channel drawn finer than the broadcast's pixels: TV-23)
    upload(img) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); },
    // let the GPU have the context back (a browser keeps only so many: the Book's wall and the lounge's screens would use them up)
    dispose() { try { gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* already gone */ } },
    render(time, power, flick) { gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform1f(U.time, time); gl.uniform1f(U.power, power); gl.uniform1f(U.flick, flick); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); },
  };
}

// every TV that is showing, drawn by one loop that stops when none are left on the page. The sets take their pictures
// at staggered moments (each its own phase of the 24 a second), and a frame draws new pictures only while its budget
// lasts, the longest-waiting first: a wall of five never piles every picture into one frame. (A set past the budget
// draws a frame later.)
const live = new Set(); let looping = false, phases = 0;
const BUDGET = 7; // ms of a frame for the pictures (one is always drawn)
const ms = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
function loop(now) {
  const t0 = ms(), due = [];
  // (a set whose picture throws is skipped for that frame, said once: the loop and the other sets carry on)
  const safely = (set, f) => { try { f(); } catch (e) { if (!set.faulted) { set.faulted = true; console.error('TV: a picture failed to draw', e); } } };
  for (const set of live) { if (!set.el.isConnected) { live.delete(set); set.gone?.(); continue; } safely(set, () => { if (set.tick(now / 1000)) due.push(set); }); }
  due.sort((a, b) => a.waited - b.waited);
  for (const set of due) { if (set !== due[0] && ms() - t0 > BUDGET) break; safely(set, () => set.picture(now / 1000)); }
  for (const set of live) safely(set, () => set.show(now / 1000));
  { const left = BUDGET - (ms() - t0); if (left > 1) runIdle(left); } // (the frame's spare time to the work done ahead: spare.js)
  looping = live.size > 0; if (looping) requestAnimationFrame(loop);
}
// (every set made, until its picture's context is given back: a set switched off before it was taken off the page left
// the loop while still on the page, and its context was never given back, so the GPU's memory grew with every Book; a
// sweep gives back the context of any set no longer on the page)
const MADE = new Set(); let sweep = null;
const sweepSets = () => { for (const r of MADE) { const s = r.deref(); if (!s) { MADE.delete(r); continue; } if (s.el.isConnected) { s.seen = true; continue; } if (s.seen) { s.seen = false; s.gone(); } } }; // (held weakly: a set nothing else holds is let go whole)
const made = (set) => { MADE.add(new WeakRef(set)); if (!sweep && typeof setInterval === 'function') sweep = setInterval(sweepSets, 3000); };
const wake = (set) => { live.add(set); if (!looping && typeof requestAnimationFrame === 'function') { looping = true; requestAnimationFrame(loop); } };

// gl: false shows the picture without the CRT pass (also when WebGL is not there)
export function tv({ gl: useGl = true, label = '' } = {}) {
  let pic = h('canvas', { class: 'tv-picture', width: TV_W * 4, height: TV_H * 4 });
  const el = h('div', { class: 'tv' }, h('div', { class: 'tv-bezel' }, h('div', { class: 'tv-screen' }, pic, h('div', { class: 'tv-glass' })), h('i', { class: 'tv-led' }), label ? h('span', { class: 'tv-badge', text: label }) : null));
  // (TV-23 the picture's resolution is the channel's: the broadcasts' 160 × 120, or finer for a channel that asks (res 2:
  // SportNet's pages, 320 × 240), the tube's own curve, scanlines and mask over it either way)
  let res = 1, scr = screen(TV_W, TV_H); const low = document.createElement('canvas'); low.width = TV_W; low.height = TV_H;
  const lctx = low.getContext('2d'); let img = lctx.createImageData(TV_W, TV_H);
  let crt = useGl ? glScreen(pic) : null, lost = false; const flat = crt ? null : pic.getContext('2d'); el.classList.toggle('nogl', !crt);
  const resize = (r) => { r = Math.max(1, Math.round(r || 1)); if (r === res) return; res = r; scr = screen(TV_W * r, TV_H * r); low.width = TV_W * r; low.height = TV_H * r; img = lctx.createImageData(low.width, low.height); crt?.src(low.width, low.height); fit(); };
  // (a set given back its context while off the page (moved off the wall a while) gets a fresh picture when it is on the
  // page again: a new canvas and context in the old one's place, rather than a dead white tube)
  const revive = () => { if (!lost || !el.isConnected) return; const np = h('canvas', { class: 'tv-picture', width: pic.width, height: pic.height }); np.style.cssText = pic.style.cssText; pic.replaceWith(np); pic = np; crt = glScreen(pic); crt?.src(low.width, low.height); lost = false; fresh = true; lastPic = -1; if (typeof ResizeObserver !== 'undefined') new ResizeObserver(fit).observe(pic); };
  let view = { off: 0, held: null }; // (TV-20 the remote: what the viewer is watching against the live clock: paused, rewound, caught up)
  let home = null, channel = null, clock = () => 0, onEnd = null, ended = false, on = false, power = 0, lastPic = -1, paused = false, fresh = true, glowAt = -1, glowKey = '';
  const phase = (phases++ * 0.381966) % 1; // (its moment in each 24th of a second)
  // (the glass is drawn near the size it is shown, two to four of its pixels to one of the picture's, a whole number so
  // every pixel is the same size: a set on the wall is a third the size of one held up close, and the CRT pass is paid
  // per pixel)
  const fit = () => { const r = pic.getBoundingClientRect(); if (!r.width) return; const PW = TV_W * res, W = PW * Math.max(2, Math.min(4, Math.round((r.width * Math.min(2, globalThis.devicePixelRatio || 1)) / PW)));
    if (W !== pic.width) { pic.width = W; pic.height = Math.round((W * TV_H) / TV_W); fresh = true; } };
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(fit).observe(pic);
  // (a set out of sight, scrolled off the wall or behind the page's own tab, draws nothing: its clock runs on, and its
  // show moves on with it about once a second, so it comes back where it would have been, as if you had missed it)
  let seen = true, movedAt = -1;
  if (typeof IntersectionObserver !== 'undefined') new IntersectionObserver((es) => { const was = seen; seen = es.some((e) => e.isIntersecting); if (seen && !was) { lastPic = -1; fresh = true; revive(); if (on) wake(set); } }).observe(el); // (back in sight, perhaps put back on the page: drawing again)
  const hidden = () => !seen || (typeof document !== 'undefined' && document.hidden);
  // TV-23 a channel that can be used, not only watched (SportNet): the pointer on the glass is taken back through the
  // tube's curve to the picture's own pixel and handed to it (pointer(kind, x, y): 'move', 'click', 'wheel' (dy), 'leave'),
  // and the picture drawn again at once; the channel says where it is a link (cursor(x, y)), for the hand
  const curveBack = (fx, fy) => { let x = fx * 2 - 1, y = fy * 2 - 1; const cx = x * (1 + y * y * 0.045), cy = y * (1 + x * x * 0.045); x = (cx / 1.045) * 0.5 + 0.5; y = (cy / 1.045) * 0.5 + 0.5; return [x * scr.w, y * scr.h]; };
  const point = (kind, e, extra) => {
    if (!channel?.pointer) return; const r = pic.getBoundingClientRect(); if (!r.width) return;
    const [x, y] = crt ? curveBack((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height) : [((e.clientX - r.left) / r.width) * scr.w, ((e.clientY - r.top) / r.height) * scr.h];
    if (channel.pointer(kind, Math.floor(x), Math.floor(y), extra) && kind !== 'move') e.preventDefault?.();
    if (kind === 'move') el.style.cursor = channel.cursor?.(Math.floor(x), Math.floor(y)) ? 'pointer' : ''; else lastPic = -1;
  };
  el.addEventListener('click', (e) => point('click', e));
  el.addEventListener('pointermove', (e) => point('move', e));
  el.addEventListener('pointerleave', (e) => { if (channel?.pointer) { channel.pointer('leave', -1, -1); el.style.cursor = ''; } void e; });
  el.addEventListener('wheel', (e) => { if (channel?.pointer) { point('wheel', e, e.deltaY); e.preventDefault(); } }, { passive: false });
  const set = {
    el, get scr() { return scr; },
    get channel() { return channel; }, get on() { return on; },
    // what it shows: a channel, the clock it reads (seconds into it) and what to do when it ends
    // TV-20 the remote: pause, play, back a few seconds, back to live (dev: on to the next segment, live or not)
    remote: {
      shown: () => (view.held ?? clock() + view.off),
      get paused() { return view.held != null; }, get behind() { return view.held != null || view.off < -0.5; },
      pause() { if (view.held == null) view.held = Math.max(0, clock() + view.off); lastPic = -1; },
      play() { if (view.held != null) { view.off = Math.min(0, view.held - clock()); view.held = null; } lastPic = -1; },
      back(s = 10) { if (view.held != null) view.held = Math.max(0, view.held - s); else view.off = Math.max(-clock(), view.off - s); lastPic = -1; },
      live() { view = { off: 0, held: null }; lastPic = -1; },
      skip(to) { const now = view.held ?? clock() + view.off; view.held = null; view.off = Math.max(view.off, to - clock()); void now; lastPic = -1; },
    },
    tune(ch, clk, end) { revive(); resize(ch?.res); if (!ch?.pointer) el.style.cursor = '';
      // (TV-25 a set taken from a game to SportNet keeps the game it left, where the remote had it, so the remote can take
      // it back there (back()); tuned to anything else that is not the network, what it left is forgotten)
      if (ch?.statNet) { if (channel && !channel.statNet) home = { channel, clock, onEnd, view }; } else home = null;
      view = { off: 0, held: null }; channel = ch; clock = clk || (() => 0); onEnd = end || null; ended = false; lastPic = -1; fresh = true; if (on) wake(set); return set; },
    // TV-25 back to the game it was showing before SportNet (as the remote left it: paused, rewound, live); → whether there was one
    back() { if (!home) return false; const h0 = home; set.tune(h0.channel, h0.clock, h0.onEnd); view = h0.view; return true; },
    get home() { return home?.channel ?? null; },
    // turn it on or off (instant: no tube animation, as when a screen is already on when you walk up)
    power(want, instant) { revive(); on = !!want; if (instant) power = on ? 1 : 0; el.classList.toggle('on', on); wake(set); return set; },
    pause(p) { paused = !!p; },
    // a set taken off the screen for good (its panel closed) gives its picture's context back
    gone() { if (!el.isConnected && crt) setTimeout(() => { if (!el.isConnected && !lost) { crt.dispose(); lost = true; } }, 1500); },
    get waited() { return lastPic; },
    // each frame: the tube warming or cooling; → whether a new picture is due (picture() draws it, the loop's budget allowing)
    tick(now) {
      // the tube: on in ~0.7s, off in ~0.3s
      const target = on ? 1 : 0, was = power; power += Math.sign(target - power) * Math.min(Math.abs(target - power), on ? 1 / 42 : 1 / 18);
      if (power !== was) fresh = true;
      if (!on && power <= 0) { el.style.setProperty('--glow-a', 0); pic.style.opacity = 0; live.delete(set); return false; }
      if (pic.style.opacity !== '1') pic.style.opacity = 1; if (!crt && fresh) pic.style.transform = `scale(${Math.min(1, power * 5)}, ${Math.max(0.01, power * 1.4 - 0.25)})`;
      if (channel && onEnd && !ended && clock() >= channel.total) { ended = true; onEnd(); }
      if (hidden()) { if (channel?.advance && now - movedAt >= 1) { movedAt = now; channel.advance(clock()); } return false; }
      return !!channel && !paused && (view.held == null || lastPic < 0) && Math.floor(now * FPS + phase) !== lastPic; // a new picture, a step at a time (held by the remote: the one picture)
    },
    picture(now) {
      lastPic = Math.floor(now * FPS + phase); channel.draw(scr, view.held ?? Math.max(0, clock() + view.off));
      if (hidden()) return; // (stepped, not shown)
      scr.toImage(img); lctx.putImageData(img, 0, 0); if (crt) crt.upload(low); else { flat.imageSmoothingEnabled = false; flat.drawImage(low, 0, 0, pic.width, pic.height); }
      fresh = true;
      // (the glow is the picture's hue, at full strength: the wall around it is lit a few times a second, not every
      // picture, and only when it has changed enough to see; it is a large blurred light, costly to paint)
      if (now - glowAt < 0.25) return; glowAt = now;
      const [r, g, b] = scr.mean(), lift = 255 / Math.max(r, g, b, 1), q = (x) => Math.round((x * lift) / 8) * 8, a = Math.round(power * Math.min(1, 0.3 + ((r + g + b) / 765) * 1.6) * 20) / 20;
      const key = `${q(r)},${q(g)},${q(b)},${a}`; if (key === glowKey) return; glowKey = key;
      el.style.setProperty('--glow', `rgb(${Math.min(255, q(r))} ${Math.min(255, q(g))} ${Math.min(255, q(b))})`); el.style.setProperty('--glow-a', a.toFixed(2));
    },
    // the glass: drawn again only when there is something new on it (a picture, the tube warming), not every frame
    show(now) {
      if (!crt || !fresh || !seen) return; fresh = false;
      crt.render(now % 100, power, 0.96 + Math.sin(now * 60) * 0.015 + (Math.random() < 0.02 ? -0.05 : 0));
    },
  };
  made(set);
  return set;
}
