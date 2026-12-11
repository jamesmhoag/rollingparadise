// The making of a sport's skills (MX-2): each skill's four (pow, agi, spd, tec) from the body and the trade (make),
// worked up by how much the player's position trains it (0.45 untrained … 1), and the player's own spread in each.
export const frac = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const r2 = (x) => Math.round(x * 100) / 100;
export const cl = (x) => Math.max(0.02, Math.min(0.99, x));
export function skillsBy(names, MAKE, TRAIN, g, p, salt = 0) {
  const o = {};
  names.forEach((sk, j) => { const f = MAKE[sk](p), tr = 0.45 + 0.55 * TRAIN[sk][g]; o[sk] = {}; ['pow', 'agi', 'spd', 'tec'].forEach((m, n) => { o[sk][m] = r2(cl(f[m] * tr + (frac(salt * 13 + j * 7 + n * 3 + 1) - 0.5) * 0.16)); }); });
  return o;
}
