// Boot and the one loop for Senja Harbour: The Last Ferry.
// The world advances in fixed 1/60 s steps and the renderer paints what is there.
// ?shot=start|play|end|beam (with &seed=N) stages that scene instead of running the
// loop, paints it twice and sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { bindInput } from './input.js';
import { createWorld, stepWorld } from './world.js';
import { stepWalk } from './walk.js';
import { renderFrame } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createWorld();
const ctx = canvas.getContext('2d');

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  stageShot(name, state);
  let painted = 0;
  function paint() {
    renderFrame(ctx, canvas, state);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  bindInput(canvas, state, announce);
  let accumulator = 0;
  let last = performance.now();
  announce('Senja Harbour: The Last Ferry. Click to begin.');

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    while (accumulator >= STEP) {
      stepWorld(state, STEP);
      stepWalk(state, STEP);
      accumulator -= STEP;
    }
    renderFrame(ctx, canvas, state);
  }

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
