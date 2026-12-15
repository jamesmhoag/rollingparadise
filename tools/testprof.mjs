// Where a test file spends its time: each top-level statement timed, the slow ones listed (TS-12's budget).
// node tools/testprof.mjs tests/globall.mjs [min seconds, default 0.3]
// It writes a timed copy beside the test (so its imports resolve), runs it, prints the slow statements and removes it.
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename, dirname, join } from 'node:path';
import * as acorn from 'acorn';

const file = process.argv[2], min = Number(process.argv[3] ?? 0.3);
if (!file) { console.log('usage: node tools/testprof.mjs tests/<file>.mjs [min seconds]'); process.exit(1); }
const src = readFileSync(file, 'utf8'), ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module', locations: true });
const marks = ast.body.filter((s) => s.type !== 'ImportDeclaration').map((s) => ({ at: s.start, line: s.loc.start.line, text: src.slice(s.start, s.start + 90).replace(/\s+/g, ' ') }));
let out = src; for (const m of [...marks].reverse()) out = `${out.slice(0, m.at)}__tp(${m.line});\n${out.slice(m.at)}`;
const head = `const __tpT = [], __tpNow = () => Number(process.hrtime.bigint() / 1000000n) / 1000; let __tpLast = null;
const __tp = (line) => { const t = __tpNow(); if (__tpLast) __tpT.push([__tpLast[0], t - __tpLast[1]]); __tpLast = [line, t]; };
process.on('exit', () => { __tp(-1); console.error('__TP__' + JSON.stringify(__tpT)); });\n`;
const firstStmt = marks[0]?.at ?? 0, lastImport = ast.body.filter((s) => s.type === 'ImportDeclaration').at(-1);
const cut = lastImport ? lastImport.end : 0;
out = out.slice(0, cut) + '\n' + head + out.slice(cut);
const tmp = join(dirname(file), `_tp_${basename(file)}`);
writeFileSync(tmp, out);
const t0 = Date.now(), r = spawnSync('node', [tmp], { encoding: 'utf8', env: process.env, maxBuffer: 1 << 28 });
rmSync(tmp, { force: true });
const got = (r.stderr || '').split('\n').find((l) => l.startsWith('__TP__'));
if (!got) { console.log((r.stdout || '') + (r.stderr || '')); process.exit(1); }
const T = JSON.parse(got.slice(6)), byLine = new Map(marks.map((m) => [m.line, m.text]));
console.log(`${file}: ${((Date.now() - t0) / 1000).toFixed(1)} s in all; exit ${r.status}`);
for (const [line, s] of T.filter(([, s]) => s >= min).sort((a, b) => b[1] - a[1])) console.log(`${s.toFixed(2).padStart(7)} s  line ${line}: ${byLine.get(line)}`);
if (r.status) console.log((r.stdout || '').split('\n').filter((l) => /FAIL|Error/.test(l)).slice(0, 10).join('\n'));
