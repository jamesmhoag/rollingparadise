// The TV's pixels: a low-resolution picture in four colours (an index per pixel), the shapes and the 3×5 font it is
// drawn with, and the humanoid figure (eleven joints) the sports are played by. No DOM until toImage(), so the
// pictures can be drawn and checked headless.

// white tint, evergreen, shade evergreen, black: the white and the black stop short of full (docs/SPORTS-TV.md, TV-6)
export const PALETTE = { white: '#d3e2c8', ever: '#4c7a55', shade: '#21402e', black: '#0d1a12' };
export const W = 0, E = 1, S = 2, K = 3; // the colours by index
export const TV_W = 160, TV_H = 120; // the TV's picture, in pixels
const RGB = Object.values(PALETTE).map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));

// 3×5 glyphs: five rows of three bits, each row a digit 0–7
const FONT = {
  A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755',
  N: '65555', O: '25552', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247',
  0: '75557', 1: '26227', 2: '61247', 3: '61216', 4: '55711', 5: '74616', 6: '34652', 7: '71222', 8: '25252', 9: '25316',
  ':': '02020', '#': '57575', '.': '00002', ',': '00024', "'": '22000', '!': '22202', '-': '00700', '+': '02720', '?': '61202', '&': '25253', '/': '11244', ' ': '00000',
};

// a glyph's five rows of three bits (an unknown character draws as ?)
export const glyphOf = (ch) => FONT[String(ch).toUpperCase()] ?? FONT['?'];

export function screen(w, h) {
  const px = new Uint8Array(w * h);
  const set = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < w && y < h) px[y * w + x] = c; };
  const rect = (x, y, rw, rh, c) => { for (let j = Math.max(0, y | 0); j < Math.min(h, (y + rh) | 0); j++) px.fill(c, j * w + Math.max(0, x | 0), j * w + Math.max(0, Math.min(w, (x + rw) | 0))); };
  // a thick line: a square of side th stamped along it
  const line = (x0, y0, x1, y1, c, th = 1) => {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), o = Math.floor((th - 1) / 2);
    for (let i = 0; i <= n; i++) rect(Math.round(x0 + ((x1 - x0) * i) / n) - o, Math.round(y0 + ((y1 - y0) * i) / n) - o, th, th, c);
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
  const mean = () => { const n = [0, 0, 0, 0]; for (let i = 0; i < px.length; i += 7) n[px[i]]++; const tot = n[0] + n[1] + n[2] + n[3];
    return [0, 1, 2].map((ch) => Math.round(RGB.reduce((s, c, i) => s + c[ch] * n[i], 0) / tot)); };
  const toImage = (img) => { const d = img.data; for (let i = 0; i < px.length; i++) { const c = RGB[px[i]]; d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; } return img; };
  return { w, h, px, set, rect, line, disc, ellipse, text, fill, mean, toImage };
}
export const textWidth = (str, sc = 1) => String(str).length * 4 * sc - sc;

// ---------- the figure ----------
// Eleven joints, facing right, feet at y 0: head, neck, hip, then the far arm (elbow, hand), the near arm, the far leg
// (knee, foot) and the near leg. A figure about 21 pixels tall.
export const HEAD = 0, NECK = 1, HIP = 2, EB = 3, HB = 4, EF = 5, HF = 6, KB = 7, FB = 8, KF = 9, FF = 10;
// look: { skin, suit, legs, hair, shoes, sleeve, thigh }: the colours of each part (sleeve: the upper arm, skin if not
// given; thigh: the upper leg, the suit if not given, as shorts); the outline is black. z: how big (1: 21 pixels tall;
// the joints are placed at that size already, z sets how thick the limbs are drawn). head: the figure's own head, as
// pixels [dx, dy, colour] around the head joint (an animal's, see ui/channels); without one, a round human head. The
// head is part of the body: outlined with it (or not: headOutline false, for a head shaded in its own pixels), drawn
// over the far arm and the torso and under the near arm.
// view: how the body is turned. Side on (none): one arm and one leg behind the body, a tone darker. { kind: 'front' }
// or 'back': square to the camera, the chest (or back) its full width, arms and legs from either side of it, both
// sides lit alike, and the head over the arms (nothing covers the face). { kind: 'three', dir }: three-quarters on,
// the far arm stepped out behind the body so both arms show (dir: the way the body faces).
export function figure(scr, j, look, z = 1, head = null, headOutline = true, view = null) {
  const v = view?.kind, wide = v === 'front' || v === 'back', three = v === 'three', d = view?.dir || 1;
  const th = Math.max(2, Math.round(2 * z)), body = Math.round(4 * z) - (z > 1 ? 1 : 0) + (wide ? Math.round(2.5 * z) : three ? Math.round(z) : 0), hr = Math.round(2 * z);
  if (three) { j = j.map((p) => p.slice()); for (const i of [EB, HB]) j[i][0] -= d * Math.round(3.5 * z); }
  // where each limb leaves the body: the middle of it side on; its edge, square on
  const half = Math.floor(body / 2), side = (i, root) => Math.sign(j[i][0] - j[root][0]) || (i === EB || i === KB ? -1 : 1);
  const rootOf = (e, root) => (wide ? [j[root][0] + side(e, root) * (root === NECK ? half : Math.max(1, half - 2)), j[root][1] + (root === NECK ? 1 : 0)]
    : three && root === NECK ? [j[root][0] + (e === EB ? -d : d) * Math.floor(half / 2), j[root][1] + 1] : j[root]);
  const seg = (a, b, c, w) => scr.line(a[0], a[1], b[0], b[1], c, w);
  const limbs = [[EB, HB, NECK], [KB, FB, HIP], [KF, FF, HIP], [EF, HF, NECK]]; // (far first)
  const [hx, hy] = j[HEAD];
  // the outline: everything one pixel fatter all round, in black
  for (const [e, hnd, root] of limbs) { seg(rootOf(e, root), j[e], K, th + 2); seg(j[e], j[hnd], K, th + 2); }
  seg(j[NECK], j[HIP], K, body + 2);
  const ring = () => { for (const [dx, dy, c] of head) if (c !== K) for (const [ox, oy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) scr.set(hx + dx + ox, hy + dy + oy, K); }; // (black details are outline already)
  if (head && headOutline) ring(); else scr.disc(hx, hy, hr + 1, K);
  const limb = ([e, hnd, root], far) => {
    const arm = root === NECK, upper = arm ? look.sleeve ?? look.skin : look.thigh ?? look.suit, lower = arm ? look.skin : look.legs, dim = far && !wide;
    seg(rootOf(e, root), j[e], dim && upper === W ? E : upper, th); seg(j[e], j[hnd], dim && lower === W ? E : lower, th);
    if (!arm && look.shoes != null) scr.rect(j[hnd][0] - 1, j[hnd][1] - 1, th, th, look.shoes);
  };
  const drawHead = () => { if (head) for (const [dx, dy, c] of head) scr.set(hx + dx, hy + dy, c); else scr.disc(hx, hy, hr, look.skin); };
  if (wide) { // (the arms first, then the head over them, outlined again where an arm crossed its outline)
    limb(limbs[1], true); limb(limbs[2], true); seg(j[NECK], j[HIP], look.suit, body); limb(limbs[0], true); limb(limbs[3], true);
    if (head && headOutline) { ring(); drawHead(); }
    drawHead(); return;
  }
  limb(limbs[0], true); limb(limbs[1], true);
  seg(j[NECK], j[HIP], look.suit, body);
  drawHead();
  limb(limbs[2], false); limb(limbs[3], false);
}
// a pose placed: joints scaled by z, moved by (x, y) and turned to face left (dir -1) or right
export const place = (pose, x, y, dir = 1, z = 1) => pose.map(([px, py]) => [x + px * dir * z, y + py * z]);
// two poses mixed (k 0 … 1), joint by joint
export const mix = (a, b, k) => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * k, p[1] + (b[i][1] - p[1]) * k]);
export const snap = (j) => j.map(([x, y]) => [Math.round(x), Math.round(y)]);
