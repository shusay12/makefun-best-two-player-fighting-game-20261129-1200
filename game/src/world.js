// The fight simulation: movement, jumps, blocks, three moves with distinct
// reach and recovery, projectiles, hitstop, rounds and the match. Pure logic —
// no DOM here, so the same file runs in the browser and in a Node self-test.
import { FIELD, FIGHTER, MOVES, ROUND_SECONDS, ROUNDS_TO_WIN, ROUND_END_SECONDS, STEP } from './config.js';
import { FIGHTERS, createFighter } from './fighters.js';

export const EVENT_HIT = 1;
export const EVENT_BLOCK = 2;
export const EVENT_KO = 4;
export const EVENT_ROUND = 8;
export const EVENT_MATCH = 16;

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

const INTRO_FRAMES = 50;
const HIT_STUN = { jab: 12, heavy: 20, special: 14 };

function spawnX(index) {
  return index === 0 ? 380 : FIELD.width - 380;
}

export function createWorld(random) {
  const state = {
    fighters: [createFighter(FIGHTERS.kira, spawnX(0), 1), createFighter(FIGHTERS.rook, spawnX(1), -1)],
    projectiles: [],
    particles: [],
    floaters: [],
    phase: PHASE_INTRO,
    phaseT: 0,
    round: 1,
    timer: ROUND_SECONDS,
    hitstop: 0,
    shake: 0,
    winner: null,
    roundWinner: null,
    roundEndReason: '',
    introText: 'ROUND 1',
  };

  function resetRound() {
    state.fighters[0] = createFighter(FIGHTERS.kira, spawnX(0), 1);
    state.fighters[1] = createFighter(FIGHTERS.rook, spawnX(1), -1);
    state.fighters[0].roundsWon = state.roundWins0;
    state.fighters[1].roundsWon = state.roundWins1;
    state.projectiles = [];
    state.particles = [];
    state.floaters = [];
    state.timer = ROUND_SECONDS;
    state.phase = PHASE_INTRO;
    state.phaseT = 0;
    state.roundWinner = null;
    state.introText = `ROUND ${state.round}`;
  }

  function reset() {
    state.roundWins0 = 0;
    state.roundWins1 = 0;
    state.round = 1;
    state.winner = null;
    resetRound();
  }

  function addSparks(x, y, colour, count) {
    for (let i = 0; i < count; i += 1) {
      const a = random() * Math.PI * 2;
      const speed = 120 + random() * 320;
      state.particles.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 60, life: 0.28 + random() * 0.2, max: 0.48, colour, size: 3 + random() * 4 });
    }
  }

  function addFloater(x, y, text, colour) {
    state.floaters.push({ x, y, text, colour, life: 0.8, max: 0.8 });
  }

  /** Resolve one landed move: damage, block chip, knockback, meter, sparks. */
  function applyHit(attacker, defender, moveKey, move, isProjectile) {
    const blocked = defender.state === 'block' && defender.facing === -attacker.facing;
    const frontX = attacker.x + attacker.facing * 46;
    const hitY = FIELD.groundY - 110;
    if (blocked) {
      defender.hp = Math.max(0, defender.hp - FIGHTER.blockChip);
      defender.vx = attacker.facing * 60;
      addSparks(frontX, hitY, '#9fd8ff', 6);
      addFloater(defender.x, hitY - 40, 'BLOCK', '#9fd8ff');
      return EVENT_BLOCK;
    }
    const damage = moveKey === 'jab' ? attacker.def.jabDamage : moveKey === 'heavy' ? attacker.def.heavyDamage : attacker.def.specialDamage;
    defender.hp = Math.max(0, defender.hp - damage);
    defender.state = 'hit';
    defender.stateT = 0;
    defender.vx = attacker.facing * move.knockback * defender.def.knockbackTaken;
    defender.vy = moveKey === 'heavy' ? 160 : 0;
    if (defender.vy > 0) defender.onGround = false;
    attacker.meter = Math.min(FIGHTER.maxMeter, attacker.meter + FIGHTER.meterOnHit);
    defender.meter = Math.min(FIGHTER.maxMeter, defender.meter + FIGHTER.meterOnHurt);
    state.hitstop = move.hitstop;
    state.shake = moveKey === 'heavy' ? 7 : 3;
    addSparks(frontX, hitY, '#ffe066', moveKey === 'heavy' ? 16 : 10);
    addFloater(defender.x, hitY - 40, `-${damage}`, '#ffe066');
    return EVENT_HIT;
  }

  /** Is the defender inside this move's reach, in front of the attacker? */
  function inRange(attacker, defender, range) {
    const gap = (defender.x - attacker.x) * attacker.facing;
    if (gap < -20 || gap > range + 40) return false;
    return Math.abs(defender.y - attacker.y) < 120;
  }

  function startMove(fighter, moveKey) {
    const move = MOVES[moveKey];
    if (moveKey === 'special' && fighter.meter < move.meterCost) return false;
    if (moveKey === 'special') fighter.meter -= move.meterCost;
    fighter.state = 'attack';
    fighter.stateT = 0;
    fighter.move = moveKey;
    fighter.moveHitDone = false;
    fighter.vx = 0;
    return true;
  }

  function stepFighter(fighter, foe, input) {
    fighter.stateT += 1;
    fighter.attackCooldown = Math.max(0, fighter.attackCooldown - 1);
    if (fighter.state === 'ko') return;
    if (fighter.state === 'hit') {
      // Knockback slides the fighter, then friction stops the slide.
      fighter.vx *= 0.88;
      const stun = HIT_STUN[fighter.move === 'heavy' ? 'heavy' : 'jab'];
      if (fighter.stateT >= stun && fighter.onGround) {
        fighter.state = 'idle';
        fighter.stateT = 0;
      }
    } else if (fighter.state === 'attack') {
      const move = MOVES[fighter.move];
      const total = move.startup + move.active + move.recovery;
      if (fighter.move === 'special' && !fighter.moveHitDone && fighter.stateT === move.startup) {
        state.projectiles.push({
          x: fighter.x + fighter.facing * 60,
          y: FIELD.groundY - 118,
          vx: fighter.facing * move.projectileSpeed,
          damage: fighter.def.specialDamage,
          owner: fighter,
          colour: fighter.def.id === 'kira' ? '#ff7a2f' : '#7fa8c9',
          life: 1.6,
        });
        fighter.moveHitDone = true;
      } else if (fighter.move !== 'special' && !fighter.moveHitDone && fighter.stateT >= move.startup && fighter.stateT < move.startup + move.active) {
        if (inRange(fighter, foe, move.range)) {
          fighter.moveHitDone = true;
          return applyHit(fighter, foe, fighter.move, move, false);
        }
      }
      if (fighter.stateT >= total) {
        fighter.state = 'idle';
        fighter.stateT = 0;
        fighter.move = null;
      }
      return 0;
    } else {
      // Idle / walk / jump / block: read the held keys.
      fighter.blocking = false;
      if (input.block && fighter.onGround) {
        fighter.state = 'block';
        fighter.blocking = true;
        fighter.vx = 0;
      } else if (input.jump && fighter.onGround) {
        fighter.vy = fighter.def.jumpSpeed;
        fighter.onGround = false;
        fighter.state = 'jump';
        fighter.stateT = 0;
      } else if (input.left || input.right) {
        const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        fighter.vx = dir * fighter.def.walkSpeed;
        fighter.facing = dir;
        if (fighter.onGround) fighter.state = 'walk';
      } else {
        fighter.vx = 0;
        if (fighter.onGround) fighter.state = 'idle';
      }
      if (fighter.onGround && fighter.state !== 'block') {
        if (input.jab) startMove(fighter, 'jab');
        else if (input.heavy) startMove(fighter, 'heavy');
        else if (input.special) startMove(fighter, 'special');
      }
    }
    return 0;
  }

  function stepPhysics(fighter) {
    if (!fighter.onGround) {
      fighter.vy -= FIGHTER.gravity * STEP;
      fighter.y += fighter.vy * STEP;
      if (fighter.y <= 0) {
        fighter.y = 0;
        fighter.vy = 0;
        fighter.onGround = true;
        if (fighter.state === 'jump') {
          fighter.state = 'idle';
          fighter.stateT = 0;
        }
      }
    }
    fighter.x += fighter.vx * STEP;
    fighter.x = Math.max(56, Math.min(FIELD.width - 56, fighter.x));
    // Fighters cannot pass through each other: push apart on overlap.
    const [a, b] = state.fighters;
    const gap = b.x - a.x;
    if (Math.abs(gap) < 88 && Math.abs(a.y - b.y) < 100) {
      const push = (88 - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      a.x = Math.max(56, a.x - push * dir);
      b.x = Math.min(FIELD.width - 56, b.x + push * dir);
    }
    // Face each other while fighting.
    if (state.phase === PHASE_FIGHT && fighter.state !== 'attack' && fighter.state !== 'hit' && fighter.state !== 'ko') {
      fighter.facing = fighter === a ? (b.x >= a.x ? 1 : -1) : (a.x >= b.x ? 1 : -1);
    }
  }

  function endRound(winnerIndex, reason) {
    const winner = state.fighters[winnerIndex];
    const loser = state.fighters[1 - winnerIndex];
    loser.state = 'ko';
    loser.stateT = 0;
    state.roundWinner = winnerIndex;
    state.roundEndReason = reason;
    if (winnerIndex === 0) state.roundWins0 += 1;
    else state.roundWins1 += 1;
    winner.roundsWon = winnerIndex === 0 ? state.roundWins0 : state.roundWins1;
    state.projectiles = [];
    if (winner.roundsWon >= ROUNDS_TO_WIN) {
      state.phase = PHASE_MATCH_END;
      state.winner = winnerIndex;
      state.phaseT = 0;
      return EVENT_KO | EVENT_MATCH;
    }
    state.phase = PHASE_ROUND_END;
    state.phaseT = 0;
    return EVENT_KO | EVENT_ROUND;
  }

  function step(dt, input1, input2) {
    state.phaseT += 1;
    state.shake = Math.max(0, state.shake - 0.6);
    // Particles and floaters always animate, even on the title screen.
    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 500 * dt;
      p.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    for (const f of state.floaters) {
      f.y -= 42 * dt;
      f.life -= dt;
    }
    state.floaters = state.floaters.filter((f) => f.life > 0);

    if (state.phase === PHASE_INTRO) {
      if (state.phaseT >= INTRO_FRAMES) {
        state.phase = PHASE_FIGHT;
        state.phaseT = 0;
      }
      return 0;
    }
    if (state.phase === PHASE_ROUND_END) {
      if (state.phaseT >= ROUND_END_SECONDS / STEP) {
        state.round += 1;
        resetRound();
      }
      return 0;
    }
    if (state.phase === PHASE_MATCH_END) return 0;

    // Hitstop freezes the fighters for a few frames so a landed hit reads.
    if (state.hitstop > 0) {
      state.hitstop -= 1;
      return 0;
    }

    state.timer -= dt;
    let events = 0;
    events |= stepFighter(state.fighters[0], state.fighters[1], input1) || 0;
    events |= stepFighter(state.fighters[1], state.fighters[0], input2) || 0;
    stepPhysics(state.fighters[0]);
    stepPhysics(state.fighters[1]);

    // Projectiles fly, and hit the fighter that did not throw them.
    for (const pr of state.projectiles) {
      pr.x += pr.vx * dt;
      pr.life -= dt;
      const foe = pr.owner === state.fighters[0] ? state.fighters[1] : state.fighters[0];
      if (pr.life > 0 && foe.state !== 'ko' && Math.abs(pr.x - foe.x) < 52 && Math.abs(foe.y) < 130) {
        pr.life = 0;
        events |= applyHit(pr.owner, foe, 'special', MOVES.special, true);
      }
    }
    state.projectiles = state.projectiles.filter((pr) => pr.life > 0 && pr.x > -40 && pr.x < FIELD.width + 40);

    // A KO ends the round at once; the timer decides it otherwise.
    for (let i = 0; i < 2; i += 1) {
      if (state.fighters[i].hp <= 0) {
        events |= endRound(1 - i, 'K.O.');
        return events;
      }
    }
    if (state.timer <= 0) {
      state.timer = 0;
      const [a, b] = state.fighters;
      if (a.hp === b.hp) {
        // A drawn round replays: nobody scores, the round restarts.
        state.roundEndReason = 'DRAW';
        state.phase = PHASE_ROUND_END;
        state.phaseT = 0;
        return events | EVENT_ROUND;
      }
      events |= endRound(a.hp > b.hp ? 0 : 1, 'TIME');
      return events;
    }
    return events;
  }

  reset();
  return { state, step, reset, resetRound };
}
