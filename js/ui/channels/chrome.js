// The one broadcast overlay (docs/HIGHLIGHTS.md HL-17). A game's broadcast draws its own interface: its score bug, the
// booth's words where that sport puts them (its feed or call line), and the tag that says what is on (LIVE, REPLAY).
// The highlights never paint over the footage or over that interface: they say what it should show for what they are
// using the play for (scr.chrome, set with withChrome), and the game's own interface draws it in its own places:
//   - tag:     the tag's word (replay, slowmo, earlier, classic); no live dot when set
//   - caption: what the play is and who made it, in the place the booth's words go (in place of them)
//   - bug:     false to leave the score bug off (a classic: the score then is not the story now)
//   - source:  whose show the play is from (the sport, today; a classic's reel), a small mark beside the tag
// The purposes, as the highlights use them (specOf):
//   - ingame:  an instant replay inside the game's own broadcast: the bug (the score now), the caption, SLOW MO
//   - postgame: the game's own replays on its post-game show: the bug (the score as it was), the caption, REPLAY or SLOW MO
//   - station: a segment about a sport (the day's highlights, the studio's reels): the same, and the sport's mark
//   - classic: one of the station's classics: no bug, the caption, CLASSIC and the reel's mark
// A channel without an interface of its own for this (Prize Packing, FastCar, Beast Racing's close-ups) gets the
// default: the tag in the corner and the caption in a lower third only as wide as its words (plainChrome).
import { W, E, S, K, H, M, TV_W as SW, TV_H as SH, textWidth, SAFE_X, SAFE_Y } from '../pix.js';
import { t } from '../../text.js';

const up = (s) => String(s ?? '').toUpperCase();
export function withChrome(scr, spec, f) { const was = scr.chrome; scr.chrome = spec; try { return f(); } finally { scr.chrome = was; } }
export const chromeOf = (scr) => (scr.clean ? null : scr.chrome || null);
export const specOf = (purpose, o = {}) => ({ purpose, bug: purpose !== 'classic', tag: o.tag ?? (purpose === 'classic' ? 'classic' : 'replay'), caption: o.caption ?? null, source: purpose === 'station' || purpose === 'classic' ? o.source ?? null : null });
// the tag's word for a spec (null: the sport's own)
export const tagWord = (spec) => (spec?.tag ? up(spec.tag === 'slowmo' ? t('tv.hl.slowmo') : spec.tag === 'earlier' ? t('tv.gi.earlier') : t(`tv.status.${spec.tag}`)) : null);
// the caption for a spec, upper case (null: the booth's own)
export const captionOf = (spec) => (spec?.caption ? up(spec.caption) : null);
// the source mark, beside the tag's box: at (x, y) its box's top left, to its left (side 'left') or right
export function sourceMark(scr, spec, x, y, side = 'left') {
  if (!spec?.source) return; const s = up(spec.source), w = textWidth(s) + 6, x0 = side === 'left' ? x - w - 2 : x + 2;
  scr.rect(x0, y, w, 9, W); scr.text(s, x0 + 3, y + 2, K);
}
// the tag box a sport draws (its word, its live dot): the classic's star, and the box in the station's colours
export function tagBox(scr, sec, word, x, y, live = false) {
  const classic = word === up(t('tv.status.classic')), pad = live ? 9 : classic ? 9 : 3; let w = textWidth(word) + pad + 3; if (x + w >= SW - SAFE_X) w = SW - x; // (in the corner: the box to the picture's edge)
  scr.rect(x, y, w, 9, classic ? W : K); scr.text(word, x + pad, y + 2, classic ? K : W);
  if (live && Math.sin(sec * 4) > -0.5) scr.disc(x + 4, y + 4, 1, W);
  if (classic) { const c = Math.floor(sec * 3) % 2 ? S : K, sx = x + 4; scr.set(sx, y + 2, c); scr.rect(sx - 1, y + 3, 3, 1, c); scr.set(sx, y + 4, c); scr.set(sx - 1, y + 5, c); scr.set(sx + 1, y + 5, c); }
  return w;
}
// the default interface for a channel with none of its own for this: the tag top right, the source beside it, the
// caption in a lower third as wide as its words
export function plainChrome(scr, sec, spec) {
  if (!spec) return; const word = tagWord(spec) || up(t('tv.replay')), w = textWidth(word) + 6 + (spec.tag === 'classic' ? 6 : 0), x = SW - SAFE_X - w + 3;
  if (spec.tag !== null) tagBox(scr, sec, word, x, SAFE_Y - 2); sourceMark(scr, spec, spec.tag !== null ? x : SW - SAFE_X - textWidth(up(t('tv.replay'))) - 3, SAFE_Y - 2);
  const cap = captionOf(spec); if (!cap) return; const n = Math.floor((SW - SAFE_X * 2 - 4) / 4), line = cap.length > n ? cap.slice(0, n) : cap, cw = textWidth(line) + 6, y = SH - SAFE_Y - 9;
  scr.rect(SAFE_X - 3, y, cw, 9, K); scr.rect(SAFE_X - 3, y, 2, 9, H); scr.text(line, SAFE_X, y + 2, W);
}
