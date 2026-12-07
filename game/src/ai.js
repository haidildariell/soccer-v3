// ai.js — every decision a non-human player makes: the ball carrier's plan,
// the press that hunts him, support runs off the ball, and the goalkeeper's
// line and dives. The human's controlled player is never touched here.

import { PITCH, PLAYER, TEAMS } from './config.js';
import { movePlayer, passBall, shootBall, throughBall } from './physics.js';
import { pitchPoint } from './world.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function goalMouth(teamIndex) {
  const team = TEAMS[teamIndex];
  return {
    x: team.attacks === 1 ? PITCH.left + PITCH.width : PITCH.left,
    y: PITCH.top + PITCH.height / 2,
  };
}

// The keeper hugs his line, tracks the ball's height on it, and throws
// himself sideways when a shot is close and on target.
export function playKeeper(state, keeper, dt) {
  const ball = state.ball;
  const ownGoalX = TEAMS[keeper.team].attacks === 1 ? PITCH.left : PITCH.left + PITCH.width;
  const midY = PITCH.top + PITCH.height / 2;
  if (keeper.dive > 0) {
    keeper.dive -= dt;
    keeper.y += keeper.diveDir * 260 * dt;
    keeper.y = Math.max(midY - PITCH.goalWidth / 2, Math.min(midY + PITCH.goalWidth / 2, keeper.y));
    return;
  }
  const lineX = ownGoalX + (ownGoalX < PITCH.left + PITCH.width / 2 ? 16 : -16);
  const targetY = midY + (ball.y - midY) * 0.55;
  movePlayer(keeper, lineX, targetY, PLAYER.aiSpeed * 1.15, dt);
  const ballComing = Math.sign(ball.vx) === (ownGoalX < ball.x ? -1 : 1) || ball.vx === 0;
  const close = Math.abs(ball.x - ownGoalX) < 190;
  const onTarget = Math.abs(ball.y - midY) < PITCH.goalWidth / 2 + 12;
  if (!ball.owner && ballComing && close && onTarget && Math.abs(ball.vx) > 240) {
    keeper.dive = 0.42;
    keeper.diveDir = ball.y >= keeper.y ? 1 : -1;
  }
  // A keeper with the ball clears it long toward a winger.
  if (ball.owner === keeper) {
    const mates = state.players.filter((p) => p.team === keeper.team && !p.isKeeper);
    const target = mates.reduce((a, b) => (Math.abs(a.y - midY) > Math.abs(b.y - midY) ? a : b));
    passBall(state, keeper, target);
  }
}

// The carrier shapes a move: drive at goal, shoot in range, else find the
// best-placed mate — a through ball if a runner has beaten the line.
function playCarrier(state, carrier, dt, rng) {
  const goal = goalMouth(carrier.team);
  const dGoal = dist(carrier, goal);
  const mates = state.players.filter((p) => p.team === carrier.team && p !== carrier && !p.isKeeper);
  carrier.think = (carrier.think ?? 0) - dt;
  // Dribble toward goal, veering away from the nearest presser.
  const presser = nearestOpponent(state, carrier);
  let tx = goal.x;
  let ty = goal.y + (carrier.y > goal.y ? -26 : 26);
  if (presser && dist(carrier, presser) < 74) {
    ty = carrier.y + (carrier.y >= presser.y ? 44 : -44);
  }
  movePlayer(carrier, tx, ty, PLAYER.aiSpeed * 1.04, dt);
  if (carrier.think > 0) return;
  carrier.think = 0.34 + rng.next() * 0.3;
  if (dGoal < 215) {
    shootBall(state, carrier, rng.next() < 0.5);
    return;
  }
  // Through ball: a mate beyond the carrier, running free.
  const runner = mates.find((m) => Math.sign(m.x - carrier.x) === TEAMS[carrier.team].attacks && dist(m, carrier) > 90 && dist(m, carrier) < 320);
  if (runner && rng.next() < 0.4) {
    throughBall(state, carrier, { x: runner.x + TEAMS[carrier.team].attacks * 56, y: runner.y });
    return;
  }
  const best = mates.reduce((a, b) => (scoreMate(state, b) > scoreMate(state, a) ? b : a));
  if (scoreMate(state, carrier) < scoreMate(state, best) - 6 || rng.next() < 0.3) {
    passBall(state, carrier, best);
  }
}

function scoreMate(state, mate) {
  const goal = goalMouth(mate.team);
  const dGoal = dist(mate, goal);
  const marked = nearestOpponent(state, mate);
  const space = marked ? dist(mate, marked) : 200;
  return -dGoal * 0.6 + space * 0.9;
}

function nearestOpponent(state, player) {
  let best = null;
  let bestD = Infinity;
  for (const p of state.players) {
    if (p.team === player.team) continue;
    const d = dist(player, p);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

// Everyone else: the two nearest defenders press the carrier, the rest hold
// a shape shifted toward the ball; teammates of the carrier offer angles.
function playOffBall(state, player, dt) {
  const ball = state.ball;
  const home = pitchPoint(player.home.x, player.home.y);
  const ballSide = (ball.x - (PITCH.left + PITCH.width / 2)) / PITCH.width; // -0.5..0.5
  let tx = home.x + ballSide * 90 * TEAMS[player.team].attacks * -1;
  let ty = home.y + (ball.y - home.y) * 0.18;
  if (ball.owner && ball.owner.team !== player.team) {
    const opponents = state.players
      .filter((p) => p.team === player.team && !p.isKeeper)
      .sort((a, b) => dist(a, ball) - dist(b, ball));
    if (opponents[0] === player || opponents[1] === player) {
      tx = ball.x - ball.owner.facing * 8;
      ty = ball.y;
    }
  }
  if (ball.owner && ball.owner.team === player.team && player !== ball.owner) {
    // Support: open a lane ahead and to the side of the carrier.
    tx = ball.x + TEAMS[player.team].attacks * 96 * (player.index % 2 === 0 ? 1 : 0.4);
    ty = player.home.y * PITCH.height + PITCH.top + (player.index % 2 === 0 ? -30 : 30);
    ty = Math.max(PITCH.top + 26, Math.min(PITCH.top + PITCH.height - 26, ty));
  }
  if (!ball.owner) {
    // Chase a loose ball only if this player is his side's closest to it.
    const mates = state.players.filter((p) => p.team === player.team && !p.isKeeper);
    const closest = mates.reduce((a, b) => (dist(a, ball) < dist(b, ball) ? a : b));
    if (closest === player) { tx = ball.x; ty = ball.y; }
  }
  movePlayer(player, tx, ty, PLAYER.aiSpeed, dt);
}

// One AI tick for every player except `human` (the human's controlled man).
export function playAi(state, human, dt, rng) {
  const ball = state.ball;
  for (const p of state.players) {
    if (p === human) continue;
    if (p.celebrate > 0) { p.celebrate -= dt; continue; }
    if (p.isKeeper) { playKeeper(state, p, dt); continue; }
    if (ball.owner === p) { playCarrier(state, p, dt, rng); continue; }
    playOffBall(state, p, dt);
  }
}
