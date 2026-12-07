// render.js — everything the canvas shows, drawn from the match state each
// frame: the sunset stands and their crowd, the marked pitch and goals,
// kit-wearing players with shadows, the ball with its speed trail and height
// shadow, and the HUD — scoreboard, clock, stamina and the event ticker —
// plus the title, goal and full-time banners. Drawing only; no game rules.

import { BALL, CROWD, MATCH, PITCH, PLAYER, TEAMS, VIEW } from './config.js';
import { seededStream } from './random.js';
import { clockText } from './world.js';

const crowdStream = seededStream(20261207);
let crowdDots = null;

// The stands are laid out once from the seeded stream: two banks of dots
// (top and bottom), each with a home row, colour and bounce phase.
function buildCrowd() {
  crowdDots = [];
  const bands = [
    { y0: 44, y1: PITCH.top - 8 },
    { y0: PITCH.top + PITCH.height + 8, y1: VIEW.height - 6 },
  ];
  for (const band of bands) {
    for (let row = 0; row < CROWD.rows; row++) {
      for (let i = 0; i < CROWD.dotsPerRow; i++) {
        crowdDots.push({
          x: 14 + (i / CROWD.dotsPerRow) * (VIEW.width - 28) + crowdStream.range(-3, 3),
          y: band.y0 + ((band.y1 - band.y0) * (row + 0.5)) / CROWD.rows + crowdStream.range(-2, 2),
          r: crowdStream.range(2.2, 4.2),
          color: crowdStream.pick(CROWD.palette),
          phase: crowdStream.range(0, Math.PI * 2),
        });
      }
    }
  }
}

function drawStands(ctx, state, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, PITCH.top);
  sky.addColorStop(0, '#2b1055');
  sky.addColorStop(0.55, '#7597de');
  sky.addColorStop(0.8, '#ff8c69');
  sky.addColorStop(1, '#f7b32b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, PITCH.top);
  ctx.fillStyle = '#1b1b3a';
  ctx.fillRect(0, PITCH.top + PITCH.height, VIEW.width, VIEW.height - PITCH.top - PITCH.height);
  // The setting sun over the stadium roof.
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(VIEW.width - 150, 52, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,210,63,0.25)';
  ctx.beginPath();
  ctx.arc(VIEW.width - 150, 52, 46, 0, Math.PI * 2);
  ctx.fill();
  if (!crowdDots) buildCrowd();
  const bounce = state.crowdExcitement;
  for (const d of crowdDots) {
    const hop = bounce > 0.03 ? Math.abs(Math.sin(time * 7 + d.phase)) * 5 * bounce : 0;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.x, d.y - hop, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('STADION SENJA  •  DERBI SENJA  •  38.412 PENONTON', VIEW.width / 2, 30);
}

function drawPitch(ctx) {
  const { left, top, width, height } = PITCH;
  ctx.fillStyle = '#2e9e44';
  ctx.fillRect(left - 34, top - 30, width + 68, height + 60);
  // Mowing stripes along the length.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    if (i % 2 === 0) continue;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(left + (width * i) / stripes, top, width / stripes, height);
  }
  ctx.fillStyle = '#35a852';
  ctx.fillRect(left, top, width, height);
  for (let i = 0; i < stripes; i++) {
    if (i % 2 === 0) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    ctx.fillRect(left + (width * i) / stripes, top, width / stripes, height);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = PITCH.lineWidth;
  ctx.strokeRect(left, top, width, height);
  line(ctx, left + width / 2, top, left + width / 2, top + height);
  ctx.beginPath();
  ctx.arc(left + width / 2, top + height / 2, PITCH.centreRadius, 0, Math.PI * 2);
  ctx.stroke();
  dot(ctx, left + width / 2, top + height / 2);
  for (const side of [0, 1]) {
    const gx = side === 0 ? left : left + width;
    const dir = side === 0 ? 1 : -1;
    const midY = top + height / 2;
    ctx.strokeRect(
      Math.min(gx, gx + dir * PITCH.boxDepth),
      midY - PITCH.boxWidth / 2,
      PITCH.boxDepth,
      PITCH.boxWidth,
    );
    ctx.strokeRect(
      Math.min(gx, gx + dir * PITCH.sixYardDepth),
      midY - PITCH.sixYardWidth / 2,
      PITCH.sixYardDepth,
      PITCH.sixYardWidth,
    );
    dot(ctx, gx + dir * (PITCH.sixYardDepth + 42), midY);
    drawPenaltyArc(ctx, gx, midY, dir);
    drawGoal(ctx, gx, midY, dir);
  }
}

// The D: the part of the penalty-spot circle that lies outside the box,
// bulging toward the centre of the pitch.
function drawPenaltyArc(ctx, gx, midY, dir) {
  const spotX = gx + dir * (PITCH.sixYardDepth + 42);
  const radius = 52;
  const boxEdge = gx + dir * PITCH.boxDepth;
  const halfChord = Math.acos(Math.min(1, Math.abs(boxEdge - spotX) / radius));
  const centreAngle = dir === 1 ? 0 : Math.PI;
  ctx.beginPath();
  ctx.arc(spotX, midY, radius, centreAngle - halfChord, centreAngle + halfChord);
  ctx.stroke();
}

function drawGoal(ctx, gx, midY, dir) {
  const x0 = dir === 1 ? gx - PITCH.goalDepth : gx;
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.fillRect(x0, midY - PITCH.goalWidth / 2, PITCH.goalDepth, PITCH.goalWidth);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 5; i++) {
    const x = x0 + (PITCH.goalDepth * i) / 5;
    line(ctx, x, midY - PITCH.goalWidth / 2, x, midY + PITCH.goalWidth / 2);
  }
  for (let i = 0; i <= 7; i++) {
    const y = midY - PITCH.goalWidth / 2 + (PITCH.goalWidth * i) / 7;
    line(ctx, x0, y, x0 + PITCH.goalDepth, y);
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.strokeRect(x0, midY - PITCH.goalWidth / 2, PITCH.goalDepth, PITCH.goalWidth);
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function dot(ctx, x, y) {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, PITCH.spotRadius, 0, Math.PI * 2);
  ctx.fill();
}

// One player: ground shadow, shorts-and-shirt kit with the club stripe, his
// number, a facing tick, and — for the human's man — the control ring and a
// stamina bar. A diving keeper is drawn stretched toward his dive side; a
// scorer bounces with both arms up.
export function drawPlayer(ctx, player, isControlled, time) {
  const team = TEAMS[player.team];
  const bounce = player.celebrate > 0 ? Math.abs(Math.sin(time * 9 + player.id)) * 5 : 0;
  const x = player.x;
  const y = player.y - bounce;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + PLAYER.radius * 0.8, PLAYER.radius * 0.95, PLAYER.radius * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  if (player.dive > 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(player.diveDir * 1.15);
    ctx.translate(-x, -y);
  }
  const shirt = player.isKeeper ? team.keeper : team.shirt;
  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.arc(x, y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  // Shorts: the lower chord of the circle, in the club's shorts colour.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, PLAYER.radius - 1.5, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = player.isKeeper ? '#22223a' : team.shorts;
  ctx.fillRect(x - PLAYER.radius, y + PLAYER.radius * 0.25, PLAYER.radius * 2, PLAYER.radius);
  ctx.fillStyle = team.shirtStripe;
  ctx.fillRect(x - PLAYER.radius, y - 3, PLAYER.radius * 2, 5);
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, PLAYER.radius, 0, Math.PI * 2);
  ctx.stroke();
  if (player.celebrate > 0) {
    ctx.strokeStyle = shirt;
    ctx.lineWidth = 4;
    line(ctx, x - 9, y - 8, x - 16, y - 20);
    line(ctx, x + 9, y - 8, x + 16, y - 20);
  }
  // Facing tick.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  const fx = x + player.facing * (PLAYER.radius + 4);
  ctx.moveTo(fx, y);
  ctx.lineTo(x + player.facing * (PLAYER.radius - 3), y - 4.5);
  ctx.lineTo(x + player.facing * (PLAYER.radius - 3), y + 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.index + 1), x, y - 4);
  ctx.textBaseline = 'alphabetic';
  if (isControlled) {
    ctx.strokeStyle = '#ffe93f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, PLAYER.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    // Stamina under the ring: green while fresh, red when spent.
    const w = 40;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x - w / 2, y + PLAYER.radius + 10, w, 5);
    ctx.fillStyle = player.stamina > 30 ? '#37d67a' : '#ff5252';
    ctx.fillRect(x - w / 2, y + PLAYER.radius + 10, (w * player.stamina) / 100, 5);
  }
  if (player.dive > 0) ctx.restore();
}

export function drawBall(ctx, ball) {
  // Speed trail first, oldest faintest, following the ball's arc.
  ball.trail.forEach((p, i) => {
    const f = (i + 1) / ball.trail.length;
    ctx.fillStyle = `rgba(255,255,255,${0.05 + f * 0.16})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y - p.z, BALL.radius * (0.4 + f * 0.55), 0, Math.PI * 2);
    ctx.fill();
  });
  // Ground shadow shrinks and fades as the ball climbs.
  const h = Math.min(1, ball.z / BALL.maxHeight);
  ctx.fillStyle = `rgba(0,0,0,${0.32 - h * 0.16})`;
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 6, BALL.radius * (1 - h * 0.3), BALL.radius * 0.45 * (1 - h * 0.3), 0, 0, Math.PI * 2);
  ctx.fill();
  const y = ball.y - ball.z;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, y, BALL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#22223a';
  const spin = ball.x * 0.04;
  for (let i = 0; i < 5; i++) {
    const a = spin + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * 5.4, y + Math.sin(a) * 5.4, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(ball.x, y, 2.4, 0, Math.PI * 2);
  ctx.fill();
}

function panel(ctx, x, y, w, h, fill = 'rgba(10,16,32,0.88)') {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
}

export function drawScoreboard(ctx, state, controlled) {
  panel(ctx, 26, PITCH.top + 6, 348, 84);
  ctx.strokeStyle = '#f7b32b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(26, PITCH.top + 6, 348, 84, 12);
  ctx.stroke();
  TEAMS.forEach((team, i) => {
    const y = PITCH.top + 32 + i * 32;
    ctx.fillStyle = team.shirt;
    ctx.fillRect(42, y - 13, 16, 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(team.name, 66, y + 2);
  });
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${state.score[0]} - ${state.score[1]}`, 252, PITCH.top + 56);
  ctx.fillStyle = '#f7b32b';
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(clockText(state), 358, PITCH.top + 56);
  if (controlled) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '600 10.5px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('STAMINA', 42, PITCH.top + 82);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(96, PITCH.top + 74, 110, 7);
    ctx.fillStyle = controlled.stamina > 30 ? '#37d67a' : '#ff5252';
    ctx.fillRect(96, PITCH.top + 74, (110 * controlled.stamina) / 100, 7);
  }
}

export function drawHintPanel(ctx) {
  panel(ctx, VIEW.width - 388, PITCH.top + 6, 362, 56);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD gerak  •  Klik: oper  •  Spasi: tembak', VIEW.width - 372, PITCH.top + 28);
  ctx.fillText('Shift: sprint  •  Tab: ganti  •  Q: terobosan', VIEW.width - 372, PITCH.top + 50);
}

export function drawTicker(ctx, state) {
  const last = state.events[state.events.length - 1];
  if (!last) return;
  const text = `${last.minute}'  ${last.text}`;
  ctx.font = '700 15px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 36;
  panel(ctx, (VIEW.width - w) / 2, PITCH.top + PITCH.height - 34, w, 26, 'rgba(10,16,32,0.72)');
  ctx.fillStyle = '#ffd23f';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.width / 2, PITCH.top + PITCH.height - 16);
}

function banner(ctx, y, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(VIEW.width / 2 - 330, y, 660, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#f7b32b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(VIEW.width / 2 - 330, y, 660, h, 16);
  ctx.stroke();
}

export function drawTitleBanner(ctx, state) {
  banner(ctx, 300, 128, 'rgba(122,18,32,0.94)');
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DERBI SENJA', VIEW.width / 2, 356);
  ctx.fillStyle = '#ffd23f';
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillText('Garuda Senja  vs  Komodo Biru', VIEW.width / 2, 390);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText('ENTER — mulai  •  R — main lagi setelah peluit akhir', VIEW.width / 2, 416);
  void state;
}

export function drawGoalBanner(ctx, state) {
  banner(ctx, 306, 116, 'rgba(178,24,43,0.95)');
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 62px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GOL!', VIEW.width / 2, 366);
  ctx.fillStyle = '#ffd23f';
  ctx.font = '700 22px system-ui, sans-serif';
  const team = TEAMS[state.lastScorer];
  ctx.fillText(`${team.name}  ${state.score[0]} – ${state.score[1]}`, VIEW.width / 2, 402);
}

export function drawFulltimePanel(ctx, state) {
  banner(ctx, 288, 168, 'rgba(10,16,32,0.94)');
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PELUIT AKHIR', VIEW.width / 2, 338);
  const [a, b] = state.score;
  const verdict = a === b ? 'Derbi berakhir imbang' : `${TEAMS[a > b ? 0 : 1].name} MENANG`;
  ctx.fillStyle = '#ffd23f';
  ctx.font = '700 25px system-ui, sans-serif';
  ctx.fillText(`${TEAMS[0].name}  ${a} – ${b}  ${TEAMS[1].name}`, VIEW.width / 2, 378);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText(verdict, VIEW.width / 2, 408);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(
    `Tembakan ${state.stats.shots[0]}–${state.stats.shots[1]}  •  Operan ${state.stats.passes[0]}–${state.stats.passes[1]}  •  R — main lagi`,
    VIEW.width / 2,
    438,
  );
  void MATCH;
}

// Confetti over the stands and pitch edges while the crowd is roaring.
export function drawConfetti(ctx, state, time) {
  if (state.crowdExcitement < 0.25) return;
  const stream = seededStream(777);
  ctx.save();
  for (let i = 0; i < 200; i++) {
    const x = stream.range(0, VIEW.width);
    const speed = stream.range(24, 60);
    const y = ((stream.range(0, VIEW.height) + time * speed) % (VIEW.height + 20)) - 10;
    ctx.fillStyle = stream.pick(CROWD.palette);
    ctx.globalAlpha = 0.5 + state.crowdExcitement * 0.5;
    ctx.fillRect(x, y, 5, 3);
  }
  ctx.restore();
}

// The whole scene, back to front.
export function drawScene(ctx, state, ui) {
  const time = ui.time;
  drawStands(ctx, state, time);
  drawPitch(ctx);
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, p === ui.controlled, time);
  drawBall(ctx, state.ball);
  drawScoreboard(ctx, state, ui.controlled);
  drawHintPanel(ctx);
  drawTicker(ctx, state);
  drawConfetti(ctx, state, time);
  if (state.phase === 'title') drawTitleBanner(ctx, state);
  if (state.phase === 'goal') drawGoalBanner(ctx, state);
  if (state.phase === 'fulltime') drawFulltimePanel(ctx, state);
}
