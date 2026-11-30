// Fastcar 500's drivers (docs/FASTCAR.md, FD-1): two to each of the twelve animals everyone in the building is. Each
// with a car number, a livery and a career before the House started keeping count (run.js adds every race since, kept
// in this browser). No dependencies.
//
// name: 9 letters at most (the running order's width); num: the car's number; livery: { body: 'light' | 'dark',
// pattern (one of PATTERNS), accent: 'ever' | 'shade' (the pattern's colour) }; sponsor: which of the House's twelve
// advertisers is on the sidepods and the wing (text `tv.ad.<n>.head`); starts, wins, podiums: the career; form: how
// the driver comes in (−2 … +2: a bad run … a hot one).
export const PATTERNS = ['stripe', 'twin', 'chevron', 'halves', 'checks', 'dots', 'sash', 'nose'];
export const DRIVERS = [
  { name: 'Redline', animal: 'owl', num: 7, livery: { body: 'light', pattern: 'stripe', accent: 'shade' }, sponsor: 0, starts: 41, wins: 6, podiums: 14, aggr: 0.85, form: 1 },
  { name: 'Nightcap', animal: 'owl', num: 31, livery: { body: 'dark', pattern: 'dots', accent: 'ever' }, sponsor: 1, starts: 18, wins: 0, podiums: 2, aggr: 0.3, form: -1 },
  { name: 'Road Hog', animal: 'hog', num: 44, livery: { body: 'dark', pattern: 'halves', accent: 'ever' }, sponsor: 2, starts: 52, wins: 4, podiums: 11, aggr: 0.6, form: 0 },
  { name: 'Big Block', animal: 'hog', num: 8, livery: { body: 'light', pattern: 'checks', accent: 'shade' }, sponsor: 3, starts: 33, wins: 2, podiums: 7, aggr: 0.9, form: 2 },
  { name: 'Foxtrot', animal: 'fox', num: 3, livery: { body: 'light', pattern: 'chevron', accent: 'ever' }, sponsor: 4, starts: 47, wins: 9, podiums: 19, aggr: 0.5, form: 1 },
  { name: 'Sly Turbo', animal: 'fox', num: 22, livery: { body: 'dark', pattern: 'sash', accent: 'shade' }, sponsor: 5, starts: 12, wins: 1, podiums: 2, aggr: 0.75, form: 0 },
  { name: 'Antsy', animal: 'ant', num: 11, livery: { body: 'light', pattern: 'twin', accent: 'shade' }, sponsor: 6, starts: 29, wins: 1, podiums: 6, aggr: 0.2, form: -2 },
  { name: 'Tiny Tank', animal: 'ant', num: 66, livery: { body: 'dark', pattern: 'nose', accent: 'ever' }, sponsor: 7, starts: 8, wins: 0, podiums: 0, aggr: 0.65, form: 1 },
  { name: 'Diesel', animal: 'yak', num: 48, livery: { body: 'dark', pattern: 'stripe', accent: 'ever' }, sponsor: 8, starts: 63, wins: 5, podiums: 17, aggr: 0.4, form: -1 },
  { name: 'Yakker', animal: 'yak', num: 19, livery: { body: 'light', pattern: 'halves', accent: 'shade' }, sponsor: 9, starts: 21, wins: 0, podiums: 3, aggr: 0.15, form: 0 },
  { name: 'Dash', animal: 'emu', num: 12, livery: { body: 'light', pattern: 'sash', accent: 'ever' }, sponsor: 10, starts: 37, wins: 3, podiums: 9, aggr: 0.8, form: 2 },
  { name: 'Kickdown', animal: 'emu', num: 77, livery: { body: 'dark', pattern: 'chevron', accent: 'shade' }, sponsor: 11, starts: 14, wins: 0, podiums: 1, aggr: 0.55, form: -1 },
  { name: 'Ghost', animal: 'olm', num: 0, livery: { body: 'light', pattern: 'dots', accent: 'shade' }, sponsor: 0, starts: 25, wins: 2, podiums: 4, aggr: 0.35, form: 0 },
  { name: 'Pale Run', animal: 'olm', num: 55, livery: { body: 'dark', pattern: 'twin', accent: 'ever' }, sponsor: 1, starts: 10, wins: 0, podiums: 0, aggr: 0.7, form: 1 },
  { name: 'Slick', animal: 'eel', num: 14, livery: { body: 'light', pattern: 'nose', accent: 'shade' }, sponsor: 2, starts: 44, wins: 7, podiums: 15, aggr: 0.45, form: 0 },
  { name: 'Live Wire', animal: 'eel', num: 88, livery: { body: 'dark', pattern: 'checks', accent: 'ever' }, sponsor: 3, starts: 19, wins: 1, podiums: 3, aggr: 0.95, form: 2 },
  { name: 'Finline', animal: 'cod', num: 25, livery: { body: 'light', pattern: 'stripe', accent: 'ever' }, sponsor: 4, starts: 31, wins: 1, podiums: 5, aggr: 0.25, form: -2 },
  { name: 'Codfather', animal: 'cod', num: 63, livery: { body: 'dark', pattern: 'dots', accent: 'shade' }, sponsor: 5, starts: 58, wins: 8, podiums: 16, aggr: 0.6, form: 0 },
  { name: 'Dusk', animal: 'bat', num: 17, livery: { body: 'light', pattern: 'twin', accent: 'ever' }, sponsor: 6, starts: 27, wins: 2, podiums: 6, aggr: 0.5, form: 1 },
  { name: 'Echo', animal: 'bat', num: 38, livery: { body: 'dark', pattern: 'chevron', accent: 'ever' }, sponsor: 7, starts: 16, wins: 0, podiums: 2, aggr: 0.1, form: 0 },
  { name: 'Hiss', animal: 'asp', num: 21, livery: { body: 'light', pattern: 'checks', accent: 'ever' }, sponsor: 8, starts: 39, wins: 4, podiums: 10, aggr: 0.7, form: -1 },
  { name: 'Coil', animal: 'asp', num: 52, livery: { body: 'dark', pattern: 'halves', accent: 'shade' }, sponsor: 9, starts: 22, wins: 1, podiums: 4, aggr: 0.4, form: 1 },
  { name: 'Buzz', animal: 'fly', num: 33, livery: { body: 'light', pattern: 'sash', accent: 'shade' }, sponsor: 10, starts: 35, wins: 3, podiums: 8, aggr: 0.85, form: 0 },
  { name: 'Wingnut', animal: 'fly', num: 41, livery: { body: 'dark', pattern: 'nose', accent: 'shade' }, sponsor: 11, starts: 11, wins: 0, podiums: 1, aggr: 0.3, form: -1 },
];
