// The two fighters of Ember Clash. Original characters, drawn from canvas
// shapes in render.js: Kira, a quick ember fox, and Rook, a slow iron golem.
// Their stats are the match-up: Kira is faster with a quicker jab, Rook hits
// harder and walks through more, so each side has a plan to learn.

export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Fox',
    colour: '#ff7a2f',
    dark: '#c22e12',
    light: '#ffc46b',
    walkSpeed: 330,
    jumpSpeed: 820,
    jabDamage: 6,
    heavyDamage: 12,
    specialDamage: 10,
    /** Rook's armour: Kira takes slightly less knockback, Rook deals more. */
    knockbackTaken: 1.0,
    blurb: 'Fast feet, fast paws. Jab in, burst out.',
  },
  rook: {
    id: 'rook',
    name: 'ROOK',
    title: 'the Iron Golem',
    colour: '#7fa8c9',
    dark: '#3d5a78',
    light: '#cfe6f7',
    walkSpeed: 250,
    jumpSpeed: 700,
    jabDamage: 7,
    heavyDamage: 16,
    specialDamage: 12,
    knockbackTaken: 0.7,
    blurb: 'Slow, heavy, unmoved. One clean heavy ends rounds.',
  },
};

/** A fresh fighter state at a spawn x, facing the other side. */
export function createFighter(def, x, facing) {
  return {
    def,
    x,
    y: 0, // height above the ground; 0 = standing on it
    vx: 0,
    vy: 0,
    facing, // 1 = faces right, -1 = faces left
    hp: 100,
    meter: 0,
    roundsWon: 0,
    state: 'idle', // idle | walk | jump | block | attack | hit | ko
    stateT: 0, // frames spent in this state
    move: null, // the move being performed, while state === 'attack'
    moveHitDone: false,
    attackCooldown: 0,
    onGround: true,
    blocking: false,
  };
}
