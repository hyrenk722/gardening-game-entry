// shots.js — deterministic demo states for the screenshots (?shot=1..4).
// Each preset plays the game forward by hand (same rules as a player: plant,
// water every day, advance days) so every screenshot is a real render of the
// game's own code, at a different moment of the year.

import { newWorld, usePlot, nextDay, selectTool, TANK_MAX } from './world.js';

function stock(world) {
  // Demo shelves: plenty of every seed so presets can plant freely.
  world.seeds = { radish: 9, lettuce: 9, carrot: 9, tomato: 9, pumpkin: 9, strawberry: 9 };
}

function plant(world, index, cropId, waterIt) {
  selectTool(world, cropId);
  usePlot(world, index);
  if (waterIt) {
    selectTool(world, 'can');
    usePlot(world, index);
  }
}

function waterAll(world) {
  // A diligent gardener waters every planted bed, every morning.
  world.water = TANK_MAX;
  selectTool(world, 'can');
  for (let i = 0; i < world.plots.length; i++) {
    if (world.plots[i].crop) usePlot(world, i);
  }
}

function daysForward(world, n) {
  for (let i = 0; i < n; i++) {
    waterAll(world);
    nextDay(world);
  }
}

// Shot 1 — cover: summer, beds at every stage, can in hand, full shelves.
export function shotCover() {
  const world = newWorld();
  stock(world);
  world.day = 13;
  plant(world, 0, 'radish', true);
  plant(world, 1, 'lettuce', true);
  plant(world, 2, 'carrot', true);
  plant(world, 3, 'tomato', true);
  plant(world, 4, 'pumpkin', true);
  plant(world, 5, 'strawberry', true);
  plant(world, 6, 'tomato', true);
  plant(world, 7, 'carrot', true);
  plant(world, 8, 'lettuce', false);
  plant(world, 9, 'radish', true);
  plant(world, 12, 'pumpkin', true);
  plant(world, 13, 'tomato', true);
  daysForward(world, 4);
  plant(world, 10, 'strawberry', true);
  plant(world, 11, 'carrot', true);
  plant(world, 14, 'lettuce', true);
  daysForward(world, 1);
  world.harvest = { radish: 3, lettuce: 2, carrot: 1, tomato: 2, pumpkin: 0, strawberry: 1 };
  world.coins = 34;
  world.water = 9;
  selectTool(world, 'can');
  world.message = 'Summer on the roof — water the beds, pick what is ripe!';
  return world;
}

// Shot 2 — spring morning: sowing and watering, young sprouts everywhere.
export function shotSpring() {
  const world = newWorld();
  stock(world);
  world.day = 5;
  plant(world, 0, 'radish', true);
  plant(world, 1, 'radish', true);
  plant(world, 2, 'lettuce', true);
  plant(world, 3, 'lettuce', true);
  plant(world, 4, 'carrot', true);
  plant(world, 5, 'carrot', false);
  plant(world, 6, 'strawberry', true);
  plant(world, 7, 'tomato', true);
  daysForward(world, 1);
  plant(world, 8, 'radish', true);
  world.coins = 11;
  world.water = 10;
  selectTool(world, 'can');
  world.message = 'Spring rain filled the tank — sow fast, summer pays double.';
  return world;
}

// Shot 3 — autumn harvest: ripe pumpkins and tomatoes, basket full.
export function shotAutumn() {
  const world = newWorld();
  stock(world);
  world.day = 30;
  const plan = [
    [0, 'pumpkin'], [1, 'pumpkin'], [2, 'tomato'], [3, 'tomato'],
    [4, 'strawberry'], [5, 'strawberry'], [6, 'carrot'], [7, 'carrot'],
    [8, 'pumpkin'], [9, 'tomato'], [10, 'lettuce'], [11, 'radish'],
  ];
  for (const [i, id] of plan) plant(world, i, id, true);
  daysForward(world, 5);
  plant(world, 12, 'radish', true);
  plant(world, 13, 'lettuce', true);
  plant(world, 14, 'strawberry', true);
  daysForward(world, 1);
  world.harvest = { radish: 4, lettuce: 3, carrot: 5, tomato: 4, pumpkin: 2, strawberry: 3 };
  world.coins = 78;
  world.water = 7;
  selectTool(world, 'harvest');
  world.message = 'Autumn pays double for pumpkin and strawberry — pick them all!';
  return world;
}

// Shot 4 — winter: snow on the roof, last beds, goal almost reached.
export function shotWinter() {
  const world = newWorld();
  stock(world);
  world.day = 40;
  plant(world, 0, 'carrot', true);
  plant(world, 1, 'carrot', true);
  plant(world, 2, 'lettuce', true);
  plant(world, 3, 'tomato', true);
  plant(world, 4, 'radish', true);
  plant(world, 5, 'radish', true);
  plant(world, 6, 'strawberry', true);
  plant(world, 7, 'pumpkin', true);
  daysForward(world, 3);
  plant(world, 12, 'lettuce', true);
  plant(world, 13, 'radish', true);
  world.harvest = { radish: 2, lettuce: 1, carrot: 3, tomato: 1, pumpkin: 1, strawberry: 2 };
  world.coins = 104;
  world.water = 6;
  selectTool(world, 'can');
  world.message = 'Winter, day 43 — 104 of 120 coins. Five days left on the roof.';
  return world;
}

export function shotWorld(n) {
  if (n === 2) return shotSpring();
  if (n === 3) return shotAutumn();
  if (n === 4) return shotWinter();
  return shotCover();
}
