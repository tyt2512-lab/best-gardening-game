// Sunpatch — main.js
// One job: wire the garden together. Read the URL (?seed, ?shot, ?selftest),
// build state + HUD + input, run the frame loop, and expose a small debug
// handle (window.__sunpatch) so a play-test can drive the real game.

import { CROPS, STAGE_NAMES } from './config.js';
import {
  createGarden, plant, water, refillCan, pullWeed, harvest, buySeed,
  sellAll, endDay, seasonForDay, cropStage, isRipe,
} from './garden.js';
import { drawGarden, VIEW_W, VIEW_H } from './render.js';
import { buildHud, updateHud, showEnd } from './hud.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';
import { randomSeed } from './random.js';
import { sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? randomSeed());
const state = createGarden(seed);
const canvas = document.getElementById('garden');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const ui = {
  tool: 'can',
  mouse: { x: 0, y: 0, inside: false },
  hoverPlot: -1,
  hoverWell: false,
  time: 0,
  dirty: true,
};

function markDirty() { ui.dirty = true; }

const actions = {
  onPlant(i, cropId) { const ok = plant(state, i, cropId); if (ok) markDirty(); return ok; },
  onWater(i) { const ok = water(state, i); if (ok) markDirty(); return ok; },
  onHarvest(i) { const ok = harvest(state, i); if (ok) markDirty(); return ok; },
  onWeed(i) { const ok = pullWeed(state, i); if (ok) markDirty(); return ok; },
  onRefill() { const ok = refillCan(state); if (ok) markDirty(); return ok; },
  onEndDay() {
    if (state.over) return;
    endDay(state);
    sfx.day();
    markDirty();
    if (state.over) {
      showEnd(state);
      if (state.won) sfx.win();
    }
  },
  onSell() {
    const value = sellAll(state);
    if (value > 0) { sfx.coin(); markDirty(); }
    return value;
  },
  onSelectTool(tool) { ui.tool = tool; markDirty(); },
  onSelectSeed(cropId) {
    ui.tool = `seed:${cropId}`;
    markDirty();
  },
  onBuySeed(cropId) {
    if (buySeed(state, cropId)) { sfx.coin(); markDirty(); }
    else sfx.error();
  },
  onInspect(i, stage) {
    const plot = state.plots[i];
    const def = CROPS[plot.crop.id];
    const season = seasonForDay(state.day);
    const fav = def.favourite.includes(season.id) ? ' — loves this season!' : '';
    state.log.unshift({ day: state.day, text: `${def.name}: ${STAGE_NAMES[stage]}. Soil ${plot.moisture >= 40 ? 'moist' : 'dry'}.${fav}` });
    if (state.log.length > 5) state.log.pop();
    markDirty();
  },
  onRestart() { location.search = ''; },
};

buildHud(actions);
attachInput(canvas, state, ui, actions);

const shot = params.get('shot');
if (shot) applyShot(state, ui, shot);
markDirty();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  ui.time += dt;
  drawGarden(ctx, state, ui, dt);
  if (ui.dirty) { updateHud(state, ui); ui.dirty = false; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- self-test (?selftest=1): pure-logic checks, no DOM needed ----
export function runSelfTest() {
  const results = [];
  const check = (name, fn) => {
    try { results.push([name, !!fn()]); }
    catch { results.push([name, false]); }
  };
  const fresh = () => createGarden(7);
  check('plant uses a seed and grows a crop', () => {
    const g = fresh(); const before = g.seeds.radish;
    return plant(g, 0, 'radish') && g.seeds.radish === before - 1 && g.plots[0].crop?.id === 'radish';
  });
  check('planting on an occupied bed fails', () => {
    const g = fresh(); plant(g, 0, 'radish');
    return plant(g, 0, 'lettuce') === false && g.plots[0].crop.id === 'radish';
  });
  check('watering soaks the soil and spends one can unit', () => {
    const g = fresh(); const can = g.can;
    return water(g, 0) && g.plots[0].moisture === 100 && g.can === can - 1;
  });
  check('watering with an empty can fails', () => {
    const g = fresh(); g.can = 0;
    return water(g, 0) === false && g.plots[0].moisture === 0;
  });
  check('a watered crop grows a stage overnight', () => {
    const g = fresh(); buySeed(g, 'tomato'); plant(g, 0, 'tomato'); water(g, 0);
    const before = cropStage(g.plots[0].crop);
    endDay(g);
    return cropStage(g.plots[0].crop) > before;
  });
  check('a dry crop does not grow overnight', () => {
    const g = fresh(); buySeed(g, 'tomato'); plant(g, 0, 'tomato');
    const before = cropStage(g.plots[0].crop);
    endDay(g);
    return cropStage(g.plots[0].crop) === before;
  });
  check('a favourite-season crop grows double when watered', () => {
    const g = fresh(); // day 1 is spring; radish loves spring
    plant(g, 0, 'radish'); water(g, 0);
    endDay(g);
    return g.plots[0].crop.progress === 2;
  });
  check('a ripe crop harvests into the basket', () => {
    const g = fresh(); plant(g, 0, 'radish'); water(g, 0); endDay(g);
    return isRipe(g.plots[0].crop) && harvest(g, 0) && g.harvest.radish === 1 && g.plots[0].crop === null;
  });
  check('sellAll turns the basket into coins', () => {
    const g = fresh(); g.harvest.radish = 2; const coins = g.coins;
    return sellAll(g) === 16 && g.coins === coins + 16 && g.harvest.radish === 0;
  });
  check('buySeed costs coins and adds a seed', () => {
    const g = fresh(); const coins = g.coins; const n = g.seeds.pumpkin;
    return buySeed(g, 'pumpkin') && g.coins === coins - 12 && g.seeds.pumpkin === n + 1;
  });
  check('a weed blocks planting until pulled', () => {
    const g = fresh(); g.plots[0].weed = true;
    const blocked = plant(g, 0, 'radish') === false;
    return blocked && pullWeed(g, 0) && plant(g, 0, 'radish');
  });
  check('the game ends after day 28 with a consistent verdict', () => {
    const g = fresh();
    for (let i = 0; i < 28; i++) endDay(g);
    return g.over === true && g.day === 29 && g.won === (g.coins >= 400);
  });
  check('seasons map to the right days', () => {
    return seasonForDay(1).id === 'spring' && seasonForDay(8).id === 'summer'
      && seasonForDay(15).id === 'autumn' && seasonForDay(22).id === 'winter'
      && seasonForDay(28).id === 'winter';
  });
  check('refilling the can restores it', () => {
    const g = fresh(); g.can = 0;
    return refillCan(g) && g.can === 6;
  });
  return results;
}

if (params.get('selftest') === '1') {
  const results = runSelfTest();
  const passed = results.filter(([, ok]) => ok).length;
  const box = document.getElementById('selftest');
  box.style.display = 'block';
  box.innerHTML = `<h2>Self-test ${passed}/${results.length}</h2>` + results.map(([n, ok]) => `<div>${ok ? 'PASS' : 'FAIL'} — ${n}</div>`).join('');
  document.title = `SELFTEST ${passed}/${results.length}`;
  window.__selftest = { passed, total: results.length, results };
}

// Debug handle for the play-test driver: the real game, nothing staged.
window.__sunpatch = { state, ui, actions, runSelfTest, applyShot };
