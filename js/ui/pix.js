// The TV's pixels: a low-resolution picture in six tones of one green (an index per pixel), the shapes and the 3×5 font
// it is drawn with, and the humanoid figure (eleven joints) the sports are played by. No DOM until toImage(), so the
// pictures can be drawn and checked headless.

// One hue, six tones, light to dark: white, a hint of green, tint green, mid green, shade green, black; the white and
// the black stop short of full (docs/SPORTS-TV.md, TV-6). The first four keep the indexes they had when there were four
// (W, E, S, K); the hint (H, between white and the tint) and the mid (M, between the tint and the shade) came after.
export const PALETTE = { white: '#d3e2c8', ever: '#4c7a55', shade: '#21402e', black: '#0d1a12', hint: '#96b893', mid: '#365c42' };
export const W = 0, E = 1, S = 2, K = 3, H = 4, M = 5; // the colours by index
export const TONES = 6;
// the tones in order, light to dark, and a step along them: darker(c) (n steps), lighter(c). Lighting is done with
// these: a shadow is a step darker, a pool of light a step lighter.
export const LADDER = [W, H, E, M, S, K];
const RANK = []; LADDER.forEach((c, i) => { RANK[c] = i; });
export const darker = (c, n = 1) => LADDER[Math.max(0, Math.min(TONES - 1, RANK[c] + n))];
export const lighter = (c, n = 1) => darker(c, -n);
// a soft step for shading a form: a tone darker, but never into the black of the outlines; and the sheen on a dark thing
const SHADE1 = []; for (const c of LADDER) SHADE1[c] = c === S || c === K ? c : darker(c);
const LIT1 = []; for (const c of LADDER) LIT1[c] = c === K ? S : c === S ? M : c;
export const shadeOf = (c) => SHADE1[c], sheenOf = (c) => LIT1[c];
export const TV_W = 160, TV_H = 120; // the TV's picture, in pixels
// the broadcast's safe area (docs/SPORTS-TV.md, BC-23): the tube's glass and its curve trim the edges of the picture, so a
// bar's words, tags and numbers keep SAFE_X in from each side and SAFE_Y in from the top and the bottom (a bar's own
// background can run on to the edge)
export const SAFE_X = 4, SAFE_Y = 3;
const RGB = Object.values(PALETTE).map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));

// 3×5 glyphs: five rows of three bits, each row a digit 0–7
const FONT = {
  A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755',
  N: '65555', O: '25552', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247',
  0: '75557', 1: '26227', 2: '61247', 3: '61216', 4: '55711', 5: '74616', 6: '34652', 7: '71222', 8: '25252', 9: '25316',
  ':': '02020', '#': '57575', '.': '00002', ',': '00024', "'": '22000', '!': '22202', '-': '00700', '+': '02720', '?': '61202', '&': '25253', '/': '11244', '%': '51245', '(': '24442', ')': '42224', ' ': '00000',
};

// a glyph's five rows of three bits (an unknown character draws as ?)
export const glyphOf = (ch) => FONT[String(ch).toUpperCase()] ?? FONT['?'];

// A line from (x0, y0) to (x1, y1) is stamped at n + 1 steps; → { n, i0, i1 }: the steps that can touch a w × h picture
// with a stamp th wide (the same steps as all n + 1 would put there), or null if none can. A line reaching toward the
// camera can project thousands of pixels off the picture: stepping all of them cost whole frames.
export function lineSteps(x0, y0, x1, y1, th, w, h) {
  const dx = x1 - x0, dy = y1 - y0, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))), m = th + 1; let t0 = 0, t1 = 1;
  for (const [p, q] of [[-dx, x0 + m], [dx, w - 1 + m - x0], [-dy, y0 + m], [dy, h - 1 + m - y0]]) { if (p === 0) { if (q < 0) return null; continue; } const r = q / p; if (p < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; } }
  return { n, i0: Math.max(0, Math.floor(t0 * n) - 1), i1: Math.min(n, Math.ceil(t1 * n) + 1) };
}
export function screen(w, h) {
  const px = new Uint8Array(w * h);
  const set = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < w && y < h) px[y * w + x] = c; };
  const rect = (x, y, rw, rh, c) => { for (let j = Math.max(0, y | 0); j < Math.min(h, (y + rh) | 0); j++) px.fill(c, j * w + Math.max(0, x | 0), j * w + Math.max(0, Math.min(w, (x + rw) | 0))); };
  // a thick line: a square of side th stamped along it (only where it is on the picture: lineSteps)
  const line = (x0, y0, x1, y1, c, th = 1) => {
    const st = lineSteps(x0, y0, x1, y1, th, w, h); if (!st) return; const { n, i0, i1 } = st, o = Math.floor((th - 1) / 2);
    for (let i = i0; i <= i1; i++) rect(Math.round(x0 + ((x1 - x0) * i) / n) - o, Math.round(y0 + ((y1 - y0) * i) / n) - o, th, th, c);
  };
  const disc = (cx, cy, r, c) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r * 0.8) set(cx + i, cy + j, c); };
  const ellipse = (cx, cy, rx, ry, c) => { for (let j = -ry; j <= ry; j++) { const half = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry))); rect(cx - half, cy + j, half * 2 + 1, 1, c); } };
  // text in the 3×5 font (upper case), at a scale; → its width
  const text = (str, x, y, c, sc = 1) => {
    let cx = x;
    for (const ch of String(str).toUpperCase()) {
      const g = FONT[ch] ?? FONT['?'];
      for (let r = 0; r < 5; r++) for (let b = 0; b < 3; b++) if ((+g[r] >> (2 - b)) & 1) rect(cx + b * sc, y + r * sc, sc, sc, c);
      cx += 4 * sc;
    }
    return cx - x - sc;
  };
  const fill = (c) => px.fill(c);
  // the share of the picture in each colour, and so the mean colour it throws (the glow on the wall)
  const mean = () => { const n = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < px.length; i += 7) n[px[i]]++; const tot = n.reduce((a, b) => a + b, 0);
    return [0, 1, 2].map((ch) => Math.round(RGB.reduce((s, c, i) => s + c[ch] * n[i], 0) / tot)); };
  const toImage = (img) => { const d = img.data; for (let i = 0; i < px.length; i++) { const c = RGB[px[i]]; d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; } return img; };
  // Lighting: what is already drawn, moved along the tones. tone(): a rectangle n steps darker (n < 0: lighter);
  // relight(): the same by a function of the place ((x, y) → steps, 0 to leave it); toneEllipse(): a soft-edged pool of
  // shadow or light (the last ring dithered). pat: (x, y) → whether this pixel takes it (for a dithered edge).
  const relight = (x0, y0, x1, y1, f) => { for (let y = Math.max(0, y0 | 0); y <= Math.min(h - 1, y1 | 0); y++) for (let x = Math.max(0, x0 | 0); x <= Math.min(w - 1, x1 | 0); x++) { const n = f(x, y); if (n) px[y * w + x] = darker(px[y * w + x], n); } };
  const tone = (x, y, rw, rh, n = 1, pat = null) => relight(x, y, x + rw - 1, y + rh - 1, pat ? (i, j) => (pat(i, j) ? n : 0) : () => n);
  const toneEllipse = (cx, cy, rx, ry, n = 1) => relight(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => { const d = ((x - cx) * (x - cx)) / (rx * rx + 0.01) + ((y - cy) * (y - cy)) / (ry * ry + 0.01); return d <= 0.6 ? n : d <= 1 && (x + y) % 2 === 0 ? n : 0; });
  // clean: a picture drawn without its broadcast's interface (its bars, tags, calls: a classic's close-up, HL-14).
  // what a picture shows, for the highlights' framing (docs/HIGHLIGHTS.md, HL-12): a channel notes where it drew the ball
  // and each player ({ kind: 'ball' | 'actor', x, y (screen), side, id, gk }) while a probe is listening (notes: an array)
  const out = { w, h, px, set, rect, line, disc, ellipse, text, fill, mean, toImage, relight, tone, toneEllipse, clean: false, notes: null, noteN: 0, hide: -1, note(kind, x, y, o) { const k = out.noteN++; if (out.notes) out.notes.push({ kind, x, y, k, ...o }); return out.hide === k || (out.hide instanceof Set && out.hide.has(k)); } }; // (hide: the k-th thing noted (or a Set of them) is left out of the picture, for the camera check, tools/cams.mjs: note() says so and the channel skips drawing it)
  return out;
}
export const textWidth = (str, sc = 1) => String(str).length * 4 * sc - sc;

// ---------- the figure ----------
// Eleven joints, facing right, feet at y 0: head, neck, hip, then the far arm (elbow, hand), the near arm, the far leg
// (knee, foot) and the near leg. A figure about 21 pixels tall.
export const HEAD = 0, NECK = 1, HIP = 2, EB = 3, HB = 4, EF = 5, HF = 6, KB = 7, FB = 8, KF = 9, FF = 10;
// look: { skin, suit, legs, hair, shoes, sleeve, thigh, bare }: the colours of each part (sleeve: the upper arm, skin if
// not given; thigh: the upper leg, the suit if not given, as shorts; bare: a singlet, the shoulders and the top of the
// chest skin, a strap over them); the outline is black. z: how big (1: 21 pixels tall;
// the joints are placed at that size already, z sets how thick the limbs are drawn). head: the figure's own head, as
// pixels [dx, dy, colour] around the head joint (an animal's, see ui/channels); without one, a round human head. The
// head is part of the body: outlined with it (or not: headOutline false, for a head shaded in its own pixels), drawn
// over the far arm and the torso and under the near arm.
// view: how the body is turned. Side on (none): one arm and one leg behind the body, a tone darker. { kind: 'front' }
// or 'back': square to the camera, the chest (or back) its full width, arms and legs from either side of it, both
// sides lit alike, and the head over the arms (nothing covers the face). { kind: 'three', dir }: three-quarters on,
// the far arm stepped out behind the body so both arms show (dir: the way the body faces). { kind: 'three', dir, open:
// true }: three-quarters on and turned to the camera (the chest and tie toward it): the near arm hangs from the outer
// shoulder, the far arm from the inner one, behind the body, and the joints are placed as given.
// paint: (layer) → paints a pattern over the suit (a kit's stripes), before the figure is lit.
//
// Form and light (a figure big enough to carry it, limbs three pixels thick and up): every part is fullest at its
// belly (the upper arm, the forearm, the thigh, the calf: the muscle); the light comes from above and the left, so the
// under and right-hand edge of every part is a tone darker and a black part has a sheen along its top; the arm and leg
// behind the body are one tone darker all over, flat; and the near arm and leg throw a line of shadow on the body
// behind them. A figure is drawn on a layer of its own, lit there, then put on the picture.
const EMPTY = 255, OUT = 8, FLAT = 16, HEADF = 32, CAST = 64;
const LAYERS = new Map();
function layersFor(scr) { const k = `${scr.w}x${scr.h}`; if (!LAYERS.has(k)) LAYERS.set(k, [screen(scr.w, scr.h), screen(scr.w, scr.h)]); return LAYERS.get(k); }
export function figure(scr, j, look, z = 1, head = null, headOutline = true, view = null, paint = null) {
  const v = view?.kind, wide = v === 'front' || v === 'back', three = v === 'three', d = view?.dir || 1;
  const th = Math.max(2, Math.round(2 * z)), body = Math.round(4 * z) - (z > 1 ? 1 : 0) + (wide ? Math.round(2.5 * z) : three ? Math.round(z) : 0), hr = Math.round(2 * z);
  const open = three && view.open; // (open: turned to the camera, the near arm at the outer shoulder and the far one at the inner, the chest between them)
  if (three && !open) { j = j.map((p) => p.slice()); for (const i of [EB, HB]) j[i][0] -= d * Math.round(3.5 * z); }
  const form = th >= 3, bel = form ? Math.max(1, Math.round(th / 4)) : 0, W_ = scr.w, H_ = scr.h;
  const [A, B] = layersFor(scr), [hx, hy] = j[HEAD];
  // the part of the picture the figure can reach, and both layers cleared there
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const reach = (x, y, pad) => { x0 = Math.min(x0, x - pad); y0 = Math.min(y0, y - pad); x1 = Math.max(x1, x + pad); y1 = Math.max(y1, y + pad); };
  for (const p of j) reach(p[0], p[1], body + th + 4); if (head) for (const p of head) reach(hx + p[0], hy + p[1], 2);
  x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(W_ - 1, Math.ceil(x1)); y1 = Math.min(H_ - 1, Math.ceil(y1));
  if (x0 > x1 || y0 > y1) return;
  for (let y = y0; y <= y1; y++) { A.px.fill(EMPTY, y * W_ + x0, y * W_ + x1 + 1); B.px.fill(EMPTY, y * W_ + x0, y * W_ + x1 + 1); }
  // where each limb leaves the body: the middle of it side on; its edge, square on
  const half = Math.floor(body / 2), side = (i, root) => Math.sign(j[i][0] - j[root][0]) || (i === EB || i === KB ? -1 : 1);
  const rootOf = (e, root) => (wide ? [j[root][0] + side(e, root) * (root === NECK ? half : Math.max(1, half - 2)), j[root][1] + (root === NECK ? 1 : 0)]
    : three && root === NECK ? [j[root][0] + (e === EB ? -d : d) * (open ? -1 : 1) * (open ? half - 1 : Math.floor(half / 2)), j[root][1] + 1] : j[root]);
  const seg = (L, a, b, c, w) => L.line(a[0], a[1], b[0], b[1], c, w);
  // one part of a limb, a to b, w thick, fullest at its belly (f: how far along; sgn: 1 on the lit side, −1 under)
  const part = (L, a, b, c, w, f, sgn) => {
    seg(L, a, b, c, w); if (!bel) return;
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < th + 1) return;
    let nx = -dy / l, ny = dx / l; if (ny > 0 || (ny === 0 && nx > 0)) { nx = -nx; ny = -ny; } // (up, or to the left)
    const o = Math.floor((w - 1) / 2); L.rect(Math.round(a[0] + dx * f + nx * bel * sgn) - o, Math.round(a[1] + dy * f + ny * bel * sgn) - o, w, w, c);
  };
  const limbs = [[EB, HB, NECK], [KB, FB, HIP], [KF, FF, HIP], [EF, HF, NECK]]; // (far first)
  const bellies = (root) => (root === NECK ? [0.45, 1, 0.3, 1] : [0.4, 1, 0.35, -1]); // (the bicep and the forearm; the thigh in front, the calf behind)
  // the outline: everything one pixel fatter all round, in black
  for (const [e, hnd, root] of limbs) { const [f0, s0, f1, s1] = bellies(root); part(A, rootOf(e, root), j[e], K | OUT, th + 2, f0, s0); part(A, j[e], j[hnd], K | OUT, th + 2, f1, s1); }
  seg(A, j[NECK], j[HIP], K | OUT, body + 2);
  const ring = () => { for (const [dx, dy, c] of head) if (c !== K) for (const [ox, oy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) A.set(hx + dx + ox, hy + dy + oy, K | OUT); }; // (black details are outline already)
  if (head && headOutline) ring(); else A.disc(hx, hy, hr + 1, K | OUT);
  const limb = (L, [e, hnd, root], far) => {
    const arm = root === NECK, upper = arm ? look.sleeve ?? look.skin : look.thigh ?? look.suit, lower = arm ? look.skin : look.legs, dim = far && !wide, [f0, s0, f1, s1] = bellies(root);
    const col = (c) => (dim ? SHADE1[c] | FLAT : c);
    part(L, rootOf(e, root), j[e], col(upper), th, f0, s0); part(L, j[e], j[hnd], col(lower), th, f1, s1);
    if (!arm && look.shoes != null) L.rect(j[hnd][0] - 1, j[hnd][1] - 1, th, th, look.shoes | (dim ? FLAT : 0));
  };
  const torso = () => {
    seg(A, j[NECK], j[HIP], look.suit, body);
    if (look.bare) { // (a singlet: the shoulders and the top of the chest bare, a strap over them)
      const m = [j[NECK][0] + (j[HIP][0] - j[NECK][0]) * 0.3, j[NECK][1] + (j[HIP][1] - j[NECK][1]) * 0.3];
      seg(A, j[NECK], m, look.skin, body);
      if (wide) for (const s of [-1, 1]) { const o = s * Math.max(1, half - 2); A.line(j[NECK][0] + o, j[NECK][1], m[0] + o, m[1], look.suit, 1); } else seg(A, j[NECK], m, look.suit, Math.max(1, Math.round(body / 4)));
    }
    if (paint) paint(A);
  };
  const drawHead = () => { if (head) for (const [dx, dy, c] of head) A.set(hx + dx, hy + dy, c === K ? K | OUT : c | HEADF); else A.disc(hx, hy, hr, look.skin | HEADF); };
  if (wide) { // (the arms first, then the head over them, outlined again where an arm crossed its outline)
    limb(A, limbs[1], true); limb(A, limbs[2], true); torso(); limb(A, limbs[0], true); limb(A, limbs[3], true);
    if (head && headOutline) ring();
    drawHead();
  } else {
    limb(A, limbs[0], true); limb(A, limbs[1], true);
    torso(); drawHead();
    limb(B, limbs[2], false); limb(B, limbs[3], false); if (paint) paint(B);
  }
  // the light: the near limbs' shadow on the body, then each layer's own edges
  const a = A.px, b = B.px, edge = (L, i) => L[i] === EMPTY || (L[i] & OUT) !== 0;
  if (form) {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * W_ + x, t = i + W_ + 1; if (b[i] !== EMPTY && b[t] === EMPTY && a[t] !== EMPTY && !(a[t] & (OUT | FLAT))) a[t] = SHADE1[a[t] & 7] | (a[t] & HEADF) | CAST; }
    for (const L of [a, b]) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * W_ + x, c = L[i]; if (c === EMPTY || c & (OUT | FLAT | CAST)) continue;
      const below = y === y1 || edge(L, i + W_), right = x === x1 || edge(L, i + 1), above = y === y0 || edge(L, i - W_), left = x === x0 || edge(L, i - 1), headPx = (c & HEADF) !== 0, soft = wide || headPx;
      if (below || (right && !soft)) L[i] = (SHADE1[c & 7]) | 128; // (128: lit already, so the next pixel reads it as body)
      else if ((above || (left && !soft)) && !headPx) L[i] = LIT1[c & 7] | 128;
    }
  }
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * W_ + x, c = b[i] !== EMPTY ? b[i] : a[i]; if (c !== EMPTY) scr.px[i] = c & 7; }
}
// a pose placed: joints scaled by z, moved by (x, y) and turned to face left (dir -1) or right
export const place = (pose, x, y, dir = 1, z = 1) => pose.map(([px, py]) => [x + px * dir * z, y + py * z]);
// two poses mixed (k 0 … 1), joint by joint
// (two poses that each put themselves on the ground, pose.free (ui/runcycle.js), make one that does; the feet's pitch is
// the nearer one's. Mixed with any other pose the mix is stood on the ground as poses are)
// (and where either is the sport rig's own pose (pose.rig, or a mix that holds one: pose.pair), the mix keeps the two and
// its share, so the rig mixes the bodies themselves rather than these points: sportbody.js drawSport)
export const mix = (a, b, k) => { const o = a.map((p, i) => [p[0] + (b[i][0] - p[0]) * k, p[1] + (b[i][1] - p[1]) * k]); if (a.free && b.free) { o.free = true; o.pitch = (k < 0.5 ? a : b).pitch; } if (a.rig || b.rig || a.pair || b.pair) o.pair = [a, b, k]; return o; };
export const snap = (j) => j.map(([x, y]) => [Math.round(x), Math.round(y)]);
