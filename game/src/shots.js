// shots.js — the deterministic screenshot scenes. Each one builds a fresh
// match and stages it by hand — a pass frozen mid-flight, a shot's arc into
// the net — so the maker's screenshots are real renders of this game's own
// code, identical on every load. The live game never uses these.

import { TEAMS } from './config.js';
import { addEvent, createMatch, pitchPoint } from './world.js';

function place(state, team, index, fx, fy, opts = {}) {
  const p = state.players.find((q) => q.team === team && q.index === index);
  const pt = pitchPoint(fx, fy);
  p.x = pt.x;
  p.y = pt.y;
  if (opts.facing) p.facing = opts.facing;
  if (opts.dive) { p.dive = opts.dive; p.diveDir = opts.diveDir ?? 1; }
  if (opts.celebrate) p.celebrate = opts.celebrate;
  return p;
}

function looseBall(state, fx, fy, trail = []) {
  const pt = pitchPoint(fx, fy);
  state.ball.owner = null;
  for (const p of state.players) p.hasBall = false;
  state.ball.x = pt.x;
  state.ball.y = pt.y;
  state.ball.z = 0;
  state.ball.trail = trail.map(([tx, ty, tz]) => {
    const p = pitchPoint(tx, ty);
    return { x: p.x, y: p.y, z: tz ?? 0 };
  });
}

function baseScene() {
  const state = createMatch();
  state.phase = 'play';
  return state;
}

// 1 — the cover: kickoff under the title banner, both sides in formation.
export function coverScene() {
  const state = baseScene();
  state.phase = 'title';
  const controlled = state.players.find((p) => p.team === 0 && p.role === 'FW');
  return { state, controlled, time: 0.6 };
}

// 2 — the attack: a Garuda pass travelling to a runner in the final third,
// two Komodo shirts pressing, the keeper set on his line.
export function attackScene() {
  const state = baseScene();
  state.score = [1, 0];
  state.clockSeconds = 35 * 60 + 32;
  addEvent(state, `GOL — ${TEAMS[0].name} 1–0`);
  const passer = place(state, 0, 3, 0.655, 0.44, { facing: 1 });
  passer.stamina = 62;
  place(state, 0, 5, 0.845, 0.345, { facing: 1 }); // the runner
  place(state, 0, 4, 0.70, 0.63, { facing: 1 });
  place(state, 0, 1, 0.38, 0.30);
  place(state, 0, 2, 0.40, 0.70);
  place(state, 0, 0, 0.045, 0.50);
  place(state, 1, 3, 0.795, 0.475, { facing: -1 }); // presser one
  place(state, 1, 4, 0.715, 0.285, { facing: -1 }); // presser two
  place(state, 1, 5, 0.90, 0.58, { facing: -1 });
  place(state, 1, 1, 0.60, 0.22, { facing: -1 });
  place(state, 1, 2, 0.58, 0.80, { facing: -1 });
  place(state, 1, 0, 0.955, 0.52);
  looseBall(state, 0.765, 0.395, [
    [0.685, 0.428, 0], [0.705, 0.42, 0], [0.725, 0.412, 0], [0.745, 0.404, 0],
  ]);
  return { state, controlled: passer, time: 1.4 };
}

// 3 — the goal: the shot's arc trails into the top corner, the keeper beaten
// mid-dive, the scorer wheeling away with both arms up, the crowd roaring.
export function goalScene() {
  const state = baseScene();
  state.score = [2, 1];
  state.clockSeconds = 67 * 60;
  state.phase = 'goal';
  state.lastScorer = 0;
  state.crowdExcitement = 1;
  addEvent(state, `GOL — ${TEAMS[0].name} 2–1`);
  const scorer = place(state, 0, 5, 0.865, 0.415, { facing: 1, celebrate: 3 });
  place(state, 0, 3, 0.78, 0.60, { facing: 1, celebrate: 3 });
  place(state, 0, 4, 0.66, 0.30, { facing: 1, celebrate: 3 });
  place(state, 0, 1, 0.42, 0.32);
  place(state, 0, 2, 0.44, 0.72);
  place(state, 0, 0, 0.045, 0.50);
  place(state, 1, 0, 0.945, 0.575, { dive: 0.4, diveDir: -1 }); // keeper, beaten high
  place(state, 1, 1, 0.885, 0.30, { facing: -1 });
  place(state, 1, 2, 0.90, 0.66, { facing: -1 });
  place(state, 1, 3, 0.70, 0.52, { facing: -1 });
  place(state, 1, 4, 0.60, 0.78, { facing: -1 });
  place(state, 1, 5, 0.55, 0.40, { facing: -1 });
  looseBall(state, 1.012, 0.435, [
    [0.885, 0.412, 6], [0.905, 0.408, 16], [0.93, 0.41, 26], [0.955, 0.416, 33], [0.98, 0.425, 36], [1.0, 0.432, 30],
  ]);
  state.ball.z = 18;
  return { state, controlled: scorer, time: 2.2 };
}

// 4 — full time: the derby settled 2–1, the result panel over a pitch of
// handshakes, the winners' end still bouncing.
export function fulltimeScene() {
  const state = baseScene();
  state.score = [2, 1];
  state.clockSeconds = 90 * 60;
  state.phase = 'fulltime';
  state.crowdExcitement = 0.7;
  state.stats.shots = [7, 5];
  state.stats.passes = [34, 29];
  addEvent(state, `GOL — ${TEAMS[0].name} 2–1`);
  addEvent(state, 'Peluit akhir — derbi milik Garuda Senja');
  // Handshake pairs ring the result panel instead of hiding behind it:
  // two loose lines of players above and below the middle of the pitch.
  const spots = [
    [0, 0, 0.055, 0.50], [0, 1, 0.36, 0.235], [0, 2, 0.375, 0.745], [0, 3, 0.50, 0.195],
    [0, 4, 0.545, 0.775], [0, 5, 0.635, 0.255],
    [1, 0, 0.945, 0.50], [1, 1, 0.665, 0.225], [1, 2, 0.575, 0.745], [1, 3, 0.405, 0.265],
    [1, 4, 0.475, 0.765], [1, 5, 0.53, 0.205],
  ];
  let controlled = null;
  for (const [team, index, fx, fy] of spots) {
    const p = place(state, team, index, fx, fy, team === 0 ? { celebrate: 2 } : {});
    if (team === 0 && index === 5) controlled = p;
  }
  const ballPt = pitchPoint(0.5, 0.5);
  state.ball.x = ballPt.x;
  state.ball.y = ballPt.y;
  state.ball.owner = null;
  return { state, controlled, time: 3.1 };
}

export const SHOT_SCENES = {
  cover: coverScene,
  attack: attackScene,
  goal: goalScene,
  fulltime: fulltimeScene,
};
