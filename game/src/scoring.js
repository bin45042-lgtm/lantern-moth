// Scoring that pays for risk: grazing a bullet (letting it pass inside the moth's glow ring without
// touching the core) is worth points and glow, and every 12 grazes in one life lifts the multiplier
// that every kill and pollen is paid at. Dying drops the multiplier back to x1.

import { PLAYER, SCORE } from './config.js';

export function createScore() {
  return { score: 0, shown: 0, multiplier: 1, lifeGrazes: 0, glow: 0, nextExtraLife: SCORE.extraLifeEvery, grazes: 0, kills: 0, bestChain: 1 };
}

/** Adds `base` points times the multiplier; returns what was paid. Reports an extra life when one is earned. */
export function award(world, base) {
  const s = world.scoring;
  const paid = base * s.multiplier;
  s.score += paid;
  while (s.score >= s.nextExtraLife) {
    s.nextExtraLife += SCORE.extraLifeEvery;
    world.player.lives = Math.min(PLAYER.maxLives, world.player.lives + 1);
    world.events.push({ type: 'extraLife' });
  }
  return paid;
}

export function registerGraze(world) {
  const s = world.scoring;
  s.grazes += 1;
  s.lifeGrazes += 1;
  s.glow = Math.min(100, s.glow + SCORE.glowPerGraze);
  const multiplier = Math.min(SCORE.maxMultiplier, 1 + Math.floor(s.lifeGrazes / SCORE.multiplierStep));
  if (multiplier > s.multiplier) world.events.push({ type: 'multiplierUp', value: multiplier });
  s.multiplier = multiplier;
  s.bestChain = Math.max(s.bestChain, multiplier);
  return award(world, SCORE.grazePoints);
}

export function registerKill(world, enemy) {
  const s = world.scoring;
  s.kills += 1;
  s.glow = Math.min(100, s.glow + SCORE.glowPerKill * (enemy.kind === 'beetle' ? 5 : 1));
  return award(world, enemy.points);
}

/** A lost life resets the multiplier and the grazes toward the next step; glow is kept. */
export function resetChain(world) {
  world.scoring.multiplier = 1;
  world.scoring.lifeGrazes = 0;
}

/** Eases the shown score toward the real one so big payouts visibly roll up. */
export function tickShownScore(scoring, dt) {
  const gap = scoring.score - scoring.shown;
  scoring.shown = gap < 1 ? scoring.score : scoring.shown + Math.ceil(gap * Math.min(1, dt * 10));
}

export function multiplierProgress(scoring) {
  if (scoring.multiplier >= SCORE.maxMultiplier) return 1;
  return (scoring.lifeGrazes % SCORE.multiplierStep) / SCORE.multiplierStep;
}
