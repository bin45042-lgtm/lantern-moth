// Enemy bullet patterns (aimed shots, fans, rings, spirals) and their movement. Patterns are the
// readable language of the game: every one is a shape the player learns, then sped up and stacked.

import { COLORS, VIEW } from './config.js';

let nextBulletId = 1;

export function spawnBullet(world, x, y, angle, speed, opts = {}) {
  world.bullets.push({
    id: nextBulletId++,
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    accel: opts.accel ?? 0,
    curve: opts.curve ?? 0,
    radius: opts.radius ?? 7,
    kind: opts.kind ?? 'spore',
    color: opts.color ?? COLORS.magenta,
    grazed: false,
    source: opts.source ?? 'spore',
    age: 0,
  });
}

export const angleTo = (from, to) => Math.atan2(to.y - from.y, to.x - from.x);

/** One shot straight at the moth. */
export function aimedShot(world, from, speed, opts) {
  spawnBullet(world, from.x, from.y, angleTo(from, world.player), speed, opts);
}

/** `count` shots spread over `spread` radians, centred on the moth. */
export function aimedFan(world, from, count, spread, speed, opts) {
  const base = angleTo(from, world.player);
  for (let i = 0; i < count; i += 1) {
    const k = count === 1 ? 0 : i / (count - 1) - 0.5;
    spawnBullet(world, from.x, from.y, base + k * spread, speed, opts);
  }
}

/** A full ring of `count` bullets, rotated by `offset`. */
export function ring(world, from, count, speed, offset = 0, opts) {
  for (let i = 0; i < count; i += 1) {
    spawnBullet(world, from.x, from.y, offset + (i / count) * Math.PI * 2, speed, opts);
  }
}

/** Arms of a spiral; call every few frames with a growing `turn`. */
export function spiral(world, from, arms, speed, turn, opts) {
  for (let i = 0; i < arms; i += 1) {
    spawnBullet(world, from.x, from.y, turn + (i / arms) * Math.PI * 2, speed, opts);
  }
}

export function updateBullets(world, dt) {
  for (const b of world.bullets) {
    b.age += dt;
    if (b.curve) {
      const c = Math.cos(b.curve * dt);
      const s = Math.sin(b.curve * dt);
      const vx = b.vx * c - b.vy * s;
      b.vy = b.vx * s + b.vy * c;
      b.vx = vx;
    }
    if (b.accel) {
      const speed = Math.hypot(b.vx, b.vy);
      const k = Math.max(0, speed + b.accel * dt) / (speed || 1);
      b.vx *= k;
      b.vy *= k;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  const pad = 40;
  world.bullets = world.bullets.filter(
    (b) => !b.dead && b.x > -pad && b.x < VIEW.width + pad && b.y > -pad && b.y < VIEW.height + pad,
  );
}
