// main.js — one job: run the game.
// Owns the state machine (title / playing / paused / over), the loop, the
// scan and survey rules, the click-to-fly autopilot and the screenshot
// scenes (?scene=title|explore|discovery|complete).

import {
  MISSION_SECONDS, SCAN_COOLDOWN_SECONDS, SCAN_COST_FUEL, SCAN_RADIUS,
  SURVEY_RADIUS, SURVEY_SECONDS, VIEW_H, VIEW_W,
} from './config.js';
import { buildWorld, nearestSite } from './world.js';
import { createShip, rescueShip, updateShip } from './ship.js';
import {
  consumeClick, consumeKey, createInput, endFrame, thrustVector,
} from './input.js';
import {
  createSound, playAlarm, playComplete, playDiscovery, playHit,
  playRareDiscovery, playScan, setThrustHum, unlockAudio,
} from './audio.js';
import { addDiscovery, addNote, createLog } from './log.js';
import { cameraFor, drawFrame } from './render.js';

/** A fresh game: world, ship, log and the title state. */
function createGame() {
  const world = buildWorld();
  const home = world.sites.find((s) => s.id === 'anchorage');
  const game = {
    state: 'title', // title | playing | paused | over
    world,
    ship: createShip(home.x, home.y),
    log: createLog(),
    timeLeft: MISSION_SECONDS,
    time: 0,
    scan: null, // {x, y, age, life, radius}
    scanCooldown: 0,
    nearSite: null,
    autopilotTarget: null,
  };
  game.cam = cameraFor(game.ship, world);
  return game;
}

/** Fire a scan pulse: reveal every unnamed signal inside the radius. */
function fireScan(game) {
  const { ship, world } = game;
  if (game.scanCooldown > 0 || ship.fuel < SCAN_COST_FUEL) return;
  game.scanCooldown = SCAN_COOLDOWN_SECONDS;
  ship.fuel = Math.max(0, ship.fuel - SCAN_COST_FUEL);
  game.scan = { x: ship.x, y: ship.y, age: 0, life: 0.9, radius: SCAN_RADIUS };
  playScan(game.sound);
  let found = 0;
  for (const site of world.sites) {
    if (!site.revealed && Math.hypot(site.x - ship.x, site.y - ship.y) < SCAN_RADIUS) {
      site.revealed = true;
      found++;
    }
  }
  if (found > 0) {
    addNote(game.log, `Scan contact: ${found} signal${found > 1 ? 's' : ''} revealed`,
      'Unknown signals resolved into named sites on the chart.');
  }
}

/** Survey progress while the ship holds still inside a revealed site's ring. */
function updateSurvey(game, dt) {
  const { ship, world } = game;
  const site = nearestSite(world, ship.x, ship.y, SURVEY_RADIUS);
  game.nearSite = site && site.revealed && !site.surveyed ? site : null;
  if (!game.nearSite) {
    for (const s of world.sites) s.surveyProgress = 0;
    return;
  }
  const surveying = game.input.keys.has('KeyE') || game.input.mouseDown;
  if (!surveying) {
    game.nearSite.surveyProgress = 0;
    return;
  }
  const target = game.nearSite;
  target.surveyProgress += dt / SURVEY_SECONDS;
  if (target.surveyProgress >= 1) {
    target.surveyProgress = 0;
    target.surveyed = true;
    addDiscovery(game.log, target);
    if (target.rare) playRareDiscovery(game.sound);
    else playDiscovery(game.sound);
    if (world.sites.every((s) => s.surveyed)) endMission(game);
  }
}

/** Handle a click: launch from the title, set autopilot, or restart. */
function handleClick(game, click) {
  if (!click) return;
  if (game.state === 'title') {
    startMission(game);
    return;
  }
  if (game.state === 'over') {
    restartMission(game);
    return;
  }
  if (game.state !== 'playing') return;
  const wx = click.x + game.cam.x;
  const wy = click.y + game.cam.y;
  const site = nearestSite(game.world, wx, wy, 90);
  if (site && site.revealed && !site.surveyed) {
    game.ship.autopilot = site.id;
    game.autopilotTarget = site;
  } else {
    game.ship.autopilot = null;
    game.autopilotTarget = null;
  }
}

function startMission(game) {
  game.state = 'playing';
  unlockAudio(game.sound);
}

function restartMission(game) {
  const fresh = createGame();
  fresh.sound = game.sound;
  fresh.input = game.input;
  Object.assign(game, fresh);
  game.state = 'playing';
}

function endMission(game) {
  game.state = 'over';
  setThrustHum(game.sound, false);
  playComplete(game.sound);
}

/** One simulation step while playing. */
function updatePlaying(game, dt) {
  game.timeLeft -= dt;
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    endMission(game);
    return;
  }
  game.scanCooldown = Math.max(0, game.scanCooldown - dt);
  if (game.scan) {
    game.scan.age += dt;
    if (game.scan.age >= game.scan.life) game.scan = null;
  }

  const thrust = thrustVector(game.input);
  const events = updateShip(game.ship, game.world, thrust, dt);
  for (const event of events) {
    if (event === 'hit-asteroid') {
      playHit(game.sound);
      addNote(game.log, 'Hull impact', 'An asteroid clipped the skiff. Hull damaged.');
      if (game.ship.hull <= 0) {
        addNote(game.log, 'Skiff lost', 'Hull integrity failed. Rescue tug recovered the crew.');
        endMission(game);
        return;
      }
    } else if (event === 'out-of-fuel') {
      playAlarm(game.sound);
      addNote(game.log, 'Fuel exhausted', 'Tanks dry. Press R for a rescue tug.');
    }
  }
  setThrustHum(game.sound, game.ship.thrusting);

  if (consumeKey(game.input, 'Space')) fireScan(game);
  updateSurvey(game, dt);
  game.cam = cameraFor(game.ship, game.world);
}

/** Set up a screenshot scene from ?scene= (title, explore, discovery, complete). */
function applyScene(game, scene) {
  const { world, ship, log } = game;
  const byId = (id) => world.sites.find((s) => s.id === id);
  const revealAll = () => { for (const s of world.sites) s.revealed = true; };
  if (scene === 'explore') {
    revealAll();
    game.state = 'playing';
    ship.x = 1500;
    ship.y = 950;
    ship.vx = 160;
    ship.vy = 60;
    ship.angle = Math.atan2(60, 160);
    ship.thrusting = true;
    ship.fuel = 62;
    ship.hull = 88;
    game.timeLeft = 412;
    byId('ember').surveyed = true;
    byId('tidepool').surveyed = true;
    addDiscovery(log, byId('tidepool'));
    addDiscovery(log, byId('ember'));
    game.scan = { x: ship.x, y: ship.y, age: 0.25, life: 0.9, radius: SCAN_RADIUS };
  } else if (scene === 'discovery') {
    revealAll();
    game.state = 'playing';
    const glimmer = byId('glimmer');
    ship.x = glimmer.x - 120;
    ship.y = glimmer.y - 60;
    ship.vx = 30;
    ship.vy = 10;
    ship.angle = Math.atan2(10, 30);
    ship.fuel = 48;
    ship.hull = 81;
    game.timeLeft = 298;
    for (const id of ['ember', 'tidepool', 'verdant']) byId(id).surveyed = true;
    glimmer.surveyed = true;
    addDiscovery(log, byId('glimmer'));
    addDiscovery(log, byId('verdant'));
    addDiscovery(log, byId('tidepool'));
    addDiscovery(log, byId('ember'));
    game.scan = { x: glimmer.x, y: glimmer.y, age: 0.2, life: 0.9, radius: SCAN_RADIUS };
  } else if (scene === 'complete') {
    revealAll();
    for (const s of world.sites) {
      s.surveyed = true;
      addDiscovery(log, s);
    }
    game.state = 'over';
    game.timeLeft = 96;
    ship.x = 2400;
    ship.y = 1100;
  }
  game.cam = cameraFor(ship, world);
}

// ---------------------------------------------------------------- boot

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const game = createGame();
game.sound = createSound();
game.input = createInput(canvas);

const scene = new URLSearchParams(window.location.search).get('scene');
if (scene) applyScene(game, scene);

let last = performance.now();

/** The loop: fixed-step simulation, then one drawn frame. */
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;

  // Global keys, whatever the state.
  if (consumeKey(game.input, 'Enter')) {
    unlockAudio(game.sound);
    if (game.state === 'title') startMission(game);
    else if (game.state === 'over') restartMission(game);
  }
  if (consumeKey(game.input, 'KeyM')) game.sound.muted = !game.sound.muted;
  if (consumeKey(game.input, 'KeyR') && (game.state === 'playing' || game.state === 'over')) {
    if (game.state === 'over') {
      restartMission(game);
    } else if (game.ship.stranded) {
      // A rescue always comes: it costs 150 credits when the survey can pay,
      // and nothing when it cannot — a stranded skiff is never a dead end.
      const home = game.world.sites.find((s) => s.id === 'anchorage');
      const fee = Math.min(150, game.log.credits);
      game.log.credits -= fee;
      rescueShip(game.ship, home.x, home.y);
      addNote(game.log, 'Rescue tug', fee > 0
        ? `Towed back to the Anchorage. ${fee} credits.`
        : 'Towed back to the Anchorage, on the house.');
    }
  }
  if (consumeKey(game.input, 'KeyP') && (game.state === 'playing' || game.state === 'paused')) {
    game.state = game.state === 'playing' ? 'paused' : 'playing';
    setThrustHum(game.sound, false);
  }

  handleClick(game, consumeClick(game.input));
  if (game.state === 'playing') updatePlaying(game, dt);

  drawFrame(ctx, game, game.time);
  endFrame(game.input);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
