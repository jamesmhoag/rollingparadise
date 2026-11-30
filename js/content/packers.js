// Prize Packing's people. Everyone in the building is one of twelve animals: the packers, the referee, the announcers
// and the crowd. Each packer is one animal for good, with a career record before the House started keeping count
// (run.js adds every match since on top, the league's and the ones on your TVs: the lifetime record shown before a
// match, and the streaks the odds are priced on). No dependencies.

// the animals (text: `packing.animal.<id>`; their heads are drawn in ui/channels/packing.js)
export const ANIMALS = ['owl', 'hog', 'fox', 'ant', 'yak', 'emu', 'olm', 'eel', 'cod', 'bat', 'asp', 'fly'];

// the packers: name (11 letters at most, the overlay's width), animal, career wins and losses, and the streak they
// come in on (+n: n straight wins, -n: n straight losses)
export const PACKERS = [
  { name: 'Midnight', animal: 'owl', w: 18, l: 7, s: 3 },
  { name: 'Big Eyes', animal: 'owl', w: 9, l: 11, s: -2 },
  { name: 'Hard Eight', animal: 'hog', w: 21, l: 9, s: 1 },
  { name: 'Boar Market', animal: 'hog', w: 7, l: 12, s: -4 },
  { name: 'Sly Six', animal: 'fox', w: 15, l: 10, s: 2 },
  { name: 'Red Ace', animal: 'fox', w: 11, l: 11, s: 0 },
  { name: 'Little Joe', animal: 'ant', w: 13, l: 4, s: 5 },
  { name: 'Anty Up', animal: 'ant', w: 6, l: 9, s: -1 },
  { name: 'Long Haul', animal: 'yak', w: 24, l: 14, s: 1 },
  { name: 'Yak Attack', animal: 'yak', w: 10, l: 8, s: 2 },
  { name: 'Long Shot', animal: 'emu', w: 4, l: 13, s: -3 },
  { name: 'Leggy Lou', animal: 'emu', w: 12, l: 12, s: 0 },
  { name: 'Cave Dealer', animal: 'olm', w: 8, l: 5, s: 1 },
  { name: 'Pale Rider', animal: 'olm', w: 14, l: 16, s: -2 },
  { name: 'Slick Pete', animal: 'eel', w: 17, l: 8, s: 4 },
  { name: 'Easy Six', animal: 'eel', w: 9, l: 10, s: -1 },
  { name: 'Codfather', animal: 'cod', w: 26, l: 6, s: 6 },
  { name: 'Cold Streak', animal: 'cod', w: 5, l: 15, s: -5 },
  { name: 'Bad Beat', animal: 'bat', w: 13, l: 13, s: 0 },
  { name: 'Vamp', animal: 'bat', w: 16, l: 9, s: 2 },
  { name: 'Snake Eyes', animal: 'asp', w: 19, l: 11, s: 1 },
  { name: 'Hiss Hiss', animal: 'asp', w: 7, l: 7, s: -1 },
  { name: 'Boxcar', animal: 'fly', w: 11, l: 14, s: -2 },
  { name: 'Buzz Kill', animal: 'fly', w: 15, l: 6, s: 3 },
];
