// The screens around play: the title with its how-to-play card, the pause overlay and the game over
// card with the final score, the best score, and the run's stats.

import { COLORS, VIEW } from './config.js';
import { drawBackdrop } from './backdrop.js';
import { drawBullet, drawHornet, drawMoth, drawSpitter, drawWisp, hexAlpha } from './art.js';
import { formatScore, outlinedText } from './hud.js';

export function drawTitle(ctx, backdrop, time, best, muted) {
  drawBackdrop(ctx, backdrop, time);
  ctx.fillStyle = 'rgba(7,10,31,0.35)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // logo
  const bob = Math.sin(time * 2) * 6;
  ctx.save();
  ctx.shadowColor = COLORS.amber;
  ctx.shadowBlur = 30;
  outlinedText(ctx, 'LANTERN', VIEW.width / 2, 150 + bob, COLORS.amberHot, 96, 900, 'center', 12);
  ctx.shadowColor = COLORS.teal;
  outlinedText(ctx, 'MOTH', VIEW.width / 2, 240 + bob, COLORS.teal, 110, 900, 'center', 12);
  ctx.restore();
  outlinedText(ctx, 'A NIGHT-GARDEN BULLET DANCE', VIEW.width / 2, 282, COLORS.white, 20, 700, 'center', 5);

  // a little scene: the moth slipping between spores
  const mx = VIEW.width / 2 + Math.sin(time * 1.4) * 160;
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2 + time * 0.8;
    drawBullet(ctx, { x: VIEW.width / 2 + Math.cos(a) * 260, y: 390 + Math.sin(a) * 50, radius: 7, color: i % 2 ? COLORS.magenta : COLORS.violet, kind: 'spore' });
  }
  drawMoth(ctx, mx, 390, time, Math.cos(time * 1.4) * 0.6, false, false);
  drawHornet(ctx, { x: 250, y: 360 + Math.sin(time * 3) * 10, id: 1, flash: 0, angle: 0.3 }, time);
  drawSpitter(ctx, { x: 1030, y: 370, id: 2, flash: 0 }, time);
  drawWisp(ctx, { x: 160, y: 430 + Math.sin(time * 4) * 14, id: 3, flash: 0 }, time);

  // how to play card
  const cardY = 470;
  ctx.fillStyle = 'rgba(7,10,31,0.72)';
  roundRect(ctx, VIEW.width / 2 - 360, cardY, 720, 150, 18);
  ctx.fill();
  ctx.strokeStyle = hexAlpha(COLORS.teal, 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
  const lines = [
    ['MOVE', 'ARROWS / WASD  or  hold LEFT MOUSE', COLORS.teal],
    ['FOCUS', 'SHIFT: slow, precise, stronger shots', COLORS.teal],
    ['GRAZE', 'skim bullets with your glow: score x1 to x8', COLORS.amber],
    ['LANTERN', 'X / RIGHT CLICK when full: burn all bullets', COLORS.amber],
  ];
  lines.forEach(([key, text, color], i) => {
    outlinedText(ctx, key, VIEW.width / 2 - 200, cardY + 36 + i * 32, color, 20, 900, 'right', 4);
    outlinedText(ctx, text, VIEW.width / 2 - 180, cardY + 36 + i * 32, COLORS.white, 19, 600, 'left', 4);
  });

  const pulse = 0.55 + 0.45 * Math.abs(Math.sin(time * 3));
  ctx.save();
  ctx.globalAlpha = pulse;
  outlinedText(ctx, 'PRESS ENTER OR CLICK TO FLY', VIEW.width / 2, 668, COLORS.amberHot, 30, 900, 'center', 7);
  ctx.restore();
  outlinedText(ctx, `BEST ${formatScore(best)}`, 24, 40, COLORS.white, 22, 800, 'left', 5);
  outlinedText(ctx, muted ? 'SOUND OFF [M]' : 'SOUND ON [M]', VIEW.width - 24, 40, COLORS.hudDim, 16, 700, 'right', 4);
  outlinedText(ctx, 'every life starts at x1. risk pays.', VIEW.width / 2, 704, COLORS.hudDim, 14, 600, 'center', 3);
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(7,10,31,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  outlinedText(ctx, 'PAUSED', VIEW.width / 2, VIEW.height / 2, COLORS.white, 72, 900, 'center', 10);
  outlinedText(ctx, 'P / ESC to resume', VIEW.width / 2, VIEW.height / 2 + 44, COLORS.hudDim, 22, 700, 'center', 5);
}

/** The game over card: final score first and largest, then what earned it. */
export function drawGameOver(ctx, world, best, newBest, time) {
  ctx.fillStyle = 'rgba(7,10,31,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const s = world.scoring;
  outlinedText(ctx, 'GAME OVER', VIEW.width / 2, 170, COLORS.danger, 92, 900, 'center', 12);
  outlinedText(ctx, 'FINAL SCORE', VIEW.width / 2, 240, COLORS.hudDim, 22, 800, 'center', 5);
  ctx.save();
  ctx.shadowColor = COLORS.amber;
  ctx.shadowBlur = 24;
  outlinedText(ctx, formatScore(s.score), VIEW.width / 2, 320, COLORS.amberHot, 84, 900, 'center', 12);
  ctx.restore();
  if (newBest) {
    const k = 0.6 + 0.4 * Math.abs(Math.sin(time * 4));
    ctx.save();
    ctx.globalAlpha = k;
    outlinedText(ctx, 'NEW BEST!', VIEW.width / 2, 362, COLORS.teal, 30, 900, 'center', 6);
    ctx.restore();
  } else {
    outlinedText(ctx, `BEST ${formatScore(best)}`, VIEW.width / 2, 362, COLORS.white, 24, 800, 'center', 5);
  }
  const stats = [
    ['WAVE REACHED', `${world.wave}`],
    ['PESTS DOWN', formatScore(s.kills)],
    ['GRAZES', formatScore(s.grazes)],
    ['BEST MULTIPLIER', `x${s.bestChain}`],
  ];
  ctx.fillStyle = 'rgba(7,10,31,0.75)';
  roundRect(ctx, VIEW.width / 2 - 300, 392, 600, 170, 16);
  ctx.fill();
  stats.forEach(([label, value], i) => {
    outlinedText(ctx, label, VIEW.width / 2 - 40, 432 + i * 36, COLORS.hudDim, 20, 800, 'right', 4);
    outlinedText(ctx, value, VIEW.width / 2 + 0, 432 + i * 36, COLORS.white, 24, 900, 'left', 4);
  });
  if (world.lastDeathCause) {
    outlinedText(ctx, `last hit: ${world.lastDeathCause}`, VIEW.width / 2, 596, COLORS.danger, 18, 700, 'center', 4);
  }
  const pulse = 0.55 + 0.45 * Math.abs(Math.sin(time * 3));
  ctx.save();
  ctx.globalAlpha = pulse;
  outlinedText(ctx, 'ENTER / CLICK TO FLY AGAIN', VIEW.width / 2, 650, COLORS.amberHot, 30, 900, 'center', 7);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
