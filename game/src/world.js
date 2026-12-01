// world.js — the garden's state and rules: planting, watering, days, selling.
// Water and soil carry between days: a bed that was watered keeps growing, a
// bed harvested too often loses fertility until compost feeds it again.

import { CROPS, cropById, isReady, sellPrice } from './crops.js';
import { SEASONS, seasonOf, weatherOf, TOTAL_DAYS, GOAL_COINS } from './seasons.js';

export const ROWS = 3;
export const COLS = 6;
export const PLOT_COUNT = ROWS * COLS;
export const TANK_MAX = 12;

export function newWorld() {
  return {
    day: 1,
    coins: 6,
    water: 8,
    tool: 'can', // 'can' | 'harvest' | 'compost' | seed id
    selectedCrop: null,
    seeds: { radish: 4, lettuce: 3, carrot: 2, tomato: 1, pumpkin: 1, strawberry: 2 },
    harvest: { radish: 0, lettuce: 0, carrot: 0, tomato: 0, pumpkin: 0, strawberry: 0 },
    plots: Array.from({ length: PLOT_COUNT }, () => ({
      crop: null, age: 0, watered: false, fertility: 2, // 0..2 hearts
    })),
    message: 'Welcome to the roof! Pick a seed, plant it, water it.',
    log: [],
    over: false,
    won: false,
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0 },
  };
}

export function seasonState(world) {
  return seasonOf(world.day);
}

export function plotAt(world, row, col) {
  return world.plots[row * COLS + col];
}

function say(world, text) {
  world.message = text;
  world.log.unshift(`Day ${world.day}: ${text}`);
  if (world.log.length > 6) world.log.pop();
}

export function selectTool(world, tool) {
  world.tool = tool;
  world.selectedCrop = CROPS.some((c) => c.id === tool) ? tool : null;
  if (tool === 'can') say(world, 'Watering can in hand — click a bed to water it.');
  else if (tool === 'harvest') say(world, 'Harvest basket ready — click a ripe crop to pick it.');
  else if (tool === 'compost') say(world, 'Compost in hand — click a tired bed to feed its soil.');
  else {
    const crop = cropById(tool);
    if (crop) say(world, `${crop.name} seeds selected — click an empty bed to sow.`);
  }
}

// One click on a bed: plant, water, harvest or compost, by the tool in hand.
// Returns true when the click did something.
export function usePlot(world, index) {
  if (world.over) return false;
  const plot = world.plots[index];
  const tool = world.tool;

  if (tool === 'can') {
    if (!plot.crop) { say(world, 'Nothing to water here — plant a seed first.'); return false; }
    if (plot.watered) { say(world, 'This bed is already watered today.'); return false; }
    if (world.water <= 0) { say(world, 'The tank is empty! Wait for rain or a new day.'); return false; }
    world.water -= 1;
    plot.watered = true;
    world.stats.watered += 1;
    say(world, `Watered the ${cropById(plot.crop).name}. It will grow tonight.`);
    return true;
  }

  if (tool === 'harvest') {
    if (!plot.crop) { say(world, 'Nothing to harvest here.'); return false; }
    const crop = cropById(plot.crop);
    if (!isReady(crop, plot.age)) {
      say(world, `${crop.name} is not ripe yet — ${crop.days - plot.age} more day(s).`);
      return false;
    }
    world.harvest[plot.crop] += 1;
    plot.fertility = Math.max(0, plot.fertility - 1);
    plot.crop = null; plot.age = 0; plot.watered = false;
    world.stats.harvested += 1;
    say(world, `Picked a ${crop.name}! Sell it from the harvest basket.`);
    return true;
  }

  if (tool === 'compost') {
    if (plot.fertility >= 2) { say(world, 'This soil is already rich.'); return false; }
    plot.fertility = 2;
    say(world, 'Compost worked into the soil — fertility restored.');
    return true;
  }

  // A seed is the tool: plant it.
  const crop = cropById(tool);
  if (!crop) return false;
  if (plot.crop) { say(world, 'This bed is already planted.'); return false; }
  if ((world.seeds[crop.id] || 0) <= 0) { say(world, `No ${crop.name} seeds left — buy more with coins.`); return false; }
  if (plot.fertility === 0) { say(world, 'This soil is spent — compost it first.'); return false; }
  world.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.age = 0;
  plot.watered = false;
  world.stats.planted += 1;
  say(world, `Sowed ${crop.name}. Water it so it grows.`);
  return true;
}

export function buySeed(world, cropId) {
  if (world.over) return false;
  const crop = cropById(cropId);
  if (!crop) return false;
  if (world.coins < crop.seedCost) { say(world, `Need ${crop.seedCost} coins for ${crop.name} seeds.`); return false; }
  world.coins -= crop.seedCost;
  world.seeds[cropId] += 1;
  say(world, `Bought 1 ${crop.name} seed for ${crop.seedCost} coins.`);
  return true;
}

export function sellHarvest(world) {
  if (world.over) return 0;
  const { season } = seasonState(world);
  let earned = 0;
  let count = 0;
  for (const crop of CROPS) {
    const n = world.harvest[crop.id] || 0;
    if (n > 0) {
      earned += n * sellPrice(crop, season.id);
      count += n;
      world.harvest[crop.id] = 0;
    }
  }
  if (count === 0) { say(world, 'Harvest basket is empty — nothing to sell yet.'); return 0; }
  world.coins += earned;
  world.stats.earned += earned;
  say(world, `Sold ${count} crop(s) for ${earned} coins${season.id === 'summer' || season.id === 'autumn' ? ' — season prices!' : '.'}`);
  return earned;
}

function refillTank(world) {
  // The roof tank refills a little every morning; rain fills it more.
  const weather = weatherOf(world.day);
  world.water = Math.min(TANK_MAX, world.water + (weather === 'rain' ? 6 : 3));
}

// End the day: weather acts, watered crops grow, the calendar moves on.
export function nextDay(world) {
  if (world.over) return false;
  const weather = weatherOf(world.day);
  const { season } = seasonState(world);
  for (const plot of world.plots) {
    if (!plot.crop) continue;
    const crop = cropById(plot.crop);
    if (weather === 'rain') plot.watered = true;
    if (weather === 'drought') plot.watered = false;
    const grows = plot.watered && !(weather === 'frost' && !plot.watered);
    if (grows && plot.age < crop.days) plot.age += 1;
    plot.watered = false;
  }
  world.day += 1;
  if (world.day > TOTAL_DAYS) {
    world.over = true;
    world.won = world.coins >= GOAL_COINS;
    say(world, world.won
      ? `Year over — ${world.coins} coins! The rooftop market is yours.`
      : `Year over — ${world.coins} coins, short of ${GOAL_COINS}. The roof waits for spring.`);
    return true;
  }
  refillTank(world);
  const next = seasonState(world);
  say(world, weather === 'rain'
    ? `Day ${world.day} — rain fell overnight, every bed is watered.`
    : `Day ${world.day} of ${next.season.name}. Tank refilled to ${world.water}.`);
  return true;
}

export function goalProgress(world) {
  return Math.min(1, world.coins / GOAL_COINS);
}

export { SEASONS };
