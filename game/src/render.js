// Draws one frame of the world, back to front: garden, pollen, pests, shots, the moth, bullets on
// top (threats are always the brightest thing), the lantern burst, sparks, and on a death a ring
// and a label around whatever hit the moth.

import { COLORS, PLAYER, VIEW } from './config.js';
import { drawBackdrop } from './backdrop.js';
import { drawParticles } from './particles.js';
import { drawBeetle, drawBullet, drawHornet, drawMoth, drawPlayerShot, drawPollen, drawQueen, drawSpitter, drawWisp, hexAlpha } from './art.js';

const ENEMY_ART = { wisp: drawWisp, hornet: drawHornet, spitter: drawSpitter, beetle: drawBeetle, queen: drawQueen };

export function drawWorld(ctx, world, realTime) {
  const t = world.time;
  ctx.save();
  if (world.shake > 0) {
    const s = world.shake * 10;
    ctx.translate(Math.sin(realTime * 91) * s, Math.cos(realTime * 77) * s);
  }
  drawBackdrop(ctx, world.backdrop, t);
  for (const g of world.pollen) drawPollen(ctx, g, t);
  for (const e of world.enemies) ENEMY_ART[e.kind](ctx, e, t);
  for (const s of world.shots) drawPlayerShot(ctx, s);
  drawPlayer(ctx, world, t);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const b of world.bullets) if (b.kind !== 'needle') drawBullet(ctx, b);
  ctx.restore();
  for (const b of world.bullets) if (b.kind === 'needle') drawBullet(ctx, b);
  drawBurst(ctx, world);
  drawParticles(ctx, world.fx);
  drawKiller(ctx, world, realTime);
  ctx.restore();
}

function drawPlayer(ctx, world, t) {
  const p = world.player;
  if (p.dying || world.phase === 'over') return;
  const blink = p.invuln > 0 && Math.floor(t * 20) % 2 === 0;
  // graze ring: shows the risk zone that pays
  ctx.save();
  ctx.strokeStyle = hexAlpha(COLORS.teal, 0.22 + world.scoring.glow / 400);
  ctx.setLineDash([4, 6]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.grazeRadius, t * 2, t * 2 + Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  drawMoth(ctx, p.x, p.y, t, p.tilt, p.focused, blink);
  // the core that dies, always visible
  ctx.fillStyle = COLORS.white;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.hitRadius - 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.danger;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawBurst(ctx, world) {
  const b = world.burst;
  if (!b) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const grad = ctx.createRadialGradient(b.x, b.y, Math.max(0, b.r - 80), b.x, b.y, b.r);
  grad.addColorStop(0, 'rgba(255,191,60,0)');
  grad.addColorStop(0.8, 'rgba(255,191,60,0.35)');
  grad.addColorStop(1, 'rgba(255,241,176,0.9)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** On a death: a pulsing ring on the culprit and its name, so every death has a visible reason. */
function drawKiller(ctx, world, realTime) {
  const k = world.killer;
  if (!k) return;
  const r = 26 + Math.sin(realTime * 20) * 4;
  ctx.save();
  ctx.strokeStyle = COLORS.danger;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(k.x, k.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = '800 20px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  const label = `HIT BY ${k.cause.toUpperCase()}`;
  const ly = k.y < 80 ? k.y + r + 26 : k.y - r - 12;
  ctx.lineWidth = 5;
  ctx.strokeStyle = COLORS.ink;
  ctx.strokeText(label, Math.max(140, Math.min(VIEW.width - 140, k.x)), ly);
  ctx.fillStyle = COLORS.danger;
  ctx.fillText(label, Math.max(140, Math.min(VIEW.width - 140, k.x)), ly);
  ctx.restore();
}
