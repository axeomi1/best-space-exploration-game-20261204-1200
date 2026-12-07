// Starward Survey — the instrument layer: status bars, the survey log,
// prompts, the star chart and the full-screen states (title, won, lost).
// Everything here is screen-space; the world lives in render.js.

import { COLORS, FUEL_MAX, HULL_MAX, DATA_GOAL, WORLD_SIZE } from './config.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.hudPanel;
  ctx.strokeStyle = COLORS.hudEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, label, value, max, color) {
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText(label, x, y - 5);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y, w, 10);
  const frac = Math.max(0, Math.min(1, value / max));
  ctx.fillStyle = frac < 0.25 ? COLORS.danger : color;
  ctx.fillRect(x, y, w * frac, 10);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(Math.ceil(value)), x + w, y - 5);
}

export function drawHud(ctx, game, viewW) {
  const { ship, world } = game;

  // Ship status, top left.
  panel(ctx, 16, 16, 232, 96);
  bar(ctx, 32, 44, 200, 'FUEL', ship.fuel, FUEL_MAX, COLORS.fuel);
  bar(ctx, 32, 82, 200, 'HULL', ship.hull, HULL_MAX, COLORS.hull);

  // Charter progress, top centre.
  const surveyed = world.bodies.filter((b) => b.surveyed && b.kind !== 'cache').length;
  panel(ctx, viewW / 2 - 170, 16, 340, 52);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText(`SURVEY DATA  ${ship.data} / ${DATA_GOAL}`, viewW / 2, 40);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`${surveyed} of ${world.totalSites} sites charted in the Aurel Reach`, viewW / 2, 59);

  // The survey log, right side: the heart of the fiction.
  const logW = 308;
  const logX = viewW - logW - 16;
  panel(ctx, logX, 84, logW, 252);
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.amber;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('SURVEY LOG', logX + 14, 106);
  ctx.font = '12.5px system-ui, sans-serif';
  const lines = wrapLog(ctx, game.log, logW - 28);
  lines.slice(-11).forEach((line, i) => {
    ctx.fillStyle = line.fresh ? COLORS.teal : COLORS.hudText;
    ctx.fillText(line.text, logX + 14, 128 + i * 19);
  });
  if (game.log.length === 0) {
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText('No sites surveyed yet. Fly to a ringed', logX + 14, 128);
    ctx.fillText('body and hold E to open a scan channel.', logX + 14, 147);
  }

  drawMinimap(ctx, game, logX, 352);

  // Context prompt, bottom centre.
  ctx.textAlign = 'center';
  if (game.scanner.target && !game.scanner.target.surveyed) {
    const t = game.scanner.target;
    panel(ctx, viewW / 2 - 190, 726, 380, 46);
    ctx.fillStyle = game.scanner.scanning ? COLORS.teal : COLORS.amber;
    ctx.font = '700 16px system-ui, sans-serif';
    const verb = game.scanner.scanning
      ? `SCANNING ${t.name.toUpperCase()}… ${Math.round(game.scanner.progress * 100)}%`
      : `HOLD  E  TO SCAN ${t.name.toUpperCase()}`;
    ctx.fillText(verb, viewW / 2, 755);
  } else {
    ctx.fillStyle = 'rgba(207, 230, 255, 0.55)';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('W / ↑ thrust · A D steer · E scan · M star chart', viewW / 2, 786);
  }

  if (ship.heatWarning && ship.hull > 0) {
    ctx.fillStyle = COLORS.danger;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('⚠ STELLAR HEAT — HULL COOKING ⚠', viewW / 2, 104);
  }
  if (ship.fuel <= 0) {
    ctx.fillStyle = COLORS.danger;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('TANKS DRY — DRIFTING', viewW / 2, 104);
  }

  // Discovery banner: the newest find, big and brief.
  if (game.banner && game.banner.until > game.time) {
    const a = Math.min(1, (game.banner.until - game.time) / 0.6);
    ctx.globalAlpha = a;
    panel(ctx, viewW / 2 - 300, 128, 600, 74);
    ctx.fillStyle = COLORS.teal;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('✦ DISCOVERY LOGGED', viewW / 2, 156);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = '14px system-ui, sans-serif';
    const text = game.banner.text.length > 74 ? `${game.banner.text.slice(0, 73)}…` : game.banner.text;
    ctx.fillText(text, viewW / 2, 182);
    ctx.globalAlpha = 1;
  }
}

function wrapLog(ctx, entries, maxWidth) {
  const out = [];
  for (const entry of entries) {
    const words = entry.text.split(' ');
    let line = '';
    for (const word of words) {
      const trial = line ? `${line} ${word}` : word;
      if (ctx.measureText(trial).width > maxWidth && line) {
        out.push({ text: line, fresh: entry.fresh });
        line = word;
      } else {
        line = trial;
      }
    }
    if (line) out.push({ text: line, fresh: entry.fresh });
  }
  return out;
}

function drawMinimap(ctx, game, x, y) {
  const size = 150;
  panel(ctx, x, y, size + 16, size + 34);
  ctx.fillStyle = COLORS.amber;
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('REACH MAP (M = CHART)', x + 8, y + 16);
  const scale = size / WORLD_SIZE;
  const ox = x + 8;
  const oy = y + 24;
  ctx.fillStyle = 'rgba(10, 20, 44, 0.9)';
  ctx.fillRect(ox, oy, size, size);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(ox + game.world.star.x * scale, oy + game.world.star.y * scale, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const b of game.world.bodies) {
    ctx.fillStyle = b.surveyed ? COLORS.teal : 'rgba(207,230,255,0.65)';
    ctx.fillRect(ox + b.x * scale - 2, oy + b.y * scale - 2, 4, 4);
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ox + game.ship.x * scale, oy + game.ship.y * scale, 3, 0, Math.PI * 2);
  ctx.fill();
}

/** The full star chart (M): every site, its state, and the ship. */
export function drawStarChart(ctx, game, viewW, viewH) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.92)';
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillText('STAR CHART — THE AUREL REACH', viewW / 2, 58);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Teal sites are surveyed. Amber sites still wait. The pale ring is Aurel’s heat line.', viewW / 2, 84);

  const size = Math.min(viewW, viewH) - 190;
  const ox = viewW / 2 - size / 2;
  const oy = 108;
  const scale = size / WORLD_SIZE;
  ctx.strokeStyle = COLORS.hudEdge;
  ctx.strokeRect(ox, oy, size, size);

  ctx.strokeStyle = 'rgba(255, 109, 90, 0.4)';
  ctx.beginPath();
  ctx.arc(ox + size / 2, oy + size / 2, 340 * scale, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(ox + game.world.star.x * scale, oy + game.world.star.y * scale, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('AUREL', ox + game.world.star.x * scale, oy + game.world.star.y * scale - 14);

  for (const b of game.world.bodies) {
    const bx = ox + b.x * scale;
    const by = oy + b.y * scale;
    ctx.fillStyle = b.surveyed ? COLORS.teal : COLORS.amber;
    ctx.beginPath();
    ctx.arc(bx, by, b.kind === 'cache' ? 3.5 : 6, 0, Math.PI * 2);
    ctx.fill();
    if (b.kind !== 'cache') {
      ctx.fillStyle = b.surveyed ? COLORS.teal : COLORS.hudText;
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(b.name, bx, by - 11);
    }
  }

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ox + game.ship.x * scale, oy + game.ship.y * scale, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('YOU', ox + game.ship.x * scale, oy + game.ship.y * scale + 20);

  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Press M or Esc to return to the helm', viewW / 2, oy + size + 34);
}

export function drawTitle(ctx, game, viewW, viewH) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.45)';
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.amber;
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillText('✦  A U R E L   R E A C H   S U R V E Y   C H A R T E R  ✦', viewW / 2, 218);
  ctx.fillStyle = '#f4f9ff';
  ctx.font = '800 74px system-ui, sans-serif';
  ctx.fillText('STARWARD SURVEY', viewW / 2, 300);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('Chart seven worlds, two dead stations and three things that should not exist —', viewW / 2, 356);
  ctx.fillText(`gather ${DATA_GOAL} survey data before your fuel runs dry.`, viewW / 2, 384);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('W / ↑ thrust · A D steer the skiff · hold E (or mouse) to scan a site · M opens the star chart', viewW / 2, 440);
  ctx.fillText('Mind Aurel’s heat ring, and the rock belts scrape a fast hull.', viewW / 2, 468);
  ctx.fillStyle = COLORS.teal;
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText(game.started ? 'CLICK OR PRESS ENTER TO FLY AGAIN' : 'CLICK OR PRESS ENTER TO LAUNCH', viewW / 2, 548);
}

export function drawEnd(ctx, game, viewW, viewH) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.66)';
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.textAlign = 'center';
  const won = game.state === 'won';
  ctx.fillStyle = won ? COLORS.teal : COLORS.danger;
  ctx.font = '800 54px system-ui, sans-serif';
  ctx.fillText(won ? 'CHARTER COMPLETE' : 'THE SURVEY ENDS', viewW / 2, 268);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '19px system-ui, sans-serif';
  const sites = game.world.bodies.filter((b) => b.surveyed && b.kind !== 'cache').length;
  ctx.fillText(
    won
      ? `The Reach is charted: ${game.ship.data} data from ${sites} sites, ${Math.ceil(game.ship.fuel)} fuel to spare.`
      : game.ship.hull <= 0
        ? 'The skiff broke up. The log, at least, drifts home.'
        : 'Out of fuel, the skiff drifts. The log keeps what you found.',
    viewW / 2, 322,
  );
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  const finds = game.log.slice(0, 3).map((e) => `“${e.text}”`).join('  ');
  if (finds) ctx.fillText(finds.slice(0, 118), viewW / 2, 366);
  ctx.fillStyle = COLORS.teal;
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO SURVEY AGAIN', viewW / 2, 448);
}
