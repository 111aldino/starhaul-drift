// ship.js — thrust-and-drift flight physics for the survey ship Meridian.
import { CONFIG } from './config.js';

export function createShip(home) {
  return {
    x: home.x + 60, y: home.y + 30,
    vx: 0, vy: 0,
    angle: -0.6,
    fuel: CONFIG.maxFuel,
    hull: CONFIG.maxHull,
    thrusting: false,
    hitCooldown: 0,
    trail: [],
  };
}

export function stepShip(ship, input, dt) {
  const thrust = input.thrustVector();
  ship.thrusting = thrust.active && ship.fuel > 0;
  if (ship.thrusting) {
    ship.vx += thrust.x * CONFIG.thrustAccel * dt;
    ship.vy += thrust.y * CONFIG.thrustAccel * dt;
    ship.angle = Math.atan2(thrust.y, thrust.x);
    ship.fuel = Math.max(0, ship.fuel - CONFIG.thrustFuelPerSecond * dt);
  } else if (Math.hypot(ship.vx, ship.vy) > 4) {
    ship.angle = Math.atan2(ship.vy, ship.vx);
  }
  const damp = Math.max(0, 1 - CONFIG.drag * dt);
  ship.vx *= damp; ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CONFIG.maxSpeed) {
    ship.vx = (ship.vx / speed) * CONFIG.maxSpeed;
    ship.vy = (ship.vy / speed) * CONFIG.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.min(CONFIG.worldWidth - 20, Math.max(20, ship.x));
  ship.y = Math.min(CONFIG.worldHeight - 20, Math.max(20, ship.y));
  ship.hitCooldown = Math.max(0, ship.hitCooldown - dt);
  ship.trail.push({ x: ship.x, y: ship.y });
  if (ship.trail.length > 26) ship.trail.shift();
}
