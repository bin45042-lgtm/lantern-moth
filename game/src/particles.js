// Sparks, rings and floating score numbers: the feedback layer. Pure eye candy, never collides.

import { drawGlow } from './art.js';

export function createParticles() {
  return { sparks: [], rings: [], texts: [] };
}

export function burstSparks(fx, rng, x, y, color, count, speed = 260, life = 0.6) {
  for (let i = 0; i < count; i += 1) {
    const a = rng.range(0, Math.PI * 2);
    const v = rng.range(speed * 0.3, speed);
    fx.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, color, size: rng.range(2, 5) });
  }
}

export function addRing(fx, x, y, color, maxRadius = 60, life = 0.35, width = 4) {
  fx.rings.push({ x, y, color, maxRadius, life, max: life, width });
}

export function addText(fx, x, y, text, color, size = 20, life = 0.9) {
  fx.texts.push({ x, y, text, color, size, life, max: life });
}

export function updateParticles(fx, dt) {
  for (const s of fx.sparks) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= 1 - 2.5 * dt;
    s.vy *= 1 - 2.5 * dt;
    s.life -= dt;
  }
  for (const r of fx.rings) r.life -= dt;
  for (const t of fx.texts) {
    t.y -= 40 * dt;
    t.life -= dt;
  }
  fx.sparks = fx.sparks.filter((s) => s.life > 0);
  fx.rings = fx.rings.filter((r) => r.life > 0);
  fx.texts = fx.texts.filter((t) => t.life > 0);
  if (fx.sparks.length > 900) fx.sparks.splice(0, fx.sparks.length - 900);
}

export function drawParticles(ctx, fx) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const s of fx.sparks) {
    const k = s.life / s.max;
    drawGlow(ctx, s.x, s.y, s.size * 3 * k + 2, s.color);
  }
  for (const r of fx.rings) {
    const k = 1 - r.life / r.max;
    ctx.strokeStyle = r.color;
    ctx.globalAlpha = 1 - k;
    ctx.lineWidth = r.width * (1 - k) + 1;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.maxRadius * k, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.textAlign = 'center';
  for (const t of fx.texts) {
    ctx.globalAlpha = Math.min(1, t.life / t.max * 2);
    ctx.font = `800 ${t.size}px "Trebuchet MS", "Segoe UI", sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(7,10,31,0.85)';
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.restore();
}
