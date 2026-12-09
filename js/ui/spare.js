// Work done in the TV's spare time (docs/ANIMATION.md, "Kickball", step 9; not idle.js, which paces the title
// screen's loading): a task is a function given the milliseconds
// it may take this frame, which does that much of its work and says whether it is finished. The TV's loop gives what is
// left of its frame budget after the pictures to the tasks in turn (tv.js); a task finished is dropped. So a cost paid
// once (the gaits' cycles laid out for a sport's body, gaits.js) is paid in slices before it is wanted, not in one
// stall at the first runner. Nothing here is needed for correctness: whatever is not yet done is done when it is asked
// for.
// soon: work the broadcast itself is about to want (the production's timeline: the next shots' making), done before the
// rest (a league's practice, a sport's gaits)
const soon = new Map(), tasks = new Map();
export function idleTask(key, work, first = false) { if (!tasks.has(key) && !soon.has(key)) (first ? soon : tasks).set(key, work); }
export function runIdle(ms) {
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()), t0 = now();
  for (const list of [soon, tasks]) for (const [key, work] of list) { const left = ms - (now() - t0); if (left <= 0) return; if (work(left)) list.delete(key); }
}
export const idlePending = () => soon.size + tasks.size;
