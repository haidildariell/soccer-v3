// main.js — wires it all together: the game loop and the phase machine
// (title → play → goal celebration → full time), human control with
// follow-the-ball switching, AI for everyone else, the clock, and the
// ?shot= mode that renders one staged scene for the maker's screenshots.

import { MATCH } from './config.js';
import { playAi } from './ai.js';
import { createAudio } from './audio.js';
import { createInput, pickControlled, playHuman } from './input.js';
import { moveBall, trapLooseBall } from './physics.js';
import { seededStream } from './random.js';
import { drawScene } from './render.js';
import { SHOT_SCENES } from './shots.js';
import { createMatch, resetKickoff } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const rng = seededStream(20261208);

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = 1280;
  canvas.height = 800;
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  void dpr;
}
fitCanvas();

// Screenshot mode: stage one scene and hold it; the picture never changes.
const shotName = params.get('shot');
if (shotName && SHOT_SCENES[shotName]) {
  const scene = SHOT_SCENES[shotName]();
  drawScene(ctx, scene.state, { controlled: scene.controlled, time: scene.time });
} else {
  liveGame();
}

function liveGame() {
  const audio = createAudio();
  const input = createInput(canvas);
  let state = createMatch();
  pickControlled(state, input);
  let last = performance.now();
  let announcedPhase = state.phase;

  function startMatch() {
    state = createMatch();
    state.phase = 'play';
    pickControlled(state, input);
    audio.wake();
    audio.whistle();
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    drawScene(ctx, state, { controlled: input.controlled, time: now / 1000 });
    requestAnimationFrame(frame);
  }

  function step(dt) {
    if (state.phase === 'title') {
      if (input.keys.has('Enter')) { input.keys.delete('Enter'); startMatch(); }
      return;
    }
    if (state.phase === 'fulltime') {
      if (input.keys.has('r')) { input.keys.delete('r'); startMatch(); }
      state.crowdExcitement = Math.max(0.35, state.crowdExcitement - dt * 0.05);
      return;
    }
    if (state.phase === 'goal') {
      state.phaseTimer -= dt;
      for (const p of state.players) if (p.celebrate > 0) p.celebrate -= dt;
      state.crowdExcitement = Math.max(0.4, state.crowdExcitement - dt * 0.12);
      if (state.phaseTimer <= 0) {
        resetKickoff(state, state.lastScorer === 0 ? 1 : 0);
        state.phase = 'play';
      }
      return;
    }
    // phase 'play'
    state.clockSeconds += (dt * 60) / MATCH.secondsPerMinute;
    if (state.clockSeconds >= MATCH.minutes * 60) {
      state.clockSeconds = MATCH.minutes * 60;
      state.phase = 'fulltime';
      state.crowdExcitement = 0.85;
      audio.whistle(true);
      audio.goal();
    }
    // Control follows a Garuda ball carrier; the keeper plays himself.
    const owner = state.ball.owner;
    if (owner && owner.team === 0 && !owner.isKeeper) input.controlled = owner;
    const action = playHuman(state, input, dt);
    if (action === 'shoot') audio.kick();
    if (action === 'pass') audio.pass();
    const wasGoal = state.phase;
    playAi(state, input.controlled, dt, rng);
    moveBall(state, dt);
    trapLooseBall(state);
    if (state.phase === 'goal' && wasGoal === 'play') {
      audio.goal();
      audio.whistle();
    }
    state.crowdExcitement = Math.max(0, state.crowdExcitement - dt * 0.08);
    const danger = Math.abs(state.ball.x - 640) / 640;
    audio.setCrowd(0.25 + danger * 0.5 + state.crowdExcitement * 0.4);
    if (state.phase !== announcedPhase) {
      announcedPhase = state.phase;
      status.textContent = `Skor ${state.score[0]} – ${state.score[1]}, fase ${state.phase}`;
    }
  }

  requestAnimationFrame(frame);
}
