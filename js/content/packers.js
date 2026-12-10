// Prize Packing's people. Everyone in the building is one of twelve animals: the packers, the referee, the announcers
// and the crowd. Each packer is one animal for good, with a career record before the House started keeping count
// (run.js adds every match since on top, the league's and the ones on your TVs: the lifetime record shown before a
// match, and the streaks the odds are priced on). No dependencies.

// the animals (text: `packing.animal.<id>`; their heads are drawn in ui/channels/packing.js)
export const ANIMALS = ['owl', 'hog', 'fox', 'ant', 'yak', 'emu', 'olm', 'eel', 'cod', 'bat', 'asp', 'fly'];

// the packers: name (11 letters at most, the overlay's width), animal, career wins and losses, the streak they come
// in on (+n: n straight wins, -n: n straight losses), their height (inches) and weight (lb): human sizes, each in a
// weight class (below), and their PAST stats, [power, agility, speed, technique] from 1 to 10: one strong (7–9), one
// weak (1–3) and two in the middle (4–6), so nobody is unbeatable and some pairings are still mismatches. Twelve to a
// class, one of every animal, and in each class every strong-and-weak pairing of the stats once.
export const PACKERS = [
  { name: 'Big Eyes', animal: 'owl', w: 9, l: 11, s: -2, h: 65, lb: 141, past: [8, 1, 4, 4] },
  { name: 'Little Joe', animal: 'ant', w: 13, l: 4, s: 5, h: 64, lb: 131, past: [9, 6, 2, 5] },
  { name: 'Bad Beat', animal: 'bat', w: 13, l: 13, s: 0, h: 66, lb: 137, past: [5, 7, 2, 6] },
  { name: 'Boxcar', animal: 'fly', w: 11, l: 14, s: -2, h: 64, lb: 126, past: [6, 2, 8, 4] },
  { name: 'Piggy Bank', animal: 'hog', w: 12, l: 12, s: -5, h: 62, lb: 141, past: [6, 4, 9, 1] },
  { name: 'Fox Trot', animal: 'fox', w: 8, l: 10, s: 3, h: 62, lb: 137, past: [6, 1, 6, 7] },
  { name: 'Yakety', animal: 'yak', w: 13, l: 8, s: -1, h: 66, lb: 133, past: [4, 9, 4, 3] },
  { name: 'Quick Step', animal: 'emu', w: 23, l: 6, s: -2, h: 64, lb: 142, past: [3, 5, 6, 9] },
  { name: 'Blind Luck', animal: 'olm', w: 19, l: 13, s: 5, h: 67, lb: 137, past: [6, 5, 1, 7] },
  { name: 'Shock Jock', animal: 'eel', w: 24, l: 6, s: 6, h: 64, lb: 139, past: [9, 5, 6, 3] },
  { name: 'Fish Fry', animal: 'cod', w: 20, l: 8, s: -1, h: 66, lb: 131, past: [3, 9, 5, 6] },
  { name: 'Little Asp', animal: 'asp', w: 18, l: 12, s: 3, h: 67, lb: 127, past: [1, 4, 9, 4] },
  { name: 'Midnight', animal: 'owl', w: 18, l: 7, s: 3, h: 68, lb: 162, past: [2, 4, 5, 7] },
  { name: 'Sly Six', animal: 'fox', w: 15, l: 10, s: 2, h: 68, lb: 158, past: [4, 5, 9, 1] },
  { name: 'Anty Up', animal: 'ant', w: 6, l: 9, s: -1, h: 67, lb: 149, past: [4, 1, 4, 9] },
  { name: 'Leggy Lou', animal: 'emu', w: 12, l: 12, s: 0, h: 70, lb: 167, past: [7, 6, 1, 5] },
  { name: 'Slick Pete', animal: 'eel', w: 17, l: 8, s: 4, h: 69, lb: 154, past: [9, 3, 4, 4] },
  { name: 'Buzz Kill', animal: 'fly', w: 15, l: 6, s: 3, h: 67, lb: 147, past: [4, 9, 2, 5] },
  { name: 'Hog Wild', animal: 'hog', w: 15, l: 13, s: 0, h: 66, lb: 169, past: [6, 7, 4, 3] },
  { name: 'Small Talk', animal: 'yak', w: 16, l: 12, s: 3, h: 67, lb: 159, past: [1, 5, 8, 6] },
  { name: 'Dim Sum', animal: 'olm', w: 17, l: 7, s: -4, h: 69, lb: 155, past: [4, 2, 7, 4] },
  { name: 'Card Shark', animal: 'cod', w: 20, l: 8, s: 5, h: 70, lb: 162, past: [8, 6, 4, 3] },
  { name: 'Belfry', animal: 'bat', w: 24, l: 11, s: 5, h: 68, lb: 159, past: [4, 4, 2, 8] },
  { name: 'Rattler', animal: 'asp', w: 14, l: 7, s: 6, h: 68, lb: 161, past: [2, 7, 4, 6] },
  { name: 'Red Ace', animal: 'fox', w: 11, l: 11, s: 0, h: 70, lb: 178, past: [7, 3, 4, 6] },
  { name: 'Long Shot', animal: 'emu', w: 4, l: 13, s: -3, h: 73, lb: 196, past: [5, 2, 7, 4] },
  { name: 'Cave Dealer', animal: 'olm', w: 8, l: 5, s: 1, h: 71, lb: 184, past: [8, 4, 1, 4] },
  { name: 'Easy Six', animal: 'eel', w: 9, l: 10, s: -1, h: 72, lb: 189, past: [1, 5, 9, 5] },
  { name: 'Vamp', animal: 'bat', w: 16, l: 9, s: 2, h: 70, lb: 172, past: [6, 8, 6, 1] },
  { name: 'Snake Eyes', animal: 'asp', w: 19, l: 11, s: 1, h: 72, lb: 201, past: [4, 7, 3, 5] },
  { name: 'Night Shift', animal: 'owl', w: 4, l: 9, s: 5, h: 72, lb: 199, past: [8, 5, 4, 1] },
  { name: 'Pork Barrel', animal: 'hog', w: 24, l: 10, s: -4, h: 68, lb: 173, past: [4, 5, 2, 9] },
  { name: 'Ante Post', animal: 'ant', w: 8, l: 13, s: 5, h: 69, lb: 176, past: [3, 8, 5, 4] },
  { name: 'Hairy Mary', animal: 'yak', w: 19, l: 16, s: -3, h: 71, lb: 185, past: [5, 4, 8, 2] },
  { name: 'Big Catch', animal: 'cod', w: 13, l: 15, s: 2, h: 71, lb: 193, past: [2, 5, 4, 9] },
  { name: 'Fly Ball', animal: 'fly', w: 11, l: 9, s: -4, h: 71, lb: 188, past: [5, 3, 5, 7] },
  { name: 'Boar Market', animal: 'hog', w: 7, l: 12, s: -4, h: 74, lb: 236, past: [2, 4, 7, 6] },
  { name: 'Yak Attack', animal: 'yak', w: 10, l: 8, s: 2, h: 75, lb: 241, past: [7, 1, 5, 6] },
  { name: 'Codfather', animal: 'cod', w: 26, l: 6, s: 6, h: 73, lb: 228, past: [6, 5, 8, 2] },
  { name: 'Hiss Hiss', animal: 'asp', w: 7, l: 7, s: -1, h: 73, lb: 212, past: [4, 7, 1, 6] },
  { name: 'Hoot Owl', animal: 'owl', w: 13, l: 11, s: 6, h: 76, lb: 238, past: [6, 5, 2, 8] },
  { name: 'Silver Fox', animal: 'fox', w: 20, l: 13, s: 0, h: 72, lb: 231, past: [6, 3, 4, 9] },
  { name: 'Ant Hill', animal: 'ant', w: 21, l: 6, s: 2, h: 75, lb: 242, past: [9, 6, 3, 4] },
  { name: 'Tall Order', animal: 'emu', w: 15, l: 4, s: 0, h: 74, lb: 217, past: [5, 1, 7, 5] },
  { name: 'Deep Cave', animal: 'olm', w: 7, l: 5, s: -1, h: 73, lb: 226, past: [1, 8, 6, 6] },
  { name: 'Live Wire', animal: 'eel', w: 10, l: 5, s: -1, h: 74, lb: 229, past: [2, 4, 5, 7] },
  { name: 'Batten Down', animal: 'bat', w: 5, l: 5, s: -4, h: 72, lb: 222, past: [6, 8, 4, 3] },
  { name: 'Swat Team', animal: 'fly', w: 9, l: 11, s: 4, h: 76, lb: 214, past: [8, 6, 5, 2] },
  { name: 'Hard Eight', animal: 'hog', w: 21, l: 9, s: 1, h: 76, lb: 268, past: [5, 4, 9, 3] },
  { name: 'Long Haul', animal: 'yak', w: 24, l: 14, s: 1, h: 77, lb: 281, past: [3, 7, 5, 5] },
  { name: 'Pale Rider', animal: 'olm', w: 14, l: 16, s: -2, h: 75, lb: 252, past: [5, 3, 8, 4] },
  { name: 'Cold Streak', animal: 'cod', w: 5, l: 15, s: -5, h: 76, lb: 259, past: [6, 7, 3, 4] },
  { name: 'Wise Money', animal: 'owl', w: 19, l: 12, s: -1, h: 73, lb: 278, past: [3, 6, 8, 5] },
  { name: 'Outfoxed', animal: 'fox', w: 18, l: 16, s: -5, h: 73, lb: 283, past: [5, 6, 3, 7] },
  { name: 'Big Colony', animal: 'ant', w: 3, l: 13, s: -3, h: 75, lb: 282, past: [4, 9, 4, 2] },
  { name: 'Outback', animal: 'emu', w: 8, l: 14, s: -2, h: 73, lb: 262, past: [3, 5, 4, 8] },
  { name: 'Grease', animal: 'eel', w: 9, l: 6, s: 4, h: 76, lb: 281, past: [9, 5, 6, 3] },
  { name: 'Count Down', animal: 'bat', w: 10, l: 4, s: -5, h: 76, lb: 270, past: [7, 5, 2, 6] },
  { name: 'Copperhead', animal: 'asp', w: 14, l: 10, s: 1, h: 78, lb: 281, past: [9, 3, 6, 6] },
  { name: 'Big Buzz', animal: 'fly', w: 12, l: 4, s: -3, h: 73, lb: 257, past: [4, 3, 5, 8] },
];

// The weight classes, lightest first: a packer is in the class their weight falls in (lb, up to and including max), and
// wrestles only packers of their own class (text: `packing.class.<id>`). Each holds twelve, one of every animal: a
// tournament's round robin (sport/packleague.js).
export const CLASSES = [{ id: 'feather', max: 145 }, { id: 'welter', max: 170 }, { id: 'heavy', max: 205 }, { id: 'super', max: 245 }, { id: 'ultra', max: 285 }];
export const classOf = (p) => (CLASSES.find((c) => p.lb <= c.max) || CLASSES.at(-1)).id;
// who a packer can be matched with: their own class (never their own animal: each class has one of each)
export const rivalsOf = (p) => PACKERS.filter((x) => x !== p && x.name !== p.name && x.animal !== p.animal && classOf(x) === classOf(p));
export const pastOf = (name) => PACKERS.find((x) => x.name === name)?.past || null;
