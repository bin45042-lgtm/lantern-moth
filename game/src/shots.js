// The screenshot scenes behind ?shot=title|play|boss|over&seed=N. Each plays the real game forward
// from a fresh world, steered by the autopilot, and stops at a moment worth showing, so a given seed
// always gives the same frame and every frame is the game's own rules at work.

import { STEP } from './config.js';
import { createWorld, drainEvents, stepWorld } from './world.js';
import { autopilot } from './autopilot.js';

const LIMIT_SECONDS = 900;

/** The pilot decides every 4th step (30 times a second, as a quick player might). */
function run(world, horizon, until) {
  let controls = null;
  let step = 0;
  for (let t = 0; t < LIMIT_SECONDS; t += STEP) {
    if (step % 4 === 0) controls = autopilot(world, horizon);
    else controls.burst = false;
    step += 1;
    stepWorld(world, controls, STEP);
    drainEvents(world);
    if (until(world)) return world;
  }
  return world;
}

/** Builds the world a screenshot scene shows; null for the title. */
export function buildShotScene(name, seed) {
  if (name === 'title') return null;
  const world = createWorld(seed);
  const centred = (w) => w.player.x > 380 && w.player.x < 900 && w.player.y > 430 && w.player.y < 630 && !w.player.dying && w.player.invuln <= 0;
  if (name === 'play') {
    // mid-fight from wave 4 on: a beetle's ring on screen, a multiplier earned by grazing
    return run(world, 0.6, (w) => w.wave >= 4 && w.phase === 'play' && w.bullets.length > 60 && w.scoring.multiplier >= 3
      && w.enemies.length >= 3 && w.enemies.some((e) => e.kind === 'beetle') && centred(w));
  }
  if (name === 'boss') {
    return run(world, 0.6, (w) => {
      const queen = w.enemies.find((e) => e.kind === 'queen');
      return Boolean(queen) && queen.hp < queen.maxHp * 0.7 && w.bullets.length > 100 && centred(w);
    });
  }
  if (name === 'over') {
    // a good run to wave 6, then a careless pilot who stops dodging
    run(world, 0.6, (w) => w.wave >= 6);
    return run(world, 0, (w) => w.over);
  }
  return world;
}
