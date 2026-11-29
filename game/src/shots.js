// The screenshot scenes behind ?shot=start|play|clash|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by
// a scripted input sequence, so the frame is what a short game really looks
// like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { blankInput } from './input.js';
import { EVENT_KO, PHASE_FIGHT } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function scriptedInput(frame, plan) {
  const input = blankInput();
  for (const [from, to, patch] of plan) {
    if (frame >= from && frame < to) Object.assign(input, patch);
  }
  return input;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: the title, fighters posed. play: mid-fight, both trading blows.
 * clash: an ember burst flying while Rook swings a heavy. end: a K.O. with
 * the winner's banner up.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'clash' && name !== 'end') {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'clash') {
    // Both fighters open with their burst from opposite sides, so the two
    // projectiles cross mid-stage: give them full meter for the scene.
    world.state.fighters[0].meter = 100;
    world.state.fighters[1].meter = 100;
    for (let frame = 0; frame < 60 * 4; frame += 1) {
      const in1 = blankInput();
      const in2 = blankInput();
      if (frame === 100) in1.special = true;
      if (frame === 110) in2.special = true;
      if (frame >= 150 && frame < 200) in1.right = true;
      if (frame >= 150 && frame < 200) in2.left = true;
      world.step(STEP, in1, in2);
      // By frame 132 both bursts are in flight and still apart: Kira's near
      // the centre, Rook's a little right of it.
      if (frame >= 132 && world.state.projectiles.length > 0) break;
    }
    return { screen: SCREEN_PLAY, best: 0 };
  }
  const p1Plan = [
    [70, 130, { right: true }],
    [140, 141, { jab: true }],
    [170, 171, { jab: true }],
    [200, 260, { right: true }],
    [270, 271, { heavy: true }],
    [330, 331, { special: true }],
    [400, 460, { right: true }],
    [470, 471, { jab: true }],
    [500, 501, { heavy: true }],
  ];
  const p2Plan = [
    [70, 130, { left: true }],
    [150, 151, { jab: true }],
    [190, 250, { left: true }],
    [260, 261, { heavy: true }],
    [300, 330, { block: true }],
    [360, 420, { left: true }],
    [430, 431, { jab: true }],
    [480, 481, { special: true }],
  ];
  // The end scene needs a one-sided beating: Rook stands still while Kira
  // lands heavies until the round ends in a K.O.
  // Walk back into range between heavies: knockback pushes Rook away, and a
  // heavy whiffs past its reach, so each one is set up with a short walk-in.
  const endP1 = [
    [70, 190, { right: true }],
    [200, 201, { heavy: true }],
    [236, 261, { right: true }],
    [270, 271, { heavy: true }],
    [306, 331, { right: true }],
    [340, 341, { heavy: true }],
    [376, 401, { right: true }],
    [410, 411, { heavy: true }],
    [446, 471, { right: true }],
    [480, 481, { heavy: true }],
    [516, 541, { right: true }],
    [550, 551, { heavy: true }],
    [586, 611, { right: true }],
    [620, 621, { heavy: true }],
    [656, 681, { right: true }],
    [690, 691, { heavy: true }],
    [726, 751, { right: true }],
    [760, 761, { heavy: true }],
  ];
  const limit = name === 'end' ? 60 * 14 : name === 'clash' ? 60 * 9 : 60 * 9;
  for (let frame = 0; frame < limit; frame += 1) {
    const in1 = name === 'end' ? scriptedInput(frame, endP1) : scriptedInput(frame, p1Plan);
    const in2 = name === 'end' ? blankInput() : scriptedInput(frame, p2Plan);
    const events = world.step(STEP, in1, in2);
    if (name === 'end' && events & EVENT_KO) break;
    if (name === 'clash' && frame > 470 && world.state.projectiles.length > 0) break;
    if (name === 'play' && frame > 60 * 8 && world.state.phase === PHASE_FIGHT) break;
  }
  const over = world.state.phase !== PHASE_FIGHT && world.state.phase !== 'intro';
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: 0 };
}

export { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE };
