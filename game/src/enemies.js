// The night-garden pests: how each kind enters, moves and attacks. Each kind has one job the player
// reads at a glance: wisps weave in chains, hornets dive, spitter blooms aim, beetles fire rings, and
// the Thorn Queen mixes all of it in phases.

import { COLORS, VIEW } from './config.js';
import { aimedFan, aimedShot, angleTo, ring, spiral, spawnBullet } from './bullets.js';

let nextEnemyId = 1;

const KINDS = {
  wisp: { hp: 1, radius: 14, points: 100, pollen: 1 },
  hornet: { hp: 3, radius: 16, points: 150, pollen: 1 },
  spitter: { hp: 14, radius: 22, points: 600, pollen: 3 },
  beetle: { hp: 34, radius: 28, points: 1200, pollen: 6 },
  queen: { hp: 560, radius: 70, points: 25000, pollen: 30 },
};

/** Adds an enemy of `kind` with its own movement params; returns it. */
export function spawnEnemy(world, kind, params) {
  const base = KINDS[kind];
  const hpScale = kind === 'queen' ? 1 + (world.wave / 5 - 1) * 0.45 : 1 + Math.max(0, world.wave - 4) * 0.06;
  const enemy = {
    id: nextEnemyId++,
    kind,
    hp: Math.round(base.hp * hpScale),
    maxHp: Math.round(base.hp * hpScale),
    radius: base.radius,
    points: base.points,
    pollen: base.pollen,
    t: 0,
    flash: 0,
    fireTimer: params.fireDelay ?? 1 + world.rng.next(),
    angle: 0,
    dead: false,
    x: params.x,
    y: params.y,
    ...params,
  };
  world.enemies.push(enemy);
  return enemy;
}

/** How hard the patterns hit on this wave: speed and density grow every wave, step by step. */
export function threat(world) {
  const w = world.wave;
  return { speed: 1 + Math.min(w - 1, 14) * 0.055, density: Math.min(w - 1, 14) };
}

const MOVE = {
  wisp(e, world, dt) {
    // weave down a sine lane, then leave
    e.y += e.speed * dt;
    e.x = e.lane + Math.sin(e.t * e.freq + e.phase) * e.amp;
    if (e.y > VIEW.height + 40) e.gone = true;
  },
  hornet(e, world, dt) {
    if (e.t < e.hover) {
      // swoop to its hover point
      e.x += (e.hx - e.x) * Math.min(1, dt * 3);
      e.y += (e.hy - e.y) * Math.min(1, dt * 3);
      e.angle = Math.sin(e.t * 4) * 0.2;
    } else {
      if (!e.dive) {
        const a = angleTo(e, world.player);
        e.dive = { vx: Math.cos(a) * e.diveSpeed, vy: Math.sin(a) * e.diveSpeed };
      }
      e.x += e.dive.vx * dt;
      e.y += e.dive.vy * dt;
      e.angle = Math.atan2(e.dive.vy, e.dive.vx) - Math.PI / 2;
      if (e.y > VIEW.height + 60 || e.x < -60 || e.x > VIEW.width + 60 || e.y < -80) e.gone = true;
    }
  },
  spitter(e, world, dt) {
    e.y += (e.hy - e.y) * Math.min(1, dt * 1.5);
    e.x += Math.sin(e.t * 0.7 + e.id) * 20 * dt;
    if (e.t > e.stay) {
      e.hy = -80;
      if (e.y < -60) e.gone = true;
    }
  },
  beetle(e, world, dt) {
    e.y += (e.hy - e.y) * Math.min(1, dt * 1.2);
    e.x = e.cx + Math.sin(e.t * 0.6) * e.sweep;
    if (e.t > e.stay) {
      e.hy = VIEW.height + 120;
      if (e.y > VIEW.height + 80) e.gone = true;
    }
  },
  queen(e, world, dt) {
    e.y += (e.hy - e.y) * Math.min(1, dt * 0.8);
    e.x = VIEW.width / 2 + Math.sin(e.t * 0.35) * 380;
  },
};

const ATTACK = {
  /** Wisps fire nothing while alive; each one bursts into a small spore ring when it reaches the moth's height. */
  wisp(e, world) {
    if (!e.popped && e.y > world.player.y - 260) {
      e.popped = true;
      const { speed } = threat(world);
      if (e.id % 2 === 0) ring(world, e, 6 + Math.min(6, world.wave), 140 * speed, e.t, { color: COLORS.violet, radius: 7, source: 'wisp spark' });
    }
  },
  hornet(e, world) {
    const { speed } = threat(world);
    if (e.t < e.hover && e.t > 0.5 && !e.shot) {
      e.shot = true;
      const count = world.wave >= 3 ? 3 : 1;
      aimedFan(world, e, count, 0.35, 260 * speed, { kind: 'needle', color: COLORS.magenta, radius: 5, source: 'hornet needle' });
    }
  },
  spitter(e, world) {
    const { speed, density } = threat(world);
    aimedFan(world, e, 3 + Math.floor(density / 4) * 2, 0.5 + density * 0.02, 230 * speed, { color: COLORS.lime, radius: 8, source: 'spitter spore' });
    return 1.5 - Math.min(0.6, density * 0.05);
  },
  beetle(e, world) {
    const { speed, density } = threat(world);
    ring(world, e, 14 + density * 2, 150 * speed, e.t * 0.7, { color: COLORS.violet, radius: 8, source: 'beetle ring' });
    if (density >= 4) aimedShot(world, e, 300 * speed, { kind: 'needle', color: COLORS.violet, radius: 5, source: 'beetle needle' });
    return 1.7 - Math.min(0.7, density * 0.05);
  },
  queen(e, world) {
    const { speed } = threat(world);
    const hpShare = e.hp / e.maxHp;
    e.phase = hpShare > 0.66 ? 0 : hpShare > 0.33 ? 1 : 2;
    if (e.phase === 0) {
      e.turn = (e.turn ?? 0) + 0.23;
      spiral(world, e, 4, 190 * speed, e.turn, { color: COLORS.magenta, radius: 8, source: 'queen spiral' });
      return 0.12;
    }
    if (e.phase === 1) {
      ring(world, e, 22, 170 * speed, e.t, { color: COLORS.violet, radius: 9, curve: e.flip ? 0.4 : -0.4, source: 'queen petal ring' });
      e.flip = !e.flip;
      aimedFan(world, e, 5, 0.6, 300 * speed, { kind: 'needle', color: COLORS.magenta, radius: 5, source: 'queen thorn' });
      return 0.7;
    }
    e.turn = (e.turn ?? 0) + 0.31;
    spiral(world, e, 6, 210 * speed, e.turn, { color: COLORS.magenta, radius: 7, source: 'queen spiral' });
    spiral(world, e, 3, 150 * speed, -e.turn * 0.7, { color: COLORS.lime, radius: 9, source: 'queen spiral' });
    return 0.14;
  },
};

export function updateEnemies(world, dt) {
  for (const e of world.enemies) {
    e.t += dt;
    if (e.flash > 0) e.flash -= dt;
    MOVE[e.kind](e, world, dt);
    if (e.kind === 'hornet' || e.kind === 'wisp') ATTACK[e.kind](e, world);
    if (e.kind !== 'hornet' && e.kind !== 'wisp') {
      e.fireTimer -= dt;
      const onScreen = e.y > 20 && e.y < VIEW.height - 40;
      if (e.fireTimer <= 0 && onScreen && !world.player.dying) e.fireTimer = ATTACK[e.kind](e, world);
      else if (e.fireTimer <= 0) e.fireTimer = 0.2;
    }
  }
  world.enemies = world.enemies.filter((e) => !e.dead && !e.gone);
}

/** Queen's minions: a quick wisp chain from her side every so often. */
export function queenSummons(world, queen) {
  if (queen.phase >= 1 && Math.floor(queen.t / 6) !== queen.lastSummon) {
    queen.lastSummon = Math.floor(queen.t / 6);
    for (let i = 0; i < 5; i += 1) {
      spawnEnemy(world, 'wisp', { x: queen.x, y: -20 - i * 40, lane: queen.x + (i % 2 ? 160 : -160), speed: 170, freq: 3, phase: i, amp: 120 });
    }
  }
}

export { spawnBullet };
