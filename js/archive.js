// The archive: what this browser keeps of the game's history (docs: claude/browser-memory-audit.md), in IndexedDB
// rather than localStorage. localStorage gives the whole site about 5 MB; the leagues, the Grid Iron save and the
// highlights library together outgrew it, and a full store fails quietly (old games shed, the highlights frozen).
// IndexedDB's room is a share of the disk.
//
// The game reads its history as it always has, at once (getItem/setItem/removeItem, strings), so nothing that reads it
// waits: the archive is read into memory once as the page opens (this module waits for it before anything that
// imports it runs), and each change is written back in a batch a moment later (WAIT, and never later than MAX after
// the first change), and at once when the page is hidden or left. A game's worth of changes is one write.
//
// What is history: the keys below (HISTORY). The run in play, the profile (meta) and the settings stay in
// localStorage. The first time a browser opens the archive, the history it had in localStorage is moved in, and,
// once that is safely written, taken out of localStorage, which frees its room for the rest.
//
// Where there is no page (the tests, the tools, the Book's worker) or no IndexedDB, archive() is localStorage (or
// nothing), as before.
export const HISTORY = ['rollingparadise.grid.save.v1', 'rollingparadise.grid.books.v1', 'rp.library.v2', 'rp.legacy.v1', 'rollingparadise.packers.v1',
  'rollingparadise.season.v1', 'rollingparadise.annals.v1', 'rollingparadise.drivers.v1', 'rollingparadise.beasts.v1', 'rollingparadise.clubs.v1',
  'rollingparadise.teams.v1', 'rollingparadise.hoops.v1', 'rollingparadise.grid.v1', 'rollingparadise.packcareer.v1', 'rollingparadise.packleague.v1'];
export const HISTORY_PREFIX = ['rollingparadise.league.'];
export const isHistory = (k) => HISTORY.includes(k) || HISTORY_PREFIX.some((p) => k.startsWith(p));
const DB = 'rollingparadise', STORE = 'archive', WAIT = 2000, MAX = 10000;

const local = () => { try { return globalThis.localStorage || null; } catch { return null; } };
const mem = new Map(), dirty = new Set();
let db = null, timer = null, first = 0, moved = [];
const req = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

// the archive as a store, the same shape as localStorage
const FACADE = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => { mem.set(k, String(v)); change(k); },
  removeItem: (k) => { mem.delete(k); change(k); },
};
export const archive = () => (db ? FACADE : local());
export const archiveOpen = () => !!db;

function change(k) {
  dirty.add(k); const now = Date.now(); if (!first) first = now;
  clearTimeout(timer); timer = setTimeout(flush, Math.max(0, Math.min(WAIT, first + MAX - now)));
}
// write every change since the last write, in one transaction → once it is on disk
export function flush() {
  clearTimeout(timer); timer = null; first = 0;
  if (!db || !dirty.size) return Promise.resolve();
  const keys = [...dirty]; dirty.clear();
  const tx = db.transaction(STORE, 'readwrite'), os = tx.objectStore(STORE);
  for (const k of keys) if (mem.has(k)) os.put(mem.get(k), k); else os.delete(k);
  return new Promise((ok) => {
    tx.oncomplete = () => { if (moved.length) { const s = local(); for (const k of moved) try { s?.removeItem(k); } catch { /* (it stays: harmless) */ } moved = []; } ok(); };
    tx.onerror = tx.onabort = () => { for (const k of keys) dirty.add(k); console.warn('archive: a write failed; it will be tried again', tx.error); ok(); };
  });
}

async function open() {
  db = await new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked')); });
  db.onversionchange = () => { flush(); db.close(); db = null; }; // (another tab upgrading: let go)
  const os = db.transaction(STORE).objectStore(STORE), [ks, vs] = await Promise.all([req(os.getAllKeys()), req(os.getAll())]);
  ks.forEach((k, i) => mem.set(k, vs[i]));
  // history still in localStorage (the first visit since the archive, or written while it could not open): moved in
  const s = local();
  if (s) for (let i = 0; i < s.length; i++) { const k = s.key(i); if (k && isHistory(k)) { if (!mem.has(k)) { mem.set(k, s.getItem(k)); dirty.add(k); } moved.push(k); } }
  if (dirty.size) await flush();
  addEventListener('pagehide', () => { flush(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
}

if (typeof document !== 'undefined' && typeof indexedDB !== 'undefined') {
  try { await open(); } catch (e) { db = null; mem.clear(); dirty.clear(); console.warn('archive: IndexedDB unavailable; history stays in localStorage', e); }
}
