// What the team games' broadcasts share (Kickball, DribbleHoops): who is playing, the commercials, and a broadcast as
// it is handed to the screen. Pure logic, no DOM.
import { ADS, AD_CARD, AD_EACH } from './packing.js';

// the two sides of a Book's field, as indexes into the sport's league
export const teamsOf = (field) => field.map((x, i) => x.team ?? i);
// A commercial break: n ads off a reel that goes round, so none comes twice running or again before the rest.
// add(kind, dur, o): the broadcast's own way of adding a beat. → ads(n), which adds the break
export const adReel = (rng, add) => { const reel = rng.shuffle([...Array(ADS).keys()]); let ai = 0; return (n) => add('ad', AD_CARD + n * AD_EACH, { scene: 'ad', ads: Array.from({ length: n }, () => reel[ai++ % ADS]) }); };
// A broadcast as it is handed on: its beats, how long it runs (t), where its last stretch starts (finale), the match,
// the cast and the highlights, all at the broadcast's pace.
export const aired = (beats, t, finale, pace, m, cast, clips) => ({ beats, total: t / pace, finale: finale / pace, match: m, cast, clips: clips.map((c) => ({ ...c, t0: c.t0 / pace, t1: c.t1 / pace })) });
