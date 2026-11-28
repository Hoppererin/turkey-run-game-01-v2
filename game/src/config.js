// config.js — tuning constants and stage definitions for Turkey Run.
// One job: every number the game balances on lives here, so tuning never
// means hunting through gameplay code.
var TR = window.TR || (window.TR = {});

TR.CFG = {
  W: 960, H: 540,
  GROUND_Y: 470,          // top of the ground strip
  PLAYER_X: 220,          // turkey stays near this x; the world scrolls
  GRAVITY: 2500,
  JUMP_V: 860,
  DOUBLE_JUMP_V: 780,
  COYOTE: 0.09,           // seconds of grace after leaving the ground
  JUMP_BUFFER: 0.12,      // a jump pressed just before landing still fires
  BASE_SPEED: 270,        // px/s at the start of a run
  SPEED_PER_SEC: 1.1,     // world gets faster the longer you survive
  MAX_SPEED: 545,
  SLIDE_TIME: 0.62,
  INVULN_TIME: 1.25,
  STUMBLE_SLOW: 0.55,     // speed multiplier right after a hit
  HIDE_TIME: 2.6,         // max seconds hidden in one haystack
  ESCAPE_DISTANCE_M: 1400,
  COMBO_WINDOW: 4.0,      // seconds to keep a pickup combo alive
};

// Stages: the run travels farmyard -> barn -> kitchen -> forest gate.
// Each stage has its own palette, obstacles and pickups.
TR.STAGES = [
  {
    name: 'FARMYARD', sub: 'Dawn — slip past the farmer',
    fromM: 0, toM: 400,
    skyTop: '#ffd9a0', skyMid: '#ff9d5c', skyBot: '#e2703a',
    hillFar: '#b06a3b', hillNear: '#7d4a26', ground: '#8a5a2e', groundDark: '#6e4522',
    grass: '#c98f3d',
    obstacles: ['fence', 'haybale', 'pumpkin', 'puddle'],
    pickups: ['corn', 'corn', 'corn', 'feather', 'pie'],
    hideKind: 'haystack',
  },
  {
    name: 'THE BARN', sub: 'Dusk — he knows you are here',
    fromM: 400, toM: 900,
    skyTop: '#8a6bb0', skyMid: '#d97b8f', skyBot: '#e8a35c',
    hillFar: '#5c3f6e', hillNear: '#43304f', ground: '#5e3d24', groundDark: '#472d1a',
    grass: '#a06a35',
    obstacles: ['crate', 'pitchfork', 'lantern', 'barrel'],
    pickups: ['corn', 'corn', 'feather', 'chili', 'pie'],
    hideKind: 'haystack',
  },
  {
    name: 'THE KITCHEN', sub: 'Night — the oven is already hot',
    fromM: 900, toM: 1400,
    skyTop: '#232347', skyMid: '#4a2f55', skyBot: '#8a4a3a',
    hillFar: '#1d1d38', hillNear: '#2c2340', ground: '#4a2c20', groundDark: '#38200f',
    grass: '#7a5230',
    obstacles: ['oven', 'knife', 'pot', 'pin'],
    pickups: ['corn', 'feather', 'chili', 'shield', 'pie'],
    hideKind: 'cupboard',
  },
];

// Points for each pickup, before the combo multiplier.
TR.PICKUP_POINTS = { corn: 10, feather: 50, pie: 0, chili: 25, shield: 25 };
TR.STAGE_CLEAR_BONUS = 250;
TR.ESCAPE_BONUS = 1000;
