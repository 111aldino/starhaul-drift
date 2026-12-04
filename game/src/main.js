// main.js — boot, game loop, sol clock, hazards, docking, win/lose and score.
import { CONFIG } from './config.js';
import { buildWorld } from './world.js';
import { createShip, stepShip } from './ship.js';
import { Scanner, stepSurveys } from './scan.js';
import { DiscoveryLog } from './log.js';
import { Input } from './input.js';
import { SynthAudio } from './audio.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let game = null;

function newGame() {
  const world = buildWorld();
  const log = new DiscoveryLog();
  log.note('Meridian undocked. Chart Veyra Reach.', 'info');
  log.note('Objective: survey 5 planets before Sol 6 ends.', 'info');
  return {
    world,
    ship: createShip(world.home),
    scanner: new Scanner(),
    log,
    audio: new SynthAudio(),
    state: {
      elapsed: 0, samples: 0, banked: 0, credits: 0,
      phase: 'playing', endReason: '', score: 0, surveying: null, docked: false,
    },
  };
}

game = newGame();
const input = new Input(canvas);
window.__STARHAUL__ = game;

window.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'r' && game.state.phase !== 'playing') {
    game = newGame();
    window.__STARHAUL__ = game;
  }
});

function endGame(phase, reason) {
  const { state, log } = game;
  state.phase = phase;
  state.endReason = reason;
  state.score = log.discoveries.length * 100 + state.banked * 15 + state.credits;
}

function step(dt) {
  const { world, ship, scanner, log, audio, state } = game;
  if (state.phase !== 'playing') return;
  state.elapsed += dt;
  state.surveying = null;

  stepShip(ship, input, dt);

  if (input.consumeScan()) scanner.fire(ship, world, log, audio);
  scanner.step(dt);
  stepSurveys(ship, world, state, log, audio, dt);

  // ion storm drains fuel
  const stormDist = Math.hypot(ship.x - world.ionStorm.x, ship.y - world.ionStorm.y);
  if (stormDist < world.ionStorm.radius) {
    ship.fuel = Math.max(0, ship.fuel - CONFIG.ionFuelPerSecond * dt);
  }

  // asteroid belt: drifting rocks damage the hull on contact
  for (const rock of world.belt.rocks) {
    rock.x += rock.vx * dt; rock.y += rock.vy * dt; rock.rot += dt * 0.4;
    const dx = rock.x - world.belt.x, dy = (rock.y - world.belt.y) / 0.72;
    if (Math.hypot(dx, dy) > world.belt.radius) { rock.vx *= -1; rock.vy *= -1; }
    const dist = Math.hypot(rock.x - ship.x, rock.y - ship.y);
    if (dist < rock.r + 14 && ship.hitCooldown <= 0) {
      ship.hull = Math.max(0, ship.hull - CONFIG.asteroidDamage);
      ship.hitCooldown = CONFIG.asteroidHitCooldown;
      ship.vx += (ship.x - rock.x) * 2.2;
      ship.vy += (ship.y - rock.y) * 2.2;
      log.note('Asteroid impact! Hull damaged.', 'warn');
      audio.hit();
    }
  }

  // home beacon: refuel and deposit samples
  const homeDist = Math.hypot(ship.x - world.home.x, ship.y - world.home.y);
  const nearHome = homeDist < CONFIG.homeRadius;
  if (nearHome) {
    ship.fuel = Math.min(CONFIG.maxFuel, ship.fuel + CONFIG.homeRefuelPerSecond * dt);
    if (state.samples > 0) {
      state.banked += state.samples;
      log.note(`Docked: ${state.samples} samples banked at beacon`, 'gain');
      state.samples = 0;
      audio.dock();
    }
    if (!state.docked) log.note('Home beacon: refuelling…', 'info');
  }
  state.docked = nearHome;

  // win / lose
  if (log.discoveries.length >= CONFIG.targetDiscoveries) {
    endGame('won', `Veyra Reach charted with ${log.discoveries.length} discoveries on Sol ${Math.min(CONFIG.solLimit, Math.floor(state.elapsed / CONFIG.solSeconds) + 1)}.`);
  } else if (ship.hull <= 0) {
    endGame('lost', 'Hull breached in the asteroid belt. The Meridian drifts dark.');
  } else if (ship.fuel <= 0 && !nearHome) {
    endGame('lost', 'Fuel exhausted far from the beacon. Stranded in Veyra Reach.');
  } else if (state.elapsed >= CONFIG.solSeconds * CONFIG.solLimit) {
    endGame('lost', 'Sol 6 ended before the sector was charted.');
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  render(ctx, game, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
