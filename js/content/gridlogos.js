// GT-6 the teams' marks: each team's logo is the first letter of its city, big and plain, with its mascot worked into it
// (the bear's ears on it, the elk's antlers, the crocodile's teeth under it, the elephant's trunk off it, the camel's two
// humps over it …). Eleven pixels square: 1 the letter, 2 the mascot's part of it. Painted round the home stadium's wall
// and shown with the team on the broadcast's cards.
import { glyphOf } from '../ui/pix.js';

const MOTIF = {
  bear: [[1, 0], [2, 0], [1, 1], [8, 0], [9, 0], [9, 1]],
  elk: [[0, 0], [1, 1], [2, 0], [1, 2], [10, 0], [9, 1], [8, 0], [9, 2]],
  wolf: [[1, 0], [1, 1], [2, 1], [9, 0], [9, 1], [8, 1]],
  crocodile: [[0, 10], [2, 10], [4, 10], [6, 10], [8, 10], [10, 10], [1, 9], [3, 9], [5, 9], [7, 9], [9, 9]],
  vulture: [[0, 3], [0, 4], [1, 4], [1, 5], [10, 3], [10, 4], [9, 4], [9, 5], [9, 0], [10, 1]],
  elephant: [[9, 3], [9, 4], [9, 5], [9, 6], [9, 7], [10, 8], [10, 9], [9, 10]],
  scorpion: [[8, 10], [9, 9], [10, 8], [10, 7], [10, 6], [10, 5], [9, 4], [8, 4], [8, 5]],
  heron: [[8, 2], [9, 2], [10, 2], [0, 0], [1, 0], [0, 1]],
  hippo: [[2, 0], [8, 0], [0, 10], [1, 10], [9, 10], [10, 10]],
  otter: [[0, 6], [0, 7], [0, 8], [1, 9], [2, 10], [3, 10]],
  raven: [[9, 3], [10, 3], [10, 4], [0, 5], [0, 6], [0, 7], [1, 7]],
  camel: [[2, 1], [3, 0], [4, 1], [6, 1], [7, 0], [8, 1]],
};
const CACHE = new Map();
// → 11 rows of 11: 0 nothing, 1 the letter, 2 the mascot's part
export function logoOf(team) {
  const key = `${team.name}:${team.mascot}`; if (CACHE.has(key)) return CACHE.get(key);
  const g = Array.from({ length: 11 }, () => Array(11).fill(0)), ch = team.name[0].toUpperCase(), rows = glyphOf(ch);
  for (let v = 0; v < 5; v++) for (let u = 0; u < 3; u++) if ((+rows[v] >> (2 - u)) & 1) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) g[1 + v * 2 + dy - (v === 4 && dy === 1 ? 1 : 0)][2 + u * 2 + dx] = 1;
  for (const [x, y] of MOTIF[team.mascot] || []) g[y][x] = g[y][x] || 2;
  CACHE.set(key, g); return g;
}
// is (u, v) of the logo lit, u and v from 0 to 11 across and down: 0, 1 or 2
export const logoAt = (team, u, v) => (u < 0 || v < 0 || u >= 11 || v >= 11 ? 0 : logoOf(team)[Math.floor(v)][Math.floor(u)]);
