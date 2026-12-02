// Sunpatch — hud.js
// One job: the DOM panels around the canvas — top bar, season calendar,
// tool belt, seed shop, harvest basket, message log and the end screen.
// It reads game state and calls back into main.js; it never owns the rules.

import { CROPS, CROP_ORDER, SEASONS, GOAL_COINS, TOTAL_DAYS, CAN_CAPACITY } from './config.js';
import { seasonForDay, harvestValue, totalWorth } from './garden.js';

const WEATHER_ICON = { sunny: '☀️', cloudy: '⛅', rain: '🌧️' };

function el(id) { return document.getElementById(id); }

export function buildHud(handlers) {
  // Season calendar: one cell per day, coloured by its season.
  const cal = el('calendar');
  cal.innerHTML = '';
  SEASONS.forEach((season) => {
    const group = document.createElement('div');
    group.className = 'cal-group';
    const label = document.createElement('div');
    label.className = 'cal-label';
    label.textContent = season.name;
    group.appendChild(label);
    const days = document.createElement('div');
    days.className = 'cal-days';
    for (let d = 1; d <= season.days; d++) {
      const dayNum = SEASONS.indexOf(season) * season.days + d;
      const cell = document.createElement('div');
      cell.className = 'cal-day';
      cell.dataset.day = String(dayNum);
      cell.style.background = season.color;
      cell.textContent = String(d);
      days.appendChild(cell);
    }
    group.appendChild(days);
    cal.appendChild(group);
  });

  // Tool belt: hand and watering can.
  const tools = el('tools');
  tools.innerHTML = '';
  const toolDefs = [
    { id: 'hand', icon: '✋', name: 'Hand', hint: 'pull weeds · harvest (1)' },
    { id: 'can', icon: '🚿', name: 'Watering can', hint: 'water a bed (2)' },
  ];
  for (const t of toolDefs) {
    const b = document.createElement('button');
    b.className = 'tool';
    b.dataset.tool = t.id;
    b.innerHTML = `<span class="tool-icon">${t.icon}</span><span class="tool-name">${t.name}</span><span class="tool-hint">${t.hint}</span>`;
    b.addEventListener('click', () => handlers.onTool(t.id));
    tools.appendChild(b);
  }
  const gauge = document.createElement('div');
  gauge.className = 'can-gauge';
  gauge.innerHTML = `<span>Can</span><div class="gauge"><div id="can-fill" class="gauge-fill"></div></div><span id="can-text"></span>`;
  tools.appendChild(gauge);

  // Seed shop: one card per crop, click to select, Buy to buy one more.
  const shop = el('seeds');
  shop.innerHTML = '';
  for (const id of CROP_ORDER) {
    const c = CROPS[id];
    const card = document.createElement('div');
    card.className = 'seed-card';
    card.dataset.crop = id;
    card.innerHTML = `
      <div class="seed-emoji">${c.emoji}</div>
      <div class="seed-info">
        <div class="seed-name">${c.name}</div>
        <div class="seed-meta">${c.growDays} days · sells ${c.sellPrice}🪙 · ♥ ${c.favourite.join('/')}</div>
        <div class="seed-blurb">${c.blurb}</div>
      </div>
      <div class="seed-side">
        <div class="seed-count" id="seed-count-${id}">0</div>
        <button class="buy-btn" data-buy="${id}">Buy ${c.seedPrice}🪙</button>
      </div>`;
    card.addEventListener('click', (e) => {
      if (e.target.closest('[data-buy]')) return;
      handlers.onSelectSeed(id);
    });
    card.querySelector('[data-buy]').addEventListener('click', () => handlers.onBuySeed(id));
    shop.appendChild(card);
  }

  el('end-day').addEventListener('click', handlers.onEndDay);
  el('sell-all').addEventListener('click', handlers.onSell);
  el('restart').addEventListener('click', handlers.onRestart);
  el('help-btn').addEventListener('click', () => el('help').classList.toggle('open'));
}

export function updateHud(state, ui) {
  const season = seasonForDay(state.day);
  el('day-label').textContent = state.over ? 'Season over' : `Day ${state.day} / ${TOTAL_DAYS}`;
  el('season-label').textContent = season.name;
  el('season-label').style.background = season.color;
  el('weather-label').textContent = `${WEATHER_ICON[state.weather]} ${state.weather[0].toUpperCase()}${state.weather.slice(1)}`;
  el('coins-label').textContent = `🪙 ${state.coins}`;
  const worth = totalWorth(state);
  el('goal-fill').style.width = `${Math.min(100, (worth / GOAL_COINS) * 100)}%`;
  el('goal-text').textContent = `Goal ${worth} / ${GOAL_COINS} coins`;

  document.querySelectorAll('.cal-day').forEach((cell) => {
    const d = Number(cell.dataset.day);
    cell.classList.toggle('today', d === state.day && !state.over);
    cell.classList.toggle('past', d < state.day);
  });

  document.querySelectorAll('.tool').forEach((b) => {
    b.classList.toggle('selected', b.dataset.tool === ui.tool);
  });
  el('can-fill').style.width = `${(state.can / CAN_CAPACITY) * 100}%`;
  el('can-text').textContent = `${state.can}/${CAN_CAPACITY}`;
  el('can-fill').classList.toggle('empty', state.can === 0);

  for (const id of CROP_ORDER) {
    const count = el(`seed-count-${id}`);
    if (count) count.textContent = `×${state.seeds[id]}`;
    const card = document.querySelector(`.seed-card[data-crop="${id}"]`);
    if (card) {
      card.classList.toggle('selected', ui.tool === `seed:${id}`);
      card.classList.toggle('empty', state.seeds[id] === 0);
    }
  }

  const basket = el('harvest-list');
  const value = harvestValue(state);
  const rows = CROP_ORDER.filter((id) => state.harvest[id] > 0)
    .map((id) => `<div class="harvest-row"><span>${CROPS[id].emoji} ${CROPS[id].name}</span><span>×${state.harvest[id]} · ${state.harvest[id] * CROPS[id].sellPrice}🪙</span></div>`)
    .join('');
  basket.innerHTML = rows || '<div class="harvest-empty">Basket empty — harvest a ripe crop.</div>';
  el('harvest-value').textContent = value > 0 ? `Worth ${value}🪙` : '';
  el('sell-all').disabled = value <= 0 || state.over;
  el('end-day').disabled = state.over;

  const log = el('log');
  log.innerHTML = state.log.map((m) => `<div><b>Day ${m.day}</b> — ${m.text}</div>`).join('');
}

export function showEnd(state) {
  const overlay = el('overlay');
  const worth = totalWorth(state);
  el('end-title').textContent = state.won ? '🌻 Sunpatch thrives!' : '🍂 Season over';
  el('end-body').innerHTML = `
    <p>You finished with <b>${worth} coins</b> of garden worth
    (${state.coins} coins + ${harvestValue(state)}🪙 still in the basket).</p>
    <p>Planted ${state.stats.planted} · watered ${state.stats.watered} ·
    harvested ${state.stats.harvested} · weeds pulled ${state.stats.weeded} ·
    earned ${state.stats.earned}🪙 from sales.</p>
    <p>${state.won ? `Goal reached: ${GOAL_COINS} coins!` : `The goal was ${GOAL_COINS} coins — plant faster crops and water every day to get there.`}</p>`;
  overlay.classList.add('show');
}
