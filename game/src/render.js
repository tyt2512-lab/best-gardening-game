// Sunpatch — render.js
// One job: draw the garden on the canvas. Beds, soil, crops at every stage,
// the well, weather, the watering-can cursor and little celebration bursts.
// It never changes game state; it only reads it.

import { CROPS, SEASONS } from './config.js';
import { cropStage, isRipe, seasonForDay } from './garden.js';

export const VIEW_W = 840;
export const VIEW_H = 560;

const BED = { x0: 28, y0: 78, w: 184, h: 132, gx: 16, gy: 18 };
const WELL = { x: 66, y: 40, r: 26 };

export function bedRect(index) {
  const col = index % 4;
  const row = Math.floor(index / 4);
  return {
    x: BED.x0 + col * (BED.w + BED.gx),
    y: BED.y0 + row * (BED.h + BED.gy),
    w: BED.w,
    h: BED.h,
  };
}

export function wellRect() {
  return { x: WELL.x - WELL.r, y: WELL.y - WELL.r, w: WELL.r * 2, h: WELL.r * 2 };
}

const particles = [];

export function spawnBurst(x, y, kind) {
  const colors = kind === 'water' ? ['#6ec6ff', '#4aa3df', '#bfe6ff']
    : kind === 'coin' ? ['#ffd94d', '#f2b705', '#fff3b0']
      : ['#a5e08a', '#7bc96f', '#e8ffd9'];
  for (let i = 0; i < 14; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 160,
      vy: -Math.random() * 140 - 30,
      life: 0.7 + Math.random() * 0.4,
      age: 0,
      color: colors[i % colors.length],
      size: 2 + Math.random() * 3,
    });
  }
}

export function spawnFloatText(x, y, text, color) {
  particles.push({ x, y, vx: 0, vy: -42, life: 1.1, age: 0, text, color, size: 15 });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLeaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCrop(ctx, crop, cx, cy, stage, time, ripe) {
  const def = CROPS[crop.id];
  const bob = ripe ? Math.sin(time * 5) * 2 : 0;
  const s = 0.55 + stage * 0.22; // plants grow with their stage
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(s, s);
  if (stage === 0) {
    // just seeds: three little dots in the soil
    ctx.fillStyle = '#f5e6c8';
    for (const [dx, dy] of [[-14, 0], [0, 4], [14, -2]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (crop.id === 'radish') {
    drawLeaf(ctx, 0, -6, 26, -0.5, '#5da244');
    drawLeaf(ctx, 0, -6, 26, 0.5, '#6db356');
    drawLeaf(ctx, 0, -10, 24, 0, '#4d8a3a');
    if (stage >= 2) {
      ctx.fillStyle = '#e2607a';
      ctx.beginPath(); ctx.ellipse(0, 8, 13, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f28ba0';
      ctx.beginPath(); ctx.ellipse(-4, 4, 5, 7, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.id === 'lettuce') {
    for (const [a, l] of [[-0.9, 26], [-0.45, 30], [0, 32], [0.45, 30], [0.9, 26]]) {
      drawLeaf(ctx, 0, 2, l, a, stage >= 3 ? '#8fd07e' : '#6db356');
    }
    ctx.fillStyle = '#a8e39a';
    ctx.beginPath(); ctx.arc(0, -2, 10 + stage * 2, 0, Math.PI * 2); ctx.fill();
  } else if (crop.id === 'tomato') {
    ctx.strokeStyle = '#4d8a3a';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.quadraticCurveTo(4, -8, 0, -26); ctx.stroke();
    drawLeaf(ctx, 0, -8, 18, -0.7, '#5da244');
    drawLeaf(ctx, 0, -16, 18, 0.7, '#6db356');
    const fruits = stage >= 4 ? 3 : stage >= 3 ? 2 : stage >= 2 ? 1 : 0;
    const spots = [[-11, -4], [11, -10], [0, 6]];
    for (let i = 0; i < fruits; i++) {
      ctx.fillStyle = '#e05252';
      ctx.beginPath(); ctx.arc(spots[i][0], spots[i][1], 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff8a7a';
      ctx.beginPath(); ctx.arc(spots[i][0] - 2, spots[i][1] - 3, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.id === 'sunflower') {
    ctx.strokeStyle = '#4d8a3a';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(0, -22); ctx.stroke();
    drawLeaf(ctx, 0, 2, 18, -0.8, '#5da244');
    const petals = stage >= 4 ? 10 : stage >= 3 ? 7 : stage >= 2 ? 4 : 0;
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2;
      ctx.fillStyle = '#f2b705';
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 13, -24 + Math.sin(a) * 13, 8, 4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    if (petals > 0) {
      ctx.fillStyle = '#7a4a21';
      ctx.beginPath(); ctx.arc(0, -24, 8, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.id === 'strawberry') {
    for (const [a, l] of [[-1, 22], [-0.5, 26], [0, 28], [0.5, 26], [1, 22]]) {
      drawLeaf(ctx, 0, 4, l, a, '#5da244');
    }
    const berries = stage >= 4 ? 4 : stage >= 3 ? 3 : stage >= 2 ? 1 : 0;
    const spots = [[-12, 2], [12, 0], [-4, 10], [8, 10]];
    for (let i = 0; i < berries; i++) {
      ctx.fillStyle = '#ef5b7a';
      ctx.beginPath(); ctx.arc(spots[i][0], spots[i][1], 6, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.id === 'pumpkin') {
    ctx.strokeStyle = '#4d8a3a';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.quadraticCurveTo(-14, 2, -20, -8); ctx.stroke();
    drawLeaf(ctx, -8, 0, 20, -0.6, '#5da244');
    drawLeaf(ctx, 8, -2, 20, 0.6, '#6db356');
    if (stage >= 2) {
      const r = 8 + stage * 4;
      ctx.fillStyle = '#ef8f2e';
      ctx.beginPath(); ctx.arc(6, 8, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d97a1e';
      ctx.lineWidth = 2;
      for (const off of [-r * 0.4, 0, r * 0.4]) {
        ctx.beginPath(); ctx.moveTo(6 + off, 8 - r * 0.8); ctx.quadraticCurveTo(6 + off, 8, 6 + off, 8 + r * 0.8); ctx.stroke();
      }
    }
  }
  ctx.restore();
  if (ripe) {
    // sparkle so a ripe crop is obvious at a glance, under the plant so it
    // never covers a tall flower
    ctx.save();
    ctx.translate(cx, cy + 50);
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('READY!', 0, 0);
    ctx.restore();
  }
}

function drawWeed(ctx, cx, cy, time) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#3f6b2f';
  ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i++) {
    const sway = Math.sin(time * 2 + i) * 2;
    ctx.beginPath();
    ctx.moveTo(i * 7, 10);
    ctx.quadraticCurveTo(i * 7 + sway, -8, i * 9 + sway, -20 - Math.abs(i) * -3);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', 0, -26);
  ctx.restore();
}

function drawWell(ctx, canFull, hovered, time) {
  ctx.save();
  ctx.translate(WELL.x, WELL.y);
  if (hovered) {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(0, 0, WELL.r + 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#9aa3ab';
  ctx.beginPath(); ctx.arc(0, 0, WELL.r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7c868e';
  ctx.beginPath(); ctx.arc(0, 0, WELL.r - 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4aa3df';
  ctx.beginPath(); ctx.arc(0, 0, WELL.r - 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.ellipse(-6, -8, 8, 4, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#333';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WELL — click to refill the can', WELL.r + 12, 5);
  if (!canFull) {
    ctx.fillStyle = '#e05252';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('CAN EMPTY!', WELL.r + 12, 22);
  }
  ctx.restore();
}

function drawCanCursor(ctx, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.25 + Math.sin(time * 3) * 0.05);
  ctx.fillStyle = '#5b8fd6';
  ctx.beginPath(); ctx.roundRect(-16, -8, 30, 16, 5); ctx.fill();
  ctx.fillStyle = '#4a7ab8';
  ctx.beginPath(); ctx.moveTo(14, -4); ctx.lineTo(26, -12); ctx.lineTo(26, 2); ctx.lineTo(14, 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6ec6ff';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(28 + i * 3, 6 + i * 4, 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#4a7ab8';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(-16, 0, 7, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  ctx.restore();
}

export function drawGarden(ctx, state, ui, dt) {
  const season = seasonForDay(state.day);
  const time = ui.time;

  // grass
  const grass = state.day > 21 ? '#b9c98f' : season.id === 'winter' ? '#c3d2c0' : '#a9d18e';
  ctx.fillStyle = grass;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // soft seasonal wash
  if (season.id === 'autumn') { ctx.fillStyle = 'rgba(224,123,57,0.07)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  if (season.id === 'winter') { ctx.fillStyle = 'rgba(168,200,232,0.16)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }

  drawWell(ctx, state.can > 0, ui.hoverWell, time);

  // beds
  state.plots.forEach((plot, i) => {
    const r = bedRect(i);
    const hovered = ui.hoverPlot === i;
    ctx.save();
    if (hovered) {
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 14);
      ctx.fill();
    }
    const moist = plot.moisture >= 40;
    ctx.fillStyle = moist ? '#5f3d26' : '#8a5a3b';
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.strokeStyle = moist ? '#4a2f1d' : '#6e4527';
    ctx.lineWidth = 3;
    ctx.stroke();
    // furrows
    ctx.strokeStyle = moist ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 2;
    for (let f = 1; f <= 3; f++) {
      const y = r.y + (r.h / 4) * f;
      ctx.beginPath(); ctx.moveTo(r.x + 10, y); ctx.lineTo(r.x + r.w - 10, y); ctx.stroke();
    }
    if (moist && season.id !== 'winter') {
      ctx.fillStyle = 'rgba(110,198,255,0.5)';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('💧 moist', r.x + r.w - 8, r.y + 16);
    }
    if (season.id === 'winter') {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      roundRect(ctx, r.x + 4, r.y + 4, r.w - 8, 12, 6);
      ctx.fill();
    }
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2 + 8;
    if (plot.weed) drawWeed(ctx, cx, cy, time);
    if (plot.crop) {
      const stage = cropStage(plot.crop);
      drawCrop(ctx, plot.crop, cx, cy, stage, time, isRipe(plot.crop));
    }
    ctx.restore();
  });

  // rain
  if (state.weather === 'rain') {
    ctx.save();
    ctx.strokeStyle = 'rgba(120,170,220,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const x = ((i * 173 + time * 320) % (VIEW_W + 40)) - 20;
      const y = ((i * 97 + time * 520) % (VIEW_H + 40)) - 20;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 16); ctx.stroke();
    }
    ctx.restore();
  }

  // particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;
    if (p.age >= p.life) { particles.splice(i, 1); continue; }
    const fade = 1 - p.age / p.life;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    ctx.save();
    ctx.globalAlpha = fade;
    if (p.text) {
      ctx.fillStyle = p.color || '#fff';
      ctx.font = `bold ${p.size}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(p.text, p.x, p.y);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // watering-can cursor
  if (ui.tool === 'can' && ui.mouse.inside && ui.hoverPlot >= 0) {
    drawCanCursor(ctx, ui.mouse.x, ui.mouse.y, time);
  }
}
