// render.js — all Canvas 2D drawing: star map, planets, the Meridian,
// hazards, HUD gauges, the discovery log panel and end-of-run summaries.
import { CONFIG } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, label, value, max, color) {
  ctx.fillStyle = 'rgba(8,18,32,0.85)';
  roundRect(ctx, x, y, w, 26, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(90,200,230,0.55)'; ctx.lineWidth = 1; ctx.stroke();
  const frac = Math.max(0, Math.min(1, value / max));
  ctx.fillStyle = color;
  roundRect(ctx, x + 3, y + 14, (w - 6) * frac, 8, 3); ctx.fill();
  ctx.fillStyle = '#dff6ff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText(`${label} ${Math.ceil(value)}`, x + 6, y + 11);
}

export function render(ctx, game, time) {
  const { world, ship, scanner, log, state } = game;
  const W = CONFIG.viewWidth, H = CONFIG.viewHeight;
  const camX = Math.max(0, Math.min(CONFIG.worldWidth - W, ship.x - W / 2));
  const camY = Math.max(0, Math.min(CONFIG.worldHeight - H, ship.y - H / 2));

  ctx.fillStyle = '#040812';
  ctx.fillRect(0, 0, W, H);

  // stars
  for (const s of world.stars) {
    const sx = s.x - camX, sy = s.y - camY;
    if (sx < -4 || sy < -4 || sx > W + 4 || sy > H + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.7 + s.tw);
    ctx.fillStyle = `rgba(210,235,255,${0.35 + 0.5 * tw})`;
    ctx.fillRect(sx, sy, s.s, s.s);
  }
  // sector grid
  ctx.strokeStyle = 'rgba(70,130,190,0.13)';
  ctx.lineWidth = 1;
  for (let gx = Math.floor(camX / 200) * 200; gx < camX + W; gx += 200) {
    ctx.beginPath(); ctx.moveTo(gx - camX, 0); ctx.lineTo(gx - camX, H); ctx.stroke();
  }
  for (let gy = Math.floor(camY / 200) * 200; gy < camY + H; gy += 200) {
    ctx.beginPath(); ctx.moveTo(0, gy - camY); ctx.lineTo(W, gy - camY); ctx.stroke();
  }

  // ion storm
  const storm = world.ionStorm;
  const stx = storm.x - camX, sty = storm.y - camY;
  const grad = ctx.createRadialGradient(stx, sty, 10, stx, sty, storm.radius);
  grad.addColorStop(0, 'rgba(160,90,255,0.30)');
  grad.addColorStop(1, 'rgba(160,90,255,0.02)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(stx, sty, storm.radius, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(220,180,255,0.9)';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ION STORM — FUEL DRAIN', stx, sty - storm.radius + 24);
  ctx.textAlign = 'left';

  // asteroid belt
  ctx.fillStyle = 'rgba(255,190,90,0.10)';
  ctx.beginPath(); ctx.arc(world.belt.x - camX, world.belt.y - camY, world.belt.radius, 0, 6.29); ctx.fill();
  for (const rock of world.belt.rocks) {
    const rx = rock.x - camX, ry = rock.y - camY;
    ctx.save();
    ctx.translate(rx, ry); ctx.rotate(rock.rot);
    ctx.fillStyle = '#8a7a63';
    ctx.beginPath();
    ctx.moveTo(-rock.r, 0); ctx.lineTo(-rock.r * 0.3, -rock.r * 0.8); ctx.lineTo(rock.r * 0.7, -rock.r * 0.5);
    ctx.lineTo(rock.r, rock.r * 0.4); ctx.lineTo(0, rock.r * 0.9); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(255,210,140,0.9)';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ASTEROID BELT', world.belt.x - camX, world.belt.y - camY - world.belt.radius + 24);
  ctx.textAlign = 'left';

  // home beacon
  const hx = world.home.x - camX, hy = world.home.y - camY;
  ctx.strokeStyle = 'rgba(80,255,190,0.65)';
  ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.arc(hx, hy, CONFIG.homeRadius, 0, 6.29); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#2bff9e';
  ctx.beginPath(); ctx.arc(hx, hy, 10 + 2 * Math.sin(time * 3), 0, 6.29); ctx.fill();
  ctx.fillStyle = '#c9ffe8';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('HOME BEACON — REFUEL + DEPOSIT', hx - 110, hy - CONFIG.homeRadius - 10);

  // planets
  for (const p of world.planets) {
    const px = p.x - camX, py = p.y - camY;
    if (px < -90 || py < -90 || px > W + 90 || py > H + 90) continue;
    const pg = ctx.createRadialGradient(px - p.r * 0.35, py - p.r * 0.35, p.r * 0.2, px, py, p.r);
    pg.addColorStop(0, '#ffffff');
    pg.addColorStop(0.25, p.hue);
    pg.addColorStop(1, '#101828');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(px, py, p.r, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(px, py, p.r * 1.5, p.r * 0.42, -0.35, 0, 6.29); ctx.stroke();
    // survey orbit ring
    ctx.strokeStyle = p.surveyed ? 'rgba(80,255,190,0.8)' : 'rgba(120,220,255,0.45)';
    ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.arc(px, py, p.r + CONFIG.surveyOrbitPadding - 18, 0, 6.29); ctx.stroke();
    ctx.setLineDash([]);
    if (p.surveyProgress > 0 && !p.surveyed) {
      ctx.strokeStyle = '#ffd34b'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(px, py, p.r + 14, -1.57, -1.57 + 6.28 * p.surveyProgress); ctx.stroke();
      ctx.lineWidth = 1;
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`SURVEYING ${Math.round(p.surveyProgress * 100)}%`, px, py - p.r - 26);
      ctx.textAlign = 'left';
    }
    if (p.revealed && !p.surveyed) {
      const sx = px + Math.cos(p.siteAngle) * (p.r + 8), sy = py + Math.sin(p.siteAngle) * (p.r + 8);
      ctx.fillStyle = '#ffd34b';
      ctx.beginPath(); ctx.moveTo(sx, sy - 8); ctx.lineTo(sx + 6, sy); ctx.lineTo(sx, sy + 8); ctx.lineTo(sx - 6, sy); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#eaf7ff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.surveyed ? `${p.name} ✓` : p.name, px, py + p.r + 24);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(200,230,255,0.85)';
    ctx.fillText(p.surveyed ? p.biome : (p.revealed ? 'site locked — enter orbit ring' : 'unscanned'), px, py + p.r + 42);
    ctx.textAlign = 'left';
  }

  // off-screen planet arrows
  for (const p of world.planets) {
    if (p.surveyed) continue;
    const px = p.x - camX, py = p.y - camY;
    if (px >= 30 && px <= W - 330 && py >= 30 && py <= H - 30) continue;
    const cx = Math.max(24, Math.min(W - 340, px));
    const cy = Math.max(70, Math.min(H - 24, py));
    ctx.fillStyle = 'rgba(255,211,75,0.9)';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(`➤ ${p.name}`, cx, cy);
  }

  // scan pulse
  if (scanner.pulseActive) {
    ctx.strokeStyle = 'rgba(90,230,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(ship.x - camX, ship.y - camY, scanner.pulseRadius, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = 'rgba(90,230,255,0.30)';
    ctx.beginPath(); ctx.arc(ship.x - camX, ship.y - camY, scanner.pulseRadius * 0.72, 0, 6.29); ctx.stroke();
    ctx.lineWidth = 1;
    ctx.fillStyle = '#bdf3ff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('PULSE SCAN', ship.x - camX - 42, Math.max(78, ship.y - camY - scanner.pulseRadius - 10));
  }

  // ship trail + Meridian silhouette
  ctx.strokeStyle = 'rgba(120,220,255,0.35)';
  ctx.beginPath();
  ship.trail.forEach((t, i) => { const tx = t.x - camX, ty = t.y - camY; i === 0 ? ctx.moveTo(tx, ty) : ctx.lineTo(tx, ty); });
  ctx.stroke();
  ctx.save();
  ctx.translate(ship.x - camX, ship.y - camY);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.moveTo(-16, -5); ctx.lineTo(-30 - Math.random() * 8, 0); ctx.lineTo(-16, 5); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#e8f4ff';
  ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-8, -11); ctx.lineTo(-16, -18); ctx.lineTo(-12, 0); ctx.lineTo(-16, 18); ctx.lineTo(-8, 11); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#38c8e8';
  ctx.beginPath(); ctx.arc(6, 0, 5, 0, 6.29); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#dff6ff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MERIDIAN', ship.x - camX, ship.y - camY - 26);
  ctx.textAlign = 'left';

  // ---- HUD top bar ----
  ctx.fillStyle = 'rgba(4,12,26,0.88)';
  ctx.fillRect(0, 0, W, 58);
  ctx.fillStyle = '#8be9ff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('STARHAUL DRIFT', 14, 26);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#bfe9ff';
  ctx.fillText('Veyra Reach survey — map 5 discoveries before Sol 6 ends', 14, 46);
  bar(ctx, 330, 8, 150, 'FUEL', ship.fuel, CONFIG.maxFuel, ship.fuel < 25 ? '#ff5a5a' : '#ffb347');
  bar(ctx, 492, 8, 150, 'HULL', ship.hull, CONFIG.maxHull, ship.hull < 30 ? '#ff5a5a' : '#4be8a8');
  const sol = Math.min(CONFIG.solLimit, Math.floor(state.elapsed / CONFIG.solSeconds) + 1);
  const solLeft = Math.max(0, CONFIG.solSeconds * CONFIG.solLimit - state.elapsed);
  ctx.fillStyle = '#dff6ff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`SOL ${sol}/${CONFIG.solLimit}  ${Math.floor(solLeft / 60)}:${String(Math.floor(solLeft % 60)).padStart(2, '0')}`, 656, 26);
  ctx.fillText(`SAMPLES ${state.samples}  BANKED ${state.banked}`, 656, 48);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`SALVAGE ${state.credits} cr`, 880, 26);
  ctx.fillStyle = '#bdf3ff';
  ctx.fillText(`DISCOVERIES ${log.discoveries.length}/${CONFIG.targetDiscoveries}`, 880, 48);

  // ---- discovery log panel (right) ----
  const panelX = W - 318;
  ctx.fillStyle = 'rgba(4,14,28,0.92)';
  roundRect(ctx, panelX, 68, 304, 430, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(90,200,230,0.6)'; ctx.stroke();
  ctx.fillStyle = '#8be9ff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('DISCOVERY LOG', panelX + 14, 94);
  ctx.font = '13px system-ui, sans-serif';
  let ly = 120;
  for (const entry of log.recent(9)) {
    ctx.fillStyle = entry.kind === 'find' ? '#ffe9a8' : entry.kind === 'gain' ? '#9dffc9' : entry.kind === 'scan' ? '#bdf3ff' : '#d7ecff';
    const words = entry.text.split(' ');
    let line = '';
    for (const word of words) {
      if ((line + ' ' + word).trim().length > 38) { ctx.fillText(line.trim(), panelX + 14, ly); ly += 18; line = word; }
      else line += ' ' + word;
    }
    if (line.trim()) { ctx.fillText(line.trim(), panelX + 14, ly); ly += 21; }
  }
  ctx.fillStyle = '#8fb8d8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('WASD / arrows: thrust + drift', panelX + 14, 434);
  ctx.fillText('SPACE / click: pulse scan', panelX + 14, 451);
  ctx.fillText('Enter orbit ring: auto-survey', panelX + 14, 468);
  ctx.fillText('Home beacon: refuel + deposit', panelX + 14, 485);

  // minimap
  const mmX = panelX, mmY = 510, mmW = 304, mmH = 196;
  ctx.fillStyle = 'rgba(4,14,28,0.92)';
  roundRect(ctx, mmX, mmY, mmW, mmH, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(90,200,230,0.6)'; ctx.stroke();
  ctx.fillStyle = '#8be9ff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('VEYRA REACH CHART', mmX + 12, mmY + 22);
  const sx = (x) => mmX + 12 + (x / CONFIG.worldWidth) * (mmW - 24);
  const sy = (y) => mmY + 32 + (y / CONFIG.worldHeight) * (mmH - 44);
  ctx.fillStyle = 'rgba(160,90,255,0.35)';
  ctx.beginPath(); ctx.arc(sx(storm.x), sy(storm.y), 22, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,190,90,0.30)';
  ctx.beginPath(); ctx.arc(sx(world.belt.x), sy(world.belt.y), 28, 0, 6.29); ctx.fill();
  for (const p of world.planets) {
    ctx.fillStyle = p.surveyed ? '#2bff9e' : p.hue;
    ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), 5, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = '#2bff9e';
  ctx.fillRect(sx(world.home.x) - 4, sy(world.home.y) - 4, 8, 8);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(sx(ship.x), sy(ship.y), 4, 0, 6.29); ctx.fill();

  // bottom hint
  ctx.fillStyle = 'rgba(4,12,26,0.85)';
  ctx.fillRect(0, H - 34, W - 330, 34);
  ctx.fillStyle = '#bfe9ff';
  ctx.font = '13px system-ui, sans-serif';
  const hint = state.surveying && !state.surveying.surveyed
    ? `Surveying ${state.surveying.name}… hold position in the orbit ring`
    : 'Fly to a planet ring to survey it. Scan (SPACE) reveals sites. Watch fuel — drift is free.';
  ctx.fillText(hint, 14, H - 12);

  // ---- summary overlay ----
  if (state.phase === 'won' || state.phase === 'lost') {
    ctx.fillStyle = 'rgba(2,6,16,0.82)';
    ctx.fillRect(0, 0, W, H);
    const bw = 620, bh = 460, bx = (W - bw) / 2, by = (H - bh) / 2;
    ctx.fillStyle = '#071426';
    roundRect(ctx, bx, by, bw, bh, 14); ctx.fill();
    ctx.strokeStyle = state.phase === 'won' ? '#2bff9e' : '#ff7a5a'; ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = state.phase === 'won' ? '#2bff9e' : '#ff9a7a';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(state.phase === 'won' ? 'SECTOR MAPPED — YOU WIN' : 'MISSION OVER', W / 2, by + 52);
    ctx.fillStyle = '#dff6ff';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(state.endReason, W / 2, by + 82);
    ctx.fillText(`Score: ${log.discoveries.length} discoveries + ${state.banked} banked samples = ${state.score}`, W / 2, by + 110);
    ctx.fillText(`Salvage: ${state.credits} credits   Fuel left: ${Math.ceil(ship.fuel)}   Hull: ${Math.ceil(ship.hull)}`, W / 2, by + 134);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8be9ff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText('DISCOVERIES IN VEYRA REACH', bx + 36, by + 172);
    ctx.font = '15px system-ui, sans-serif';
    let dy = by + 200;
    if (log.discoveries.length === 0) { ctx.fillStyle = '#d7ecff'; ctx.fillText('No planets surveyed this run.', bx + 36, dy); }
    for (const d of log.discoveries) {
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(`★ ${d.line}  (+${d.samples} samples, +${d.credits} cr)`, bx + 36, dy);
      dy += 26;
    }
    ctx.fillStyle = '#bfe9ff';
    ctx.font = '14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Press R to fly again', W / 2, by + bh - 28);
    ctx.textAlign = 'left';
  }
}
