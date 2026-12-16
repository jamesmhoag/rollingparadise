// The vault: what is kept but seldom looked at, in IndexedDB, and read only when it is wanted (unlike the archive,
// js/archive.js, which is all in memory). Two kinds of thing go in:
//   page:<game key>  a finished game's SportNet page as it was derived when the game was played (its box score, its
//                    numbers, its play by play, its story, its moments): the page reads this, the game is never played
//                    again for it;
//   clip:<play id>   a kept play's footage: the stretch of its broadcast the play is in, cut when the game was played,
//                    so a classic airs from it without playing its game again.
// Values are kept as they are (structured clone), not as JSON. A value read is held in a small cache (HOT) so a build
// can take it at once (vaultPeek) after it has been warmed (vaultWarm). Where there is no IndexedDB (the tests, the
// tools, a worker) the vault is a Map in memory.
const DB = 'rollingparadise.vault', STORE = 'v', HOT_MAX = 96;
const noIdb = typeof indexedDB === 'undefined' || typeof document === 'undefined';
const mem = new Map(), hot = new Map(), pending = new Map(); let dbp = null, timer = null;
const req = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const open = () => (dbp ??= new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }).catch((e) => { console.warn('vault: IndexedDB would not open; kept in memory', e); return null; }));
const keep = (k, v) => { hot.delete(k); hot.set(k, v); while (hot.size > HOT_MAX) hot.delete(hot.keys().next().value); };

export function vaultPut(k, v) {
  if (noIdb) { mem.set(k, v); return; }
  pending.set(k, v); keep(k, v);
  clearTimeout(timer); timer = setTimeout(flushVault, 1500);
}
export function vaultDel(keys) {
  for (const k of keys) { hot.delete(k); if (noIdb) mem.delete(k); else pending.set(k, undefined); }
  if (!noIdb && keys.length) { clearTimeout(timer); timer = setTimeout(flushVault, 1500); }
}
export async function flushVault() {
  clearTimeout(timer); timer = null; if (noIdb || !pending.size) return;
  const db = await open(); if (!db) { for (const [k, v] of pending) if (v === undefined) mem.delete(k); else mem.set(k, v); pending.clear(); return; }
  const all = [...pending]; pending.clear(); const tx = db.transaction(STORE, 'readwrite'), os = tx.objectStore(STORE);
  for (const [k, v] of all) if (v === undefined) os.delete(k); else os.put(v, k);
  await new Promise((ok) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => { console.warn('vault: a write failed', tx.error); ok(); }; });
}
// at once, if it is to hand (warmed, or just put): else undefined
export const vaultPeek = (k) => (noIdb ? mem.get(k) : hot.has(k) ? hot.get(k) : pending.has(k) ? pending.get(k) : undefined);
// → a promise of it (null: not kept)
export async function vaultGet(k) {
  const at = vaultPeek(k); if (at !== undefined) return at ?? null; if (noIdb) return null;
  const db = await open(); if (!db) return mem.get(k) ?? null;
  const v = await req(db.transaction(STORE).objectStore(STORE).get(k)).catch(() => undefined); if (v !== undefined) keep(k, v); return v ?? null;
}
// read these ahead, so a build can peek them
export async function vaultWarm(keys) { await Promise.all(keys.filter((k) => vaultPeek(k) === undefined).map((k) => vaultGet(k))); }
export const vaultSize = () => (noIdb ? mem.size : hot.size);
