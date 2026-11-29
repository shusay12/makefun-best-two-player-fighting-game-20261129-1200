// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play,
// paused and match over. Rounds and the match are decided by the world.
//
// ?seed=N fixes the random pattern. ?shot=start|play|clash|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. ?test=1 runs a scripted fight in the
// page and puts the result in the page title for a headless check.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BLOCK, EVENT_HIT, EVENT_KO, EVENT_MATCH, PHASE_FIGHT, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, blankInput, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const test = params.get('test') === '1';
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

/** A scripted fight for ?test=1: Kira walks in and lands heavies on a still Rook. */
function runSelfTest() {
  const testWorld = createWorld(createRandom(1));
  const p1Plan = (frame) => {
    const input = blankInput();
    if (frame >= 70 && frame < 190) input.right = true;
    if (frame === 200 || frame === 270 || frame === 340 || frame === 410 || frame === 480 || frame === 550 || frame === 620 || frame === 690 || frame === 760) input.heavy = true;
    // Walk back into range between heavies: knockback pushes Rook away.
    if ((frame >= 236 && frame < 261) || (frame >= 306 && frame < 331) || (frame >= 376 && frame < 401) || (frame >= 446 && frame < 471) || (frame >= 516 && frame < 541) || (frame >= 586 && frame < 611) || (frame >= 656 && frame < 681) || (frame >= 726 && frame < 751)) input.right = true;
    return input;
  };
  let koAt = -1;
  let hits = 0;
  let blocks = 0;
  let frames = 0;
  for (let frame = 0; frame < 60 * 20; frame += 1) {
    frames = frame;
    const events = testWorld.step(STEP, p1Plan(frame), blankInput());
    if (events & EVENT_HIT) hits += 1;
    if (events & EVENT_BLOCK) blocks += 1;
    if (events & EVENT_KO) {
      koAt = frame;
      break;
    }
  }
  const state = testWorld.state;
  const result = {
    koReached: koAt >= 0,
    koFrame: koAt,
    frames,
    hits,
    blocks,
    rookHp: state.fighters[1].hp,
    kiraRoundsWon: state.fighters[0].roundsWon,
    phase: state.phase,
    pass: koAt >= 0 && state.fighters[1].hp === 0 && state.fighters[0].roundsWon === 1,
  };
  document.title = JSON.stringify(result);
  window.__shotReady = true;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    // A fixed clock (2.5 s) makes the staged frame byte-identical every run.
    renderer.draw(world.state, scene.screen, scene.best, 2.5);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startMatch() {
    world.reset();
    screen = SCREEN_PLAY;
    announce('Fight! Kira versus Rook, first to 2 rounds.');
  }

  function handleEvents(events) {
    if (events & EVENT_HIT) {
      audio.hit(false);
      const [a, b] = world.state.fighters;
      announce(`${a.hp < b.hp ? 'Rook' : 'Kira'} lands a hit.`);
    }
    if (events & EVENT_BLOCK) audio.block();
    if (events & EVENT_KO) {
      audio.ko();
      const winner = world.state.fighters[world.state.roundWinner];
      announce(`${winner.def.name} takes the round.`);
    }
    if (events & EVENT_MATCH) {
      screen = SCREEN_OVER;
      const winner = world.state.fighters[world.state.winner];
      if (winner.def.id === 'kira') {
        best += 1;
        saveBest(best);
      }
      announce(`${winner.def.name} wins the match.`);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startMatch();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE) {
      world.step(STEP, blankInput(), blankInput());
    } else if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        const events = world.step(STEP, input.readPlayer(0), input.readPlayer(1));
        handleEvents(events);
        if (world.state.phase === PHASE_MATCH_END) screen = SCREEN_OVER;
        accumulator -= STEP;
      }
      if (screen !== SCREEN_PLAY) accumulator = 0;
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the timer run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });
  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM') audio.toggleMute();
  });

  announce('Ember Clash. Press Space or click to fight.');
  requestAnimationFrame(frame);
}

if (test) runSelfTest();
else if (shot) runShot(shot);
else runGame();
