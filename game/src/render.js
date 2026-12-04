// render.js — one job: draw everything the player sees.
// Starfield, nebula, planets, the ship, the scan, the HUD, the discovery
// log and the title / pause / mission-end overlays are all drawn here.

import {
  COLORS, MAW, SHIP_RADIUS, SURVEY_RADIUS, VIEW_H, VIEW_W,
} from './config.js';

const TAU = Math.PI * 2;

/** Camera: the view follows the ship, clamped to the map's edges. */
export function cameraFor(ship, world) {
  return {
    x: Math.max(0, Math.min(world.width - VIEW_W, ship.x - VIEW_W / 2)),
    y: Math.max(0, Math.min(world.height - VIEW_H, ship.y - VIEW_H / 2)),
  };
}

function drawStarfield(ctx, world, cam, time) {
  for (const layer of world.starLayers) {
    const ox = -cam.x * layer.parallax;
    const oy = -cam.y * layer.parallax;
    for (const star of layer.stars) {
      const sx = star.x + ox;
      const sy = star.y + oy;
      if (sx < -4 || sx > VIEW_W + 4 || sy < -4 || sy > VIEW_H + 4) continue;
      const twinkle = 0.65 + 0.35 * Math.sin(time * 1.4 + star.twinkle);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = star.color;
      ctx.beginPath();
      ctx.arc(sx, sy, star.r, 0, TAU);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawNebulae(ctx, world, cam) {
  for (const neb of world.nebulae) {
    const x = neb.x - cam.x;
    const y = neb.y - cam.y;
    if (x < -neb.r || x > VIEW_W + neb.r || y < -neb.r || y > VIEW_H + neb.r) continue;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, neb.r);
    grad.addColorStop(0, neb.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, neb.r, 0, TAU);
    ctx.fill();
  }
}

function drawBallow(ctx, world, cam) {
  const g = world.ballow;
  const x = g.x - cam.x;
  const y = g.y - cam.y;
  const grad = ctx.createRadialGradient(x - g.radius * 0.3, y - g.radius * 0.3, g.radius * 0.2, x, y, g.radius);
  grad.addColorStop(0, '#f7c873');
  grad.addColorStop(0.55, g.color);
  grad.addColorStop(1, '#7a4a1e');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, g.radius, 0, TAU);
  ctx.fill();
  // Gas giant bands.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, g.radius, 0, TAU);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255, 240, 200, 0.35)';
  ctx.lineWidth = 10;
  for (const off of [-70, -25, 30, 80]) {
    ctx.beginPath();
    ctx.ellipse(x, y + off, g.radius, 16, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMaw(ctx, world, cam, time) {
  const m = world.maw;
  const x = m.x - cam.x;
  const y = m.y - cam.y;
  const pull = ctx.createRadialGradient(x, y, 0, x, y, m.radius * 1.9);
  pull.addColorStop(0, 'rgba(0,0,0,0.95)');
  pull.addColorStop(0.55, 'rgba(40, 10, 60, 0.55)');
  pull.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = pull;
  ctx.beginPath();
  ctx.arc(x, y, m.radius * 1.9, 0, TAU);
  ctx.fill();
  // Accretion ring, slowly turning.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.25);
  ctx.strokeStyle = 'rgba(200, 140, 255, 0.8)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, 0, m.radius * 1.25, m.radius * 0.45, 0, 0, TAU);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#e8c8ff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE MAW — keep clear', x, y + m.radius + 26);
}

function drawAsteroids(ctx, world, cam, time) {
  for (const rock of world.asteroids) {
    const x = rock.x - cam.x;
    const y = rock.y - cam.y;
    if (x < -40 || x > VIEW_W + 40 || y < -40 || y > VIEW_H + 40) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rock.angle + time * rock.spin);
    ctx.fillStyle = `rgb(${rock.shade}, ${rock.shade - 8}, ${rock.shade - 18})`;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const rr = rock.r * (0.78 + 0.22 * Math.sin(i * 2.7 + rock.x));
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}

function drawSite(ctx, site, cam, time, hovered) {
  const x = site.x - cam.x;
  const y = site.y - cam.y;
  if (x < -140 || x > VIEW_W + 140 || y < -140 || y > VIEW_H + 140) return;

  if (!site.revealed) {
    // An unnamed signal: a pulsing diamond, nothing more.
    const pulse = 0.6 + 0.4 * Math.sin(time * 3 + site.x);
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = '#9aa7ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 12);
    ctx.lineTo(x + 12, y);
    ctx.lineTo(x, y + 12);
    ctx.lineTo(x - 12, y);
    ctx.closePath();
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#9aa7ff';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('UNKNOWN SIGNAL', x, y + 28);
    return;
  }

  // The body: shaded disc, darker limb, bright cap.
  const grad = ctx.createRadialGradient(x - site.radius * 0.35, y - site.radius * 0.35, site.radius * 0.1, x, y, site.radius);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.25, site.color);
  grad.addColorStop(1, '#0a0a18');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, site.radius, 0, TAU);
  ctx.fill();

  if (site.kind === 'planet') {
    // Craters and a ring for character.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.arc(x - site.radius * 0.3, y + site.radius * 0.25, site.radius * 0.16, 0, TAU);
    ctx.arc(x + site.radius * 0.35, y - site.radius * 0.3, site.radius * 0.12, 0, TAU);
    ctx.fill();
    if (site.id === 'tidepool' || site.id === 'glimmer') {
      ctx.strokeStyle = 'rgba(220, 240, 255, 0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x, y, site.radius * 1.35, site.radius * 0.32, -0.35, 0, TAU);
      ctx.stroke();
    }
  } else if (site.kind === 'station') {
    // A station: hub, spokes and docking arms.
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, site.radius * 0.45, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * site.radius * 0.45, y + Math.sin(a) * site.radius * 0.45);
      ctx.lineTo(x + Math.cos(a) * site.radius, y + Math.sin(a) * site.radius);
      ctx.stroke();
    }
  } else {
    // Asteroid mine: a pitted rock with a lit shaft.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.arc(x - 8, y + 6, 7, 0, TAU);
    ctx.arc(x + 12, y - 10, 5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(x - 2, y - 2, 4, 4);
  }

  // Survey ring: the ship must sit inside it to survey.
  if (!site.surveyed) {
    ctx.strokeStyle = hovered ? 'rgba(255, 209, 102, 0.9)' : 'rgba(255, 209, 102, 0.35)';
    ctx.setLineDash([6, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, SURVEY_RADIUS, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Survey progress arc.
  if (site.surveyProgress > 0 && !site.surveyed) {
    ctx.strokeStyle = '#7ee787';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, site.radius + 12, -Math.PI / 2, -Math.PI / 2 + TAU * site.surveyProgress);
    ctx.stroke();
  }

  // Name plate, with a check once surveyed.
  ctx.fillStyle = site.surveyed ? '#7ee787' : '#cfe9ff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${site.surveyed ? '✓ ' : ''}${site.name}`, x, y - site.radius - 10);
  if (site.rare && !site.surveyed) {
    ctx.fillStyle = '#e58cff';
    ctx.font = '11px sans-serif';
    ctx.fillText('RARE SIGNAL', x, y - site.radius - 26);
  }
}

function drawShip(ctx, ship, cam, time) {
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle + Math.PI / 2);

  // Engine flame while thrusting.
  if (ship.thrusting) {
    const flicker = 14 + Math.sin(time * 40) * 5;
    const flame = ctx.createLinearGradient(0, 12, 0, 12 + flicker + 18);
    flame.addColorStop(0, '#fff3b0');
    flame.addColorStop(0.5, COLORS.thrustFlame);
    flame.addColorStop(1, 'rgba(255, 80, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 12 + flicker + 18);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
  }

  // The skiff: a dart silhouette with swept wings and a gold stripe.
  ctx.fillStyle = COLORS.shipHull;
  ctx.beginPath();
  ctx.moveTo(0, -SHIP_RADIUS - 4);
  ctx.lineTo(9, 8);
  ctx.lineTo(16, 14);
  ctx.lineTo(6, 10);
  ctx.lineTo(0, 13);
  ctx.lineTo(-6, 10);
  ctx.lineTo(-16, 14);
  ctx.lineTo(-9, 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = COLORS.shipAccent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -SHIP_RADIUS - 4);
  ctx.lineTo(0, 8);
  ctx.stroke();
  ctx.fillStyle = '#1b2a44';
  ctx.beginPath();
  ctx.arc(0, -4, 3.5, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Stranded warning.
  if (ship.stranded) {
    ctx.fillStyle = COLORS.hudBad;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OUT OF FUEL — press R for rescue', x, y + 44);
  }
}

function drawScan(ctx, scan, cam) {
  if (!scan) return;
  const x = scan.x - cam.x;
  const y = scan.y - cam.y;
  ctx.strokeStyle = COLORS.scanRing;
  ctx.lineWidth = 3;
  ctx.globalAlpha = Math.max(0, 1 - scan.age / scan.life);
  ctx.beginPath();
  ctx.arc(x, y, scan.radius * (scan.age / scan.life), 0, TAU);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawNavLine(ctx, ship, target, cam) {
  if (!target) return;
  const x1 = ship.x - cam.x;
  const y1 = ship.y - cam.y;
  const x2 = target.x - cam.x;
  const y2 = target.y - cam.y;
  ctx.strokeStyle = COLORS.navLine;
  ctx.setLineDash([4, 10]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = COLORS.hudAccent;
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`AUTOPILOT → ${target.name}`, (x1 + x2) / 2, (y1 + y2) / 2 - 10);
}

// ---------------------------------------------------------------- the HUD

function gauge(ctx, x, y, w, label, frac, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, 10);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, 10);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 5);
}

function drawHud(ctx, game) {
  const { ship, log, timeLeft, world } = game;
  ctx.fillStyle = COLORS.hudPanel;
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.strokeStyle = COLORS.hudBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 64.5);
  ctx.lineTo(VIEW_W, 64.5);
  ctx.stroke();

  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('VELA DRIFT', 16, 24);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '12px sans-serif';
  ctx.fillText('Survey of the Kestrel Reach', 16, 44);

  gauge(ctx, 250, 34, 150, `FUEL ${Math.round(ship.fuel)}`, ship.fuel / 100,
    ship.fuel < 25 ? COLORS.hudBad : ship.fuel < 50 ? COLORS.hudWarn : COLORS.hudGood);
  gauge(ctx, 430, 34, 120, `HULL ${Math.round(ship.hull)}`, ship.hull / 100,
    ship.hull < 30 ? COLORS.hudBad : COLORS.hudGood);

  ctx.fillStyle = COLORS.hudAccent;
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`◈ ${log.credits} credits`, 590, 26);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '12px sans-serif';
  ctx.fillText(`Sites surveyed ${world.sites.filter((s) => s.surveyed).length} / ${world.sites.length}`, 590, 46);

  const mm = Math.floor(timeLeft / 60);
  const ss = Math.floor(timeLeft % 60).toString().padStart(2, '0');
  ctx.fillStyle = timeLeft < 60 ? COLORS.hudBad : COLORS.hudText;
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${mm}:${ss}`, VIEW_W - 16, 28);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '12px sans-serif';
  ctx.fillText('mission clock', VIEW_W - 16, 46);

  // The log and hints belong to active play; the title and end overlays
  // carry their own text, so they stay out of the way there.
  if (game.state === 'playing' || game.state === 'paused') {
    drawDiscoveryLog(ctx, game);
    drawHints(ctx, game);
  }
}

function drawDiscoveryLog(ctx, game) {
  const { log } = game;
  const x = VIEW_W - 292;
  const y = 76;
  const w = 276;
  const rowH = 44;
  const h = 34 + log.entries.length * rowH + 8;
  ctx.fillStyle = COLORS.hudPanel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = COLORS.hudBorder;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = COLORS.hudAccent;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', x + 12, y + 22);
  if (log.entries.length === 0) {
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '12px sans-serif';
    ctx.fillText('No discoveries yet.', x + 12, y + 48);
    ctx.fillText('Scan (Space) to reveal signals,', x + 12, y + 66);
    ctx.fillText('then survey them up close.', x + 12, y + 84);
    return;
  }
  log.entries.forEach((entry, i) => {
    const ey = y + 34 + i * rowH;
    ctx.fillStyle = entry.rare ? '#e58cff' : COLORS.hudText;
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(entry.title, x + 12, ey + 12);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '11px sans-serif';
    const blurb = entry.blurb.length > 44 ? `${entry.blurb.slice(0, 44)}…` : entry.blurb;
    ctx.fillText(blurb, x + 12, ey + 28);
    if (entry.credits > 0) {
      ctx.fillStyle = COLORS.hudAccent;
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`+${entry.credits}`, x + w - 12, ey + 12);
      ctx.textAlign = 'left';
    }
  });
}

function drawHints(ctx, game) {
  const hints = 'WASD / arrows — thrust   ·   Space — scan   ·   Click a site — autopilot   ·   E — survey   ·   P — pause   ·   M — mute';
  ctx.fillStyle = 'rgba(6, 14, 30, 0.7)';
  ctx.fillRect(0, VIEW_H - 26, VIEW_W, 26);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(hints, VIEW_W / 2, VIEW_H - 9);
  if (game.nearSite && !game.nearSite.surveyed) {
    ctx.fillStyle = COLORS.hudAccent;
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`Hold E to survey ${game.nearSite.name}`, VIEW_W / 2, VIEW_H - 38);
  }
}

// ---------------------------------------------------------------- overlays

function overlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = accent;
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, VIEW_W / 2, 250);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '17px sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 300 + i * 30));
}

export function drawTitle(ctx, game) {
  overlay(ctx, 'VELA DRIFT', [
    'Survey the Kestrel Reach in the skiff Lantern.',
    'Scan unknown signals, survey eight sites, mind your fuel.',
    'The Maw pulls. The clock runs. The Reach keeps its secrets.',
    '',
    'Click or press Enter to launch',
  ], COLORS.hudAccent);
}

export function drawPaused(ctx) {
  overlay(ctx, 'PAUSED', ['Press P to keep flying.'], COLORS.hudText);
}

export function drawMissionEnd(ctx, game) {
  const { log, world, timeLeft } = game;
  const surveyed = world.sites.filter((s) => s.surveyed).length;
  const complete = surveyed === world.sites.length;
  overlay(ctx, complete ? 'REACH SURVEYED' : 'MISSION OVER', [
    `Sites surveyed: ${surveyed} of ${world.sites.length}`,
    `Credits earned: ${log.credits}`,
    timeLeft <= 0 ? 'The mission clock ran out.' : 'Every site in the Reach is charted.',
    '',
    'Press R to fly again',
  ], complete ? COLORS.hudGood : COLORS.hudAccent);
}

// ---------------------------------------------------------------- the frame

/** Draw one whole frame: space, world, ship, effects, HUD and overlays. */
export function drawFrame(ctx, game, time) {
  const { world, ship, cam } = game;
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  bg.addColorStop(0, COLORS.spaceTop);
  bg.addColorStop(1, COLORS.spaceBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  drawNebulae(ctx, world, cam);
  drawStarfield(ctx, world, cam, time);
  drawBallow(ctx, world, cam);
  drawMaw(ctx, world, cam, time);
  drawAsteroids(ctx, world, cam, time);
  for (const site of world.sites) drawSite(ctx, site, cam, time, game.nearSite === site);
  drawScan(ctx, game.scan, cam);
  drawNavLine(ctx, ship, game.autopilotTarget, cam);
  drawShip(ctx, ship, cam, time);

  drawHud(ctx, game);
  if (game.state === 'title') drawTitle(ctx, game);
  else if (game.state === 'paused') drawPaused(ctx);
  else if (game.state === 'over') drawMissionEnd(ctx, game);
}
