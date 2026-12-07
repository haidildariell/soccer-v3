// input.js — the human's hands: keyboard and mouse state, the controlled
// player (switchable), and the actions a key press becomes — pass toward the
// click, through ball into space, a shot on goal, a stamina-fed sprint.

import { PLAYER, TEAMS } from './config.js';
import { movePlayer, passBall, shootBall, throughBall } from './physics.js';

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 0, y: 0, clicked: false },
    controlled: null, // the player object the human drives
  };
  const keyName = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    input.keys.add(keyName(e));
  });
  window.addEventListener('keyup', (e) => input.keys.delete(keyName(e)));
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', () => { input.mouse.clicked = true; });
  return input;
}

export function pickControlled(state, input) {
  // The human plays Garuda (team 0); control starts with the striker.
  const mates = state.players.filter((p) => p.team === 0);
  input.controlled = mates.find((p) => p.role === 'FW') ?? mates[0];
}

export function switchControlled(state, input) {
  // Hand control to the outfield mate nearest the ball (Tab / L).
  const ball = state.ball;
  const mates = state.players.filter((p) => p.team === 0 && !p.isKeeper && p !== input.controlled);
  input.controlled = mates.reduce((a, b) => (Math.hypot(a.x - ball.x, a.y - ball.y) < Math.hypot(b.x - ball.x, b.y - ball.y) ? a : b));
}

function bestPassTarget(state, from, towardX, towardY) {
  // The mate whose direction from the carrier best matches the click.
  const mates = state.players.filter((p) => p.team === from.team && p !== from);
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const dx = m.x - from.x;
    const dy = m.y - from.y;
    const d = Math.hypot(dx, dy) || 1;
    const aim = (dx / d) * (towardX - from.x) + (dy / d) * (towardY - from.y);
    const score = aim - d * 0.35;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}

// One frame of human control. Returns 'shoot' when a shot was taken (so the
// caller can play the sound), else null.
export function playHuman(state, input, dt) {
  const me = input.controlled;
  if (!me) return null;
  if (input.keys.has('Tab') || input.keys.has('l')) {
    input.keys.delete('Tab');
    input.keys.delete('l');
    switchControlled(state, input);
  }
  const sprinting = (input.keys.has('Shift')) && me.stamina > 1;
  let dx = 0;
  let dy = 0;
  if (input.keys.has('a') || input.keys.has('ArrowLeft')) dx -= 1;
  if (input.keys.has('d') || input.keys.has('ArrowRight')) dx += 1;
  if (input.keys.has('w') || input.keys.has('ArrowUp')) dy -= 1;
  if (input.keys.has('s') || input.keys.has('ArrowDown')) dy += 1;
  const speed = sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  if (dx !== 0 || dy !== 0) {
    const len = Math.hypot(dx, dy);
    movePlayer(me, me.x + (dx / len) * 40, me.y + (dy / len) * 40, speed, dt);
    if (sprinting) me.stamina = Math.max(0, me.stamina - PLAYER.staminaDrainPerSecond * dt);
  } else if (!sprinting) {
    me.stamina = Math.min(PLAYER.staminaMax, me.stamina + PLAYER.staminaRegenPerSecond * dt);
  }
  if (state.ball.owner !== me) return null;
  if (input.mouse.clicked) {
    input.mouse.clicked = false;
    const target = bestPassTarget(state, me, input.mouse.x, input.mouse.y);
    if (target) { passBall(state, me, target); return 'pass'; }
  }
  if (input.keys.has('q')) {
    input.keys.delete('q');
    const ahead = { x: me.x + TEAMS[me.team].attacks * 130, y: input.mouse.y || me.y };
    throughBall(state, me, ahead);
    return 'pass';
  }
  if (input.keys.has(' ')) {
    input.keys.delete(' ');
    shootBall(state, me, me.stamina > 40);
    return 'shoot';
  }
  return null;
}
