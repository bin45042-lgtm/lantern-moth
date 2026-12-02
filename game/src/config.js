// Lantern Moth: every tuning number in one place, so the feel of the game is edited here.

/** The fixed playfield, in logical pixels; the canvas is scaled to fit the window around it. */
export const VIEW = { width: 1280, height: 720 };

/** One simulation step: the game always updates at 120 Hz, however fast the screen draws. */
export const STEP = 1 / 120;

export const PLAYER = {
  speed: 430,          // px/s with keys
  focusSpeed: 190,     // px/s while Shift (focus) is held
  hitRadius: 5,        // the tiny core that dies
  grazeRadius: 40,     // a bullet inside this ring but outside the core grazes
  fireEvery: 0.075,    // seconds between twin shots
  shotSpeed: 1150,
  shotDamage: 1,
  startLives: 3,
  invulnSeconds: 2.2,
  maxLives: 6,
};

export const SCORE = {
  grazePoints: 25,         // each graze, before the multiplier
  glowPerGraze: 6,         // glow meter gained per graze (meter is 0..100)
  glowPerKill: 2,
  multiplierStep: 12,      // every 12 grazes in a life lifts the multiplier one step
  maxMultiplier: 8,
  pollenPoints: 50,
  waveClearBonus: 1000,    // times the wave number
  extraLifeEvery: 60000,
  burstBulletPoints: 30,
};

export const BURST = {
  cost: 100,               // a full glow meter
  radiusSpeed: 1500,       // how fast the lantern ring grows
  maxRadius: 1500,
  invulnSeconds: 1.2,
};

/** The signature palette: night indigo, lantern amber, moon teal, hostile magenta. */
export const COLORS = {
  sky0: '#070a1f',
  sky1: '#1a1446',
  sky2: '#3a1c5c',
  moon: '#e9f7ff',
  amber: '#ffbf3c',
  amberHot: '#fff1b0',
  teal: '#36f1d8',
  tealDeep: '#0f7f8f',
  magenta: '#ff3d8b',
  violet: '#a35cff',
  lime: '#b6ff4a',
  danger: '#ff4f5e',
  ink: '#0b0b18',
  white: '#ffffff',
  hudDim: 'rgba(233,247,255,0.55)',
};

export const STORAGE_KEY = 'lantern-moth.best';
