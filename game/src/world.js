// world.js — builds and resets the match state: the two squads in formation,
// the ball, the clock, the score and the event ticker. Pure data and small
// state transitions; movement lives in physics.js, decisions in ai.js.

import { FORMATION, MATCH, PITCH, TEAMS } from './config.js';

let nextPlayerId = 1;

function makePlayer(teamIndex, spot, index) {
  const team = TEAMS[teamIndex];
  // Team 0 defends the left goal and attacks right; team 1 is mirrored.
  const dir = team.attacks;
  const homeX = dir === 1 ? spot.x : 1 - spot.x;
  return {
    id: nextPlayerId++,
    team: teamIndex,
    index,
    role: spot.role,
    home: { x: homeX, y: spot.y }, // formation anchor, in pitch fractions
    x: 0, // canvas px, set by placeAtHome
    y: 0,
    vx: 0,
    vy: 0,
    facing: dir, // -1 left, 1 right (drawn as a nose tick)
    stamina: 100,
    isKeeper: spot.role === 'GK',
    dive: 0, // keeper dive timer, seconds remaining
    diveDir: 0,
    celebrate: 0, // celebration bounce timer after a goal
    hasBall: false,
  };
}

export function pitchPoint(fx, fy) {
  return { x: PITCH.left + fx * PITCH.width, y: PITCH.top + fy * PITCH.height };
}

function placeAtHome(player) {
  const p = pitchPoint(player.home.x, player.home.y);
  player.x = p.x;
  player.y = p.y;
  player.vx = 0;
  player.vy = 0;
  player.dive = 0;
  player.celebrate = 0;
  player.hasBall = false;
}

export function createMatch() {
  nextPlayerId = 1;
  const players = [];
  for (let t = 0; t < 2; t++) {
    FORMATION.forEach((spot, i) => players.push(makePlayer(t, spot, i)));
  }
  const state = {
    phase: 'title', // title | play | goal | fulltime
    players,
    ball: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, owner: null, trail: [] },
    score: [0, 0],
    clockSeconds: 0, // match clock, in match seconds (90*60 at full time)
    phaseTimer: 0,
    lastScorer: -1,
    events: [], // ticker lines, newest last: { minute, text }
    stats: { shots: [0, 0], passes: [0, 0] },
    crowdExcitement: 0, // 0 calm .. 1 roaring, decays over time
    kickoffTeam: 0,
  };
  resetKickoff(state, 0);
  return state;
}

// Everyone back to formation, ball on the centre spot, `team` to kick off.
export function resetKickoff(state, team) {
  for (const p of state.players) placeAtHome(p);
  const centre = pitchPoint(0.5, 0.5);
  state.ball.x = centre.x;
  state.ball.y = centre.y;
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.trail.length = 0;
  state.kickoffTeam = team;
  // The kicking side's striker starts on the ball.
  const striker = state.players.find((p) => p.team === team && p.role === 'FW');
  if (striker) {
    striker.x = centre.x - TEAMS[team].attacks * 14;
    striker.y = centre.y;
    striker.hasBall = true;
    state.ball.owner = striker;
  }
}

export function clockText(state) {
  const total = Math.min(MATCH.minutes * 60, Math.floor(state.clockSeconds));
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function clockMinute(state) {
  return Math.min(MATCH.minutes, Math.floor(state.clockSeconds / 60) + 1);
}

export function addEvent(state, text) {
  state.events.push({ minute: clockMinute(state), text });
  if (state.events.length > 4) state.events.shift();
}

export function goalScoredBy(state, team) {
  state.score[team]++;
  state.lastScorer = team;
  state.phase = 'goal';
  state.phaseTimer = MATCH.goalCelebrationSeconds;
  state.crowdExcitement = 1;
  for (const p of state.players) {
    if (p.team === team) p.celebrate = MATCH.goalCelebrationSeconds;
  }
  addEvent(state, `GOL — ${TEAMS[team].name} ${state.score[0]}–${state.score[1]}`);
}
