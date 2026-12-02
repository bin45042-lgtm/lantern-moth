// The night garden behind the action: a gradient sky, a big moon, three parallax layers of giant
// flower and fern silhouettes, and drifting fireflies. Drawn darker than the action so threats pop.

import { COLORS, VIEW } from './config.js';
import { createRng } from './rng.js';
import { drawGlow } from './art.js';

const LAYERS = [
  { speed: 14, color: '#140f36', height: 260, count: 9 },
  { speed: 32, color: '#0f0b29', height: 190, count: 11 },
  { speed: 60, color: '#08061a', height: 120, count: 14 },
];

export function createBackdrop(seed) {
  const rng = createRng(seed ^ 0x5eed);
  const stars = Array.from({ length: 110 }, () => ({
    x: rng.range(0, VIEW.width), y: rng.range(0, VIEW.height * 0.7), r: rng.range(0.5, 1.8), tw: rng.range(0, 6),
  }));
  const layers = LAYERS.map((layer) => ({
    ...layer,
    plants: Array.from({ length: layer.count }, (_, i) => ({
      x: (i / layer.count) * (VIEW.width + 200) + rng.range(-40, 40),
      h: layer.height * rng.range(0.6, 1.2),
      kind: rng.int(0, 2),
      sway: rng.range(0, 6),
    })),
  }));
  const fireflies = Array.from({ length: 26 }, () => ({
    x: rng.range(0, VIEW.width), y: rng.range(VIEW.height * 0.3, VIEW.height), p: rng.range(0, 10),
  }));
  return { stars, layers, fireflies, scroll: 0, tint: 0 };
}

export function updateBackdrop(backdrop, dt, danger) {
  backdrop.scroll += dt;
  backdrop.tint += (danger - backdrop.tint) * Math.min(1, dt * 2);
}

function drawPlant(ctx, x, base, h, kind, sway) {
  ctx.beginPath();
  if (kind === 0) {
    // tall bloom on a stem
    ctx.moveTo(x - 4, base);
    ctx.quadraticCurveTo(x + sway * 6, base - h * 0.5, x, base - h);
    ctx.lineTo(x + 4, base - h);
    ctx.quadraticCurveTo(x + sway * 6 + 8, base - h * 0.5, x + 4, base);
    ctx.fill();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(x + 2 + Math.cos(a) * 18, base - h + Math.sin(a) * 18, 14, 8, a, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 1) {
    // fern fronds
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x, base);
      ctx.quadraticCurveTo(x + i * 30 + sway * 4, base - h * 0.7, x + i * 55, base - h * (0.7 + 0.1 * (2 - Math.abs(i))));
      ctx.lineTo(x + i * 55 + 6, base - h * 0.6);
      ctx.quadraticCurveTo(x + i * 20, base - h * 0.4, x + 6, base);
      ctx.fill();
    }
  } else {
    // mushroom cap
    ctx.fillRect(x - 6, base - h * 0.6, 12, h * 0.6);
    ctx.beginPath();
    ctx.ellipse(x, base - h * 0.6, h * 0.35, h * 0.16, 0, Math.PI, 0);
    ctx.fill();
  }
}

export function drawBackdrop(ctx, backdrop, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, COLORS.sky0);
  sky.addColorStop(0.6, COLORS.sky1);
  sky.addColorStop(1, COLORS.sky2);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  if (backdrop.tint > 0.01) {
    ctx.fillStyle = `rgba(255,61,139,${0.12 * backdrop.tint})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  for (const s of backdrop.stars) {
    const a = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.3 + s.tw));
    ctx.fillStyle = `rgba(233,247,255,${a})`;
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  // moon
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  drawGlow(ctx, 1130, 330, 140, '#3b4fa8', 'rgba(90,110,200,0.12)');
  ctx.restore();
  // a low, dim moon: present, but never brighter than a threat
  ctx.fillStyle = '#8b9ad8';
  ctx.beginPath();
  ctx.arc(1130, 330, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(60,70,140,0.45)';
  ctx.beginPath();
  ctx.arc(1118, 320, 8, 0, Math.PI * 2);
  ctx.arc(1144, 344, 5, 0, Math.PI * 2);
  ctx.arc(1138, 314, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const layer of backdrop.layers) {
    ctx.fillStyle = layer.color;
    const span = VIEW.width + 200;
    for (const p of layer.plants) {
      const x = ((p.x - backdrop.scroll * layer.speed) % span + span) % span - 100;
      drawPlant(ctx, x, VIEW.height + 4, p.h, p.kind, Math.sin(time * 0.8 + p.sway));
    }
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const f of backdrop.fireflies) {
    const x = (f.x + Math.sin(time * 0.7 + f.p) * 40 + VIEW.width) % VIEW.width;
    const y = f.y + Math.cos(time * 0.9 + f.p) * 25;
    const a = Math.max(0, Math.sin(time * 2 + f.p));
    if (a > 0.1) {
      ctx.fillStyle = `rgba(160,190,255,${0.35 * a})`;
      ctx.fillRect(x - 1, y - 1, 2.5, 2.5);
    }
  }
  ctx.restore();
}
