// The heads-up display: SCORE big at top centre with the multiplier under it, lives as moth icons in
// the top-left corner, the WAVE number in the top-right corner, the glow meter (lantern burst) along
// the bottom, the Thorn Queen's health bar, and the wave banners.

import { COLORS, VIEW } from './config.js';
import { drawLifeIcon, hexAlpha } from './art.js';
import { multiplierProgress } from './scoring.js';
import { isBossWave } from './waves.js';

const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';

export function font(weight, size) {
  return `${weight} ${size}px ${FONT}`;
}

export function outlinedText(ctx, text, x, y, fill, size, weight = 800, align = 'center', stroke = 6) {
  ctx.font = font(weight, size);
  ctx.textAlign = align;
  ctx.lineJoin = 'round';
  ctx.lineWidth = stroke;
  ctx.strokeStyle = 'rgba(7,10,31,0.9)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

export const formatScore = (n) => Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export function drawHud(ctx, world, best) {
  const s = world.scoring;
  // top band for legibility
  const band = ctx.createLinearGradient(0, 0, 0, 96);
  band.addColorStop(0, 'rgba(7,10,31,0.85)');
  band.addColorStop(1, 'rgba(7,10,31,0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, VIEW.width, 96);

  outlinedText(ctx, 'SCORE', VIEW.width / 2, 22, COLORS.hudDim, 14, 700);
  outlinedText(ctx, formatScore(s.shown), VIEW.width / 2, 58, COLORS.white, 40, 900);
  drawMultiplier(ctx, s, VIEW.width / 2, 82);

  // lives, top-left corner
  outlinedText(ctx, 'LIVES', 24, 22, COLORS.hudDim, 14, 700, 'left');
  for (let i = 0; i < world.player.lives; i += 1) drawLifeIcon(ctx, 40 + i * 36, 50);

  // wave, top-right corner
  outlinedText(ctx, 'WAVE', VIEW.width - 24, 22, COLORS.hudDim, 14, 700, 'right');
  outlinedText(ctx, `${world.wave}`, VIEW.width - 24, 60, isBossWave(world.wave) ? COLORS.magenta : COLORS.teal, 40, 900, 'right');
  outlinedText(ctx, `BEST ${formatScore(Math.max(best, s.score))}`, VIEW.width - 24, 84, COLORS.hudDim, 13, 700, 'right', 4);

  drawGlowMeter(ctx, s.glow);
  const queen = world.enemies.find((e) => e.kind === 'queen');
  if (queen) drawBossBar(ctx, queen);
  drawBanner(ctx, world);
}

function drawMultiplier(ctx, s, x, y) {
  const color = s.multiplier >= 6 ? COLORS.magenta : s.multiplier >= 3 ? COLORS.amber : COLORS.teal;
  outlinedText(ctx, `x${s.multiplier}`, x - 44, y, color, 18, 900, 'right', 4);
  ctx.fillStyle = 'rgba(233,247,255,0.15)';
  ctx.fillRect(x - 36, y - 10, 100, 6);
  ctx.fillStyle = color;
  ctx.fillRect(x - 36, y - 10, 100 * multiplierProgress(s), 6);
  outlinedText(ctx, 'GRAZE', x + 70, y, COLORS.hudDim, 11, 700, 'left', 3);
}

function drawGlowMeter(ctx, glow) {
  const w = 320;
  const x = (VIEW.width - w) / 2;
  const y = VIEW.height - 26;
  const full = glow >= 100;
  ctx.fillStyle = 'rgba(7,10,31,0.7)';
  ctx.fillRect(x - 4, y - 4, w + 8, 16);
  ctx.fillStyle = full ? COLORS.amberHot : hexAlpha(COLORS.amber, 0.85);
  ctx.fillRect(x, y, (w * glow) / 100, 8);
  outlinedText(ctx, full ? 'LANTERN READY  [X] / RIGHT CLICK' : 'LANTERN', VIEW.width / 2, y - 10, full ? COLORS.amberHot : COLORS.hudDim, 13, 800, 'center', 4);
}

function drawBossBar(ctx, queen) {
  const w = 520;
  const x = (VIEW.width - w) / 2;
  const y = 106;
  ctx.fillStyle = 'rgba(7,10,31,0.75)';
  ctx.fillRect(x - 3, y - 3, w + 6, 14);
  ctx.fillStyle = COLORS.magenta;
  ctx.fillRect(x, y, w * Math.max(0, queen.hp / queen.maxHp), 8);
  outlinedText(ctx, 'THE THORN QUEEN', VIEW.width / 2, y + 30, COLORS.magenta, 16, 900, 'center', 4);
}

function drawBanner(ctx, world) {
  if (world.phase === 'intro') {
    const boss = isBossWave(world.wave);
    const k = Math.min(1, (1.8 - world.phaseTimer) * 4);
    ctx.save();
    ctx.globalAlpha = Math.min(k, world.phaseTimer * 3);
    outlinedText(ctx, boss ? 'WARNING' : `WAVE ${world.wave}`, VIEW.width / 2, VIEW.height / 2 - 10, boss ? COLORS.magenta : COLORS.teal, 72, 900, 'center', 10);
    outlinedText(ctx, boss ? 'THE THORN QUEEN BLOOMS' : waveTip(world.wave), VIEW.width / 2, VIEW.height / 2 + 34, COLORS.white, 22, 700, 'center', 5);
    ctx.restore();
  } else if (world.phase === 'clear') {
    outlinedText(ctx, `WAVE ${world.wave} CLEAR`, VIEW.width / 2, VIEW.height / 2 - 10, COLORS.amber, 60, 900, 'center', 10);
    outlinedText(ctx, `+${formatScore(world.clearBonus ?? 0)} BONUS`, VIEW.width / 2, VIEW.height / 2 + 34, COLORS.white, 26, 800, 'center', 5);
  }
}

const TIPS = [
  'GRAZE BULLETS TO RAISE YOUR MULTIPLIER',
  'HOLD SHIFT TO FOCUS: SLOWER MOTH, TIGHTER SHOTS',
  'BEETLES FIRE RINGS: SLIP THROUGH THE GAPS',
  'A FULL LANTERN BURNS EVERY BULLET INTO POINTS',
  'DYING RESETS YOUR MULTIPLIER',
];

function waveTip(wave) {
  return TIPS[(wave - 1) % TIPS.length];
}
