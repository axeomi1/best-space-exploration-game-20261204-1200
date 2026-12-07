// Starward Survey — the survey scanner.
// Hold the channel open inside a body's ring for SCAN_SECONDS and the body
// gives up its entry: data, sometimes fuel, always a line in the log.

import { SCAN_RANGE, SCAN_SECONDS } from './config.js';
import { nearestSurveyTarget, findingText } from './world.js';

export class Scanner {
  constructor() {
    this.target = null; // body currently in range, surveyed or not
    this.channel = null; // body the channel is open on
    this.progress = 0; // 0..1 of the channel
    this.pulse = 0; // animation clock for the scan ring
  }

  /**
   * Advance the scanner one frame.
   * Returns a finished discovery {body, text, data, fuel} or null.
   */
  update(dt, ship, world, active, rng) {
    this.pulse += dt;
    this.target = nearestSurveyTarget(world, ship.x, ship.y, SCAN_RANGE);

    if (!active || !this.target || ship.speed > 140) {
      // Moving too fast breaks the lock just as surely as letting go.
      this.channel = null;
      this.progress = 0;
      return null;
    }

    if (this.channel !== this.target) {
      this.channel = this.target;
      this.progress = 0;
    }
    this.progress += dt / SCAN_SECONDS;
    if (this.progress < 1) return null;

    const body = this.channel;
    body.surveyed = true;
    this.channel = null;
    this.progress = 0;
    return {
      body,
      text: findingText(rng, body),
      data: body.data ?? 0,
      fuel: body.fuel ?? 0,
    };
  }

  get scanning() {
    return this.channel !== null;
  }
}
