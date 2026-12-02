// Sunpatch — input.js
// One job: turn mouse and keyboard into garden actions.
// Click a bed with the hand to weed or harvest, with the can to water,
// with a seed to plant; click the well to refill; keys 1-8 pick tools.

import { CROP_ORDER } from './config.js';
import { bedRect, wellRect, spawnBurst, spawnFloatText } from './render.js';
import { cropStage, isRipe } from './garden.js';
import { sfx } from './audio.js';

function pointInRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function attachInput(canvas, state, ui, actions) {
  function canvasPoint(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function plotAt(x, y) {
    for (let i = 0; i < state.plots.length; i++) {
      if (pointInRect(x, y, bedRect(i))) return i;
    }
    return -1;
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = canvasPoint(e);
    ui.mouse = { x: p.x, y: p.y, inside: true };
    ui.hoverPlot = plotAt(p.x, p.y);
    ui.hoverWell = pointInRect(p.x, p.y, wellRect());
    canvas.style.cursor = ui.hoverPlot >= 0 || ui.hoverWell ? 'pointer' : 'default';
  });
  canvas.addEventListener('mouseleave', () => {
    ui.mouse.inside = false;
    ui.hoverPlot = -1;
    ui.hoverWell = false;
  });

  canvas.addEventListener('click', (e) => {
    if (state.over) return;
    const p = canvasPoint(e);
    if (pointInRect(p.x, p.y, wellRect())) {
      if (actions.onRefill()) sfx.water();
      else sfx.error();
      return;
    }
    const i = plotAt(p.x, p.y);
    if (i < 0) return;
    const plot = state.plots[i];
    const r = bedRect(i);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    // A ripe crop is always harvested on click, whatever the tool.
    if (plot.crop && isRipe(plot.crop)) {
      if (actions.onHarvest(i)) {
        sfx.harvest();
        spawnBurst(cx, cy, 'coin');
        spawnFloatText(cx, cy - 40, '+harvest', '#ffd94d');
      }
      return;
    }
    if (ui.tool === 'can') {
      if (actions.onWater(i)) {
        sfx.water();
        spawnBurst(cx, cy - 10, 'water');
      } else sfx.error();
    } else if (ui.tool === 'hand') {
      if (plot.weed) {
        if (actions.onWeed(i)) { sfx.weed(); spawnBurst(cx, cy, 'leaf'); }
      } else if (plot.crop) {
        const stage = cropStage(plot.crop);
        actions.onInspect(i, stage);
      }
    } else if (ui.tool.startsWith('seed:')) {
      const cropId = ui.tool.slice(5);
      if (actions.onPlant(i, cropId)) {
        sfx.plant();
        spawnBurst(cx, cy, 'leaf');
      } else sfx.error();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.key === '1') actions.onSelectTool('hand');
    else if (e.key === '2') actions.onSelectTool('can');
    else if (e.key >= '3' && e.key <= '8') {
      const cropId = CROP_ORDER[Number(e.key) - 3];
      if (cropId) actions.onSelectSeed(cropId);
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      actions.onEndDay();
    } else if (e.key === 'r' || e.key === 'R') {
      if (actions.onRefill()) sfx.water();
    } else if (e.key === 's' || e.key === 'S') {
      actions.onSell();
    }
  });
}
