// world.js — deterministic generation of the Veyra Reach sector:
// planets with survey sites, an asteroid belt, an ion storm and the home beacon.
import { CONFIG } from './config.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PLANET_DEFS = [
  { name: 'Veyra-1', x: 560, y: 420, r: 34, hue: '#e8b04b', biome: 'glass desert', find: 'silica blooms', samples: 3, credits: 40 },
  { name: 'Veyra-2', x: 1020, y: 300, r: 42, hue: '#4bc8e8', biome: 'frozen ocean', find: 'cryo vents', samples: 4, credits: 55 },
  { name: 'Veyra-3', x: 1480, y: 560, r: 38, hue: '#9be84b', biome: 'spore jungle', find: 'luminous fungi', samples: 5, credits: 70 },
  { name: 'Veyra-4', x: 720, y: 980, r: 30, hue: '#e84b7a', biome: 'iron badlands', find: 'rust monoliths', samples: 3, credits: 65 },
  { name: 'Veyra-5', x: 1250, y: 1150, r: 46, hue: '#b04be8', biome: 'crystal flats', find: 'singing shards', samples: 6, credits: 90 },
  { name: 'Veyra-6', x: 1900, y: 900, r: 36, hue: '#4be8a8', biome: 'tidal marsh', find: 'glow reeds', samples: 4, credits: 80 },
  { name: 'Veyra-7', x: 2150, y: 380, r: 32, hue: '#e87a4b', biome: 'ash caldera', find: 'obsidian eggs', samples: 5, credits: 110 },
  { name: 'Veyra-8', x: 2050, y: 1450, r: 40, hue: '#7a9be8', biome: 'deep reef', find: 'pearl colonies', samples: 6, credits: 120 },
];

export function buildWorld() {
  const rng = mulberry32(CONFIG.seed);
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({ x: rng() * CONFIG.worldWidth, y: rng() * CONFIG.worldHeight, s: 0.6 + rng() * 1.9, tw: rng() * 6.28 });
  }
  const planets = PLANET_DEFS.map((d, i) => ({
    ...d,
    id: i,
    revealed: false,
    surveyed: false,
    surveyProgress: 0,
    bandSeed: rng() * 10,
    siteAngle: rng() * 6.28,
  }));
  const belt = { x: 1650, y: 1250, radius: 300, rocks: [] };
  for (let i = 0; i < 46; i++) {
    const ang = rng() * 6.28;
    const dist = 60 + rng() * (belt.radius - 60);
    belt.rocks.push({
      x: belt.x + Math.cos(ang) * dist,
      y: belt.y + Math.sin(ang) * dist * 0.72,
      r: 7 + rng() * 13,
      vx: (rng() - 0.5) * 12,
      vy: (rng() - 0.5) * 12,
      rot: rng() * 6.28,
    });
  }
  const ionStorm = { x: 1080, y: 760, radius: 230 };
  const home = { x: 260, y: 260, name: 'Meridian Home Beacon' };
  return { stars, planets, belt, ionStorm, home };
}
