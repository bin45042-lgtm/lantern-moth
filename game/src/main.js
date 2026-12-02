// Boot and the main loop: sizes the canvas to the window (the 1280x720 field letterboxed), runs the
// screen flow title -> play -> paused -> game over, steps the world at a fixed 120 Hz from the
// current input, turns world events into sound, and keeps the best score in localStorage.
// ?shot=<scene>&seed=<n> freezes a screenshot scene instead (see shots.js).

import { STEP, STORAGE_KEY, VIEW } from './config.js';
import { attachInput, clearPresses, consumePress, isHeld, keyboardSteering, readMouse } from './input.js';
import { createWorld, drainEvents, stepWorld } from './world.js';
import { drawWorld } from './render.js';
import { drawHud } from './hud.js';
import { drawGameOver, drawPause, drawTitle } from './screens.js';
import { createBackdrop, updateBackdrop } from './backdrop.js';
import { tickShownScore } from './scoring.js';
import { buildShotScene } from './shots.js';
import { isMuted, setMusic, sfx, toggleMute, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const view = { scale: 1, ox: 0, oy: 0 };

function resize() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  view.scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  view.ox = (canvas.width - VIEW.width * view.scale) / 2;
  view.oy = (canvas.height - VIEW.height * view.scale) / 2;
}
window.addEventListener('resize', resize);
resize();

const toView = (cx, cy) => {
  const dpr = window.devicePixelRatio || 1;
  return { x: (cx * dpr - view.ox) / view.scale, y: (cy * dpr - view.oy) / view.scale };
};
attachInput(canvas, toView);

function loadBest() {
  try {
    return Number(localStorage.getItem(STORAGE_KEY)) || 0;
  } catch {
    return 0;
  }
}
function saveBest(value) {
  try {
    localStorage.setItem(STORAGE_KEY, String(value));
  } catch {
    // private window: the best score lives for this visit only
  }
}

const state = {
  screen: 'title',
  world: null,
  backdrop: createBackdrop(7),
  best: loadBest(),
  newBest: false,
  realTime: 0,
  overTime: 0,
};

function announce(text) {
  if (status.textContent !== text) status.textContent = text;
}

function startGame() {
  unlockAudio();
  state.world = createWorld((Date.now() & 0xffff) + 1);
  state.screen = 'play';
  state.newBest = false;
  clearPresses();
  setMusic(1);
  playEvents(drainEvents(state.world));
  announce('Wave 1. Graze bullets to raise your multiplier.');
}

function readControls() {
  const mouse = readMouse();
  const keys = keyboardSteering();
  const useMouse = !keys && mouse.active && mouse.down;
  return {
    dx: (isHeld('right') ? 1 : 0) - (isHeld('left') ? 1 : 0),
    dy: (isHeld('down') ? 1 : 0) - (isHeld('up') ? 1 : 0),
    focus: isHeld('focus'),
    burst: consumePress('burst'),
    target: useMouse ? { x: mouse.x, y: mouse.y - 40 } : null,
  };
}

function playEvents(events) {
  for (const event of events) {
    switch (event.type) {
      case 'shoot': sfx.shoot(); break;
      case 'hit': sfx.hit(); break;
      case 'graze': sfx.graze(state.world.scoring.multiplier); break;
      case 'pop': sfx.pop(); break;
      case 'bigPop': sfx.bigPop(); break;
      case 'pollen': sfx.pollen(); break;
      case 'burst': sfx.burst(); break;
      case 'death': sfx.death(); break;
      case 'extraLife': sfx.extraLife(); announce('Extra life!'); break;
      case 'waveStart': sfx.waveStart(); setMusic(Math.min(4, 1 + Math.floor(state.world.wave / 2))); announce(`Wave ${state.world.wave}`); break;
      case 'boss': sfx.bossAlarm(); setMusic(4); announce('Warning: the Thorn Queen'); break;
      case 'waveClear': sfx.waveClear(); break;
      case 'multiplierUp': sfx.extraLife(); break;
      case 'gameOver': endGame(); break;
      default: break;
    }
  }
}

function endGame() {
  const score = state.world.scoring.score;
  state.newBest = score > state.best;
  if (state.newBest) {
    state.best = score;
    saveBest(score);
  }
  state.screen = 'over';
  state.overTime = 0;
  setMusic(0);
  announce(`Game over. Final score ${score}.`);
}

let accumulator = 0;
let last = performance.now();

function update(dt) {
  state.realTime += dt;
  if (consumePress('mute')) toggleMute();
  if (state.screen === 'title') {
    updateBackdrop(state.backdrop, dt, 0);
    if (consumePress('start') || consumePress('fire')) {
      sfx.menu();
      startGame();
    }
    return;
  }
  if (state.screen === 'paused') {
    if (consumePress('pause')) state.screen = 'play';
    return;
  }
  if (state.screen === 'over') {
    state.overTime += dt;
    stepWorld(state.world, readControls(), dt);
    // a short guard so a held key from the death doesn't skip the card
    if (state.overTime > 0.6 && (consumePress('start') || consumePress('fire'))) startGame();
    else if (state.overTime <= 0.6) clearPresses();
    return;
  }
  if (consumePress('pause')) {
    state.screen = 'paused';
    return;
  }
  accumulator += dt;
  const controls = readControls();
  while (accumulator >= STEP) {
    stepWorld(state.world, controls, STEP);
    controls.burst = false;
    accumulator -= STEP;
    playEvents(drainEvents(state.world));
    if (state.screen !== 'play') break;
  }
  tickShownScore(state.world.scoring, dt);
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#04050f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.width, VIEW.height);
  ctx.clip();
  if (state.screen === 'title') {
    drawTitle(ctx, state.backdrop, state.realTime, state.best, isMuted());
  } else {
    drawWorld(ctx, state.world, state.realTime);
    drawHud(ctx, state.world, state.best);
    if (state.screen === 'paused') drawPause(ctx);
    if (state.screen === 'over') drawGameOver(ctx, state.world, state.best, state.newBest, state.realTime);
  }
  ctx.restore();
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

function showShot(name, seed) {
  const world = buildShotScene(name, seed);
  if (!world) {
    state.realTime = 2.4;
    draw();
    document.body.dataset.ready = '1';
    return;
  }
  state.world = world;
  world.scoring.shown = world.scoring.score;
  if (name === 'over') {
    state.best = Math.max(state.best, world.scoring.score);
    state.newBest = true;
    state.screen = 'over';
    state.realTime = 0.4;
  } else {
    state.screen = 'play';
    state.realTime = world.time;
  }
  draw();
  document.body.dataset.ready = '1';
}

const params = new URLSearchParams(location.search);
if (params.has('shot')) {
  showShot(params.get('shot'), Number(params.get('seed')) || 1);
} else {
  requestAnimationFrame((now) => {
    last = now;
    frame(now);
  });
}

// let screenshot tools and testers peek at the run
window.lanternMoth = { state };
