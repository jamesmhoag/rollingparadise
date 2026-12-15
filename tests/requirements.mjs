// The tests and the requirements kept together (docs/TESTING.md): every requirement ID a test cites (GS-7, KR-13, …) is
// one the docs still define. A requirement renumbered, merged or withdrawn leaves the checks that cite it pointing at
// nothing; this fails on them, naming the file, so they are brought up to date (or deleted) with the change, not left
// to be loosened later. A range in the docs ("FR-1 … FR-3") defines every ID in it.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const walk = (dir, ext) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name), ext) : d.name.endsWith(ext) ? [path.join(dir, d.name)] : []));
const ID = /\b([A-Z]{2,3})-(\d+)([a-z]?)\b/g;
const defined = new Set();
for (const f of walk(path.join(root, 'docs'), '.md')) {
  const s = fs.readFileSync(f, 'utf8');
  for (const m of s.matchAll(ID)) defined.add(m[0]);
  // ranges: "FR-1 … FR-3", "FR-1 ... FR-3", "FR-1 to FR-3", "FR-1–FR-3", "FR-1 - FR-3"
  for (const m of s.matchAll(/\b([A-Z]{2,3})-(\d+)[a-z]?\s*(?:…|\.\.\.|–|—|to|-)\s*\1-(\d+)\b/g)) for (let n = Number(m[2]); n <= Number(m[3]) && n - Number(m[2]) < 200; n++) defined.add(`${m[1]}-${n}`);
}
const missing = new Map();
for (const f of walk(path.join(root, 'tests'), '.mjs')) {
  if (f.endsWith('requirements.mjs')) continue;
  for (const m of fs.readFileSync(f, 'utf8').matchAll(ID)) {
    const id = m[0], base = `${m[1]}-${m[2]}`;
    if (defined.has(id) || defined.has(base)) continue;
    const k = path.relative(root, f); missing.set(k, new Set([...(missing.get(k) || []), id]));
  }
}
for (const [f, ids] of missing) console.log(`FAIL ${f} cites ${[...ids].join(', ')}, which no doc in docs/ defines: update the check to the requirement as it now stands, or delete it`);
if (missing.size) process.exit(1);
console.log(`ok, every requirement the tests cite is in the docs (${defined.size} defined)`);
