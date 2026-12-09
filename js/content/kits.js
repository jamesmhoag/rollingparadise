// GT-4d the clubs' kits as Build mode has them (Build → Kit maker): { KEY: { shirt, pattern, scale, width, print } },
// only what has been changed; every league's club keeps its built-in kit until then. A club's kit is read through
// here each time (clubnames.js), so a change shows on the next game on any TV.
//   shirt     'light' | 'dark' (the TV's two: the light side's shirt near white, the dark side's near black)
//   pattern   one of KIT_PATTERNS, in the side's accent tone; scale (0.5 … 2: how big its repeat), width (0.3 … 1.6:
//             how broad its bands against the gaps)
//   print     where the name and the number go, how big, in what, and the club's mark (PRINT_DEFAULTS)
export const KITS = {};
export const KIT_PATTERNS = ['plain', 'stripes', 'pinstripes', 'hoops', 'halves', 'sash', 'chevron', 'yoke', 'panels', 'band'];
// the print, by default as Grid Iron's shirts have it (GT-4c): heights and sizes in the trunk's length, from the collar
//   name       what goes across the back: 'kin' (his kind's three letters), 'nick' (the club's name), 'none'
//   nameAt, nameSize, nameArc   how far down the back, how tall, and how much it arches (+ up in the middle, − down)
//   back       'num' | 'none'; backAt, backSize
//   front      the number on the front: 'chest' (in the middle), 'left', 'right' (his), 'none'; frontAt, frontSize
//   mark       the club's mark on the front: 'left', 'right', 'centre', 'none'; markAt, markSize
//   face       'club' (the club's own display face, as its mark has it), 'tv' (the TV's own 3 × 5 letters), or any
//              of the display faces by name (logofonts.js)
//   outline    a line round the number and the name, in the side's accent (true | false)
export const PRINT_DEFAULTS = { name: 'kin', nameAt: 0.13, nameSize: 0.18, nameArc: 0, back: 'num', backAt: 0.5, backSize: 0.36, front: 'chest', frontAt: 0.38, frontSize: 0.28, mark: 'left', markAt: 0.7, markSize: 0.16, face: 'club', outline: false };
// a club's kit now: its own as built, with whatever Build mode has changed laid over it
export function kitNow(key, base = {}) {
  const k = KITS[key] || {};
  return { shirt: k.shirt || base.shirt || 'light', pattern: k.pattern || base.pattern || 'plain', scale: k.scale ?? base.scale ?? 1, width: k.width ?? base.width ?? 1, print: { ...PRINT_DEFAULTS, ...(base.print || {}), ...(k.print || {}) } };
}
