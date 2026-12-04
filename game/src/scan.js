// scan.js — pulse scans that reveal survey sites, and orbit surveys that
// turn a revealed planet into samples, salvage and a log discovery.
import { CONFIG } from './config.js';

export class Scanner {
  constructor() {
    this.pulseRadius = 0;
    this.pulseActive = false;
    this.cooldown = 0;
  }
  fire(ship, world, log, audio) {
    if (this.cooldown > 0 || this.pulseActive) return false;
    this.pulseActive = true;
    this.pulseRadius = 10;
    this.cooldown = CONFIG.scanCooldownSeconds;
    audio.scan();
    let found = 0;
    for (const planet of world.planets) {
      const dist = Math.hypot(planet.x - ship.x, planet.y - ship.y);
      if (dist <= CONFIG.scanRange && !planet.revealed) {
        planet.revealed = true;
        found++;
        log.note(`Scan lock: ${planet.name} site marked`, 'scan');
      }
    }
    if (found === 0) log.note('Scan pulse: no new sites in range', 'scan');
    return true;
  }
  step(dt) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.pulseActive) {
      this.pulseRadius += 620 * dt;
      if (this.pulseRadius > CONFIG.scanRange) this.pulseActive = false;
    }
  }
}

export function stepSurveys(ship, world, state, log, audio, dt) {
  for (const planet of world.planets) {
    if (planet.surveyed) continue;
    const dist = Math.hypot(planet.x - ship.x, planet.y - ship.y);
    const inOrbit = dist < planet.r + CONFIG.surveyOrbitPadding;
    if (inOrbit) {
      if (!planet.revealed) planet.revealed = true;
      planet.surveyProgress = Math.min(1, planet.surveyProgress + dt / CONFIG.surveySeconds);
      state.surveying = planet;
      if (planet.surveyProgress >= 1) {
        planet.surveyed = true;
        state.samples += planet.samples;
        state.credits += planet.credits;
        log.recordDiscovery(planet);
        audio.discovery();
      }
    } else if (planet.surveyProgress > 0 && planet.surveyProgress < 1) {
      planet.surveyProgress = Math.max(0, planet.surveyProgress - dt * 0.25);
    }
  }
}
