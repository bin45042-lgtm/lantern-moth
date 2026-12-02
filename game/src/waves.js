// The wave director: builds each wave as a timed list of spawns from a few named formations, mixes
// in tougher kinds as waves climb, and makes every fifth wave the Thorn Queen.

import { VIEW } from './config.js';
import { spawnEnemy } from './enemies.js';

export const isBossWave = (wave) => wave % 5 === 0;

const FORMATIONS = {
  wispChain(world, at) {
    const rng = world.rng;
    const lane = rng.range(200, VIEW.width - 200);
    const count = 6 + Math.min(6, world.wave);
    const phase = rng.range(0, 6);
    return Array.from({ length: count }, (_, i) => ({
      at: at + i * 0.16,
      run: () => spawnEnemy(world, 'wisp', { x: lane, y: -30, lane, speed: 150 + world.wave * 8, freq: 2.4, phase, amp: rng.range(90, 200) }),
    }));
  },
  hornetSwarm(world, at) {
    const rng = world.rng;
    const count = 3 + Math.min(5, Math.floor(world.wave / 2));
    const fromLeft = rng.next() < 0.5;
    return Array.from({ length: count }, (_, i) => ({
      at: at + i * 0.22,
      run: () => spawnEnemy(world, 'hornet', {
        x: fromLeft ? -30 : VIEW.width + 30,
        y: rng.range(40, 160),
        hx: 220 + (i / Math.max(1, count - 1)) * (VIEW.width - 440),
        hy: rng.range(90, 240),
        hover: 1.4 + rng.range(0, 0.8),
        diveSpeed: 420 + world.wave * 18,
      }),
    }));
  },
  spitterRow(world, at) {
    const count = world.wave >= 6 ? 3 : 2;
    return Array.from({ length: count }, (_, i) => ({
      at: at + i * 0.4,
      run: () => spawnEnemy(world, 'spitter', {
        x: ((i + 1) / (count + 1)) * VIEW.width,
        y: -40,
        hy: 110 + (i % 2) * 50,
        stay: 9,
        fireDelay: 1 + i * 0.3,
      }),
    }));
  },
  beetle(world, at) {
    const rng = world.rng;
    return [{
      at,
      run: () => spawnEnemy(world, 'beetle', { x: rng.range(300, VIEW.width - 300), y: -60, cx: VIEW.width / 2, hy: 150, sweep: 380, stay: 12, fireDelay: 1.2 }),
    }];
  },
};

/** The menu of formations a wave may draw from, growing with the wave number. */
function menuFor(wave) {
  const menu = ['wispChain', 'hornetSwarm'];
  if (wave >= 2) menu.push('spitterRow');
  if (wave >= 3) menu.push('beetle');
  if (wave >= 6) menu.push('hornetSwarm', 'spitterRow');
  return menu;
}

/** Builds the spawn schedule for `world.wave`. */
export function buildWave(world) {
  const wave = world.wave;
  if (isBossWave(wave)) {
    return [{
      at: 1.2,
      run: () => spawnEnemy(world, 'queen', { x: VIEW.width / 2, y: -160, hy: 170, fireDelay: 2 }),
    }];
  }
  const rng = world.rng;
  const groups = 4 + Math.min(6, wave);
  const schedule = [];
  let at = 0.8;
  const menu = menuFor(wave);
  for (let g = 0; g < groups; g += 1) {
    const name = g === 0 ? 'wispChain' : rng.pick(menu);
    schedule.push(...FORMATIONS[name](world, at));
    at += Math.max(1.4, 3.4 - wave * 0.15) + (name === 'beetle' ? 2.5 : 0);
  }
  return schedule.sort((a, b) => a.at - b.at);
}

/** Runs due spawns; true once the schedule is spent and the field is clear. */
export function updateDirector(world, dt) {
  world.waveTime += dt;
  while (world.schedule.length && world.schedule[0].at <= world.waveTime) world.schedule.shift().run();
  return world.schedule.length === 0 && world.enemies.length === 0;
}
