// Starward Survey — staged scenes for the entry's screenshots.
// `?shot=<name>&seed=<n>` poses the real game in a real state (the same
// code paths a player reaches), so each screenshot is an honest render:
// title over a ringed world, a scan in progress, a discovery landing,
// and the star chart with half the Reach surveyed.

import { findingText } from './world.js';
import { burst } from './render.js';

function bodyByKind(world, kind, index = 0) {
  return world.bodies.filter((b) => b.kind === kind)[index];
}

function placeShipNear(ship, body, dx, dy) {
  ship.x = body.x + dx;
  ship.y = body.y + dy;
  ship.vx = 0;
  ship.vy = 0;
  ship.angle = Math.atan2(body.y - ship.y, body.x - ship.x);
}

function surveySilently(game, body) {
  body.surveyed = true;
  game.ship.data += body.data ?? 0;
  game.log.push({ text: findingText(game.rng, body), fresh: false });
}

export function applyShotScene(game, name) {
  const { world, ship } = game;
  game.started = true;

  if (name === 'title') {
    // The skiff hangs below ringed Miroc, the star burning off-frame.
    const miroc = world.bodies.find((b) => b.name === 'Miroc') ?? bodyByKind(world, 'planet', 3);
    placeShipNear(ship, miroc, -330, 330);
    ship.angle = -0.5;
    game.started = false; // the title must offer a launch, not a re-flight
    game.state = 'title';
    return;
  }

  game.state = 'play';

  if (name === 'survey') {
    // Two worlds charted, a third in scan range, tanks a little spent.
    surveySilently(game, bodyByKind(world, 'planet', 1));
    surveySilently(game, bodyByKind(world, 'planet', 4));
    const vesskar = bodyByKind(world, 'planet', 0);
    placeShipNear(ship, vesskar, -120, 60);
    ship.fuel = 63;
    ship.hull = 88;
    game.scanner.target = vesskar;
    return;
  }

  if (name === 'discovery') {
    // The Glass Choir has just given up its secret: banner up, sparks out.
    surveySilently(game, bodyByKind(world, 'planet', 2));
    surveySilently(game, bodyByKind(world, 'station', 0));
    const choir = bodyByKind(world, 'anomaly', 0);
    placeShipNear(ship, choir, -105, 40);
    ship.fuel = 47;
    ship.hull = 76;
    choir.surveyed = true;
    ship.data += choir.data;
    const text = findingText(game.rng, choir);
    game.log.push({ text, fresh: true });
    game.banner = { text, until: game.time + 30 };
    burst(game.fx, choir);
    return;
  }

  if (name === 'chart') {
    // Half the Reach surveyed, chart open over the whole system.
    surveySilently(game, bodyByKind(world, 'planet', 0));
    surveySilently(game, bodyByKind(world, 'planet', 1));
    surveySilently(game, bodyByKind(world, 'planet', 3));
    surveySilently(game, bodyByKind(world, 'station', 1));
    surveySilently(game, bodyByKind(world, 'anomaly', 2));
    const orun = bodyByKind(world, 'planet', 5);
    placeShipNear(ship, orun, -150, 90);
    ship.fuel = 52;
    game.chartOpen = true;
    return;
  }
}
