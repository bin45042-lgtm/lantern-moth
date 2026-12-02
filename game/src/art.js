// The game's own sprites, drawn as bold vector shapes on the canvas: the lantern moth, the four
// night-garden pests, the Thorn Queen, spores, needles and pollen. Glowing bullets are drawn once
// to small offscreen canvases and stamped, so a screen full of them stays fast.

import { COLORS } from './config.js';

const glowCache = new Map();

/** A soft radial glow sprite of `color`, `radius` px, cached. */
function glowSprite(color, radius, core = COLORS.white) {
  const key = `${color}|${radius}|${core}`;
  let sprite = glowCache.get(key);
  if (sprite) return sprite;
  const size = radius * 2;
  sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const g = sprite.getContext('2d');
  const grad = g.createRadialGradient(radius, radius, 0, radius, radius, radius);
  grad.addColorStop(0, core);
  grad.addColorStop(0.28, core);
  grad.addColorStop(0.36, color);
  grad.addColorStop(0.6, hexAlpha(color, 0.35));
  grad.addColorStop(1, hexAlpha(color, 0));
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  glowCache.set(key, sprite);
  return sprite;
}

export function hexAlpha(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

export function drawGlow(ctx, x, y, radius, color, core) {
  const sprite = glowSprite(color, Math.max(2, Math.round(radius)), core);
  ctx.drawImage(sprite, x - sprite.width / 2, y - sprite.height / 2);
}

/** The player: an amber-bodied moth with teal eye-spot wings and a lantern glow. */
export function drawMoth(ctx, x, y, time, tilt, focused, blink) {
  if (blink) return;
  const flap = Math.sin(time * 26) * 0.35 + 0.65;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'lighter';
  drawGlow(ctx, 0, 6, 70, COLORS.amber, 'rgba(255,191,60,0.25)');
  ctx.globalCompositeOperation = 'source-over';
  ctx.rotate(tilt * 0.25);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    // fore wing
    ctx.fillStyle = COLORS.tealDeep;
    ctx.strokeStyle = COLORS.teal;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(3, -4);
    ctx.quadraticCurveTo(26 * flap + 8, -34, 34 * flap + 6, -6);
    ctx.quadraticCurveTo(24 * flap + 6, 6, 3, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // hind wing
    ctx.beginPath();
    ctx.moveTo(3, 3);
    ctx.quadraticCurveTo(24 * flap + 4, 10, 18 * flap + 4, 26);
    ctx.quadraticCurveTo(8, 22, 3, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // eye spot
    ctx.fillStyle = COLORS.amber;
    ctx.beginPath();
    ctx.arc(20 * flap + 5, -12, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.ink;
    ctx.beginPath();
    ctx.arc(20 * flap + 5, -12, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // body
  const body = ctx.createLinearGradient(0, -16, 0, 20);
  body.addColorStop(0, COLORS.amberHot);
  body.addColorStop(1, COLORS.amber);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 2, 6, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,60,0,0.6)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-5, 6 + i * 4);
    ctx.lineTo(5, 6 + i * 4);
    ctx.stroke();
  }
  // feathery antennae
  ctx.strokeStyle = COLORS.amberHot;
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 2, -14);
    ctx.quadraticCurveTo(side * 8, -26, side * 14, -28);
    ctx.stroke();
  }
  ctx.restore();
  if (focused) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

/** Hornet: fast diver, magenta and ink stripes. */
export function drawHornet(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle ?? 0);
  const buzz = Math.sin(time * 60 + e.id) * 4;
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 14, -6 + buzz * 0.3, 13, 6 + buzz * 0.4, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = e.flash > 0.035 ? COLORS.white : COLORS.magenta;
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.ink;
  for (let i = -1; i <= 1; i += 1) ctx.fillRect(-10, i * 7 - 2, 20, 3.5);
  ctx.beginPath();
  ctx.moveTo(-3, 16);
  ctx.lineTo(0, 26);
  ctx.lineTo(3, 16);
  ctx.fill();
  ctx.fillStyle = COLORS.amberHot;
  ctx.beginPath();
  ctx.arc(-4, -13, 2.5, 0, Math.PI * 2);
  ctx.arc(4, -13, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Beetle: armoured violet tank that soaks shots and fires spore rings. */
export function drawBeetle(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  const legs = Math.sin(time * 12 + e.id) * 4;
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 4;
  for (let i = -1; i <= 1; i += 1) {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 18, i * 10);
      ctx.lineTo(side * 32, i * 12 + (side * i % 2 === 0 ? legs : -legs));
      ctx.stroke();
    }
  }
  const shell = ctx.createLinearGradient(-26, -26, 26, 26);
  shell.addColorStop(0, e.flash > 0.035 ? COLORS.white : '#c69bff');
  shell.addColorStop(1, e.flash > 0.035 ? COLORS.white : '#4b1d8f');
  ctx.fillStyle = shell;
  ctx.beginPath();
  ctx.ellipse(0, 2, 24, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(11,11,24,0.8)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(0, 30);
  ctx.stroke();
  ctx.fillStyle = COLORS.ink;
  ctx.beginPath();
  ctx.ellipse(0, -24, 13, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.lime;
  ctx.beginPath();
  ctx.arc(-5, -26, 2.6, 0, Math.PI * 2);
  ctx.arc(5, -26, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // health pips
  const pips = Math.ceil((e.hp / e.maxHp) * 5);
  for (let i = 0; i < pips; i += 1) {
    ctx.fillStyle = COLORS.lime;
    ctx.fillRect(-12 + i * 5, 8, 3, 8);
  }
  ctx.restore();
}

/** Spitter: a carnivorous bloom rooted in place that aims spores at the moth. */
export function drawSpitter(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  const open = 0.6 + 0.4 * Math.sin(time * 5 + e.id);
  for (let i = 0; i < 6; i += 1) {
    ctx.save();
    ctx.rotate((i / 6) * Math.PI * 2 + time * 0.6);
    ctx.fillStyle = e.flash > 0.035 ? COLORS.white : i % 2 ? '#7fd62a' : COLORS.lime;
    ctx.beginPath();
    ctx.ellipse(0, -16 * open - 6, 8, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = COLORS.ink;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.magenta;
  ctx.beginPath();
  ctx.arc(0, 0, 7 * open, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Wisp: a small cold flame that weaves down in chains. */
export function drawWisp(ctx, e, time) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  drawGlow(ctx, e.x, e.y, 26, COLORS.violet, e.flash > 0.035 ? COLORS.white : '#e3ccff');
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = COLORS.ink;
  ctx.beginPath();
  ctx.arc(e.x - 3, e.y - 1, 1.8, 0, Math.PI * 2);
  ctx.arc(e.x + 3, e.y - 1, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(227,204,255,0.7)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(e.x, e.y - 8);
  ctx.quadraticCurveTo(e.x + Math.sin(time * 10 + e.id) * 8, e.y - 20, e.x, e.y - 28);
  ctx.stroke();
  ctx.restore();
}

/** The Thorn Queen: the boss of every fifth wave, a thorned rose with a crown and a beating heart. */
export function drawQueen(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  const pulse = 1 + Math.sin(time * 6) * 0.04;
  ctx.scale(pulse, pulse);
  ctx.globalCompositeOperation = 'lighter';
  drawGlow(ctx, 0, 0, 150, COLORS.magenta, 'rgba(255,61,139,0.15)');
  ctx.globalCompositeOperation = 'source-over';
  // thorn vines
  ctx.strokeStyle = '#2b6b3a';
  ctx.lineWidth = 8;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + Math.sin(time + i) * 0.1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(Math.cos(a + 0.4) * 70, Math.sin(a + 0.4) * 70, Math.cos(a) * 110, Math.sin(a) * 110);
    ctx.stroke();
    ctx.fillStyle = COLORS.lime;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 110, Math.sin(a) * 110);
    ctx.lineTo(Math.cos(a + 0.12) * 92, Math.sin(a + 0.12) * 92);
    ctx.lineTo(Math.cos(a - 0.12) * 92, Math.sin(a - 0.12) * 92);
    ctx.fill();
  }
  // petals, three rings
  const rings = [[64, 10, '#8a1347'], [48, 8, '#d01f63'], [32, 6, COLORS.magenta]];
  rings.forEach(([radius, count, color], r) => {
    for (let i = 0; i < count; i += 1) {
      ctx.save();
      ctx.rotate((i / count) * Math.PI * 2 + r * 0.3 + time * (r % 2 ? -0.3 : 0.2));
      ctx.fillStyle = e.flash > 0.035 ? COLORS.white : color;
      ctx.beginPath();
      ctx.ellipse(0, -radius * 0.6, radius * 0.38, radius * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });
  ctx.fillStyle = COLORS.amberHot;
  ctx.beginPath();
  ctx.arc(0, 0, 14 + Math.sin(time * 9) * 2, 0, Math.PI * 2);
  ctx.fill();
  // crown
  ctx.fillStyle = COLORS.amber;
  ctx.beginPath();
  ctx.moveTo(-30, -70);
  for (let i = 0; i <= 4; i += 1) {
    ctx.lineTo(-30 + i * 15, i % 2 ? -78 : -100);
  }
  ctx.lineTo(30, -70);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Enemy bullets: round spores and long needles, both with a white core so they read on any colour. */
export function drawBullet(ctx, b) {
  if (b.kind === 'needle') {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.atan2(b.vy, b.vx));
    ctx.fillStyle = hexAlpha(b.color, 0.5);
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.white;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  drawGlow(ctx, b.x, b.y, b.radius * 2.4, b.color);
}

export function drawPollen(ctx, p, time) {
  const s = 7 + Math.sin(time * 10 + p.id) * 1.5;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(time * 3 + p.id);
  ctx.globalCompositeOperation = 'lighter';
  drawGlow(ctx, 0, 0, 16, COLORS.amber);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = COLORS.amberHot;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(s * 0.7, 0);
  ctx.lineTo(0, s);
  ctx.lineTo(-s * 0.7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawPlayerShot(ctx, s) {
  ctx.fillStyle = 'rgba(54,241,216,0.35)';
  ctx.fillRect(s.x - 4, s.y - 14, 8, 28);
  ctx.fillStyle = COLORS.white;
  ctx.fillRect(s.x - 1.5, s.y - 12, 3, 24);
}

/** A small moth icon for the lives counter. */
export function drawLifeIcon(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = COLORS.teal;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.quadraticCurveTo(side * 14, -14, side * 15, 0);
    ctx.quadraticCurveTo(side * 10, 9, 0, 3);
    ctx.fill();
  }
  ctx.fillStyle = COLORS.amber;
  ctx.beginPath();
  ctx.ellipse(0, 1, 3, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
