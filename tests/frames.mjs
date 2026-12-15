// What a frame is drawn from, read as data (docs/TESTING.md TS-11): a channel notes, as it draws, the shot it is on
// (js/ui/intents.js shotNote) and where it put the ball and each player (seen). A check compares those notes, never
// the picture's pixels: two frames are the same when they are the same shot with everything in the same place.
import { screen, TV_W, TV_H } from '../js/ui/pix.js';

// the notes of one frame: [{ kind: 'shot', name } | { kind: 'ball' | 'actor' | 'crowd', x, y, … }]
export function frameOf(ch, t, w = TV_W, h = TV_H) {
  const s = screen(w, h); s.notes = []; s.noteN = 0; ch.draw(s, t); const n = s.notes; s.notes = null; return n;
}
export const shotOf = (ch, t) => frameOf(ch, t).find((x) => x.kind === 'shot')?.name ?? null;
export const sameFrame = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// a frame's notes with something in them past the shot's name (a frame that noted nothing tells nothing)
export const tellsSomething = (f) => f.some((x) => x.kind !== 'shot');
