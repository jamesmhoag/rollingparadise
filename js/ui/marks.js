// A team's mark on the TV's picture (GT-6, KC-1): the mark's vector art drawn at the picture's own size (gridlogos.js
// logoMask), each part in the TV's greens by how light its colour is. Grid Iron's and Kickball's teams.
import { W, E, H, M } from './pix.js';
import { logoMask, logoSpec, lightOf, partColour } from '../content/gridlogos.js';

// a mark's part in the TV's greens, by how light its colour is
export const toneOfPart = (team, g) => { const l = lightOf(partColour(logoSpec(team), g)); return l > 0.78 ? W : l > 0.55 ? H : l > 0.35 ? E : M; };
// at half size (six pixels square, the mascot bare: no badge), for a score bar
export function drawLogoSmall(scr, team, x, y) { const m = logoMask(logoSpec(team), 6, { bare: true }); for (let v = 0; v < 6; v++) for (let u = 0; u < 6; u++) { const g = m[v * 6 + u]; if (g) scr.rect(x + u, y + v - 1, 1, 1, toneOfPart(team, g)); } }
// on the picture at (x, y), px a pixel's size (eleven pixels a side at 1)
export function drawLogo(scr, team, x, y, px = 1) { const n = 11 * px, m = logoMask(logoSpec(team), n); for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) { const g = m[v * n + u]; if (g) scr.set(x + u, y + v, toneOfPart(team, g)); } } // (drawn at its size: the picture's pixels, not the mark's)
