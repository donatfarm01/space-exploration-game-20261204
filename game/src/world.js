// world.js — one job: build the Kestrel Reach from the fixed seed.
// Starfield layers, nebula blobs, the asteroid belt and the survey sites are
// all generated here, so the map is the same on every load.

import {
  ASTEROID_COUNT, BALLOW, MAP_H, MAP_W, MAW, SITES, WORLD_SEED,
} from './config.js';
import { mulberry32, pick, range, rangeInt } from './random.js';

const STAR_COLORS = ['#ffffff', '#cfe4ff', '#ffe9c4', '#ffb3a0'];
const NEBULA_COLORS = [
  'rgba(88, 60, 160, 0.20)',
  'rgba(30, 110, 140, 0.18)',
  'rgba(160, 60, 90, 0.16)',
  'rgba(60, 120, 70, 0.14)',
];

/** Build the whole world: stars, nebulae, asteroids and survey sites. */
export function buildWorld() {
  const rng = mulberry32(WORLD_SEED);

  // Three parallax star layers: far (dim, slow), mid, near (bright, fast).
  const starLayers = [0.25, 0.5, 0.85].map((parallax, layer) => {
    const count = [260, 170, 110][layer];
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: range(rng, 0, MAP_W),
        y: range(rng, 0, MAP_H),
        r: range(rng, 0.5, layer === 2 ? 2.1 : 1.4),
        color: pick(rng, STAR_COLORS),
        twinkle: range(rng, 0, Math.PI * 2),
      });
    }
    return { parallax, stars };
  });

  // Soft nebula blobs, placed away from the home station's corner.
  const nebulae = [];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: range(rng, 200, MAP_W - 200),
      y: range(rng, 200, MAP_H - 200),
      r: range(rng, 260, 560),
      color: pick(rng, NEBULA_COLORS),
    });
  }

  // The asteroid belt arcs across the middle of the map, clear of the sites.
  const asteroids = [];
  for (let i = 0; i < ASTEROID_COUNT; i++) {
    const angle = range(rng, 0, Math.PI * 2);
    const beltR = range(rng, 620, 980);
    const x = 2100 + Math.cos(angle) * beltR;
    const y = 1400 + Math.sin(angle) * beltR * 0.55;
    if (x < 80 || x > MAP_W - 80 || y < 80 || y > MAP_H - 80) continue;
    if (SITES.some((s) => Math.hypot(s.x - x, s.y - y) < s.radius + 130)) continue;
    if (Math.hypot(MAW.x - x, MAW.y - y) < MAW.radius + 160) continue;
    asteroids.push({
      x, y,
      r: range(rng, 9, 26),
      spin: range(rng, -0.6, 0.6),
      angle: range(rng, 0, Math.PI * 2),
      driftX: range(rng, -6, 6),
      driftY: range(rng, -4, 4),
      shade: rangeInt(rng, 90, 150),
    });
  }

  // Sites are fixed data, but each run gets a fresh mutable copy.
  const sites = SITES.map((s) => ({
    ...s,
    revealed: s.id === 'anchorage', // home is known; the rest start as signals
    surveyed: false,
    surveyProgress: 0,
  }));

  return {
    starLayers,
    nebulae,
    asteroids,
    sites,
    maw: { ...MAW },
    ballow: { ...BALLOW },
    width: MAP_W,
    height: MAP_H,
  };
}

/** The nearest site within `radius` of a point, or null. */
export function nearestSite(world, x, y, radius) {
  let best = null;
  let bestD = radius;
  for (const site of world.sites) {
    const d = Math.hypot(site.x - x, site.y - y);
    if (d < bestD) {
      best = site;
      bestD = d;
    }
  }
  return best;
}

/** True when a point is inside the Maw's pull. */
export function insideMaw(world, x, y) {
  return Math.hypot(world.maw.x - x, world.maw.y - y) < world.maw.radius * 1.9;
}
