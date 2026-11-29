// Every tuning number and colour for Ember Clash in one place. The arena is a
// fixed 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 612 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A round lasts this long; the healthier fighter wins on time. */
export const ROUND_SECONDS = 60;
/** Rounds needed to take the match. */
export const ROUNDS_TO_WIN = 2;
/** Seconds the KO / round-end banner shows before the next round starts. */
export const ROUND_END_SECONDS = 2.2;

export const FIGHTER = {
  width: 74,
  height: 168,
  walkSpeed: 300,
  jumpSpeed: 780,
  gravity: 2100,
  maxHp: 100,
  maxMeter: 100,
  /** Meter gained for landing a hit / taking one. */
  meterOnHit: 14,
  meterOnHurt: 7,
  /** Blocked hits chip for this much and build no meter for the attacker. */
  blockChip: 1,
  /** Frames of freeze on a landed hit (hitstop): the punch reads. */
  hitstopFrames: 4,
};

/**
 * The three moves. Each has a distinct reach and recovery, so the match-up is
 * about spacing: jab is fast and short, heavy is long and slow, ember burst
 * (special) crosses the whole stage but costs meter and leaves you open.
 */
export const MOVES = {
  jab: { name: 'Jab', range: 82, damage: 6, startup: 4, active: 4, recovery: 9, knockback: 90, hitstop: 3 },
  heavy: { name: 'Heavy', range: 104, damage: 13, startup: 12, active: 5, recovery: 19, knockback: 210, hitstop: 5 },
  special: { name: 'Ember Burst', range: 9999, damage: 10, startup: 14, active: 3, recovery: 22, knockback: 140, hitstop: 4, meterCost: 30, projectileSpeed: 560 },
};

export const PALETTE = {
  skyTop: '#1c1030',
  skyMid: '#57233f',
  skyLow: '#c65a2e',
  sun: '#ffd27a',
  ground: '#241a2e',
  groundTop: '#3a2b45',
  crowd: '#120d1c',
  panel: '#171224',
  text: '#fff3e0',
  muted: '#c9b8d8',
  ember: '#ff7a2f',
  emberDark: '#c22e12',
  emberLight: '#ffc46b',
  boulder: '#7fa8c9',
  boulderDark: '#3d5a78',
  boulderLight: '#cfe6f7',
  spark: '#ffe066',
  hpFull: '#7ee787',
  hpLow: '#ff5a4e',
  meter: '#ffb347',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the match wins are kept between visits (this browser only). */
export const BEST_KEY = 'ember-clash.wins';
