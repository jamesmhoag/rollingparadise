// The House's brands: every shop on the floor, the hotel and its casino, each with a logo of its own. One spec draws
// it everywhere: the neon sign over its room on the floor and atop its panel (ui/brand.js, brandSign), and the
// end card and corner bug of its commercial on the Sports Book TVs (ui/brand.js, brandPixels, at the TV's low
// resolution and six tones). Change a brand here and both change.
//
//   room      the floor's room it signs (null: a brand with no room, seen only on TV)
//   ad        its commercial on the TV (the ad's index: text tv.ad.<n>.*), or its commercials (a list)
//   tube      [tube, glow] colours of its lead word and its emblem; tube2 the second word's; tube3 the small line's
//   w, h      the logo's box, in the units everything below is placed in
//   emblem    { d: SVG path in a 40×40 box (stroked, as a neon tube), x, y, s: its size in the box }
//   words     each { part: a, b or c (text brand.<id>.<part>), font (a face in content/assets.js FONTS), size, x, y
//             (the baseline), anchor (start, middle, end), track (letter spacing, in units), lit: true for a filled,
//             lit face (scripts), false for a tube outlined round each letter (capitals), skew (degrees, a lean) }
//   flicker   the part that flickers now and then, like a tube on its way out ('a', 'b', 'c', 'emblem' or none)

// ---------- the emblems, each drawn as neon tubes in a 40×40 box ----------
const pip = (x, y, r = 1.1) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const EMBLEMS = {
  martini: 'M5 7H35L20 23Z M20 23V35 M12 36H28 M27 2L22 15 ' + pip(16.5, 12.5, 2.4) + ' M9 9.5H31',
  anvil: 'M3 18H29Q35 18 38 13Q37 23 28 23L25.5 27H29V32H10V27H14L12 23Q5 23 3 18Z M13 3H24V14H13Z ' + pip(16, 6.5) + pip(20.5, 10.5) + ' M6 38Q8 34 11 37Q13 33 16 37',
  stack: 'M6 31a14 4.5 0 1 0 28 0a14 4.5 0 1 0 -28 0 M6 31V25 M34 31V25 M6 25a14 4.5 0 1 0 28 0 M6 25V19 M34 25V19 M6 19a14 4.5 0 1 0 28 0a14 4.5 0 1 0 -28 0 M13 31.5V35 M27 31.5V35 M20 32V36 M12 13a8 3 0 1 0 16 0a8 3 0 1 0 -16 0 M20 3V8 M15 5L17 8 M25 5L23 8',
  cards: 'M9 10L19 7L24 30L14 33Z M17 8L27 6L29 29L19 30 M24 6.5L34 8L30 31 ' + 'M21 14L22.2 17.3L25.6 17.5L22.9 19.6L23.8 23L21 21L18.2 23L19.1 19.6L16.4 17.5L19.8 17.3Z',
  dice: 'M4 14L18 10L22 24L8 28Z M20 6L33 2L37 15L24 19 ' + pip(11.5, 17) + pip(13, 22.5) + pip(10, 22) + pip(14.5, 16.8) + pip(28.5, 6) + pip(30.5, 13.5) + pip(29.5, 9.8),
  trophy: 'M11 5H29V14Q29 24 20 25Q11 24 11 14Z M11 8H5Q4 16 12 17 M29 8H35Q36 16 28 17 M20 25V31 M13 31H27V36H13Z M20 9L21.2 12.6L24.8 12.7L22 15L23 18.6L20 16.5L17 18.6L18 15L15.2 12.7L18.8 12.6Z',
  hanger: 'M20 9a4 4 0 1 1 4 4Q20 14 20 18L3 30H37L20 18 M26 22H37V34H26Z M29 26H34 M29 30H32',
  gift: 'M6 17H34V36H6Z M4 12H36V17H4Z M20 12V36 M20 12Q10 2 8 8Q9 13 20 12 M20 12Q30 2 32 8Q31 13 20 12',
  glass: 'M15 15m-11 0a11 11 0 1 0 22 0a11 11 0 1 0 -22 0 M23 23L36 36 M9 13Q11 8 16 7',
  crown: 'M5 27L3 9L13 18L20 5L27 18L37 9L35 27Z M5 32H35 ' + pip(20, 21, 2) + pip(11, 23, 1.3) + pip(29, 23, 1.3) + pip(3, 7, 1.4) + pip(20, 3, 1.4) + pip(37, 7, 1.4),
  key: 'M6 20a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M10.5 20a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0 M24 20H38 M34 20V26 M30 20V25 M8 6H11 M20 3L21 6 M30 4L28 7',
  palm: 'M17 38Q21 26 19 13 M19 13Q12 5 3 8Q11 7 16 13 M19 13Q15 3 22 1Q20 7 21 12 M19 13Q28 4 37 9Q28 8 22 14 M19 13Q30 12 34 22Q27 15 21 15 M19 13Q8 13 5 22Q11 15 17 15 M26 34h8v-8h-8Z ' + pip(30, 30),
};
// (the small line under a logo, and a second word set to end at the right, leaning)
const small = (x, y, track, size) => ({ part: 'c', font: 'display', size, x, y, track, lit: true });
const tail = (font, size, x, y, skew) => ({ part: 'b', font, size, x, y, anchor: 'end', lit: true, skew });
export const BRANDS = {
  smith: { room: 'smith', ad: 1, tube: ['#ffb066', '#ff5a1a'], tube2: ['#ffe08a', '#ff9a2e'], tube3: ['#ff9f5a', '#ff5a1a'], w: 232, h: 64, flicker: 'emblem',
    emblem: { d: EMBLEMS.anvil, x: 2, y: 6, s: 50 },
    words: [{ part: 'a', font: 'engraved', size: 26, x: 58, y: 34, track: 2.2, lit: false }, tail('script', 26, 226, 52, -4), small(60, 60, 3.4, 7.5)] },
  dice: { room: 'dice', ad: 4, tube: ['#7dffb5', '#16c27a'], tube2: ['#fff36e', '#ffa13d'], tube3: ['#9fffd5', '#16c27a'], w: 216, h: 64, flicker: 'b',
    emblem: { d: EMBLEMS.dice, x: 2, y: 8, s: 48 },
    words: [{ part: 'a', font: 'inline', size: 34, x: 56, y: 40, track: 1.5, lit: true }, tail('script', 30, 210, 46, -6), small(58, 60, 3.4, 7.5)] },
  trader: { room: 'trader', ad: 3, tube: ['#c9a6ff', '#7a4dff'], tube2: ['#ff8ee6', '#ff2fa8'], tube3: ['#c9a6ff', '#7a4dff'], w: 232, h: 66, flicker: 'a',
    emblem: { d: EMBLEMS.cards, x: 0, y: 8, s: 50 },
    words: [{ part: 'a', font: 'script', size: 30, x: 56, y: 28, lit: true, skew: -6 }, { part: 'b', font: 'lines', size: 27, x: 228, y: 52, anchor: 'end', track: 0.5, lit: false }, small(58, 63, 3.2, 7.5)] },
  exchange: { room: 'exchange', ad: 2, tube: ['#ffe08a', '#ff9a2e'], tube2: ['#7df3ff', '#2fb8ff'], tube3: ['#ffe08a', '#ff9a2e'], w: 226, h: 66, flicker: 'b',
    emblem: { d: EMBLEMS.stack, x: 0, y: 6, s: 52 },
    words: [{ part: 'a', font: 'marquee', size: 33, x: 58, y: 34, track: 3, lit: true }, tail('script', 27, 222, 54, -6), small(60, 63, 3.2, 7.5)] },
  lounge: { room: 'lounge', ad: 0, tube: ['#ff8ee6', '#ff2fa8'], tube2: ['#7df3ff', '#2fb8ff'], tube3: ['#ffd1f4', '#ff2fa8'], w: 210, h: 66, flicker: 'a',
    emblem: { d: EMBLEMS.martini, x: 2, y: 6, s: 52 },
    words: [{ part: 'a', font: 'script', size: 22, x: 60, y: 22, lit: true, skew: -6 }, { part: 'b', font: 'cocktail', size: 38, x: 64, y: 52, lit: true }, small(66, 64, 3.4, 7.5)] },
  book: { room: 'book', ad: 10, tube: ['#8fd8ff', '#2f7dff'], tube2: ['#fff36e', '#ffa13d'], tube3: ['#8fd8ff', '#2f7dff'], w: 226, h: 64, flicker: 'b',
    emblem: { d: EMBLEMS.trophy, x: 0, y: 6, s: 50 },
    words: [{ part: 'a', font: 'varsity', size: 30, x: 56, y: 34, track: 1.6, lit: false }, tail('script', 30, 222, 52, -6), small(58, 62, 3.4, 7.5)] },
  kit: { room: 'kit', ad: 5, tube: ['#d6f7ff', '#6ef0ff'], tube2: ['#ffb8ec', '#ff6edc'], tube3: ['#d6f7ff', '#6ef0ff'], w: 210, h: 64, flicker: 'emblem',
    emblem: { d: EMBLEMS.hanger, x: 0, y: 6, s: 50 },
    words: [{ part: 'a', font: 'deco', size: 32, x: 56, y: 32, track: 3, lit: false }, tail('script', 28, 204, 50, -6), small(58, 62, 3.4, 7.5)] },
  search: { room: 'search', ad: 7, tube: ['#e2ff7a', '#7ecf1a'], tube2: ['#ffa36e', '#ff4d2a'], tube3: ['#e2ff7a', '#7ecf1a'], w: 206, h: 64, flicker: 'a',
    emblem: { d: EMBLEMS.glass, x: 0, y: 6, s: 48 },
    words: [{ part: 'a', font: 'club', size: 34, x: 54, y: 34, lit: true }, { part: 'b', font: 'board', size: 26, x: 202, y: 52, anchor: 'end', track: 2.4, lit: true }, small(56, 62, 3, 7.5)] },
  gift: { room: 'exit', ad: [6, 12], tube: ['#ffb8d0', '#ff4d8a'], tube2: ['#ffe08a', '#ff9a2e'], tube3: ['#ffd1e2', '#ff4d8a'], w: 200, h: 64, flicker: 'b',
    emblem: { d: EMBLEMS.gift, x: 0, y: 6, s: 48 },
    words: [{ part: 'a', font: 'hand', size: 42, x: 52, y: 40, lit: true }, { part: 'b', font: 'display', size: 15, x: 196, y: 48, anchor: 'end', track: 6, lit: false }, small(54, 62, 3, 7.5)] },
  hotel: { room: null, ad: 8, tube: ['#ffe08a', '#ff9a2e'], tube2: ['#ff8ee6', '#ff2fa8'], tube3: ['#7df3ff', '#2fb8ff'], w: 230, h: 66, flicker: 'none',
    emblem: { d: EMBLEMS.crown, x: 0, y: 6, s: 50 },
    words: [{ part: 'a', font: 'engraved', size: 24, x: 58, y: 26, track: 5, lit: false }, tail('script', 34, 226, 52, -6), small(60, 64, 3.4, 7)] },
  penthouse: { room: null, ad: 9, tube: ['#f5e6b8', '#d9b45a'], tube2: ['#c9a6ff', '#7a4dff'], tube3: ['#f5e6b8', '#d9b45a'], w: 236, h: 64, flicker: 'none',
    emblem: { d: EMBLEMS.key, x: 0, y: 8, s: 48 },
    words: [{ part: 'a', font: 'deco', size: 26, x: 54, y: 30, track: 3.6, lit: false }, { part: 'b', font: 'formal', size: 32, x: 232, y: 54, anchor: 'end', lit: true }, small(56, 62, 3.4, 7)] },
  casino: { room: null, ad: 11, tube: ['#7df3ff', '#2fb8ff'], tube2: ['#ff8ee6', '#ff2fa8'], tube3: ['#ffe08a', '#ff9a2e'], w: 236, h: 66, flicker: 'none',
    emblem: { d: EMBLEMS.palm, x: 0, y: 4, s: 54 },
    words: [{ part: 'a', font: 'lines', size: 30, x: 58, y: 30, track: 0.5, lit: false }, tail('script', 32, 232, 54, -4), small(60, 64, 3.4, 7)] },
};
export const BRAND_IDS = Object.keys(BRANDS);
// the brand whose commercial is ad n, and the brand that signs a room on the floor
export const brandOfAd = (n) => BRAND_IDS.find((id) => [].concat(BRANDS[id].ad).includes(n)) || 'casino';
export const brandOfRoom = (room) => BRAND_IDS.find((id) => BRANDS[id].room === room) || null;
