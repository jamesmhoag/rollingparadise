// Grid Iron run blocking read-out, from real full games with the engine's plan kept (globalThis.RUNPLAN): every designed
// run stopped by first contact behind the line from a man nobody had blocked: who he was (DL1 is the left-most of the
// line at the snap ... DL4 the right-most; LB1-3 the backers left to right), his job, which side of the play he was,
// and whether anybody had been given him (and who that blocker engaged first) or nobody (and what the nearest two did).
//   node tools/grid-runblock.mjs [games = 24]
globalThis.RUNPLAN = true;
const GI = await import('../js/sport/gridiron.js'), R = await import('../js/run.js'), { GRID } = await import('../js/content/gridteams.js'), PB = await import('../js/content/gridplaybook.js');
const ROLE = ['QB','RB','WR1','WR2','WR3','TE','LT','LG','C','RG','RT','DL1','DL2','DL3','DL4','LB1','LB2','LB3','CB1','CB2','FS','SS'];
const at = (T, i, k) => [T[i][2 * Math.min(k, T[i].length / 2 - 1)], T[i][2 * Math.min(k, T[i].length / 2 - 1) + 1]];
const dirs = { '-1': 0, 1: 0 }, BYDIR = {}; const N = +(process.argv[2] || 24), out = [], de1side = { play: 0, back: 0 }, de1side2 = {};
for (let g = 0; g < N; g++) { const a = g % GRID.length, b = (a + 1 + (Math.floor(g / GRID.length) * 5 + g * 7) % (GRID.length - 1)) % GRID.length, p = R.gridPrice(GRID[a].name, GRID[b].name), m = GI.script(9000 + g, [{ team: a, p }, { team: b, p: 1 - p }]);
  for (const e of m.ev) { if (e.act !== 'snap' || e.try || e.kind !== 'run' || !(e.runner <= 10) || e.res === 'pen' || !e.tracks || !e.bplan) continue;
    const T = e.tracks, Lk = e.links, bp = e.bplan, pdir = bp.pdir ?? (bp.w0 > 26.65 ? -1 : 1), w0 = bp.w0, run = PB.playOf(e.pid)?.design?.run || {}, type = run.type || '?';
    // which side DE1 (slot 11) and DE2 (12) line up on against the play
    dirs[pdir]++; { const te = T[5] ? at(T, 5, 0) : null, teSide = te && te[0] > -2 ? Math.sign(te[1] - w0) : 0, k = `${pdir < 0 ? 'left' : 'right'}, end in tight ${teSide === pdir ? 'on the play side' : teSide === -pdir ? 'on the back side' : 'none'}`; (BYDIR[k] ||= []).push({ y: e.yds ?? 0, c: e.ctBy, d: e.ctD }); } if (pdir) { for (const i of [11, 12]) { const s = Math.sign(at(T, i, 0)[1] - w0) === pdir ? 'play' : 'back'; de1side2[ROLE[i] + ' ' + s] = (de1side2[ROLE[i] + ' ' + s] || 0) + 1; } }
    const who = e.ctBy, ctK = e.ctT != null ? Math.round(e.ctT * 10) : null; if (!(who >= 11) || ctK == null || !(e.ctD < 0)) continue;
    let was = false; for (let k = 0; k <= ctK && k < Lk[who].length; k++) { const l = (Lk[who][k] ?? 0) - 1; if (l >= 0 && l <= 10 && l !== e.runner) was = true; } if (was) continue;
    const q0 = at(T, who, 0), side = pdir ? (Math.sign(q0[1] - w0) === pdir ? 'play' : 'back') : '?';
    const asg = bp.o.map((x, i) => [i, x]).filter(([, x]) => x[1] === who || x[2] === who);
    let what; if (!asg.length) { // nobody had him: who was nearest of the blockers and what was each doing
      const near = [5, 6, 7, 8, 9, 10, 1, 2, 3, 4].filter((i) => i !== e.runner).map((i) => [i, Math.hypot(at(T, i, 0)[0] - q0[0], at(T, i, 0)[1] - q0[1])]).sort((x, y) => x[1] - y[1]).slice(0, 2);
      what = 'nobody: nearest ' + near.map(([i, l]) => `${ROLE[i]}(${bp.o[i][0]}${bp.o[i][1] != null ? '>' + ROLE[bp.o[i][1]] : ''}${bp.o[i][3] ? ':' + bp.o[i][3] : ''} ${l.toFixed(1)}yd)`).join(' ');
    } else { what = 'assigned: ' + asg.map(([i, x]) => { const L2 = Lk[i] || []; let eng = null; for (let k = 0; k <= ctK && k < L2.length; k++) if (L2[k] > 0) { eng = L2[k] - 1; break; } return `${ROLE[i]}(${x[0]}${x[3] ? ':' + x[3] : ''}) first engaged ${eng == null ? 'nobody' : ROLE[eng]}`; }).join(' + '); }
    out.push({ type, gap: run.gap, conc: e.concept, who: ROLE[who], djob: bp.d[who - 11]?.[0], side, outside: null, what, assigned: asg.length > 0, form: e.formation, front: String(e.dplay).split('/')[1], yds: e.yds }); } }
const pct = (a, b) => `${Math.round(100 * a / Math.max(1, b))}%`, tally = (A, f, n = 6) => { const c = {}; for (const x of A) { const k = f(x); c[k] = (c[k] || 0) + 1; } return Object.entries(c).sort((x, y) => y[1] - x[1]).slice(0, n).map(([k, v]) => `${k} ${v}`).join(', '); };
console.log('line men against the play side over all runs (DL1 left-most at the snap ... DL4 right-most):', JSON.stringify(de1side2), 'plays left', dirs[-1], 'right', dirs[1]);
console.log(`unblocked first contact behind the line: ${out.length}; assigned to someone ${pct(out.filter((x) => x.assigned).length, out.length)}, nobody ${pct(out.filter((x) => !x.assigned).length, out.length)}`);
console.log('by who:', tally(out, (x) => x.who + ' ' + x.side), '\nby his job:', tally(out, (x) => x.djob));
for (const t of [...new Set(out.map((x) => x.type))]) { const A = out.filter((x) => x.type === t); console.log(`\n${t} (${A.length}): assigned ${pct(A.filter((x) => x.assigned).length, A.length)} | ${tally(A, (x) => x.who + ' ' + x.side, 4)}`); for (const x of A.slice(0, 6)) console.log(`   ${x.conc} gap ${x.gap} ${x.form} vs ${x.front}: ${x.who} (${x.djob}, ${x.side} side) ${x.what}  -> ${x.yds?.toFixed?.(1)}`); }
console.log('\n--- DL1 / DL4 cases');
for (const w of ['DL1', 'DL4']) for (const sd of ['play', 'back']) { const A = out.filter((x) => x.who === w && x.side === sd); console.log(`\n${w} ${sd} (${A.length}): ${tally(A, (x) => x.type, 8)}`); for (const x of A.slice(0, 12)) console.log(`   ${x.conc} ${x.form} vs ${x.front}: ${x.what} -> ${x.yds?.toFixed?.(1)}`); }
console.log('\n--- runs by the way they went and where the end in tight was (yards a carry, losses, who made first contact behind the line)');
for (const [k, A] of Object.entries(BYDIR).sort()) { const B = A.filter((x) => x.d < 0 && x.c >= 11); console.log(`  ${k.padEnd(42)} ${String(A.length).padStart(4)}  ${(A.reduce((a, x) => a + x.y, 0) / A.length).toFixed(1)} ypc  loss ${pct(A.filter((x) => x.y < 0).length, A.length)}  hit behind the line ${pct(B.length, A.length)}: ${tally(B, (x) => ROLE[x.c], 4)}`); }
