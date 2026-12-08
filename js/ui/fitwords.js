// Words fitted to a box (docs/BROADCAST-POLISH.md, A-4 / X-5: no clipped words). A label too long for its n letters
// is never cut mid-word: first the words a graphic leaves out (in, of, the), then the abbreviations a broadcast's
// graphics use for the long words of each sport (TDS, INTS, YDS, REC, Ks), then a word at a time off the end, so what is
// shown is always whole words. Upper case in, upper case out; lower case is compared without its case.
const DROP = new Set(['IN', 'OF', 'THE', 'A', 'BY', 'AT']);
const SHORT = [
  ['TOUCHDOWNS', 'TDS'], ['TOUCHDOWN', 'TD'], ['INTERCEPTIONS', 'INTS'], ['INTERCEPTION', 'INT'], ['RECEIVING', 'REC'], ['RUSHING', 'RUSH'], ['PASSING', 'PASS'],
  ['YARDS', 'YDS'], ['CATCHES', 'REC'], ['STRIKEOUTS', 'KS'], ['STRIKEOUT', 'K'], ['KICKING', 'AT BAT'], ['ROLLED', 'ROLLED'], ['SUCCESSFUL', 'GOOD'],
  ['REBOUNDS', 'REB'], ['ASSISTS', 'AST'], ['STEALS', 'STL'], ['BLOCKS', 'BLK'], ['POINTS', 'PTS'], ['MINUTES', 'MIN'], ['PERCENT', '%'], ['THROWN', 'THROWN'],
  ['TAKEDOWNS', 'TAKEDOWNS'], ['SUBMISSIONS', 'SUBS'], ['FINISHED', 'DONE'], ['ROUNDS', 'RDS'], ['ROUND', 'RD'], ['POSSESSION', 'POSS'], ['ATTEMPTS', 'ATT'], ['AVERAGE', 'AVG'],
];
const SHORT_OF = new Map(SHORT);
export function fitWords(label, n) {
  let s = String(label ?? '').trim(); if (s.length <= n) return s;
  const up = s === s.toUpperCase(), words = s.split(/\s+/);
  const join = (ws) => ws.join(' ');
  let ws = words.filter((w, i) => i === 0 || !DROP.has(w.toUpperCase()));
  if (join(ws).length <= n) return join(ws);
  // (the long words abbreviated, longest first, only as many as it takes)
  const order = ws.map((w, i) => i).sort((a, b) => ws[b].length - ws[a].length);
  for (const i of order) { const k = SHORT_OF.get(ws[i].toUpperCase()); if (k && k !== ws[i].toUpperCase()) { ws[i] = up ? k : k.toLowerCase(); if (join(ws).length <= n) return join(ws); } }
  // (then whole words off the end; a single word too long for the box cut, the only cut there is)
  while (ws.length > 1 && join(ws).length > n) ws.pop();
  return join(ws).slice(0, n);
}
// a line too long for n letters onto a second line at a word, the second shortened as above if it is too long as well
// (the lines joined by a newline); one that fits as it is
// (X-5a a call that will not go in two lines takes a third rather than lose its words; only past that is it shortened)
export function wrapLine(line, n, most = 3) {
  if (line.length <= n) return line;
  const words = line.split(' '), out = [];
  while (words.length && out.length < most - 1) { let a = ''; while (words.length && (a ? `${a} ${words[0]}` : words[0]).length <= n) a = a ? `${a} ${words.shift()}` : words.shift(); if (!a) break; out.push(a); if (words.join(' ').length <= n) break; }
  if (!out.length) return fitWords(line, n);
  return [...out, ...(words.length ? [fitWords(words.join(' '), n)] : [])].join('\n');
}
// a side's name in n letters: in full if it fits, else by as much of its nickname as fits (BANK SHOTS for Boardwalk Bank
// Shots, JACKPOTS for Neon Jackpots, as a graphic names a side), else as fitWords has it
export function sideName(name, n) { const s = String(name ?? '').trim(); if (s.length <= n) return s; const ws = s.split(/\s+/); for (let i = 1; i < ws.length; i++) { const tail = ws.slice(i).join(' '); if (tail.length <= n) return tail; } return fitWords(s, n); } // (the most of the nickname that fits: BANK SHOTS, then SHOTS)
