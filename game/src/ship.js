// ship.js — one job: the survey skiff's physics and condition.
// Thrust with inertia and drift, fuel burn, hull damage, autopilot steering
// and the Maw's gravity all live here; nothing here draws anything.

import {
  ASTEROID_DAMAGE, AUTOPILOT_ARRIVE_RADIUS, FUEL_BURN_PER_SECOND, FUEL_MAX,
  HULL_MAX, MAW_PULL, REFUEL_PER_SECOND, REFUEL_RADIUS, SHIP_DRAG,
  SHIP_MAX_SPEED, SHIP_RADIUS, SHIP_THRUST,
} from './config.js';

/** A fresh ship, berthed at the Anchorage with a full tank. */
export function createShip(homeX, homeY) {
  return {
    x: homeX,
    y: homeY + 90,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2, // nose up
    fuel: FUEL_MAX,
    hull: HULL_MAX,
    autopilot: null, // site id the ship is steering toward, or null
    thrusting: false,
    stranded: false,
  };
}

function clampSpeed(ship) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
  }
}

/** Steer toward the autopilot target; returns true while still en route. */
function steerAutopilot(ship, target, dt) {
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < AUTOPILOT_ARRIVE_RADIUS) {
    ship.autopilot = null;
    return false;
  }
  const want = Math.atan2(dy, dx);
  let diff = want - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  ship.angle += Math.max(-3.2 * dt, Math.min(3.2 * dt, diff));
  if (ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * SHIP_THRUST * 0.85 * dt;
    ship.vy += Math.sin(ship.angle) * SHIP_THRUST * 0.85 * dt;
    ship.fuel = Math.max(0, ship.fuel - FUEL_BURN_PER_SECOND * 0.85 * dt);
    ship.thrusting = true;
  }
  return true;
}

/**
 * Advance the ship one step. `thrust` is {x, y} in [-1, 1] from the keys.
 * Returns a list of events that happened this step ('hit-asteroid', 'out-of-fuel').
 */
export function updateShip(ship, world, thrust, dt) {
  const events = [];
  ship.thrusting = false;

  if (ship.autopilot) {
    const target = world.sites.find((s) => s.id === ship.autopilot);
    if (target) steerAutopilot(ship, target, dt);
    else ship.autopilot = null;
  } else if ((thrust.x !== 0 || thrust.y !== 0) && ship.fuel > 0) {
    const len = Math.hypot(thrust.x, thrust.y);
    const nx = thrust.x / len;
    const ny = thrust.y / len;
    ship.vx += nx * SHIP_THRUST * dt;
    ship.vy += ny * SHIP_THRUST * dt;
    ship.angle = Math.atan2(ny, nx);
    ship.fuel = Math.max(0, ship.fuel - FUEL_BURN_PER_SECOND * dt);
    ship.thrusting = true;
  }

  // The Maw drags the ship toward it when close.
  const mdx = world.maw.x - ship.x;
  const mdy = world.maw.y - ship.y;
  const mDist = Math.hypot(mdx, mdy);
  if (mDist < world.maw.radius * 2.4) {
    const pull = MAW_PULL * (1 - mDist / (world.maw.radius * 2.4));
    ship.vx += (mdx / mDist) * pull * dt;
    ship.vy += (mdy / mDist) * pull * dt;
  }

  // Drag, then move, then keep the ship inside the map.
  const keep = Math.pow(SHIP_DRAG, dt);
  ship.vx *= keep;
  ship.vy *= keep;
  clampSpeed(ship);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(SHIP_RADIUS, Math.min(world.width - SHIP_RADIUS, ship.x));
  ship.y = Math.max(SHIP_RADIUS, Math.min(world.height - SHIP_RADIUS, ship.y));

  // Asteroid impacts: a bump costs hull and shoves the ship away.
  for (const rock of world.asteroids) {
    const dx = ship.x - rock.x;
    const dy = ship.y - rock.y;
    const d = Math.hypot(dx, dy);
    if (d < rock.r + SHIP_RADIUS) {
      // A dead-centre hit has no direction of its own; shove right.
      const nx = d > 0 ? dx / d : 1;
      const ny = d > 0 ? dy / d : 0;
      ship.hull = Math.max(0, ship.hull - ASTEROID_DAMAGE);
      ship.vx = nx * 190;
      ship.vy = ny * 190;
      ship.x = rock.x + nx * (rock.r + SHIP_RADIUS + 2);
      ship.y = rock.y + ny * (rock.r + SHIP_RADIUS + 2);
      events.push('hit-asteroid');
      break;
    }
  }

  // Refuel at any depot ring; a dry tank far from help strands the ship.
  const depot = world.sites.find((s) => s.depot && Math.hypot(s.x - ship.x, s.y - ship.y) < s.radius + REFUEL_RADIUS);
  if (depot) {
    ship.fuel = Math.min(FUEL_MAX, ship.fuel + REFUEL_PER_SECOND * dt);
    ship.stranded = false;
  }
  if (ship.fuel <= 0 && !depot) {
    if (!ship.stranded) events.push('out-of-fuel');
    ship.stranded = true;
  } else if (ship.fuel > 0) {
    ship.stranded = false;
  }

  return events;
}

/** Repair bill after a rescue: hull back to 60, fuel back to 40. */
export function rescueShip(ship, homeX, homeY) {
  ship.x = homeX;
  ship.y = homeY + 90;
  ship.vx = 0;
  ship.vy = 0;
  ship.angle = -Math.PI / 2;
  ship.fuel = 40;
  ship.hull = Math.max(ship.hull, 60);
  ship.autopilot = null;
  ship.stranded = false;
}
