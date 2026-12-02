// The simulation: one world object stepped at a fixed rate from a controls snapshot. It moves the
// moth, fires, resolves hits, grazes and pickups, runs the lantern burst, handles a death (a short
// slow-motion beat that circles what killed you) and walks the wave flow intro -> play -> clear.
// It makes no sound and draws nothing; it pushes events that main.js turns into audio.

import { BURST, COLORS, PLAYER, SCORE, VIEW } from './config.js';
import { createRng } from './rng.js';
import { updateBullets } from './bullets.js';
import { queenSummons, updateEnemies } from './enemies.js';
import { buildWave, isBossWave, updateDirector } from './waves.js';
import { award, createScore, registerGraze, registerKill, resetChain } from './scoring.js';
import { addRing, addText, burstSparks, createParticles, updateParticles } from './particles.js';
import { createBackdrop, updateBackdrop } from './backdrop.js';

const INTRO_SECONDS = 1.8;
const CLEAR_SECONDS = 2.2;
const DEATH_SECONDS = 1.1;

let nextPollenId = 1;

export function createWorld(seed, startWave = 1) {
  const world = {
    seed,
    rng: createRng(seed),
    time: 0,
    wave: startWave,
    waveTime: 0,
    schedule: [],
    phase: 'intro',
    phaseTimer: INTRO_SECONDS,
    player: {
      x: VIEW.width / 2, y: VIEW.height - 110, lives: PLAYER.startLives,
      invuln: 0, fireTimer: 0, tilt: 0, focused: false, dying: false, deathTimer: 0,
    },
    shots: [],
    bullets: [],
    enemies: [],
    pollen: [],
    fx: createParticles(),
    backdrop: createBackdrop(seed),
    scoring: createScore(),
    burst: null,
    killer: null,
    lastDeathCause: '',
    shake: 0,
    slowmo: 1,
    events: [],
    over: false,
  };
  world.schedule = buildWave(world);
  world.events.push({ type: isBossWave(startWave) ? 'boss' : 'waveStart' });
  return world;
}

function movePlayer(world, controls, dt) {
  const p = world.player;
  p.focused = controls.focus;
  const speed = controls.focus ? PLAYER.focusSpeed : PLAYER.speed;
  let dx = 0;
  let dy = 0;
  if (controls.target) {
    const tx = controls.target.x - p.x;
    const ty = controls.target.y - p.y;
    const dist = Math.hypot(tx, ty);
    const step = Math.min(dist, speed * 1.6 * dt);
    if (dist > 0.5) {
      dx = (tx / dist) * step;
      dy = (ty / dist) * step;
    }
  } else {
    let mx = controls.dx;
    let my = controls.dy;
    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }
    dx = mx * speed * dt;
    dy = my * speed * dt;
  }
  p.x = Math.max(24, Math.min(VIEW.width - 24, p.x + dx));
  p.y = Math.max(40, Math.min(VIEW.height - 64, p.y + dy));
  p.tilt += ((dx / (dt || 1)) / PLAYER.speed - p.tilt) * Math.min(1, dt * 10);
}

function firePlayer(world, dt) {
  const p = world.player;
  p.fireTimer -= dt;
  if (p.fireTimer > 0) return;
  p.fireTimer = PLAYER.fireEvery;
  const spread = p.focused ? 8 : 16;
  world.shots.push({ x: p.x - spread, y: p.y - 18, vx: 0, vy: -PLAYER.shotSpeed });
  world.shots.push({ x: p.x + spread, y: p.y - 18, vx: 0, vy: -PLAYER.shotSpeed });
  if (!p.focused) {
    world.shots.push({ x: p.x - 22, y: p.y - 6, vx: -170, vy: -PLAYER.shotSpeed * 0.92 });
    world.shots.push({ x: p.x + 22, y: p.y - 6, vx: 170, vy: -PLAYER.shotSpeed * 0.92 });
  }
  world.events.push({ type: 'shoot' });
}

function updateShots(world, dt) {
  for (const s of world.shots) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    for (const e of world.enemies) {
      if (e.dead || e.y < -10) continue;
      if (Math.abs(s.x - e.x) < e.radius + 4 && Math.abs(s.y - e.y) < e.radius + 12) {
        s.dead = true;
        damageEnemy(world, e, PLAYER.shotDamage * (world.player.focused ? 1.35 : 1));
        break;
      }
    }
  }
  world.shots = world.shots.filter((s) => !s.dead && s.y > -30 && s.x > -30 && s.x < VIEW.width + 30);
}

function damageEnemy(world, e, amount) {
  e.hp -= amount;
  e.flash = 0.05;
  if (e.hp > 0) {
    if (world.rng.next() < 0.3) world.events.push({ type: 'hit' });
    return;
  }
  e.dead = true;
  const paid = registerKill(world, e);
  const big = e.kind === 'beetle' || e.kind === 'queen';
  burstSparks(world.fx, world.rng, e.x, e.y, e.kind === 'beetle' ? COLORS.violet : e.kind === 'spitter' ? COLORS.lime : COLORS.magenta, big ? 60 : 16, big ? 420 : 240);
  addRing(world.fx, e.x, e.y, COLORS.amberHot, big ? 220 : 60, big ? 0.6 : 0.3);
  addText(world.fx, e.x, e.y - 10, `${paid}`, world.scoring.multiplier > 1 ? COLORS.amber : COLORS.white, big ? 34 : 18);
  for (let i = 0; i < e.pollen; i += 1) {
    world.pollen.push({ id: nextPollenId++, x: e.x + world.rng.range(-20, 20), y: e.y + world.rng.range(-20, 20), vx: world.rng.range(-120, 120), vy: world.rng.range(-160, 40), age: 0 });
  }
  if (e.kind === 'queen') {
    world.bullets.forEach((b) => convertBullet(world, b));
    world.shake = 1.2;
    world.events.push({ type: 'bigPop' });
  } else {
    if (big) world.shake = Math.max(world.shake, 0.5);
    world.events.push({ type: big ? 'bigPop' : 'pop' });
  }
}

/** A cancelled bullet turns into a little score and a spark. */
function convertBullet(world, b) {
  if (b.dead) return;
  b.dead = true;
  award(world, SCORE.burstBulletPoints);
  if (world.rng.next() < 0.35) burstSparks(world.fx, world.rng, b.x, b.y, COLORS.amber, 2, 120, 0.4);
}

function collideBullets(world) {
  const p = world.player;
  const safe = p.invuln > 0 || p.dying;
  for (const b of world.bullets) {
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    const hitR = PLAYER.hitRadius + (b.kind === 'needle' ? 3 : b.radius * 0.6);
    if (!safe && d < hitR) {
      killPlayer(world, b.source, b);
      return;
    }
    if (!b.grazed && d < PLAYER.grazeRadius && !p.dying) {
      b.grazed = true;
      registerGraze(world);
      burstSparks(world.fx, world.rng, (b.x + p.x) / 2, (b.y + p.y) / 2, COLORS.teal, 3, 160, 0.3);
      world.events.push({ type: 'graze' });
    }
  }
  if (safe) return;
  for (const e of world.enemies) {
    if (e.dead || e.kind === 'queen') continue;
    if (Math.hypot(e.x - p.x, e.y - p.y) < e.radius * 0.7 + PLAYER.hitRadius) {
      killPlayer(world, `${e.kind} collision`, e);
      return;
    }
  }
  const queen = world.enemies.find((e) => e.kind === 'queen');
  if (queen && Math.hypot(queen.x - p.x, queen.y - p.y) < 50) killPlayer(world, 'Thorn Queen', queen);
}

function killPlayer(world, cause, culprit) {
  const p = world.player;
  p.dying = true;
  p.deathTimer = DEATH_SECONDS;
  world.killer = { x: culprit.x, y: culprit.y, cause };
  world.lastDeathCause = cause;
  world.slowmo = 0.2;
  world.shake = 0.8;
  burstSparks(world.fx, world.rng, p.x, p.y, COLORS.amber, 50, 380, 0.9);
  addRing(world.fx, p.x, p.y, COLORS.danger, 140, 0.6, 6);
  world.events.push({ type: 'death' });
}

function finishDeath(world) {
  const p = world.player;
  p.dying = false;
  p.lives -= 1;
  resetChain(world);
  world.killer = null;
  world.slowmo = 1;
  world.bullets = [];
  if (p.lives <= 0) {
    world.shots = [];
    world.over = true;
    world.phase = 'over';
    world.events.push({ type: 'gameOver' });
    return;
  }
  p.invuln = PLAYER.invulnSeconds;
  p.x = VIEW.width / 2;
  p.y = VIEW.height - 110;
}

function fireBurst(world) {
  const s = world.scoring;
  if (s.glow < BURST.cost || world.burst || world.player.dying) return;
  s.glow -= BURST.cost;
  world.burst = { x: world.player.x, y: world.player.y, r: 0 };
  world.player.invuln = Math.max(world.player.invuln, BURST.invulnSeconds);
  world.shake = 0.6;
  world.events.push({ type: 'burst' });
}

function updateBurst(world, dt) {
  const b = world.burst;
  if (!b) return;
  b.r += BURST.radiusSpeed * dt;
  for (const bullet of world.bullets) {
    if (Math.hypot(bullet.x - b.x, bullet.y - b.y) < b.r) convertBullet(world, bullet);
  }
  for (const e of world.enemies) {
    if (!e.burned && Math.hypot(e.x - b.x, e.y - b.y) < b.r) {
      e.burned = true;
      damageEnemy(world, e, e.kind === 'queen' ? 40 : 20);
    }
  }
  if (b.r > BURST.maxRadius) {
    world.burst = null;
    world.enemies.forEach((e) => { e.burned = false; });
  }
}

function updatePollen(world, dt) {
  const p = world.player;
  for (const g of world.pollen) {
    g.age += dt;
    const dx = p.x - g.x;
    const dy = p.y - g.y;
    const d = Math.hypot(dx, dy) || 1;
    const pull = g.age > 0.5 && !p.dying ? Math.min(2200, 60000 / d) : 0;
    g.vx += (dx / d) * pull * dt;
    g.vy += (dy / d) * pull * dt + (pull ? 0 : 120 * dt);
    g.vx *= 1 - 1.5 * dt;
    g.vy *= 1 - 1.5 * dt;
    g.x += g.vx * dt;
    g.y += g.vy * dt;
    if (d < 26 && !p.dying) {
      g.dead = true;
      award(world, SCORE.pollenPoints);
      world.events.push({ type: 'pollen' });
    }
  }
  world.pollen = world.pollen.filter((g) => !g.dead && g.y < VIEW.height + 40);
}

/** Advances the world by `rawDt` seconds of real time under `controls`. */
export function stepWorld(world, controls, rawDt) {
  if (world.phase === 'over') {
    updateParticles(world.fx, rawDt);
    updateBackdrop(world.backdrop, rawDt * 0.3, 0);
    return;
  }
  const p = world.player;
  const dt = rawDt * world.slowmo;
  world.time += dt;
  world.shake = Math.max(0, world.shake - rawDt * 2.5);
  const queen = world.enemies.find((e) => e.kind === 'queen');
  updateBackdrop(world.backdrop, dt, queen ? 1 : 0);

  if (p.dying) {
    p.deathTimer -= rawDt;
    if (p.deathTimer <= 0) finishDeath(world);
  } else {
    movePlayer(world, controls, dt);
    if (p.invuln > 0) p.invuln -= dt;
    if (world.phase !== 'clear') firePlayer(world, dt);
    if (controls.burst) fireBurst(world);
  }

  if (world.phase === 'intro') {
    world.phaseTimer -= dt;
    if (world.phaseTimer <= 0) world.phase = 'play';
  }
  if (world.phase === 'play' || world.phase === 'intro') {
    if (world.phase === 'play' && updateDirector(world, dt) && !p.dying) startClear(world);
  } else if (world.phase === 'clear') {
    world.phaseTimer -= dt;
    if (world.phaseTimer <= 0) startNextWave(world);
  }

  updateEnemies(world, dt);
  if (queen) queenSummons(world, queen);
  updateBullets(world, dt);
  updateShots(world, dt);
  updateBurst(world, dt);
  updatePollen(world, dt);
  collideBullets(world);
  updateParticles(world.fx, dt);
}

function startClear(world) {
  world.phase = 'clear';
  world.phaseTimer = CLEAR_SECONDS;
  const bonus = award(world, SCORE.waveClearBonus * world.wave);
  world.clearBonus = bonus;
  world.events.push({ type: 'waveClear' });
}

function startNextWave(world) {
  world.wave += 1;
  world.waveTime = 0;
  world.phase = 'intro';
  world.phaseTimer = INTRO_SECONDS;
  world.schedule = buildWave(world);
  world.events.push({ type: isBossWave(world.wave) ? 'boss' : 'waveStart' });
}

export function drainEvents(world) {
  const list = world.events;
  world.events = [];
  return list;
}
