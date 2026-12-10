// TV-23 SportNet's type: a 5 × 7 face with lower case and descenders (5 × 9 in all), drawn on the finer picture SportNet's
// pages ask for (tv.js res 2: 320 × 240). The broadcasts keep their 3 × 5 capitals (pix.js); the network's pages are
// read, line after line, so their words are a size finer and in mixed case, still pixels in the six greens, the tube's
// curve, scanlines and bloom over them. Each glyph is nine rows of five bits, a row a base-32 digit (trailing blank
// rows left off). Made with the font's ASCII drawing (docs/SPORTNET.md); an unknown character draws as ?.
const DIGITS = '0123456789abcdefghijklmnopqrstuv';
const GLYPHS = {
  "A": "ehhvhhh", "B": "uhhuhhu", "C": "ehggghe", "D": "sihhhis", "E": "vgguggv", "F": "vgguggg", "G": "ehgnhhf", "H": "hhhvhhh",
  "I": "e44444e", "J": "72222ic", "K": "hikokih", "L": "ggggggv", "M": "hrllhhh", "N": "hhpljhh", "O": "ehhhhhe", "P": "uhhuggg",
  "Q": "ehhhlid", "R": "uhhukih", "S": "fgge11u", "T": "v444444", "U": "hhhhhhe", "V": "hhhhha4", "W": "hhhllla", "X": "hha4ahh",
  "Y": "hha4444", "Z": "v1248gv", "a": "00e1fhf", "b": "gguhhhu", "c": "00eggge", "d": "11fhhhf", "e": "00ehvge", "f": "688s888",
  "g": "00fhhhf1e", "h": "gguhhhh", "i": "40c444e", "j": "2062222ic", "k": "ggikoki", "l": "c44444e", "m": "00qllll", "n": "00uhhhh",
  "o": "00ehhhe", "p": "00uhhhugg", "q": "00fhhhf11", "r": "00mpggg", "s": "00fge1u", "t": "88s8896", "u": "00hhhjd", "v": "00hhha4",
  "w": "00hhlla", "x": "00ha4ah", "y": "00hhhhf1e", "z": "00v248v", "0": "ehjlphe", "1": "4c4444e", "2": "eh1248v", "3": "u11e11u",
  "4": "26aiv22", "5": "vgu11he", "6": "68guhhe", "7": "v124888", "8": "ehhehhe", "9": "ehhf12c", " ": "", ".": "00000cc",
  ",": "00000cc48", ":": "0cc0cc", ";": "0cc0cc48", "!": "4444404", "?": "eh12404", "'": "448", "\"": "aaa", "-": "000e",
  "+": "044v44", "=": "00v0v", "/": "11248gg", "\\": "gg84211", "(": "2488842", ")": "8422248", "[": "e88888e", "]": "e22222e",
  "%": "op248j3", "#": "aavavaa", "&": "cik8lid", "*": "0level", "_": "0000000v", "<": "248g842", ">": "8421248", "@": "ehnlnge",
  "$": "4fke5u4", "|": "4444444", "^": "4ah", "~": "008l2", "`": "84", "{": "688g886", "}": "c22122c", "◀": "26eue62",
  "▶": "8cefec8", "▲": "04ev", "▼": "0ve4", "•": "00eee", "·": "000cc", "–": "000v", "—": "000v", "★": "44veah",
  "½": "gikbi4f", "é": "24ehvge",
};
const ROWS = new Map(Object.entries(GLYPHS).map(([ch, code]) => [ch, Array.from({ length: 9 }, (_, i) => DIGITS.indexOf(code[i] ?? '0'))]));
export const CW = 6, LH = 10; // a character's advance and a line's height, at size 1
// a glyph's rows (five bits each, the left-most pixel the high bit)
export const rowsOf = (ch) => ROWS.get(ch) ?? ROWS.get(ch.normalize('NFD')[0]) ?? ROWS.get('?');
// how wide a line is (sc: its size; bold: a pixel wider a character)
export const netWidth = (str, sc = 1, bold = false) => { const n = [...String(str)].length; return n ? n * (CW + (bold ? 1 : 0)) * sc - sc : 0; };
// a line of text at (x, y): the top of its capitals; sc its size; bold drawn twice a pixel apart. → its width
export function netText(scr, str, x, y, c, sc = 1, bold = false) {
  let cx = x | 0; const adv = (CW + (bold ? 1 : 0)) * sc;
  for (const ch of String(str)) {
    if (cx > scr.w) break;
    if (ch !== ' ' && cx + adv > 0) { const R = rowsOf(ch); for (let r = 0; r < 9; r++) { const b = R[r]; if (!b) continue; for (let k = 0; k < 5; k++) if ((b >> (4 - k)) & 1) { scr.rect(cx + k * sc, y + r * sc, sc * (bold ? 2 : 1), sc, c); } } }
    cx += adv;
  }
  return cx - x - sc;
}
// a string cut to fit n characters (an ellipsis-dot where it is cut)
export const clip = (s, n) => { const a = [...String(s ?? '')]; return a.length <= n ? a.join('') : `${a.slice(0, Math.max(0, n - 1)).join('')}.`; };
// words wrapped to lines of at most n characters
export function wrapTo(s, n) { const out = []; let line = ''; for (const w of String(s ?? '').split(/\s+/).filter(Boolean)) { if (!line) line = w; else if ((line + ' ' + w).length <= n) line += ' ' + w; else { out.push(line); line = w; } while (line.length > n) { out.push(line.slice(0, n)); line = line.slice(n); } } if (line) out.push(line); return out; }
