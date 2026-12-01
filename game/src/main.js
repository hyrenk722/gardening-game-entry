// main.js — bootstrap: build the world, wire input and sound, run the loop.
// A ?shot=1..4 query picks a demo state for screenshots; without it the game
// starts fresh on day 1 of spring.

import { newWorld } from './world.js';
import { render, W, H } from './render.js';
import { attachInput } from './input.js';
import { makeSounds } from './audio.js';
import { shotWorld } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shot = Number(params.get('shot') || 0);
const world = shot >= 1 && shot <= 4 ? shotWorld(shot) : newWorld();

const ui = { mouse: { x: 640, y: 240 }, hoverPlot: -1, muted: false };
const sounds = makeSounds();

attachInput(canvas, world, ui, sounds);

function frame() {
  render(ctx, world, ui);
  requestAnimationFrame(frame);
}
frame();

// Expose a little state for play-testing in the console; the game itself
// never reads anything from outside its own files.
window.__garden = { world, ui };
