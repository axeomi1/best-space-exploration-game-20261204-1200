// Starward Survey — boot and game loop.
// Owns the state machine (title → play → won/lost, chart overlay), feeds
// input to the ship and scanner, and turns discoveries into log, banner
// and score. Rendering lives in render.js and hud.js.

import { VIEW_WIDTH, VIEW_HEIGHT, DATA_GOAL, STAR_POSITION } from './config.js';
import { generateSystem } from './world.js';
import { rngFromSeed } from './random.js';
import { Ship } from './ship.js';
import { Input } from './input.js';
import { Scanner } from './scan.js';
import { SoundBox } from './audio.js';
import { makeCamera, drawWorld, burst, stepParticles } from './render.js';
import { drawHud, drawStarChart, drawTitle, drawEnd } from './hud.js';
import { applyShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;

const params = new URLSearchParams(location.search);
const seed = params.get('seed') ?? 'aurel-reach-7';
const shot = params.get('shot');

const sound = new SoundBox();
const input = new Input(canvas);

function freshGame() {
  const world = generateSystem(seed);
  const ship = new Ship(STAR_POSITION.x + 420, STAR_POSITION.y + 480);
  return {
    world,
    ship,
    scanner: new Scanner(),
    rng: rngFromSeed(`findings-${seed}`),
    log: [],
    fx: [],
    time: 0,
    state: 'title',
    chartOpen: false,
    banner: null,
    started: false,
    seed,
  };
}

let game = freshGame();
if (shot) applyShotScene(game, shot);

function startPlaying() {
  sound.unlock();
  if (game.state === 'won' || game.state === 'lost') {
    game = freshGame();
    game.started = true;
  }
  game.state = 'play';
  game.started = true;
}

canvas.addEventListener('mousedown', () => {
  sound.unlock();
  if (game.state !== 'play') startPlaying();
});
window.addEventListener('keydown', (event) => {
  if (event.code === 'Enter' && game.state !== 'play') startPlaying();
  if (event.code === 'KeyM' && game.state === 'play') game.chartOpen = !game.chartOpen;
  if (event.code === 'Escape') game.chartOpen = false;
});

let lastStamp = performance.now();
let scrapeCooldown = 0;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - lastStamp) / 1000);
  lastStamp = now;
  if (!(dt > 0)) dt = 0.016;
  game.time += dt;

  if (game.state === 'play' && !game.chartOpen) {
    const steering = input.steering();
    const wasThrusting = game.ship.thrusting;
    game.ship.update(dt, steering, game.world);

    const wasScanning = game.scanner.scanning;
    const found = game.scanner.update(dt, game.ship, game.world, input.scanActive(), game.rng);
    if (game.scanner.scanning && !wasScanning) sound.blip();
    if (found) {
      game.ship.data += found.data;
      if (found.fuel) game.ship.refuel(found.fuel);
      for (const entry of game.log) entry.fresh = false;
      game.log.push({ text: found.text, fresh: true });
      game.banner = { text: found.text, until: game.time + 4.5 };
      burst(game.fx, found.body, found.body.kind === 'anomaly' ? '#d8b4ff' : '#4de3c2');
      sound.chime();
      if (game.ship.data >= DATA_GOAL) {
        game.state = 'won';
        sound.fanfare();
      }
    }

    if (game.ship.scrapingRock(game.world) && scrapeCooldown <= 0) {
      sound.thud();
      scrapeCooldown = 0.7;
    }
    scrapeCooldown -= dt;
    void wasThrusting;

    if (game.ship.hull <= 0) game.state = 'lost';
    else if (game.ship.stranded) game.state = 'lost';
  }

  stepParticles(game.fx, dt);

  const cam = makeCamera(game.ship, VIEW_WIDTH, VIEW_HEIGHT);
  drawWorld(ctx, game.world, game.ship, game.scanner, game.fx, cam, game.time);
  if (game.state === 'play' && !game.chartOpen) drawHud(ctx, game, VIEW_WIDTH);
  if (game.chartOpen && game.state === 'play') drawStarChart(ctx, game, VIEW_WIDTH, VIEW_HEIGHT);
  if (game.state === 'title') drawTitle(ctx, game, VIEW_WIDTH, VIEW_HEIGHT);
  if (game.state === 'won' || game.state === 'lost') drawEnd(ctx, game, VIEW_WIDTH, VIEW_HEIGHT);

  input.takeClick();
}

requestAnimationFrame(frame);

// For the maker's screenshot runs and curious consoles.
window.__starward = { get game() { return game; }, startPlaying };
