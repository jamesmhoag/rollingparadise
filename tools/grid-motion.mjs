// Grid Iron motion read-out (GM-40): each position's numbers in each skill (PAST, raw and after his frame), and the motion
// they give (acceleration from power, the turn and plant from agility, top speed), with the first 5 yards from a standstill,
// the 40 and the three-cone, run in the engine's own steering.   node tools/grid-motion.mjs
const GS = await import('../js/sport/gridsim.js'), GB = await import('../js/sport/gridbody.js'), { GRID } = await import('../js/content/gridteams.js');
const T = { tecLift: 0.35 }, rows = {};
for (const team of GRID) for (const p of team.squad) { if (!p?.pos) continue; const [h, w] = GB.frameShare(p);
  for (const sk of ['running', 'blocking', 'defending', 'carrying', 'chasing']) { if (!p.sk?.[sk]) continue; const ef = GS.pastOf(p, sk, T), mo = GB.motionOf(ef, h, w), k = `${p.pos} ${sk}`; (rows[k] ||= []).push({ ef, mo, cap: mo.cap, forty: GB.forty(mo), cone: GB.threeCone(mo), w: GB.weightOf(p), t5: (() => { const a = { d: 0, w: 0, vd: 0, vw: 0 }; let t = 0; while (a.d < 5 && t < 5) { GB.steer(a, 1, 0, mo.vmax, mo, 0.1); a.d += a.vd * 0.1; t += 0.1; } return t; })() }); } }
const m = (A, f) => (A.reduce((s, x) => s + f(x), 0) / A.length).toFixed(2);
console.log('group/skill            n  wt   pow(raw>cap) agi(raw>cap) spd   acc   turn  vmax  5yd   40    cone');
for (const [k, A] of Object.entries(rows).sort()) console.log(`${k.padEnd(22)}${String(A.length).padStart(3)} ${m(A, (x) => x.w).padStart(6)}  ${m(A, (x) => x.ef.pow)}>${m(A, (x) => x.cap.pow)}  ${m(A, (x) => x.ef.agi)}>${m(A, (x) => x.cap.agi)}  ${m(A, (x) => x.cap.spd)}  ${m(A, (x) => x.mo.acc).padStart(5)} ${m(A, (x) => x.mo.turn).padStart(5)} ${m(A, (x) => x.mo.vmax).padStart(5)}  ${m(A, (x) => x.t5)} ${m(A, (x) => x.forty)}  ${m(A, (x) => x.cone)}`);
