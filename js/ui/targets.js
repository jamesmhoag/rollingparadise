// What a shot is of, and whether it has it (docs/BROADCAST-POLISH.md, ED-6, ED-7): every camera is there for something
// (its intent: the play, the shooter, the ball at the rim, a coach, the crowd), and a shot is only on air while its
// targets are in the picture: the ball, the goal or basket, the players it is about. A channel probes a camera before
// it cuts to it (inFrame) and holds the camera that has the targets instead. No DOM.
import { screen, TV_W, TV_H } from './pix.js';

const PROBE = screen(TV_W, TV_H); PROBE.clean = true;
// Draw a picture into the probe and read what it drew where: → { ball (in the picture), actors: [{ x, y, side, … }],
// any }. draw(scr): the picture; o.y0, o.y1: the rows of the picture (the bars above and below are not the picture);
// o.side: only the actors of that side count.
export function inFrame(draw, o = {}) {
  PROBE.notes = []; PROBE.noteN = 0;
  try { draw(PROBE); } finally { /* (the probe is reused) */ }
  const n = PROBE.notes || []; PROBE.notes = null;
  const y0 = o.y0 ?? 8, y1 = o.y1 ?? TV_H - 14, m = o.margin ?? 2, inP = (p) => p.x >= m && p.x < TV_W - m && p.y >= y0 && p.y < y1;
  // (a player's mark is at their feet or middle: a close-up's player stands with their feet below the picture, so a
  // player counts whose mark is up to TALL rows below it)
  const tall = o.tall ?? 60, inA = (p) => p.x >= m && p.x < TV_W - m && p.y >= y0 && p.y < y1 + tall;
  const ball = n.some((p) => p.kind === 'ball' && inP(p)), actors = n.filter((p) => p.kind !== 'ball' && p.kind !== 'goal' && p.kind !== 'part' && p.kind !== 'shot' && p.kind !== 'crawl' && inA(p) && (o.side == null || p.side === o.side));
  return { ball, actors, any: ball || actors.length > 0 };
}
