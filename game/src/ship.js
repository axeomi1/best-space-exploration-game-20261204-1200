// Starward Survey — the survey skiff: position, drift, resources.
// The ship never stops dead: thrust bends a velocity that keeps drifting,
// which is what makes every burn a small decision about fuel.

import {
  SHIP_RADIUS, THRUST_POWER, TURN_RATE, DRAG, MAX_SPEED,
  FUEL_MAX, FUEL_PER_SECOND, HULL_MAX, STAR_HEAT_RADIUS, STAR_HEAT_DAMAGE,
} from './config.js';

export class Ship {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = -Math.PI / 2; // nose up
    this.radius = SHIP_RADIUS;
    this.fuel = FUEL_MAX;
    this.hull = HULL_MAX;
    this.data = 0;
    this.thrusting = false;
    this.heatWarning = false;
  }

  get speed() {
    return Math.hypot(this.vx, this.vy);
  }

  get stranded() {
    return this.fuel <= 0 && this.speed < 4;
  }

  /**
   * Advance one step. `input` carries {turn, thrust} from the keyboard.
   * `world` is only read for the star's heat. Returns events for the caller
   * (sound and particles live outside the ship on purpose).
   */
  update(dt, input, world) {
    if (input.turn !== 0) this.angle += input.turn * TURN_RATE * dt;

    this.thrusting = false;
    if (input.thrust && this.fuel > 0) {
      this.vx += Math.cos(this.angle) * THRUST_POWER * dt;
      this.vy += Math.sin(this.angle) * THRUST_POWER * dt;
      this.fuel = Math.max(0, this.fuel - FUEL_PER_SECOND * dt);
      this.thrusting = true;
    }

    // Vacuum drag: weak, but enough that a coast eventually settles.
    const dragFactor = Math.max(0, 1 - DRAG * dt);
    this.vx *= dragFactor;
    this.vy *= dragFactor;

    const speed = this.speed;
    if (speed > MAX_SPEED) {
      this.vx = (this.vx / speed) * MAX_SPEED;
      this.vy = (this.vy / speed) * MAX_SPEED;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // The star's heat: a soft wall of damage, never an instant kill.
    const distToStar = Math.hypot(this.x - world.star.x, this.y - world.star.y);
    this.heatWarning = distToStar < STAR_HEAT_RADIUS + 90;
    if (distToStar < STAR_HEAT_RADIUS) {
      this.hull = Math.max(0, this.hull - STAR_HEAT_DAMAGE * dt);
    }

    // Rock fields are slow violence: scrape hull while ploughing through.
    if (this.scrapingRock(world)) {
      this.hull = Math.max(0, this.hull - 5 * dt);
    }
  }

  scrapingRock(world) {
    if (this.speed < 60) return false;
    for (const rock of world.rocks) {
      if (Math.abs(rock.x - this.x) > 24 || Math.abs(rock.y - this.y) > 24) continue;
      if (Math.hypot(rock.x - this.x, rock.y - this.y) < rock.r + this.radius) return true;
    }
    return false;
  }

  refuel(amount) {
    this.fuel = Math.min(FUEL_MAX, this.fuel + amount);
  }
}
