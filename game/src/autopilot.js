// A simple pilot that plays by the real rules: it tries nine headings (and focus), projects every
// bullet and pest a short time ahead, and takes the heading that stays clear while drifting under
// the nearest pest and skimming bullets for grazes. `horizon` is how far ahead it looks: a long one
// plays well, a short one is caught out like a hurried player.

import { PLAYER, VIEW } from './config.js';

const HEADINGS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];

function danger(world, x, y, t) {
  let worst = Infinity;
  for (const b of world.bullets) {
    const bx = b.x + b.vx * t;
    const by = b.y + b.vy * t;
    const d = Math.hypot(bx - x, by - y) - b.radius;
    if (d < worst) worst = d;
  }
  for (const e of world.enemies) {
    const d = Math.hypot(e.x - x, e.y - y) - e.radius;
    if (d < worst) worst = d;
  }
  return worst;
}

export function autopilot(world, horizon) {
  const p = world.player;
  const target = world.enemies.reduce((best, e) => (e.y > 0 && (!best || e.y > best.y) ? e : best), null);
  let choice = { dx: 0, dy: 0, focus: false };
  let bestScore = -Infinity;
  for (const focus of [false, true]) {
    const speed = focus ? PLAYER.focusSpeed : PLAYER.speed;
    for (const [hx, hy] of HEADINGS) {
      let clearance = Infinity;
      for (let t = 0.05; t <= horizon; t += 0.05) {
        const x = Math.max(24, Math.min(VIEW.width - 24, p.x + hx * speed * t));
        const y = Math.max(40, Math.min(VIEW.height - 64, p.y + hy * speed * t));
        clearance = Math.min(clearance, danger(world, x, y, t));
      }
      const nx = p.x + hx * speed * 0.2;
      const ny = p.y + hy * speed * 0.2;
      let score = Math.min(clearance, 60) * 4;
      if (clearance < 14) score -= 1000;
      if (target) score -= Math.abs(nx - target.x) * 0.25;
      score -= Math.abs(ny - (VIEW.height - 150)) * 0.15;
      if (clearance > 14 && clearance < PLAYER.grazeRadius) score += 30; // grazing pays
      if (focus) score -= 6;
      if (score > bestScore) {
        bestScore = score;
        choice = { dx: hx, dy: hy, focus };
      }
    }
  }
  const crowded = world.bullets.filter((b) => Math.hypot(b.x - p.x, b.y - p.y) < 120).length > 10;
  return { ...choice, target: null, burst: crowded };
}
