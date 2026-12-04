// config.js — every tunable number and the fixed layout of the Kestrel Reach.
// One job: hold the game's constants and the survey-site table, so balance
// changes live in exactly one place.

export const WORLD_SEED = 20261204;

// Canvas the game draws into (internal pixels; CSS scales it to the window).
export const VIEW_W = 1280;
export const VIEW_H = 720;

// The star map is bigger than one screen; the camera follows the ship.
export const MAP_W = 4200;
export const MAP_H = 2600;

// Mission clock: 10 minutes of survey time per run.
export const MISSION_SECONDS = 600;

// Ship physics (pixels, seconds).
export const SHIP_THRUST = 260; // acceleration while a thrust key is held
export const SHIP_MAX_SPEED = 340;
export const SHIP_DRAG = 0.25; // velocity kept per second without thrust
export const SHIP_RADIUS = 14;
export const FUEL_BURN_PER_SECOND = 1.6; // thrusting
export const FUEL_MAX = 100;
export const HULL_MAX = 100;

// Scanner: a pulse reveals unnamed signals inside this radius.
export const SCAN_RADIUS = 620;
export const SCAN_COST_FUEL = 2;
export const SCAN_COOLDOWN_SECONDS = 2.5;

// Surveying a revealed site: hold position inside its ring for this long.
export const SURVEY_SECONDS = 3;
export const SURVEY_RADIUS = 96;

// Autopilot: click a revealed site and the ship steers itself there.
export const AUTOPILOT_ARRIVE_RADIUS = 70;

// Fuel depots: refuel rate while docked inside a depot's ring.
export const REFUEL_PER_SECOND = 26;
export const REFUEL_RADIUS = 110;

// Hazards.
export const ASTEROID_COUNT = 46;
export const ASTEROID_DAMAGE = 9;
export const MAW_PULL = 260; // black hole gravity at its edge
export const MAW_RADIUS = 150;

// Rewards.
export const CREDIT_PER_SURVEY = 120;
export const CREDIT_BONUS_RARE = 160;
export const RESCUE_COST = 150; // charged when fuel hits zero far from a depot

// Colours for the fiction (deep-space survey palette).
export const COLORS = {
  spaceTop: '#050914',
  spaceBottom: '#0a1230',
  hudPanel: 'rgba(6, 14, 30, 0.82)',
  hudBorder: 'rgba(120, 200, 255, 0.45)',
  hudText: '#cfe9ff',
  hudDim: '#7fa8c9',
  hudAccent: '#ffd166',
  hudGood: '#7ee787',
  hudWarn: '#ff9f43',
  hudBad: '#ff6b6b',
  shipHull: '#dfe9f5',
  shipAccent: '#ffcf4d',
  thrustFlame: '#ffb347',
  scanRing: 'rgba(110, 220, 255, 0.85)',
  navLine: 'rgba(255, 209, 102, 0.55)',
  unknownBlip: '#9aa7ff',
};

// Survey sites of the Kestrel Reach. Names, flavour and positions are fixed
// data: the same seed always builds the same map, so screenshots are stable.
export const SITES = [
  {
    id: 'anchorage',
    name: 'Lantern Anchorage',
    kind: 'station',
    x: 560, y: 1320,
    radius: 46,
    color: '#ffd166',
    blurb: 'Home station. Refuel here; the survey skiff Lantern is berthed.',
    credits: 0,
    rare: false,
    depot: true,
  },
  {
    id: 'ember',
    name: 'Ember',
    kind: 'planet',
    x: 1180, y: 760,
    radius: 58,
    color: '#ff7a45',
    blurb: 'A lava world, still cooling. Basalt plains glow under thin ash.',
    credits: CREDIT_PER_SURVEY,
    rare: false,
    depot: false,
  },
  {
    id: 'tidepool',
    name: 'Tidepool',
    kind: 'planet',
    x: 1980, y: 480,
    radius: 66,
    color: '#3fb7d9',
    blurb: 'Shallow world-ocean. Tidal flats glitter with salt and shell.',
    credits: CREDIT_PER_SURVEY,
    rare: false,
    depot: false,
  },
  {
    id: 'verdant',
    name: 'Verdant',
    kind: 'planet',
    x: 2860, y: 900,
    radius: 72,
    color: '#58c96b',
    blurb: 'A jungle world breathing oxygen. Canopy covers old river deltas.',
    credits: CREDIT_PER_SURVEY,
    rare: false,
    depot: false,
  },
  {
    id: 'rust',
    name: 'Rust',
    kind: 'planet',
    x: 3480, y: 1560,
    radius: 54,
    color: '#c96a3b',
    blurb: 'Desert ruins of a vanished survey crew. Their beacons still blink.',
    credits: CREDIT_PER_SURVEY + 40,
    rare: false,
    depot: false,
  },
  {
    id: 'glimmer',
    name: 'Glimmer',
    kind: 'planet',
    x: 2520, y: 1980,
    radius: 60,
    color: '#a8d8ff',
    blurb: 'An ice world with a frozen sea. Something shines beneath the floes.',
    credits: CREDIT_PER_SURVEY + 40,
    rare: false,
    depot: false,
  },
  {
    id: 'hollow',
    name: 'Hollow',
    kind: 'asteroid',
    x: 1560, y: 1900,
    radius: 42,
    color: '#b8b0a4',
    blurb: 'A hollowed asteroid mine. Ore veins run through its dark heart.',
    credits: CREDIT_PER_SURVEY,
    rare: false,
    depot: false,
  },
  {
    id: 'beacon',
    name: 'Beacon of the First Cartographers',
    kind: 'station',
    x: 3720, y: 620,
    radius: 40,
    color: '#e58cff',
    blurb: 'A derelict cartographer beacon, older than the Reach itself.',
    credits: CREDIT_PER_SURVEY + CREDIT_BONUS_RARE,
    rare: true,
    depot: false,
  },
];

// The Maw is a hazard, never a survey target.
export const MAW = { x: 3050, y: 1420, radius: MAW_RADIUS };

// Gas giant for the fiction's refuelling story (visual anchor, not a site).
export const BALLOW = { x: 800, y: 420, radius: 150, color: '#e8a34c' };
