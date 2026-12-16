// What is on the Book's sets now (TV-24): each live game's channel by its event's key, put here as a set tunes it
// (ui/bookui.js), so another page can follow the game as it airs: SportNet's live play by play (ui/channels/sportnet.js)
import { frame } from '../../sport/packing.js';

export const ONAIR = new Map();
export const onAir = (key, ch) => { ONAIR.set(key, ch); if (ONAIR.size > 24) ONAIR.delete(ONAIR.keys().next().value); };
// the plays a live game's set has shown so far, as its broadcast runs (a play still running counts once it is over):
// → { plays (the events, in order), score, q } or null when the game is not on a set (or has no broadcast yet)
export function shownSoFar(ev) {
  const ch = ONAIR.get(ev?.key), show = ch?.show || ch?.inner?.show; if (!show?.beats || !ev?.match) return null;
  const sec = (Date.now() - (ev.match.on ?? ev.betAt ?? Date.now())) / 1000 - (ch.pregame || 0); if (sec < 0) return { plays: [], score: [0, 0], q: 0 };
  const B = show.beats, lo = frame(show, sec).i, seen = new Set(), plays = [];
  for (let i = 0; i <= lo; i++) { const e = B[i]?.e; if (e && !B[i].rp && !seen.has(e)) { seen.add(e); plays.push(e); } }
  const cur = B[lo], running = cur?.e && !cur.rp && ['snap', 'kick', 'punt', 'fg'].includes(cur.e.act) && sec < cur.t + (cur.dur || 0); if (running && plays[plays.length - 1] === cur.e) plays.pop();
  const last = plays[plays.length - 1];
  return { plays, score: B[lo]?.score ?? last?.score ?? [0, 0], q: last?.q ?? 1 };
}
