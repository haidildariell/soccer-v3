// physics.js — moves everything: players toward their targets, the ball with
// friction and a height axis (so a struck shot visibly rises and drops), ball
// trapping, and the goal / out-of-play rulings. Actions (pass, shoot) are
// here too, as impulses on the ball, so input.js and ai.js share one feel.

import { BALL, PITCH, PLAYER, TEAMS } from './config.js';
import { goalScoredBy } from './world.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function movePlayer(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) {
    player.vx = 0;
    player.vy = 0;
    return;
  }
  const step = Math.min(dist, speed * dt);
  player.x += (dx / dist) * step;
  player.y += (dy / dist) * step;
  player.vx = (dx / dist) * speed;
  player.vy = (dy / dist) * speed;
  if (Math.abs(dx) > 4) player.facing = dx > 0 ? 1 : -1;
  keepOnPitch(player);
}

export function keepOnPitch(player) {
  player.x = clamp(player.x, PITCH.left + 10, PITCH.left + PITCH.width - 10);
  player.y = clamp(player.y, PITCH.top + 10, PITCH.top + PITCH.height - 10);
}

// The ball's feet-level position is x/y; z is its height for high balls.
export function moveBall(state, dt) {
  const ball = state.ball;
  if (ball.owner) {
    // Dribbled: the ball sits just ahead of its owner's feet.
    const o = ball.owner;
    ball.x = o.x + o.facing * (PLAYER.radius + BALL.radius - 2);
    ball.y = o.y + clamp(o.vy, -1, 1) * 4;
    ball.z = 0;
    ball.vx = o.vx;
    ball.vy = o.vy;
    ball.trail.length = 0;
    return;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const keep = Math.pow(BALL.friction, dt);
  ball.vx *= keep;
  ball.vy *= keep;
  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * dt;
    ball.vz -= BALL.gravity * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = -ball.vz * BALL.bounce;
      if (Math.abs(ball.vz) < 60) ball.vz = 0;
    }
  }
  // Remember the recent path so render.js can draw a speed trail.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 190) {
    ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
    if (ball.trail.length > 14) ball.trail.shift();
  } else if (ball.trail.length > 0) {
    ball.trail.shift();
  }
  ruleOnBall(state);
}

function ruleOnBall(state) {
  const ball = state.ball;
  const midY = PITCH.top + PITCH.height / 2;
  const inMouth = Math.abs(ball.y - midY) < PITCH.goalWidth / 2;
  const leftLine = PITCH.left;
  const rightLine = PITCH.left + PITCH.width;
  if (ball.x < leftLine - 6 && inMouth && ball.z < 46) {
    goalScoredBy(state, 1); // Komodo scores in the left goal
    return;
  }
  if (ball.x > rightLine + 6 && inMouth && ball.z < 46) {
    goalScoredBy(state, 0); // Garuda scores in the right goal
    return;
  }
  // Off the sides or past a goal line outside the mouth: bounce back into
  // play off an invisible cushion (keeps the arcade flow, no stoppages).
  if (ball.y < PITCH.top + BALL.radius) { ball.y = PITCH.top + BALL.radius; ball.vy = Math.abs(ball.vy) * 0.7; }
  if (ball.y > PITCH.top + PITCH.height - BALL.radius) { ball.y = PITCH.top + PITCH.height - BALL.radius; ball.vy = -Math.abs(ball.vy) * 0.7; }
  if (ball.x < leftLine + BALL.radius && !inMouth) { ball.x = leftLine + BALL.radius; ball.vx = Math.abs(ball.vx) * 0.7; }
  if (ball.x > rightLine - BALL.radius && !inMouth) { ball.x = rightLine - BALL.radius; ball.vx = -Math.abs(ball.vx) * 0.7; }
  if (ball.x < leftLine - 30) { ball.x = leftLine + 30; ball.vx = Math.abs(ball.vx); }
  if (ball.x > rightLine + 30) { ball.x = rightLine - 30; ball.vx = -Math.abs(ball.vx); }
}

// Whoever gets a foot to a loose, low ball owns it next.
export function trapLooseBall(state) {
  const ball = state.ball;
  if (ball.owner || ball.z > 26) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 330) return; // too hot to trap cleanly, it runs on
  for (const p of state.players) {
    if (p.dive > 0) continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < PLAYER.controlRadius) {
      ball.owner = p;
      p.hasBall = true;
      ball.vx = 0;
      ball.vy = 0;
      return;
    }
  }
}

function strike(state, from, tx, ty, speed, lift) {
  const ball = state.ball;
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  ball.owner = null;
  from.hasBall = false;
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  ball.vz = lift;
  ball.trail.length = 0;
}

export function passBall(state, from, target) {
  strike(state, from, target.x, target.y, PLAYER.passSpeed, 0);
  state.stats.passes[from.team]++;
}

export function throughBall(state, from, spot) {
  strike(state, from, spot.x, spot.y, PLAYER.throughPassSpeed, 0);
  state.stats.passes[from.team]++;
}

// A shot aims at a corner of the goal the shooter's side attacks, with lift
// so it rises; power grows with the shooter's stamina and a little nerve.
export function shootBall(state, from, aimHigh) {
  const team = TEAMS[from.team];
  const midY = PITCH.top + PITCH.height / 2;
  const gx = team.attacks === 1 ? PITCH.left + PITCH.width + 10 : PITCH.left - 10;
  const corner = aimHigh ? -1 : 1;
  const gy = midY + corner * (PITCH.goalWidth / 2 - 14);
  const power = PLAYER.shotMinSpeed + (PLAYER.shotMaxSpeed - PLAYER.shotMinSpeed) * (0.45 + 0.55 * (from.stamina / 100));
  strike(state, from, gx, gy, power, aimHigh ? 265 : 90);
  state.stats.shots[from.team]++;
}
