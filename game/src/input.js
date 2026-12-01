// input.js — mouse and keyboard: pick a tool, click a bed, end the day.
// Click targets: seed rows (select / shift-click buys), tool buttons, the sell
// button, the garden beds, and the Next Day button in the message bar area.

import { CROPS } from './crops.js';
import { LAYOUT, plotIndexAt } from './render.js';
import { selectTool, usePlot, buySeed, sellHarvest, nextDay, newWorld } from './world.js';

export function seedRowAt(px, py) {
  const p = LAYOUT.seeds;
  if (px < p.x || px > p.x + p.w) return null;
  const rel = py - (p.y + 40);
  if (rel < 0) return null;
  const i = Math.floor(rel / p.rowH);
  if (i < 0 || i >= CROPS.length) return null;
  return CROPS[i].id;
}

export function toolButtonAt(px, py) {
  const p = LAYOUT.tools;
  if (py < p.y + 26 || py > p.y + 46) return null;
  const i = Math.floor((px - (p.x + 10)) / 66);
  if (i < 0 || i > 2) return null;
  return ['can', 'harvest', 'compost'][i];
}

export function sellButtonAt(px, py) {
  const p = LAYOUT.basket;
  return px >= p.x + 10 && px <= p.x + p.w - 10 && py >= p.y + p.h - 28 && py <= p.y + p.h - 8;
}

export function attachInput(canvas, world, ui, sounds) {
  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 480,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const pos = canvasPos(event);
    ui.mouse = pos;
    ui.hoverPlot = plotIndexAt(pos.x, pos.y);
  });

  canvas.addEventListener('click', (event) => {
    const pos = canvasPos(event);
    ui.mouse = pos;
    handleClick(world, ui, sounds, pos.x, pos.y, event.shiftKey);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    const crop = CROPS.find((c) => c.key === key);
    if (crop) { selectTool(world, crop.id); sounds.blip(); return; }
    if (key === 'w') { selectTool(world, 'can'); sounds.blip(); }
    else if (key === 'h') { selectTool(world, 'harvest'); sounds.blip(); }
    else if (key === 'c') { selectTool(world, 'compost'); sounds.blip(); }
    else if (key === 's') { if (sellHarvest(world) > 0) sounds.coins(); }
    else if (key === 'm') { ui.muted = !ui.muted; sounds.setMuted(ui.muted); }
    else if (key === ' ') { event.preventDefault(); if (nextDay(world)) sounds.chime(); }
    else if (key === 'r' && world.over) { Object.assign(world, newWorld()); }
  });
}

function handleClick(world, ui, sounds, x, y, shiftKey) {
  if (world.over) return;
  const seedId = seedRowAt(x, y);
  if (seedId) {
    if (shiftKey) { if (buySeed(world, seedId)) sounds.coins(); }
    else { selectTool(world, seedId); sounds.blip(); }
    return;
  }
  const tool = toolButtonAt(x, y);
  if (tool) { selectTool(world, tool); sounds.blip(); return; }
  if (sellButtonAt(x, y)) { if (sellHarvest(world) > 0) sounds.coins(); return; }
  const idx = plotIndexAt(x, y);
  if (idx >= 0) {
    const before = world.tool;
    if (usePlot(world, idx)) {
      if (before === 'can') sounds.water();
      else if (before === 'harvest') sounds.pick();
      else sounds.plant();
    }
    return;
  }
  // Bottom-right of the message bar: Next Day.
  if (x >= 1120 && x <= 1252 && y >= 442 && y <= 468) {
    if (nextDay(world)) sounds.chime();
  }
}
