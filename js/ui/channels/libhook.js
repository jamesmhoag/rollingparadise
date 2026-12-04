// Where a studio show finds the league's own top plays (HL-16): the post-game show's module (highlights.js) fills this
// in as it loads, so the sports' channels can lead their studio shows with the library's plays without importing it
// (it imports them). Until it has loaded, no plays: the shows make up their own matches.
export const LIBRARY = { clips: (sport, n) => { void sport; void n; return []; } };
