// config.js — every constant that shapes the match lives here: canvas, pitch
// geometry, the two clubs, formations, timing and the physics tuning knobs.
// Other modules read from this file and keep no magic numbers of their own.

export const VIEW = { width: 1280, height: 800 };

// The pitch is drawn inside the stands; PLAY is the grass rectangle in canvas
// coordinates, FIELD the same area in match coordinates (metres-ish units the
// physics uses, origin at the top-left corner of the grass).
export const PITCH = {
  left: 90,
  top: 118,
  width: 1100,
  height: 564,
  lineWidth: 3,
  goalDepth: 26, // how far each goal box sticks out past the goal line
  goalWidth: 150, // mouth of the goal, centred on each short side
  boxDepth: 128, // penalty box depth from the goal line
  boxWidth: 330,
  sixYardDepth: 48,
  sixYardWidth: 190,
  centreRadius: 78,
  spotRadius: 4,
};

export const MATCH = {
  minutes: 90, // a full match, start to final whistle
  secondsPerMinute: 1.6, // real seconds for one match minute
  goalCelebrationSeconds: 3.2,
};

export const BALL = {
  radius: 9,
  friction: 0.62, // fraction of speed kept per second while rolling
  bounce: 0.55, // fraction of height speed kept when it lands
  gravity: 620, // px/s^2 pulling a lifted ball back down
  maxHeight: 64,
};

export const PLAYER = {
  radius: 15,
  walkSpeed: 148,
  sprintSpeed: 232,
  aiSpeed: 138,
  controlRadius: 26, // distance at which a player traps a loose ball
  staminaMax: 100,
  staminaDrainPerSecond: 26,
  staminaRegenPerSecond: 15,
  passSpeed: 430,
  throughPassSpeed: 380,
  shotMinSpeed: 470,
  shotMaxSpeed: 760,
};

// The two clubs of the Senja derby. `attacks` is the goal a side shoots at:
// 1 = the right-hand goal, -1 = the left-hand goal.
export const TEAMS = [
  {
    id: 'garuda',
    name: 'GARUDA SENJA',
    short: 'GAR',
    shirt: '#d7263d',
    shirtStripe: '#f7b32b',
    shorts: '#7a1220',
    socks: '#f7b32b',
    keeper: '#ffd23f',
    attacks: 1,
  },
  {
    id: 'komodo',
    name: 'KOMODO BIRU',
    short: 'KOM',
    shirt: '#2277cc',
    shirtStripe: '#ffffff',
    shorts: '#10355c',
    socks: '#ffffff',
    keeper: '#37d67a',
    attacks: -1,
  },
];

// Formation in pitch fractions (x along the pitch toward the side's own
// attacking direction is handled by world.js mirroring): goalkeeper, two
// defenders, two midfielders, one striker — 5 outfield + keeper a side.
export const FORMATION = [
  { role: 'GK', x: 0.045, y: 0.50 },
  { role: 'DF', x: 0.24, y: 0.28 },
  { role: 'DF', x: 0.24, y: 0.72 },
  { role: 'MF', x: 0.44, y: 0.38 },
  { role: 'MF', x: 0.44, y: 0.64 },
  { role: 'FW', x: 0.62, y: 0.50 },
];

export const CROWD = {
  dotsPerRow: 150,
  rows: 5,
  palette: ['#f7b32b', '#d7263d', '#2277cc', '#ffffff', '#37d67a', '#ff8fa3', '#8ecae6', '#ffd23f'],
};
