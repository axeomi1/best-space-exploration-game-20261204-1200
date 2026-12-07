// Starward Survey — everything drawn on the world canvas.
// The camera follows the ship; the world is drawn in world coordinates
// under a translate, the HUD is drawn by hud.js in screen coordinates.

import { COLORS, STAR_HEAT_RADIUS } from './config.js';
import { rngFromSeed } from './random.js';

export function makeCamera(ship, viewW, viewH) {
  return { x: ship.x - viewW / 2, y: ship.y - viewH / 2, w: viewW, h: viewH };
}

function inView(cam, x, y, pad) {
  return x > cam.x - pad && x < cam.x + cam.w + pad && y > cam.y - pad && y < cam.y + cam.h + pad;
}

export function drawWorld(ctx, world, ship, scanner, fx, cam, time) {
  // Backdrop.
  const grad = ctx.createLinearGradient(0, 0, 0, cam.h);
  grad.addColorStop(0, COLORS.spaceTop);
  grad.addColorStop(1, COLORS.spaceBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cam.w, cam.h);

  ctx.save();
  ctx.translate(-cam.x, -cam.y);

  drawNebulae(ctx, world, cam);
  drawStarfield(ctx, world, cam, time);
  drawOrbits(ctx, world);
  drawStar(ctx, world.star, time);
  drawRocks(ctx, world, cam);
  for (const body of world.bodies) drawBody(ctx, body, world.star, time);
  drawParticles(ctx, fx);
  drawShip(ctx, ship, time);
  if (scanner.target) drawScanRing(ctx, scanner, time);

  ctx.restore();
}

function drawNebulae(ctx, world, cam) {
  for (const n of world.nebulae) {
    if (!inView(cam, n.x, n.y, n.r)) continue;
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, `hsla(${n.hue}, 80%, 55%, ${n.alpha})`);
    g.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
}

function drawStarfield(ctx, world, cam, time) {
  for (const s of world.starfield) {
    if (!inView(cam, s.x, s.y, 10)) continue;
    const tw = 0.55 + 0.45 * Math.sin(time * (0.6 + s.layer * 0.4) + s.twinkle);
    ctx.globalAlpha = (0.3 + s.layer * 0.3) * tw;
    ctx.fillStyle = s.layer === 2 ? '#eaf4ff' : '#b9d2f2';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawOrbits(ctx, world) {
  ctx.strokeStyle = 'rgba(130, 170, 230, 0.10)';
  ctx.lineWidth = 1.5;
  for (const body of world.bodies) {
    if (body.kind !== 'planet') continue;
    ctx.beginPath();
    ctx.arc(world.star.x, world.star.y, body.orbit, 0, Math.PI * 2);
    ctx.stroke();
  }
  // The star's heat line: cross it and the hull starts cooking.
  ctx.strokeStyle = 'rgba(255, 109, 90, 0.20)';
  ctx.setLineDash([10, 14]);
  ctx.beginPath();
  ctx.arc(world.star.x, world.star.y, STAR_HEAT_RADIUS, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawStar(ctx, star, time) {
  const pulse = 1 + Math.sin(time * 1.7) * 0.02;
  const r = star.radius * pulse;
  const glow = ctx.createRadialGradient(star.x, star.y, r * 0.4, star.x, star.y, r * 3.4);
  glow.addColorStop(0, 'rgba(255, 214, 130, 0.55)');
  glow.addColorStop(0.5, 'rgba(255, 160, 80, 0.16)');
  glow.addColorStop(1, 'rgba(255, 140, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(star.x - r * 3.4, star.y - r * 3.4, r * 6.8, r * 6.8);

  const body = ctx.createRadialGradient(
    star.x - r * 0.35, star.y - r * 0.35, r * 0.1, star.x, star.y, r,
  );
  body.addColorStop(0, '#fff3c4');
  body.addColorStop(0.55, '#ffd166');
  body.addColorStop(1, '#ff8c42');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(star.x, star.y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawRocks(ctx, world, cam) {
  for (const rock of world.rocks) {
    if (!inView(cam, rock.x, rock.y, 20)) continue;
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.spin);
    ctx.fillStyle = `rgb(${Math.floor(120 * rock.shade)}, ${Math.floor(110 * rock.shade)}, ${Math.floor(100 * rock.shade)})`;
    ctx.beginPath();
    ctx.moveTo(-rock.r, -rock.r * 0.6);
    ctx.lineTo(rock.r * 0.4, -rock.r);
    ctx.lineTo(rock.r, rock.r * 0.3);
    ctx.lineTo(rock.r * 0.2, rock.r);
    ctx.lineTo(-rock.r * 0.8, rock.r * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawBody(ctx, body, star, time) {
  if (body.kind === 'planet') drawPlanet(ctx, body, star);
  else if (body.kind === 'station') drawStation(ctx, body, time);
  else if (body.kind === 'anomaly') drawAnomaly(ctx, body, time);
  else if (body.kind === 'cache') drawCache(ctx, body, time);

  // Surveyed marker: a calm teal tick ring. Unsurveyed sites stay quiet.
  if (body.surveyed) {
    ctx.strokeStyle = 'rgba(77, 227, 194, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(body.x, body.y, body.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLORS.teal;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓', body.x, body.y - body.radius - 16);
  }
}

function drawPlanet(ctx, body, star) {
  const { x, y, radius: r } = body;
  // Light comes from the star: shade the far side.
  const lightAngle = Math.atan2(star.y - y, star.x - x);
  const lx = x + Math.cos(lightAngle) * r * 0.45;
  const ly = y + Math.sin(lightAngle) * r * 0.45;

  if (body.ring) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.32);
    ctx.strokeStyle = `hsla(${body.hue}, 70%, 75%, 0.5)`;
    ctx.lineWidth = r * 0.16;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.65, r * 0.42, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const g = ctx.createRadialGradient(lx, ly, r * 0.15, x, y, r * 1.05);
  g.addColorStop(0, `hsl(${body.hue}, 72%, 66%)`);
  g.addColorStop(0.6, `hsl(${body.hue}, 62%, 44%)`);
  g.addColorStop(1, `hsl(${body.hue}, 68%, 22%)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Weather bands, clipped to the disc.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < body.bands; i++) {
    const by = y - r + ((i + 0.5) / body.bands) * r * 2;
    ctx.fillRect(x - r, by - r * 0.07, r * 2, r * 0.13);
  }
  ctx.globalAlpha = 1;
  // Craters, placed by a per-planet seed so they never wander.
  const craterRng = rngFromSeed(`craters-${body.id}`);
  ctx.fillStyle = 'rgba(0, 0, 10, 0.22)';
  for (let i = 0; i < body.craters; i++) {
    const a = craterRng.range(0, Math.PI * 2);
    const d = craterRng.range(0.15, 0.75) * r;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, craterRng.range(3, 8), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (body.ring) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.32);
    ctx.strokeStyle = `hsla(${body.hue}, 70%, 80%, 0.65)`;
    ctx.lineWidth = r * 0.16;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.65, r * 0.42, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  drawLabel(ctx, body);
}

function drawStation(ctx, body, time) {
  ctx.save();
  ctx.translate(body.x, body.y);
  ctx.rotate(body.spin + time * 0.05);
  ctx.fillStyle = '#9fb4cc';
  ctx.strokeStyle = '#d7e6f7';
  ctx.lineWidth = 2;
  // Solar wings and a hub: a dock silhouette anyone can read at a glance.
  ctx.fillRect(-body.radius * 1.5, -6, body.radius * 3, 12);
  ctx.fillStyle = '#5f7ea6';
  ctx.fillRect(-body.radius * 1.5, -6, body.radius * 0.9, 12);
  ctx.fillRect(body.radius * 0.6, -6, body.radius * 0.9, 12);
  ctx.fillStyle = '#c8d8ec';
  ctx.beginPath();
  ctx.arc(0, 0, body.radius * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.amber;
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawLabel(ctx, body);
}

function drawAnomaly(ctx, body, time) {
  const swirl = time * 0.9 + body.phase;
  const glow = ctx.createRadialGradient(body.x, body.y, 2, body.x, body.y, body.radius * 2.1);
  glow.addColorStop(0, 'rgba(190, 140, 255, 0.35)');
  glow.addColorStop(1, 'rgba(190, 140, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(body.x - body.radius * 2.1, body.y - body.radius * 2.1, body.radius * 4.2, body.radius * 4.2);
  ctx.strokeStyle = 'rgba(216, 180, 255, 0.9)';
  ctx.lineWidth = 2.5;
  for (let arm = 0; arm < 3; arm++) {
    ctx.beginPath();
    for (let t = 0; t <= 1.001; t += 0.08) {
      const a = swirl + arm * ((Math.PI * 2) / 3) + t * 3.6;
      const r = 4 + t * body.radius;
      const px = body.x + Math.cos(a) * r;
      const py = body.y + Math.sin(a) * r;
      if (t === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.fillStyle = '#f2e7ff';
  ctx.beginPath();
  ctx.arc(body.x, body.y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  drawLabel(ctx, body);
}

function drawCache(ctx, body, time) {
  ctx.save();
  ctx.translate(body.x, body.y);
  ctx.fillStyle = '#8a6d3b';
  ctx.strokeStyle = COLORS.fuel;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-11, -8, 22, 16, 4);
  ctx.fill();
  ctx.stroke();
  if (Math.sin(time * 4) > 0) {
    ctx.fillStyle = COLORS.fuel;
    ctx.beginPath();
    ctx.arc(0, -13, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLabel(ctx, body) {
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(4, 8, 18, 0.55)';
  const w = ctx.measureText(body.name).width + 14;
  ctx.fillRect(body.x - w / 2, body.y + body.radius + 8, w, 20);
  ctx.fillStyle = body.surveyed ? COLORS.teal : COLORS.hudText;
  ctx.fillText(body.name, body.x, body.y + body.radius + 23);
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);

  if (ship.thrusting) {
    const flicker = 0.75 + Math.random() * 0.5;
    const flame = ctx.createLinearGradient(-ship.radius, 0, -ship.radius - 30 * flicker, 0);
    flame.addColorStop(0, 'rgba(255, 220, 150, 0.95)');
    flame.addColorStop(0.4, 'rgba(255, 150, 60, 0.75)');
    flame.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-ship.radius + 2, -5);
    ctx.lineTo(-ship.radius - 30 * flicker, 0);
    ctx.lineTo(-ship.radius + 2, 5);
    ctx.closePath();
    ctx.fill();
  }

  // The skiff: a long nose, swept fins, a teal cockpit — one silhouette.
  ctx.fillStyle = '#dfe9f5';
  ctx.strokeStyle = '#7fa8cf';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(2, -7);
  ctx.lineTo(-12, -13);
  ctx.lineTo(-8, -3);
  ctx.lineTo(-14, 0);
  ctx.lineTo(-8, 3);
  ctx.lineTo(-12, 13);
  ctx.lineTo(2, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.teal;
  ctx.beginPath();
  ctx.arc(7, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (ship.heatWarning) {
    ctx.strokeStyle = `rgba(255, 109, 90, ${0.5 + 0.3 * Math.sin(time * 6)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, ship.radius + 12, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawScanRing(ctx, scanner, time) {
  const body = scanner.target;
  const base = body.radius + 22;
  ctx.strokeStyle = scanner.scanning ? COLORS.teal : COLORS.amber;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 7]);
  ctx.lineDashOffset = -time * 26;
  ctx.beginPath();
  ctx.arc(body.x, body.y, base + Math.sin(time * 3) * 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (scanner.scanning) {
    ctx.strokeStyle = COLORS.teal;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(body.x, body.y, base + 9, -Math.PI / 2, -Math.PI / 2 + scanner.progress * Math.PI * 2);
    ctx.stroke();
  }
}

function drawParticles(ctx, fx) {
  for (const p of fx) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Spawn a burst of discovery sparks around a body. */
export function burst(fx, body, color = '#4de3c2', count = 26) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 130;
    fx.push({
      x: body.x, y: body.y,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      life: 0.9 + Math.random() * 0.7, maxLife: 1.6,
      size: 2 + Math.random() * 2.6, color,
    });
  }
}

export function stepParticles(fx, dt) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const p = fx[i];
    p.life -= dt;
    if (p.life <= 0) {
      fx.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
  }
}
