// Starward Survey — builds the Aurel Reach: one star, seven planets, two
// derelict stations, three anomalies and the rock fields between them.
// Everything is placed from the seed, so the chart is the same every run.

import { WORLD_SIZE, STAR_POSITION } from './config.js';
import { rngFromSeed } from './random.js';

// All names are invented for this game.
const PLANETS = [
  { name: 'Vesskar', kind: 'planet', hue: 18, data: 14, note: 'A rust-red desert world split by one enormous canyon.' },
  { name: 'Ondru', kind: 'planet', hue: 205, data: 16, note: 'An ocean world; the survey pings come back as whale-song.' },
  { name: 'Thaleen', kind: 'planet', hue: 130, data: 15, note: 'Jungle poles and ice belts, breathing weather between them.' },
  { name: 'Miroc', kind: 'planet', hue: 265, data: 18, note: 'A violet gas giant wearing three thin rings.' },
  { name: 'Kavess', kind: 'planet', hue: 45, data: 12, note: 'A sulphur world of glass plains and slow lightning.' },
  { name: 'Orun', kind: 'planet', hue: 175, data: 17, note: 'A teal ice world; something geometric sleeps under the frost.' },
  { name: 'Pellia', kind: 'planet', hue: 320, data: 20, note: 'The far world. Its night side is lit by no city we know.' },
];

const STATIONS = [
  { name: 'Derelict Kestrel Dock', kind: 'station', data: 10, fuel: 22, note: 'A dead dock, but its fuel cells still hold a charge.' },
  { name: 'Listening Post Vey', kind: 'station', data: 12, fuel: 14, note: 'An old listening post, still recording the star on loop.' },
];

const ANOMALIES = [
  { name: 'The Glass Choir', kind: 'anomaly', data: 22, note: 'Crystals in empty space, ringing in chord when scanned.' },
  { name: 'Pale Meridian', kind: 'anomaly', data: 24, note: 'A line of light that casts a shadow the wrong way.' },
  { name: 'The Ninth Bell', kind: 'anomaly', data: 26, note: 'A pulse every ninety seconds, counting down from long ago.' },
];

// What the log writes when a body of each kind is surveyed.
const FINDINGS = {
  planet: [
    'Charted {name}: {note}',
    '{name} surveyed — {note}',
    'Orbital pass over {name} complete. {note}',
  ],
  station: [
    'Docked with {name}. {note}',
    '{name} swept and logged. {note}',
  ],
  anomaly: [
    'Anomaly {name} recorded. {note}',
    '{name} defies the catalogue. {note}',
  ],
  cache: [
    'Salvaged a drifting fuel cache (+{fuel} fuel).',
    'Recovered sealed fuel drums from the belt (+{fuel} fuel).',
  ],
};

export function findingText(rng, body) {
  const pool = FINDINGS[body.kind] ?? FINDINGS.planet;
  return rng.pick(pool)
    .replaceAll('{name}', body.name)
    .replaceAll('{note}', body.note ?? '')
    .replaceAll('{fuel}', String(body.fuel ?? 0));
}

/**
 * Generate the whole system. Bodies carry everything the renderer and the
 * scanner need: position, size, look (hue, bands, ring) and rewards.
 */
export function generateSystem(seed) {
  const rng = rngFromSeed(seed);
  const cx = STAR_POSITION.x;
  const cy = STAR_POSITION.y;
  const bodies = [];

  // Planets ride orbits around the star, spread so no two share a lane.
  PLANETS.forEach((spec, i) => {
    const orbit = 620 + i * 380 + rng.range(-70, 70);
    const angle = rng.range(0, Math.PI * 2);
    bodies.push({
      id: `planet-${i}`,
      ...spec,
      x: cx + Math.cos(angle) * orbit,
      y: cy + Math.sin(angle) * orbit,
      orbit,
      radius: rng.range(38, 62),
      bands: rng.int(3, 6),
      ring: spec.name === 'Miroc' || rng.chance(0.22),
      craters: rng.int(2, 6),
      surveyed: false,
    });
  });

  // Stations drift far from the lanes.
  STATIONS.forEach((spec, i) => {
    const angle = rng.range(0, Math.PI * 2);
    const dist = rng.range(1500, 2650);
    bodies.push({
      id: `station-${i}`,
      ...spec,
      x: cx + Math.cos(angle) * dist,
      y: cy + Math.sin(angle) * dist,
      radius: 30,
      spin: rng.range(0, Math.PI * 2),
      surveyed: false,
    });
  });

  // Anomalies hide near the rim, worth the long burn.
  ANOMALIES.forEach((spec, i) => {
    const angle = (i / ANOMALIES.length) * Math.PI * 2 + rng.range(-0.4, 0.4);
    const dist = rng.range(2350, 2900);
    bodies.push({
      id: `anomaly-${i}`,
      ...spec,
      x: cx + Math.cos(angle) * dist,
      y: cy + Math.sin(angle) * dist,
      radius: 34,
      phase: rng.range(0, Math.PI * 2),
      surveyed: false,
    });
  });

  // Fuel caches tucked into the rock fields: small, quick, sometimes vital.
  for (let i = 0; i < 5; i++) {
    const angle = rng.range(0, Math.PI * 2);
    const dist = rng.range(900, 2600);
    bodies.push({
      id: `cache-${i}`,
      kind: 'cache',
      name: 'Fuel Cache',
      data: 0,
      fuel: rng.int(10, 18),
      x: cx + Math.cos(angle) * dist,
      y: cy + Math.sin(angle) * dist,
      radius: 16,
      surveyed: false,
    });
  }

  // Decorative asteroid fields: two broken rings of rock.
  const rocks = [];
  for (let belt = 0; belt < 2; belt++) {
    const beltOrbit = belt === 0 ? 1330 : 2480;
    const count = belt === 0 ? 130 : 170;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + rng.range(-0.03, 0.03);
      const dist = beltOrbit + rng.range(-70, 70);
      rocks.push({
        x: cx + Math.cos(angle) * dist,
        y: cy + Math.sin(angle) * dist,
        r: rng.range(2.5, 8),
        shade: rng.range(0.35, 0.8),
        spin: rng.range(0, Math.PI * 2),
      });
    }
  }

  // Backdrop: three depths of stars and a few soft nebula clouds.
  const starfield = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = [240, 170, 110][layer];
    for (let i = 0; i < count; i++) {
      starfield.push({
        x: rng.range(0, WORLD_SIZE),
        y: rng.range(0, WORLD_SIZE),
        layer,
        size: rng.range(0.7, layer === 2 ? 2.4 : 1.5),
        twinkle: rng.range(0, Math.PI * 2),
      });
    }
  }
  const nebulae = [];
  for (let i = 0; i < 7; i++) {
    nebulae.push({
      x: rng.range(0, WORLD_SIZE),
      y: rng.range(0, WORLD_SIZE),
      r: rng.range(500, 1150),
      hue: rng.pick([222, 262, 190, 300]),
      alpha: rng.range(0.05, 0.11),
    });
  }

  return {
    star: { name: 'Aurel', x: cx, y: cy, radius: 120 },
    bodies,
    rocks,
    starfield,
    nebulae,
    totalData: bodies.reduce((sum, b) => sum + (b.data ?? 0), 0),
    totalSites: bodies.filter((b) => b.kind !== 'cache').length,
  };
}

/** Nearest unsurveyed body within `range` of a point, or null. */
export function nearestSurveyTarget(world, x, y, range) {
  let best = null;
  let bestDist = range;
  for (const body of world.bodies) {
    if (body.surveyed) continue;
    const d = Math.hypot(body.x - x, body.y - y) - body.radius;
    if (d < bestDist) {
      best = body;
      bestDist = d;
    }
  }
  return best;
}
