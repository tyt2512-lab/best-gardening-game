// Sunpatch — garden.js
// One job: the garden's rules. Pure state, no drawing, no DOM.
// A plot holds soil moisture, an optional crop and an optional weed.
// Days advance growth, weather and weeds; coins, seeds and harvest live here.

import {
  CROPS, SEASONS, DAYS_PER_SEASON, TOTAL_DAYS, GOAL_COINS, START_COINS,
  CAN_CAPACITY, PLOTS_COLS, PLOTS_ROWS, WEATHER, WEED_CHANCE_PER_DAY,
} from './config.js';
import { makeRandom, pickWeighted } from './random.js';

export const PLOT_COUNT = PLOTS_COLS * PLOTS_ROWS;

export function seasonForDay(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return { ...SEASONS[index], dayInSeason: ((day - 1) % DAYS_PER_SEASON) + 1 };
}

export function createGarden(seed) {
  const rng = makeRandom(seed);
  const seeds = {};
  const harvest = {};
  for (const id of Object.keys(CROPS)) { seeds[id] = 0; harvest[id] = 0; }
  seeds.radish = 3;
  seeds.lettuce = 2;
  seeds.sunflower = 1;
  const state = {
    day: 1,
    coins: START_COINS,
    seeds,
    harvest,
    can: CAN_CAPACITY,
    weather: 'sunny',
    plots: [],
    log: [],
    over: false,
    won: false,
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, weeded: 0 },
    rng,
  };
  for (let i = 0; i < PLOT_COUNT; i++) {
    state.plots.push({ crop: null, moisture: 0, weed: false });
  }
  say(state, 'Welcome to Sunpatch! Plant seeds, water them, harvest, sell.');
  say(state, 'Goal: reach 400 coins by the end of Winter (Day 28).');
  return state;
}

export function say(state, text) {
  state.log.unshift({ day: state.day, text });
  if (state.log.length > 5) state.log.pop();
}

export function cropStage(crop) {
  if (!crop) return -1;
  const def = CROPS[crop.id];
  if (crop.progress >= def.growDays) return 4;
  return Math.min(3, Math.floor((crop.progress / def.growDays) * 4));
}

export function isRipe(crop) {
  return !!crop && crop.progress >= CROPS[crop.id].growDays;
}

export function harvestValue(state) {
  let total = 0;
  for (const id of Object.keys(state.harvest)) total += state.harvest[id] * CROPS[id].sellPrice;
  return total;
}

export function totalWorth(state) {
  return state.coins + harvestValue(state);
}

export function plant(state, plotIndex, cropId) {
  const plot = state.plots[plotIndex];
  if (!plot || state.over) return false;
  if (plot.crop) { say(state, 'That bed already has a crop.'); return false; }
  if (plot.weed) { say(state, 'Pull the weed first!'); return false; }
  if (state.seeds[cropId] <= 0) { say(state, `No ${CROPS[cropId].name} seeds left — buy some.`); return false; }
  state.seeds[cropId] -= 1;
  plot.crop = { id: cropId, progress: 0 };
  state.stats.planted += 1;
  say(state, `Planted ${CROPS[cropId].name}. Water it to help it grow.`);
  return true;
}

export function water(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || state.over) return false;
  if (state.can <= 0) { say(state, 'The can is empty — click the well to refill.'); return false; }
  if (plot.moisture >= 100) { say(state, 'That soil is already soaked.'); return false; }
  state.can -= 1;
  plot.moisture = 100;
  state.stats.watered += 1;
  return true;
}

export function refillCan(state) {
  if (state.over) return false;
  if (state.can >= CAN_CAPACITY) return false;
  state.can = CAN_CAPACITY;
  say(state, 'Watering can refilled at the well.');
  return true;
}

export function pullWeed(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || state.over) return false;
  if (!plot.weed) return false;
  plot.weed = false;
  state.stats.weeded += 1;
  say(state, 'Weed pulled. The bed is clear again.');
  return true;
}

export function harvest(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || state.over) return false;
  if (!isRipe(plot.crop)) return false;
  const def = CROPS[plot.crop.id];
  state.harvest[plot.crop.id] += 1;
  state.stats.harvested += 1;
  plot.crop = null;
  say(state, `Harvested a ${def.name}! Sell it from your basket.`);
  return true;
}

export function buySeed(state, cropId) {
  if (state.over) return false;
  const def = CROPS[cropId];
  if (state.coins < def.seedPrice) { say(state, `Not enough coins for ${def.name} seeds.`); return false; }
  state.coins -= def.seedPrice;
  state.seeds[cropId] += 1;
  return true;
}

export function sellAll(state) {
  if (state.over) return 0;
  const value = harvestValue(state);
  if (value <= 0) { say(state, 'Your basket is empty — nothing to sell yet.'); return 0; }
  state.coins += value;
  state.stats.earned += value;
  for (const id of Object.keys(state.harvest)) state.harvest[id] = 0;
  say(state, `Sold the harvest for ${value} coins!`);
  return value;
}

function rollWeather(state) {
  const entry = pickWeighted(state.rng, Object.values(WEATHER));
  state.weather = entry.id;
  if (entry.id === 'rain') {
    for (const plot of state.plots) plot.moisture = 100;
    say(state, 'Rain! Every bed is watered for free today.');
  }
}

function sproutWeeds(state) {
  for (const plot of state.plots) {
    if (!plot.weed && state.rng() < WEED_CHANCE_PER_DAY) {
      plot.weed = true;
    }
  }
}

export function endDay(state) {
  if (state.over) return;
  const season = seasonForDay(state.day);
  // Growth: a watered bed feeds its crop; a favourite-season crop grows double.
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    if (plot.weed) continue;
    if (plot.moisture >= 40) {
      const def = CROPS[plot.crop.id];
      const bonus = def.favourite.includes(season.id) ? 1 : 0;
      plot.crop.progress = Math.min(def.growDays, plot.crop.progress + 1 + bonus);
    }
    plot.moisture = Math.max(0, plot.moisture - 50);
  }
  state.day += 1;
  if (state.day > TOTAL_DAYS) {
    state.over = true;
    state.won = totalWorth(state) >= GOAL_COINS;
    say(state, state.won
      ? `Winter is over — ${totalWorth(state)} coins! Sunpatch thrives!`
      : `Winter is over — ${totalWorth(state)} coins. Short of the ${GOAL_COINS} goal.`);
    return;
  }
  const next = seasonForDay(state.day);
  if (next.id !== season.id) say(state, `${next.name} arrives! ${season.id === 'winter' ? '' : 'New crops love the new season.'}`);
  rollWeather(state);
  sproutWeeds(state);
}
