// Seeded showcase states for screenshots (?demo=cover|bite|shop|dusk).
// Each one fills the real game state and renders through the normal pipeline,
// so a screenshot is the game itself mid-play, never a mock-up.
import { SPECIES } from './fish.js';
import { WATER_Y } from './world.js';

function entry(id, kg, value) {
  return { species: SPECIES.find((s) => s.id === id), kg, value, trophy: false };
}

const COVER_LOG = [
  entry('sunperch', 0.84, 12), entry('embertrout', 1.62, 49), entry('moonminnow', 0.31, 7),
  entry('glasspike', 2.28, 109), entry('sunperch', 1.02, 14), entry('giltarrow', 1.47, 176),
];

function fillLog(g, log, money) {
  g.log = log.slice();
  g.caught = log.length;
  g.worth = log.reduce((s, c) => s + c.value, 0);
  g.money = money;
  g.streak = 4; g.bestStreak = 4;
}

export function applyDemo(g, name) {
  g.demo = name;
  if (name === 'cover') {
    // Golden hour, mid-reel: an Ember Trout leaping on the line, tension in
    // the green, six fish already in the log.
    g.day01 = 0.79;
    fillLog(g, COVER_LOG, 64);
    g.baitIndex = 1; g.baitStock = [9, 7, 4]; g.rodLevel = 2; g.lineLevel = 2;
    g.mode = 'reel';
    g.hooked = { species: SPECIES[2], kg: 1.9, value: 57, stamina: 0.45, surge: 0, surgeTimer: 2 };
    g.fishPos = { x: 618, y: WATER_Y - 26 };
    g.fishLeap = true;
    g.tension = 0.52;
    g.reelProgress = 0.58;
    g.message = 'Hold to reel — keep the tension in the green!';
    g.splashAt(618, WATER_Y, 26);
  } else if (name === 'bite') {
    // Morning: bobber down, "!" up, a Glass Pike shadow under the bait.
    g.day01 = 0.3;
    fillLog(g, COVER_LOG.slice(0, 3), 38);
    g.baitIndex = 0; g.baitStock = [11, 5, 3];
    g.mode = 'bite';
    g.bobber = { x: 646, y: WATER_Y + 7 };
    g.biteTimer = 0.85;
    g.pendingSpecies = SPECIES[3];
    g.shadows = [
      { species: SPECIES[3], x: 646, y: WATER_Y + 52, len: 120, dir: -1, speed: 0, phase: 1.2 },
      { species: SPECIES[0], x: 470, y: WATER_Y + 120, len: 74, dir: 1, speed: 0, phase: 3.1 },
      { species: SPECIES[1], x: 790, y: WATER_Y + 90, len: 56, dir: -1, speed: 0, phase: 5.0 },
    ];
    g.message = 'A bite! Click or press Space to hook it!';
    g.splashAt(646, WATER_Y, 16);
  } else if (name === 'shop') {
    // The rare catch card over the lake, shop stocked, log full of value.
    g.day01 = 0.55;
    fillLog(g, [...COVER_LOG, entry('lanterncat', 3.84, 169)], 142);
    g.baitIndex = 2; g.baitStock = [6, 5, 8]; g.rodLevel = 3; g.lineLevel = 2;
    g.mode = 'caught';
    g.lastCatch = { species: SPECIES[4], kg: 3.84, value: 169, trophy: true };
    g.message = 'A Lantern Catfish! Sell the catch or upgrade your gear.';
  } else if (name === 'dusk') {
    // Last light: lantern lit on the dock, a fish on the line close in.
    g.day01 = 0.965;
    fillLog(g, [...COVER_LOG, entry('lanterncat', 2.9, 128), entry('embertrout', 2.1, 63)], 96);
    g.baitIndex = 2; g.baitStock = [4, 3, 5]; g.rodLevel = 3; g.lineLevel = 3;
    g.mode = 'reel';
    g.hooked = { species: SPECIES[4], kg: 3.2, value: 141, stamina: 0.3, surge: 0, surgeTimer: 2 };
    g.fishPos = { x: 452, y: WATER_Y + 4 };
    g.fishLeap = false;
    g.tension = 0.44;
    g.reelProgress = 0.78;
    g.message = 'Dusk bite by lantern light — nearly landed!';
    g.splashAt(452, WATER_Y, 20);
  }
  g.palette = null; // recomputed by the main loop from day01
  return g;
}
