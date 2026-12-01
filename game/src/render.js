// render.js — everything the player sees, drawn on one canvas.
// The beds are the hero: big, readable, crops recognisable at every stage.
// Panels stay quiet so the garden, the watering can and the calendar read first.

import { CROPS, growthStage, isReady, sellPrice } from './crops.js';
import { SEASONS, seasonOf, weatherOf, weatherLabel, GOAL_COINS } from './seasons.js';
import { ROWS, COLS, TANK_MAX, plotAt, goalProgress } from './world.js';

export const W = 1280;
export const H = 480;

// Geometry the input layer shares with the renderer.
export const LAYOUT = {
  garden: { x: 224, y: 66, plotW: 126, plotH: 116, gapX: 10, gapY: 12 },
  seeds: { x: 10, y: 66, w: 206, rowH: 27 },
  basket: { x: 10, y: 278, w: 206, h: 100 },
  calendar: { x: 1036, y: 66, w: 234, h: 200 },
  tools: { x: 10, y: 384, w: 206, h: 88 },
};

export function plotRect(row, col) {
  const g = LAYOUT.garden;
  return {
    x: g.x + col * (g.plotW + g.gapX),
    y: g.y + row * (g.plotH + g.gapY),
    w: g.plotW,
    h: g.plotH,
  };
}

export function plotIndexAt(px, py) {
  const g = LAYOUT.garden;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const rect = plotRect(r, c);
      if (px >= rect.x && px < rect.x + rect.w && py >= rect.y && py < rect.y + rect.h) {
        return r * COLS + c;
      }
    }
  }
  return -1;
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

function drawSkyline(ctx, season) {
  const grad = ctx.createLinearGradient(0, 0, 0, 480);
  grad.addColorStop(0, season.skyTop);
  grad.addColorStop(0.55, season.sky);
  grad.addColorStop(1, season.ground);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Distant city, flat silhouette behind the terrace.
  ctx.fillStyle = 'rgba(60, 70, 90, 0.28)';
  const tops = [300, 262, 318, 278, 336, 292, 322, 268, 310, 288, 330, 274, 306, 296];
  let x = 0;
  for (let i = 0; i < tops.length; i++) {
    const bw = W / tops.length;
    ctx.fillRect(x, tops[i], bw - 6, 480 - tops[i]);
    if (i % 3 === 0) ctx.fillRect(x + bw / 2 - 8, tops[i] - 18, 16, 18);
    x += bw;
  }
}

function drawCropPlant(ctx, crop, stage, cx, baseY, s) {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(s, s);
  ctx.lineWidth = 2;
  if (stage === 0) {
    // Sprout: two small leaves.
    ctx.strokeStyle = crop.leaf;
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(-7, -8, 7, 4, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7, -8, 7, 4, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2f7d38';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -6); ctx.stroke();
  } else if (stage === 1) {
    // Young bush.
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, r] of [[-10, -10, 8], [10, -10, 8], [0, -16, 9]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#2f7d38';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -8); ctx.stroke();
  } else if (stage === 2) {
    // Grown plant, fruit just forming.
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, r] of [[-14, -12, 10], [14, -12, 10], [0, -22, 11], [-7, -18, 9], [7, -18, 9]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.arc(0, -14, 5, 0, Math.PI * 2); ctx.fill();
  } else {
    // Ready: full fruit, easy to spot.
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, r] of [[-15, -10, 10], [15, -10, 10], [0, -24, 11]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = crop.color;
    if (crop.id === 'pumpkin') {
      ctx.beginPath(); ctx.ellipse(0, -8, 20, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c85a10'; ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(0, -26); ctx.stroke();
    } else if (crop.id === 'carrot') {
      ctx.beginPath(); ctx.moveTo(-8, -12); ctx.lineTo(8, -12); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
    } else if (crop.id === 'lettuce') {
      for (const [dx, dy, r] of [[-9, -8, 9], [9, -8, 9], [0, -14, 10]]) {
        ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      for (const [dx, dy, r] of [[-11, -8, 7], [11, -8, 7], [0, -16, 8]]) {
        ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Sparkle: ready to pick.
    ctx.fillStyle = '#fff8c0';
    ctx.beginPath(); ctx.arc(20, -30, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-22, -26, 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawWateringCan(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt || 0);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#3f7fbf';
  ctx.strokeStyle = '#2c5a8a';
  ctx.lineWidth = 2;
  roundRect(ctx, -16, -12, 30, 22, 6); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, -6); ctx.lineTo(30, -14); ctx.lineTo(30, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(-20, -2, 6, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  ctx.fillStyle = '#7fb2e5';
  ctx.beginPath(); ctx.arc(32, -14, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawBed(ctx, world, index, hover) {
  const row = Math.floor(index / COLS);
  const col = index % COLS;
  const rect = plotRect(row, col);
  const plot = world.plots[index];
  const { season } = seasonOf(world.day);

  ctx.fillStyle = plot.watered ? '#4a3220' : season.soil;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.strokeStyle = hover ? '#fff3b0' : 'rgba(0,0,0,0.25)';
  ctx.lineWidth = hover ? 3 : 1.5;
  ctx.stroke();
  // Soil rows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(rect.x + 8, rect.y + (rect.h / 3) * i);
    ctx.lineTo(rect.x + rect.w - 8, rect.y + (rect.h / 3) * i);
    ctx.stroke();
  }
  if (plot.crop) {
    const crop = CROPS.find((c) => c.id === plot.crop);
    const stage = growthStage(crop, plot.age);
    drawCropPlant(ctx, crop, stage, rect.x + rect.w / 2, rect.y + rect.h - 26, 1.15);
    if (plot.watered) {
      ctx.fillStyle = '#7fb2e5';
      for (const [dx, dy] of [[-34, 14], [34, 18], [0, 8]]) {
        ctx.beginPath(); ctx.arc(rect.x + rect.w / 2 + dx, rect.y + dy, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    const label = isReady(crop, plot.age) ? 'READY!' : `${crop.name} ${plot.age}/${crop.days}d`;
    ctx.fillText(label, rect.x + 8, rect.y + 16);
    if (isReady(crop, plot.age)) {
      ctx.fillStyle = '#ffe14d';
      ctx.fillText('★ PICK ME', rect.x + 8, rect.y + 32);
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(plot.fertility === 0 ? 'SPENT — compost me' : 'empty bed', rect.x + rect.w / 2, rect.y + rect.h / 2 + 4);
  }
  // Fertility hearts, bottom right of the bed.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < plot.fertility ? '#ff6b81' : 'rgba(255,255,255,0.25)';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('♥', rect.x + rect.w - 8 - i * 16, rect.y + rect.h - 8);
  }
}

function drawTopBar(ctx, world) {
  const { season, dayInSeason } = seasonOf(world.day);
  ctx.fillStyle = 'rgba(20, 32, 22, 0.82)';
  ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌱 Rooftop Garden — Vườn Trên Mái', 12, 30);
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Day ${world.day} / 48  ·  ${season.name} ${dayInSeason}/12  ·  ${weatherLabel(weatherOf(world.day))}`, 640, 29);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText(`🪙 ${world.coins} / ${GOAL_COINS} goal`, 1268, 24);
  // Goal progress bar.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 1060, 32, 208, 8, 4); ctx.fill();
  ctx.fillStyle = '#ffe14d';
  roundRect(ctx, 1060, 32, 208 * goalProgress(world), 8, 4); ctx.fill();
}

function drawSeedStore(ctx, world, ui) {
  const p = LAYOUT.seeds;
  ctx.fillStyle = 'rgba(20, 32, 22, 0.78)';
  roundRect(ctx, p.x, p.y, p.w, 206, 10); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌾 SEED STORE', p.x + 10, p.y + 18);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '10px sans-serif';
  ctx.fillText('click: select seed · shift-click: buy 1', p.x + 10, p.y + 32);
  const today = seasonOf(world.day).season.id;
  CROPS.forEach((crop, i) => {
    const y = p.y + 40 + i * p.rowH;
    const selected = world.tool === crop.id;
    const owned = world.seeds[crop.id] || 0;
    if (selected) {
      ctx.fillStyle = 'rgba(255, 225, 77, 0.25)';
      roundRect(ctx, p.x + 4, y - 2, p.w - 8, p.rowH - 2, 6); ctx.fill();
    }
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.arc(p.x + 18, y + 11, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '13px sans-serif';
    ctx.fillText(`${crop.key}. ${crop.name}`, p.x + 32, y + 15);
    if (crop.bestSeason === today) {
      ctx.fillStyle = '#7fb2e5';
      ctx.font = 'bold 11px sans-serif';
      const wName = ctx.measureText(`${crop.key}. ${crop.name}`).width;
      ctx.fillText(' 2×', p.x + 36 + wName, y + 15);
      ctx.font = '13px sans-serif';
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = owned > 0 ? '#b8f0a8' : '#ffb3b3';
    ctx.fillText(`×${owned}`, p.x + p.w - 52, y + 15);
    ctx.fillStyle = '#ffe14d';
    ctx.fillText(`$${crop.seedCost}`, p.x + p.w - 10, y + 15);
    ctx.textAlign = 'left';
  });
}

function drawBasket(ctx, world) {
  const p = LAYOUT.basket;
  ctx.fillStyle = 'rgba(20, 32, 22, 0.78)';
  roundRect(ctx, p.x, p.y, p.w, p.h, 10); ctx.fill();
  const { season } = seasonOf(world.day);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🧺 HARVEST BASKET', p.x + 10, p.y + 18);
  // Compact 2-column grid: 6 crops, 3 rows, only what was picked shows.
  let shown = 0;
  CROPS.forEach((crop, i) => {
    const n = world.harvest[crop.id] || 0;
    if (n === 0) return;
    const col = shown % 2;
    const row = Math.floor(shown / 2);
    const x = p.x + 10 + col * 100;
    const y = p.y + 40 + row * 16;
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.arc(x + 5, y - 4, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '11px sans-serif';
    ctx.fillText(`${crop.name} ×${n} $${sellPrice(crop, season.id)}`, x + 14, y);
    shown++;
  });
  if (shown === 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '12px sans-serif';
    ctx.fillText('Empty — harvest ripe crops!', p.x + 10, p.y + 44);
  }
  // Sell button.
  ctx.fillStyle = '#2f9e44';
  roundRect(ctx, p.x + 10, p.y + p.h - 28, p.w - 20, 20, 6); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SELL HARVEST  [S]', p.x + p.w / 2, p.y + p.h - 14);
  ctx.textAlign = 'left';
}

function drawTools(ctx, world) {
  const p = LAYOUT.tools;
  ctx.fillStyle = 'rgba(20, 32, 22, 0.78)';
  roundRect(ctx, p.x, p.y, p.w, p.h, 10); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🛠 TOOLS', p.x + 10, p.y + 18);
  const tools = [
    { id: 'can', label: 'Can [W]' },
    { id: 'harvest', label: 'Pick [H]' },
    { id: 'compost', label: 'Compost [C]' },
  ];
  tools.forEach((t, i) => {
    const x = p.x + 10 + i * 66;
    const active = world.tool === t.id;
    ctx.fillStyle = active ? '#ffe14d' : 'rgba(255,255,255,0.2)';
    roundRect(ctx, x, p.y + 26, 60, 20, 5); ctx.fill();
    ctx.fillStyle = active ? '#222' : '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t.label, x + 30, p.y + 40);
  });
  ctx.textAlign = 'left';
  // Water tank gauge.
  ctx.fillStyle = '#fff';
  ctx.font = '12px sans-serif';
  ctx.fillText(`💧 Tank ${world.water}/${TANK_MAX}`, p.x + 10, p.y + 64);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, p.x + 92, p.y + 55, 104, 10, 5); ctx.fill();
  ctx.fillStyle = '#4db2ff';
  roundRect(ctx, p.x + 92, p.y + 55, 104 * (world.water / TANK_MAX), 10, 5); ctx.fill();
}

function drawCalendar(ctx, world) {
  const p = LAYOUT.calendar;
  ctx.fillStyle = 'rgba(20, 32, 22, 0.78)';
  roundRect(ctx, p.x, p.y, p.w, p.h, 10); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('📅 SEASON CALENDAR — 48 days', p.x + 10, p.y + 18);
  SEASONS.forEach((season, si) => {
    const y = p.y + 30 + si * 34;
    ctx.fillStyle = season.accent;
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(season.name.slice(0, 3), p.x + 10, y + 12);
    for (let d = 0; d < 12; d++) {
      const dayNo = si * 12 + d + 1;
      const cx = p.x + 48 + d * 15;
      const isToday = dayNo === world.day;
      const isPast = dayNo < world.day;
      ctx.fillStyle = isToday ? '#ffe14d' : isPast ? season.accent : 'rgba(255,255,255,0.35)';
      roundRect(ctx, cx, y, 13, 20, 3); ctx.fill();
      if (season.weather[d] === 'rain') {
        ctx.fillStyle = '#4db2ff';
        ctx.font = '9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('💧', cx + 6, y + 14);
        ctx.textAlign = 'left';
      }
    }
  });
  // Season bonus line.
  const { season } = seasonOf(world.day);
  ctx.fillStyle = '#fff';
  ctx.font = '12px sans-serif';
  const bonus = CROPS.filter((c) => c.bestSeason === season.id).map((c) => c.name).join(' + ');
  ctx.fillText(bonus ? `${season.name} pays 2× for: ${bonus}` : 'No crop loves this season — sell smart!', p.x + 10, p.y + 176);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText(`Today: ${weatherLabel(weatherOf(world.day))}`, p.x + 10, p.y + 194);
}

function drawMessageBar(ctx, world, ui) {
  ctx.fillStyle = 'rgba(20, 32, 22, 0.85)';
  ctx.fillRect(224, 438, 1036, 34);
  ctx.fillStyle = '#fff';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(world.message, 234, 460);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('[Space] next day  ·  [M] mute ' + (ui.muted ? '(muted)' : ''), 1250, 460);
  ctx.textAlign = 'left';
}

function drawEndOverlay(ctx, world) {
  ctx.fillStyle = 'rgba(10, 18, 12, 0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = world.won ? '#ffe14d' : '#fff';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(world.won ? '🏆 The rooftop market is yours!' : '🌧 The year ends — the roof waits for spring', 640, 200);
  ctx.fillStyle = '#fff';
  ctx.font = '18px sans-serif';
  ctx.fillText(`Coins: ${world.coins} / ${GOAL_COINS} goal  ·  Planted ${world.stats.planted}  ·  Watered ${world.stats.watered}  ·  Harvested ${world.stats.harvested}  ·  Earned ${world.stats.earned}`, 640, 240);
  ctx.font = '15px sans-serif';
  ctx.fillText(world.won ? 'You beat the 48-day year. Press R to play again.' : 'Press R to try another year on the roof.', 640, 272);
  ctx.textAlign = 'left';
}

export function render(ctx, world, ui) {
  const { season } = seasonOf(world.day);
  drawSkyline(ctx, season);
  drawTopBar(ctx, world);
  for (let i = 0; i < world.plots.length; i++) {
    drawBed(ctx, world, i, ui.hoverPlot === i);
  }
  drawSeedStore(ctx, world, ui);
  drawBasket(ctx, world);
  drawTools(ctx, world);
  drawCalendar(ctx, world);
  drawMessageBar(ctx, world, ui);
  // The watering can in hand follows the mouse over the garden.
  if (ui.mouse && world.tool === 'can' && !world.over) {
    const idx = plotIndexAt(ui.mouse.x, ui.mouse.y);
    if (idx >= 0) drawWateringCan(ctx, ui.mouse.x + 6, ui.mouse.y - 8, 0.9, -0.35);
  }
  if (world.over) drawEndOverlay(ctx, world);
}
