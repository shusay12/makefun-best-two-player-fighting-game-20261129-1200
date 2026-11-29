// Everything on screen, drawn on one canvas from the world state: the sunset
// arena, the two fighters (original shapes, distinct silhouettes and colours),
// health and meter bars, round pips, hit sparks, and the title / pause /
// round-end / match-end screens. No images, no fonts loaded: shapes and text.
import { FIELD, FONT, MOVES, PALETTE } from './config.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';
import { padButtons } from './input.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const crowdHeights = [];
  for (let i = 0; i < 90; i += 1) crowdHeights.push(14 + ((i * 37) % 26));

  function drawStage(state, time) {
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(0.8, PALETTE.skyLow);
    sky.addColorStop(1, PALETTE.ground);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Low sun and its glow over the arena roofline.
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(640, 470, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,210,122,0.16)';
    ctx.beginPath();
    ctx.arc(640, 470, 120, 0, Math.PI * 2);
    ctx.fill();
    // Distant rooftops and torches.
    ctx.fillStyle = '#1a1226';
    for (let i = 0; i < 8; i += 1) {
      const x = i * 170 - 20;
      ctx.fillRect(x, 430 - (i % 3) * 26, 150, 200);
    }
    for (const tx of [120, 1160]) {
      const flick = Math.sin(time * 9 + tx) * 3;
      ctx.fillStyle = '#241a2e';
      ctx.fillRect(tx - 4, 480, 8, 132);
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath();
      ctx.arc(tx, 472 + flick, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,154,60,0.25)';
      ctx.beginPath();
      ctx.arc(tx, 472 + flick, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    // Crowd silhouettes behind the rail.
    ctx.fillStyle = PALETTE.crowd;
    for (let i = 0; i < crowdHeights.length; i += 1) {
      const x = 8 + i * 14;
      const h = crowdHeights[i] + Math.sin(time * 2 + i) * 2;
      ctx.beginPath();
      ctx.arc(x, 556 - h + 12, 7, 0, Math.PI * 2);
      ctx.fillRect(x - 7, 556 - h + 14, 14, h);
    }
    ctx.fillStyle = '#0e0a16';
    ctx.fillRect(0, 556, FIELD.width, 10);
    // Ground.
    ctx.fillStyle = PALETTE.groundTop;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 6);
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY + 6, FIELD.width, FIELD.height - FIELD.groundY - 6);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(0, FIELD.groundY + 6, FIELD.width, 2);
    // Centre emblem on the floor.
    ctx.strokeStyle = 'rgba(255,210,122,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(640, FIELD.groundY + 52, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(640, FIELD.groundY + 14);
    ctx.lineTo(640, FIELD.groundY + 90);
    ctx.stroke();
  }

  /** One fighter: Kira the fox (ears, tail, flame) or Rook the golem (rock shoulders, heavy brow). */
  function drawFighter(fighter, time) {
    const def = fighter.def;
    const groundY = FIELD.groundY - fighter.y;
    const facing = fighter.facing;
    const bob = fighter.state === 'idle' ? Math.sin(time * 3 + fighter.x) * 2 : 0;
    const lean = fighter.state === 'walk' ? facing * 6 : fighter.state === 'hit' ? -facing * 10 : 0;
    const crouch = fighter.state === 'block' ? 14 : 0;
    const top = groundY - 168 + crouch - bob;
    ctx.save();
    ctx.translate(fighter.x, top);
    // A knocked-out fighter lies flat on the ground, tipped over toward the
    // winner so the body stays in frame even when the KO lands in a corner.
    if (fighter.state === 'ko') {
      ctx.translate(0, 168 - crouch);
      ctx.rotate(facing * 1.45);
      ctx.translate(0, -(168 - crouch));
    }
    ctx.scale(facing, 1);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 168 - crouch + bob - (groundY - FIELD.groundY), 52, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    if (def.id === 'kira') {
      // Tail, sweeping behind.
      ctx.fillStyle = def.dark;
      ctx.beginPath();
      ctx.moveTo(-18, 108);
      ctx.quadraticCurveTo(-58, 96, -52, 62);
      ctx.quadraticCurveTo(-30, 78, -12, 88);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = def.light;
      ctx.beginPath();
      ctx.arc(-50, 66, 10, 0, Math.PI * 2);
      ctx.fill();
      // Legs.
      ctx.fillStyle = def.dark;
      ctx.fillRect(-14, 128, 12, 40);
      ctx.fillRect(4, 128, 12, 40);
      // Body.
      ctx.fillStyle = def.colour;
      roundRect(ctx, -24, 62, 50, 72, 14);
      ctx.fill();
      // Belt.
      ctx.fillStyle = def.light;
      ctx.fillRect(-24, 108, 50, 8);
      // Head with fox ears.
      ctx.fillStyle = def.colour;
      ctx.beginPath();
      ctx.moveTo(-20, 66);
      ctx.lineTo(-26, 22);
      ctx.lineTo(-4, 48);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(8, 48);
      ctx.lineTo(22, 20);
      ctx.lineTo(26, 64);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(2, 52, 26, 0, Math.PI * 2);
      ctx.fill();
      // Muzzle, eye, flame tuft.
      ctx.fillStyle = def.light;
      ctx.beginPath();
      ctx.ellipse(14, 60, 12, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1a1226';
      ctx.beginPath();
      ctx.arc(10, 44, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath();
      ctx.moveTo(-6, 28);
      ctx.quadraticCurveTo(2, 8 + Math.sin(time * 6) * 4, 10, 28);
      ctx.closePath();
      ctx.fill();
    } else {
      // Rook: wide rock shoulders, slab body, heavy brow.
      ctx.fillStyle = def.dark;
      ctx.fillRect(-16, 128, 13, 40);
      ctx.fillRect(5, 128, 13, 40);
      ctx.fillStyle = def.colour;
      ctx.beginPath();
      ctx.arc(-26, 66, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(28, 66, 20, 0, Math.PI * 2);
      ctx.fill();
      roundRect(ctx, -28, 58, 58, 76, 8);
      ctx.fill();
      ctx.fillStyle = def.light;
      ctx.fillRect(-28, 96, 58, 6);
      ctx.fillRect(-28, 114, 58, 4);
      // Head: square jaw, glowing eyes.
      ctx.fillStyle = def.dark;
      roundRect(ctx, -20, 14, 42, 48, 8);
      ctx.fill();
      ctx.fillStyle = '#bfe9ff';
      ctx.fillRect(-12, 30, 10, 5);
      ctx.fillRect(4, 30, 10, 5);
      ctx.fillStyle = def.light;
      ctx.fillRect(-20, 52, 42, 6);
    }
    // Arms: reach out during an attack, guard up while blocking.
    const armLen = fighter.state === 'attack' ? (fighter.move === 'heavy' ? 62 : fighter.move === 'special' ? 40 : 46) : 30;
    const armY = fighter.state === 'attack' ? 74 : fighter.state === 'block' ? 66 : 84;
    ctx.fillStyle = def.dark;
    if (fighter.state === 'block') {
      ctx.fillRect(18, armY - 6, 16, 44);
      ctx.fillStyle = '#9fd8ff';
      ctx.globalAlpha = 0.45;
      roundRect(ctx, 30, 44, 10, 92, 5);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      ctx.fillRect(16, armY, armLen, 13);
      ctx.beginPath();
      ctx.arc(16 + armLen, armY + 6, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    // Hit flash.
    if (fighter.state === 'hit') {
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, -28, 14, 58, 154, 10);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    void lean;
  }

  function drawBar(x, y, w, value, max, colour, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, x, y, w, 22, 6);
    ctx.fill();
    const frac = Math.max(0, value / max);
    const fillW = (w - 6) * frac;
    ctx.fillStyle = frac < 0.25 ? PALETTE.hpLow : colour;
    if (flip) {
      roundRect(ctx, x + 3 + (w - 6 - fillW), y + 3, fillW, 16, 4);
    } else {
      roundRect(ctx, x + 3, y + 3, fillW, 16, 4);
    }
    ctx.fill();
  }

  function drawHud(state) {
    const [a, b] = state.fighters;
    ctx.fillStyle = 'rgba(10,7,18,0.72)';
    roundRect(ctx, 16, 12, FIELD.width - 32, 120, 12);
    ctx.fill();
    // Names and health.
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 26px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(a.def.name, 28, 40);
    ctx.textAlign = 'right';
    ctx.fillText(b.def.name, FIELD.width - 28, 40);
    ctx.font = `400 14px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.textAlign = 'left';
    ctx.fillText(a.def.title, 28, 60);
    ctx.textAlign = 'right';
    ctx.fillText(b.def.title, FIELD.width - 28, 60);
    drawBar(28, 66, 480, a.hp, 100, PALETTE.hpFull, false);
    drawBar(FIELD.width - 28 - 480, 66, 480, b.hp, 100, PALETTE.hpFull, true);
    // Round timer in the middle.
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 34px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.ceil(Math.max(0, state.timer))), FIELD.width / 2, 56);
    ctx.font = `700 13px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`ROUND ${state.round}`, FIELD.width / 2, 76);
    // Round pips flanking the timer.
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = i < a.roundsWon ? PALETTE.sun : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.arc(578 + i * 26, 52, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i < b.roundsWon ? PALETTE.sun : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.arc(676 + i * 26, 52, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    // Meter bars.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, 28, 100, 480, 10, 5);
    ctx.fill();
    roundRect(ctx, FIELD.width - 28 - 480, 100, 480, 10, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.meter;
    roundRect(ctx, 30, 102, 476 * (a.meter / 100), 6, 3);
    ctx.fill();
    roundRect(ctx, FIELD.width - 30 - 476 * (b.meter / 100), 102, 476 * (b.meter / 100), 6, 3);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('METER — H / SLASH for Ember Burst (30)', 28, 124);
    ctx.textAlign = 'right';
    ctx.fillText('METER — H / SLASH for Ember Burst (30)', FIELD.width - 28, 124);
  }

  function drawPads() {
    const labels = { jab: 'JAB', heavy: 'HEAVY', special: 'BURST' };
    ctx.font = `700 11px ${FONT}`;
    ctx.textAlign = 'center';
    for (const button of padButtons()) {
      ctx.fillStyle = 'rgba(10,7,18,0.6)';
      ctx.beginPath();
      ctx.arc(button.x, button.y, button.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = button.player === 0 ? PALETTE.ember : PALETTE.boulder;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(labels[button.move], button.x, button.y + 4);
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('P1: A/D move · W jump · S block · F jab · G heavy · H burst', 220, FIELD.height - 58);
    ctx.textAlign = 'right';
    ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · , jab · . heavy · / burst', FIELD.width - 220, FIELD.height - 58);
  }

  function drawProjectiles(state) {
    for (const pr of state.projectiles) {
      ctx.fillStyle = pr.colour;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,154,60,0.3)';
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 26, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = `700 20px ${FONT}`;
    ctx.textAlign = 'center';
    for (const f of state.floaters) {
      ctx.globalAlpha = Math.max(0, f.life / f.max);
      ctx.fillStyle = f.colour;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function banner(text, sub) {
    ctx.fillStyle = 'rgba(10,7,18,0.72)';
    ctx.fillRect(0, 250, FIELD.width, 150);
    ctx.fillStyle = PALETTE.sun;
    ctx.font = `800 84px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(text, FIELD.width / 2, 330);
    if (sub) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `400 24px ${FONT}`;
      ctx.fillText(sub, FIELD.width / 2, 372);
    }
  }

  function draw(screen, state, best, timeOverride) {
    // Shot mode passes a fixed time so a staged frame renders byte-identical
    // every run; live play passes the wall clock. The shake offset is a
    // deterministic function of that time, never Math.random().
    const time = timeOverride ?? performance.now() / 1000;
    ctx.save();
    if (state.shake > 0) {
      ctx.translate(Math.sin(time * 127.3) * state.shake * 0.5, Math.cos(time * 149.7) * state.shake * 0.5);
    }
    drawStage(state, time);
    if (screen === SCREEN_TITLE) {
      for (const fighter of state.fighters) drawFighter(fighter, time);
      ctx.fillStyle = 'rgba(10,7,18,0.55)';
      ctx.fillRect(0, 120, FIELD.width, 210);
      ctx.fillStyle = PALETTE.sun;
      ctx.font = `800 96px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('EMBER CLASH', FIELD.width / 2, 210);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `400 26px ${FONT}`;
      ctx.fillText('A two-player fighting game — Kira the Ember Fox vs Rook the Iron Golem', FIELD.width / 2, 256);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `400 20px ${FONT}`;
      ctx.fillText('First to 2 rounds. P1: A/D · W · S · F · G · H      P2: Arrows · , · . · /      Mouse pads work too', FIELD.width / 2, 296);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `700 24px ${FONT}`;
      ctx.fillText('Click or press Space to fight', FIELD.width / 2, 340 - 8);
      if (best > 0) {
        ctx.fillStyle = PALETTE.muted;
        ctx.font = `400 16px ${FONT}`;
        ctx.fillText(`Matches won here before: ${best}`, FIELD.width / 2, 372 - 8);
      }
      drawPads();
      ctx.restore();
      return;
    }
    drawHud(state);
    for (const fighter of state.fighters) drawFighter(fighter, time);
    drawProjectiles(state);
    drawParticles(state);
    drawPads();
    if (state.phase === PHASE_INTRO) {
      banner(state.introText, 'First to 2 rounds — fight!');
    } else if (state.phase === PHASE_ROUND_END) {
      const winner = state.fighters[state.roundWinner];
      banner(state.roundEndReason === 'K.O.' ? 'K.O.!' : 'TIME!', `${winner.def.name} takes round ${state.round}`);
    } else if (state.phase === PHASE_MATCH_END) {
      const winner = state.fighters[state.winner];
      banner(`${winner.def.name} WINS!`, `${winner.def.title} takes the match — click or press Space for a rematch`);
    } else if (screen === SCREEN_PAUSED) {
      banner('PAUSED', 'P or Esc to keep fighting · M to mute');
    }
    ctx.restore();
  }

  return {
    draw(state, screen, best, timeOverride) {
      canvas.width = FIELD.width;
      canvas.height = FIELD.height;
      draw(screen, state, best, timeOverride);
    },
  };
}
