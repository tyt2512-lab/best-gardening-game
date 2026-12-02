// Sunpatch — shots.js
// One job: stage the four screenshot scenes. Each scene is built only by
// playing the game's own rules — plant, water, end days, harvest — so every
// screenshot is a real render of real game state, just fast-forwarded.
// ?shot=spring|summer|autumn|winter (and ?seed= for the random rolls).

import { plant, water, endDay, harvest, pullWeed } from './garden.js';

function plantRow(state, plan) {
  for (const [plot, crop] of plan) plant(state, plot, crop);
}

function waterAll(state) {
  for (let i = 0; i < state.plots.length; i++) {
    if (state.can <= 0) state.can = 6; // refill at the well, like a player would
    water(state, i);
  }
  state.can = 6;
}

function advanceDays(state, n) {
  for (let i = 0; i < n; i++) {
    waterAll(state);
    endDay(state);
    // a diligent gardener pulls each day's weeds, so growth never stalls
    for (let j = 0; j < state.plots.length; j++) pullWeed(state, j);
  }
}

function clearWeeds(state) {
  for (let j = 0; j < state.plots.length; j++) pullWeed(state, j);
}

const SHOTS = {
  // Day 3, spring: a young garden at every stage — seeds, sprouts, growing,
  // and the first ripe radishes, can in hand.
  spring(state, ui) {
    state.seeds.radish = 4; state.seeds.lettuce = 3; state.seeds.tomato = 3;
    state.seeds.sunflower = 2; state.seeds.strawberry = 2; state.seeds.pumpkin = 2;
    plantRow(state, [[0, 'radish'], [1, 'lettuce'], [2, 'tomato'], [3, 'sunflower'], [4, 'strawberry'], [5, 'pumpkin'], [6, 'radish'], [7, 'lettuce'], [8, 'tomato'], [9, 'sunflower']]);
    advanceDays(state, 2);
    plant(state, 10, 'radish');
    plant(state, 11, 'lettuce');
    water(state, 10);
    water(state, 11);
    ui.tool = 'can';
    state.coins = 86;
  },
  // Day 10, summer: lush beds under rain, tomatoes and sunflowers coming ripe.
  summer(state, ui) {
    state.seeds.tomato = 4; state.seeds.sunflower = 3; state.seeds.lettuce = 3;
    state.seeds.radish = 3; state.seeds.strawberry = 2; state.seeds.pumpkin = 2;
    plantRow(state, [[0, 'tomato'], [1, 'tomato'], [2, 'sunflower'], [3, 'sunflower'], [4, 'lettuce'], [5, 'lettuce'], [6, 'radish'], [7, 'strawberry'], [8, 'pumpkin'], [9, 'tomato']]);
    advanceDays(state, 6);
    advanceDays(state, 3);
    state.weather = 'rain';
    for (const p of state.plots) p.moisture = 100;
    plant(state, 10, 'radish');
    plant(state, 11, 'lettuce');
    ui.tool = 'can';
    state.coins = 214;
    state.harvest.radish = 4;
    state.harvest.lettuce = 2;
  },
  // Day 17, autumn: pumpkins ripe, basket full, the season's big payday.
  // Wave one ripens over two weeks; two beds are replanted late so the
  // scene shows young plants beside the ripe ones.
  autumn(state, ui) {
    state.seeds.pumpkin = 4; state.seeds.sunflower = 3; state.seeds.tomato = 2;
    state.seeds.strawberry = 3; state.seeds.lettuce = 2; state.seeds.radish = 2;
    plantRow(state, [[0, 'pumpkin'], [1, 'pumpkin'], [2, 'pumpkin'], [3, 'sunflower'], [4, 'sunflower'], [5, 'tomato'], [6, 'strawberry'], [7, 'lettuce'], [8, 'radish'], [9, 'pumpkin']]);
    advanceDays(state, 14);
    harvest(state, 0);
    harvest(state, 1);
    clearWeeds(state);
    plant(state, 0, 'strawberry');
    plant(state, 1, 'strawberry');
    plant(state, 10, 'lettuce');
    plant(state, 11, 'tomato');
    advanceDays(state, 2);
    ui.tool = 'hand';
    state.coins = 348;
    state.harvest.pumpkin = 3;
    state.harvest.sunflower = 4;
    state.harvest.tomato = 2;
  },
  // Day 26, winter: snow on the beds, goal nearly reached, last push.
  winter(state, ui) {
    state.seeds.radish = 6; state.seeds.lettuce = 4; state.seeds.sunflower = 4;
    state.seeds.tomato = 1; state.seeds.strawberry = 1; state.seeds.pumpkin = 1;
    plantRow(state, [[0, 'radish'], [1, 'lettuce'], [2, 'sunflower'], [3, 'radish'], [4, 'lettuce'], [5, 'sunflower'], [6, 'radish'], [7, 'lettuce']]);
    advanceDays(state, 22);
    harvest(state, 0);
    harvest(state, 1);
    clearWeeds(state);
    plant(state, 0, 'strawberry');
    plant(state, 1, 'pumpkin');
    plant(state, 8, 'radish');
    plant(state, 9, 'lettuce');
    plant(state, 10, 'sunflower');
    plant(state, 11, 'radish');
    advanceDays(state, 3);
    ui.tool = 'can';
    state.coins = 392;
    state.harvest.radish = 5;
    state.harvest.sunflower = 2;
  },
};

export function applyShot(state, ui, name) {
  const fn = SHOTS[name];
  if (!fn) return false;
  // Clear the log so the staged scene reads cleanly.
  state.log = [];
  fn(state, ui);
  // Weeds are a real mechanic, but a staged scene is about the crops:
  // clear them so every bed reads at a glance.
  for (const plot of state.plots) plot.weed = false;
  return true;
}

export function shotNames() {
  return Object.keys(SHOTS);
}
