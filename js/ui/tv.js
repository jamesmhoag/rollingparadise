// The TV: a monitor with curved glass for the Sports Book wall (and wherever else the space needs a screen).
// A channel draws a low-resolution six-tone picture (ui/pix.js); the TV shows it through a CRT pass (curve,
// scanlines, shadow mask, bloom, flicker, vignette), switches on and off like a tube, and throws the picture's
// colour onto the wall around it. Without WebGL it shows the picture scaled up, with scanlines in CSS.
//   const set = tv(); set.tune(channel, () => secondsIn, onEnd); set.power(true);
// A channel is { draw(scr, sec), total }: total is when it ends (onEnd fires once, when the clock passes it).
import { h } from './core.js';
import { screen, TV_W, TV_H } from './pix.js';

const FPS = 12; // the picture's own frame rate: low-res motion, a step at a time
const VERT = 'attribute vec2 p; varying vec2 uv; void main(){ uv = vec2(p.x, -p.y) * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }';
const FRAG = `precision mediump float;
uniform sampler2D tex; uniform vec2 src; uniform float time, power, flick; varying vec2 uv;
const float SAFE = 0.935;
// the glass's curve, underscanned (BC-21): the whole picture sits inside the glass with a dark margin round it, so a
// broadcast's bars and the words at its edges are never cut by the screen's edge or its curve
vec2 curve(vec2 q){ q = q * 2.0 - 1.0; q *= 1.0 + vec2(q.y * q.y, q.x * q.x) * 0.045; return q / SAFE * 0.5 + 0.5; }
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
    upload(img) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); },
    // let the GPU have the context back (a browser keeps only so many: the Book's wall and the lounge's screens would use them up)
    dispose() { try { gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* already gone */ } },
    render(time, power, flick) { gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform1f(U.time, time); gl.uniform1f(U.power, power); gl.uniform1f(U.flick, flick); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); },
  };
}

// every TV that is showing, drawn by one loop that stops when none are left on the page
const live = new Set(); let looping = false;
function loop(now) {
  // (a set whose picture throws is skipped for that frame, said once: the loop and the other sets carry on)
  for (const set of live) { if (!set.el.isConnected) { live.delete(set); set.gone?.(); continue; } try { set.tick(now / 1000); } catch (e) { if (!set.faulted) { set.faulted = true; console.error('TV: a picture failed to draw', e); } } }
  looping = live.size > 0; if (looping) requestAnimationFrame(loop);
}
const wake = (set) => { live.add(set); if (!looping && typeof requestAnimationFrame === 'function') { looping = true; requestAnimationFrame(loop); } };

// gl: false shows the picture without the CRT pass (also when WebGL is not there)
export function tv({ gl: useGl = true, label = '' } = {}) {
  const pic = h('canvas', { class: 'tv-picture', width: TV_W * 4, height: TV_H * 4 });
  const el = h('div', { class: 'tv' }, h('div', { class: 'tv-bezel' }, h('div', { class: 'tv-screen' }, pic, h('div', { class: 'tv-glass' })), h('i', { class: 'tv-led' }), label ? h('span', { class: 'tv-badge', text: label }) : null));
  const scr = screen(TV_W, TV_H), low = document.createElement('canvas'); low.width = TV_W; low.height = TV_H;
  const lctx = low.getContext('2d'), img = lctx.createImageData(TV_W, TV_H);
  const crt = useGl ? glScreen(pic) : null, flat = crt ? null : pic.getContext('2d'); el.classList.toggle('nogl', !crt);
  let channel = null, clock = () => 0, onEnd = null, ended = false, on = false, power = 0, lastPic = -1, paused = false;
  const set = {
    el, scr,
    get channel() { return channel; }, get on() { return on; },
    // what it shows: a channel, the clock it reads (seconds into it) and what to do when it ends
    tune(ch, clk, end) { channel = ch; clock = clk || (() => 0); onEnd = end || null; ended = false; lastPic = -1; if (on) wake(set); return set; },
    // turn it on or off (instant: no tube animation, as when a screen is already on when you walk up)
    power(want, instant) { on = !!want; if (instant) power = on ? 1 : 0; el.classList.toggle('on', on); wake(set); return set; },
    pause(p) { paused = !!p; },
    // a set taken off the screen for good (its panel closed) gives its picture's context back
    gone() { if (!el.isConnected && crt) setTimeout(() => { if (!el.isConnected) crt.dispose(); }, 1500); },
    tick(now) {
      // the tube: on in ~0.7s, off in ~0.3s
      const target = on ? 1 : 0; power += Math.sign(target - power) * Math.min(Math.abs(target - power), on ? 1 / 42 : 1 / 18);
      if (!on && power <= 0) { el.style.setProperty('--glow-a', 0); pic.style.opacity = 0; live.delete(set); return; }
      pic.style.opacity = 1; if (!crt) pic.style.transform = `scale(${Math.min(1, power * 5)}, ${Math.max(0.01, power * 1.4 - 0.25)})`;
      const sec = clock();
      if (channel && !paused && Math.floor(now * FPS) !== lastPic) { // a new picture, a step at a time
        lastPic = Math.floor(now * FPS); channel.draw(scr, sec);
        scr.toImage(img); lctx.putImageData(img, 0, 0); if (crt) crt.upload(low); else { flat.imageSmoothingEnabled = false; flat.drawImage(low, 0, 0, pic.width, pic.height); }
        const [r, g, b] = scr.mean(), lift = 255 / Math.max(r, g, b, 1); // (the glow is the picture's hue, at full strength)
        el.style.setProperty('--glow', `rgb(${Math.round(r * lift)} ${Math.round(g * lift)} ${Math.round(b * lift)})`); el.style.setProperty('--glow-a', (power * Math.min(1, 0.3 + ((r + g + b) / 765) * 1.6)).toFixed(3));
      }
      if (crt) crt.render(now % 100, power, 0.96 + Math.sin(now * 60) * 0.015 + (Math.random() < 0.02 ? -0.05 : 0));
      if (channel && onEnd && !ended && sec >= channel.total) { ended = true; onEnd(); }
    },
  };
  return set;
}
