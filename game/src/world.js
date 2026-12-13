// The lake scene: sky that runs dawn to dusk, layered hills, animated water,
// the wooden dock, the angler, reeds, lily pads and the dock lantern.
import { drawFish } from './fish.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const SCENE_W = 900;
export const WATER_Y = 438;
export const DOCK_Y = 486;
export const ANGLER = { x: 238, y: DOCK_Y };
export const ROD_TIP = { x: 356, y: 322 };

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
}

// Sky keyframes across the day: dawn, morning, noon, golden hour, dusk.
const SKY = [
  { at: 0.0, top: '#3d4a7d', mid: '#c96f5e', low: '#ffb36b', water: '#2c5a72', deep: '#17384e', sun: '#ffd9a0', hillFar: '#5b5f8f', hillNear: '#3c4a63' },
  { at: 0.22, top: '#5f9fd6', mid: '#a8d3ee', low: '#ffe9c4', water: '#2e7d9b', deep: '#17506e', sun: '#fff3c9', hillFar: '#7ba7c4', hillNear: '#4a7a72' },
  { at: 0.5, top: '#3f8fd2', mid: '#9fd7f2', low: '#e8f7ff', water: '#1f86ad', deep: '#0f5578', sun: '#fffbe8', hillFar: '#6fa3c8', hillNear: '#3f7d6b' },
  { at: 0.78, top: '#4a6db3', mid: '#e8906b', low: '#ffc46b', water: '#2a6a86', deep: '#163d55', sun: '#ffcf7d', hillFar: '#6b6396', hillNear: '#3a4a5e' },
  { at: 1.0, top: '#1d2347', mid: '#6b4370', low: '#e07a52', water: '#1d4258', deep: '#0d2436', sun: '#ffb36b', hillFar: '#3c3f6b', hillNear: '#232c42' },
];

export function paletteAt(day01) {
  const t = Math.max(0, Math.min(1, day01));
  let i = 0;
  while (i < SKY.length - 2 && t > SKY[i + 1].at) i++;
  const a = SKY[i], b = SKY[i + 1];
  const f = (t - a.at) / Math.max(0.0001, b.at - a.at);
  const out = {};
  for (const k of Object.keys(a)) if (k !== 'at') out[k] = mix(a[k], b[k], f);
  out.darkness = t > 0.82 ? (t - 0.82) / 0.18 : 0;
  return out;
}

export function sunPosition(day01) {
  const t = Math.max(0, Math.min(1, day01));
  return { x: 120 + t * 680, y: 400 - Math.sin(Math.PI * Math.min(1, t * 1.04)) * 300 };
}

const CLOUDS = [
  { x: 140, y: 96, s: 1.15, v: 4 }, { x: 420, y: 64, s: 0.8, v: 6 }, { x: 660, y: 118, s: 1.35, v: 3 },
  { x: 830, y: 70, s: 0.7, v: 7 }, { x: 300, y: 158, s: 0.6, v: 5 },
];
const REEDS = [18, 34, 52, 70, 838, 856, 876, 890];
const LILIES = [
  { x: 470, y: 512, r: 26 }, { x: 512, y: 532, r: 18 }, { x: 742, y: 560, r: 30 },
  { x: 792, y: 538, r: 17 }, { x: 392, y: 580, r: 20 },
];

function ridge(ctx, baseY, amp, seed, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= SCENE_W; x += 30) {
    const y = baseY - Math.abs(Math.sin(x * 0.006 + seed)) * amp - Math.sin(x * 0.017 + seed * 2) * amp * 0.3;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(SCENE_W, WATER_Y); ctx.closePath(); ctx.fill();
}

function pine(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2 * s, y - 14 * s, 4 * s, 14 * s);
  for (let i = 0; i < 3; i++) {
    const w = (22 - i * 5) * s, top = y - (18 + i * 15) * s;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, top + 18 * s); ctx.lineTo(x, top); ctx.lineTo(x + w / 2, top + 18 * s);
    ctx.closePath(); ctx.fill();
  }
}

export function drawSkyAndHills(ctx, g, time) {
  const pal = g.palette;
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, pal.top); sky.addColorStop(0.58, pal.mid); sky.addColorStop(1, pal.low);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, SCENE_W, WATER_Y);

  // Stars fade in at dusk.
  if (pal.darkness > 0.05) {
    ctx.fillStyle = `rgba(255,255,240,${pal.darkness * 0.9})`;
    for (let i = 0; i < 70; i++) {
      const x = (i * 137.5) % SCENE_W, y = (i * 61.7) % 240;
      ctx.globalAlpha = pal.darkness * (0.4 + 0.6 * Math.abs(Math.sin(time * 1.3 + i)));
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  const sun = sunPosition(g.day01);
  const glow = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 150);
  glow.addColorStop(0, pal.sun); glow.addColorStop(0.25, 'rgba(255,214,140,0.55)'); glow.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(sun.x, sun.y, 150, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sun.x, sun.y, 34, 0, Math.PI * 2); ctx.fill();

  // Clouds drift slowly; tinted by the hour.
  for (const c of CLOUDS) {
    const x = ((c.x + time * c.v) % (SCENE_W + 240)) - 120;
    ctx.fillStyle = g.day01 > 0.72 ? 'rgba(255,190,150,0.75)' : 'rgba(255,255,255,0.85)';
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 26]]) {
      ctx.beginPath(); ctx.ellipse(x + dx * c.s, c.y + dy * c.s, r * c.s, r * 0.55 * c.s, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Birds on the morning and evening air.
  ctx.strokeStyle = 'rgba(30,40,60,0.65)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 190 + time * 14) % (SCENE_W + 80)) - 40;
    const by = 120 + i * 26 + Math.sin(time * 1.7 + i * 2) * 7;
    const flap = Math.sin(time * 7 + i * 1.6) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
    ctx.stroke();
  }

  ridge(ctx, 372, 120, 1.7, pal.hillFar);
  ridge(ctx, 404, 74, 4.2, pal.hillNear);
  for (let i = 0; i < 26; i++) {
    const x = 12 + i * 35 + ((i * 53) % 17);
    pine(ctx, x, WATER_Y - 4 - ((i * 29) % 22), 0.7 + ((i * 37) % 10) / 16, pal.hillNear);
  }
}

export function drawWater(ctx, g, time) {
  const pal = g.palette;
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_H);
  grad.addColorStop(0, pal.water); grad.addColorStop(1, pal.deep);
  ctx.fillStyle = grad; ctx.fillRect(0, WATER_Y, SCENE_W, VIEW_H - WATER_Y);

  // Sun glitter path on the surface.
  const sun = sunPosition(g.day01);
  ctx.fillStyle = 'rgba(255,226,160,0.5)';
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + i * 7.4;
    const spread = 16 + i * 3.4;
    const x = sun.x + Math.sin(i * 12.9898) * spread + Math.sin(time * 2 + i) * 6;
    const w = 12 + ((i * 37) % 26);
    ctx.globalAlpha = Math.max(0.04, 0.5 - i * 0.009);
    ctx.beginPath(); ctx.ellipse(x, y, w, 2.1, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Fish shadows cruising under the surface — read them before you cast.
  for (const s of g.shadows) {
    ctx.save(); ctx.translate(s.x, s.y);
    drawFish(ctx, s.species, s.len, { silhouette: true, flip: s.dir < 0, wiggle: time * 3 + s.phase });
    ctx.restore();
  }

  // Animated ripple strokes.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 34; i++) {
    const y = WATER_Y + 14 + ((i * 47) % 330);
    const x = ((i * 173 + time * (10 + (i % 5) * 4)) % (SCENE_W + 90)) - 45;
    const w = 16 + (i % 4) * 9;
    ctx.globalAlpha = 0.16 + 0.14 * Math.sin(time * 1.8 + i * 2.1);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w / 2, y - 2.5, x + w, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Lily pads with one pink bloom.
  for (const l of LILIES) {
    const bob = Math.sin(time * 1.4 + l.x) * 1.6;
    ctx.fillStyle = '#3e8e5a';
    ctx.beginPath(); ctx.ellipse(l.x, l.y + bob, l.r, l.r * 0.36, 0, 0.35, Math.PI * 2 - 0.35); ctx.lineTo(l.x, l.y + bob); ctx.fill();
    ctx.fillStyle = '#57ab72';
    ctx.beginPath(); ctx.ellipse(l.x - l.r * 0.25, l.y + bob - 2, l.r * 0.55, l.r * 0.2, -0.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ff9ec4';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath(); ctx.ellipse(742 + Math.cos(a) * 7, 552 + Math.sin(time * 1.4 + 742) * 1.6 + Math.sin(a) * 3, 7, 4, a, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(742, 552 + Math.sin(time * 1.4 + 742) * 1.6, 4, 0, Math.PI * 2); ctx.fill();

  // Expanding rings where things touched the water.
  for (const r of g.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.55 * (1 - r.age / r.life))})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, 6 + r.age * 46, (6 + r.age * 46) * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

export function drawDockAndAngler(ctx, g, time) {
  // Dock planks and posts.
  ctx.fillStyle = '#6d4a2f';
  for (const px of [52, 150, 248, 322]) ctx.fillRect(px, DOCK_Y, 13, 120);
  ctx.fillStyle = '#8a613c'; ctx.fillRect(24, DOCK_Y - 12, 316, 14);
  ctx.fillStyle = '#75512f';
  for (let x = 30; x < 338; x += 34) ctx.fillRect(x, DOCK_Y - 12, 3, 14);
  ctx.fillStyle = 'rgba(255,230,190,0.25)'; ctx.fillRect(24, DOCK_Y - 12, 316, 3);
  // Tackle crate + bucket of the day's catch beside the angler.
  ctx.fillStyle = '#a8432f'; ctx.fillRect(96, DOCK_Y - 44, 52, 32);
  ctx.fillStyle = '#c4553d'; ctx.fillRect(96, DOCK_Y - 44, 52, 9);
  ctx.fillStyle = '#f4e3c2'; ctx.fillRect(116, DOCK_Y - 38, 12, 5);
  ctx.fillStyle = '#7d8b96';
  ctx.beginPath(); ctx.moveTo(282, DOCK_Y - 40); ctx.lineTo(322, DOCK_Y - 40); ctx.lineTo(316, DOCK_Y - 12); ctx.lineTo(288, DOCK_Y - 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#aebbc4'; ctx.fillRect(280, DOCK_Y - 44, 44, 6);
  if (g.log.length > 0) {
    ctx.save(); ctx.translate(302, DOCK_Y - 46); ctx.rotate(-0.5);
    drawFish(ctx, g.log[g.log.length - 1].species, 44, { wiggle: time * 2 });
    ctx.restore();
  }

  // Lantern post: lit from golden hour on, its glow is the game's namesake.
  ctx.fillStyle = '#4c3a28'; ctx.fillRect(38, DOCK_Y - 128, 7, 118);
  ctx.fillRect(38, DOCK_Y - 128, 34, 6);
  const lit = g.day01 > 0.62;
  if (lit) {
    const flicker = 0.9 + Math.sin(time * 9) * 0.05 + Math.sin(time * 23) * 0.04;
    const glow = ctx.createRadialGradient(66, DOCK_Y - 104, 3, 66, DOCK_Y - 104, 120 * flicker);
    glow.addColorStop(0, 'rgba(255,205,110,0.75)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(66, DOCK_Y - 104, 120 * flicker, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,190,100,0.28)';
    ctx.beginPath(); ctx.ellipse(90, WATER_Y + 26, 90, 12, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#2e2418'; ctx.lineWidth = 2;
  ctx.strokeRect(54, DOCK_Y - 122, 24, 34);
  ctx.fillStyle = lit ? '#ffd98a' : '#cfd8dc';
  ctx.fillRect(57, DOCK_Y - 119, 18, 28);
  ctx.fillStyle = '#2e2418'; ctx.fillRect(52, DOCK_Y - 128, 28, 6);

  // The angler, rod bending with line tension.
  const bend = g.mode === 'reel' ? g.tension * 26 : g.mode === 'bite' ? 10 : 3;
  const tip = { x: ROD_TIP.x - bend * 0.55, y: ROD_TIP.y + bend };
  g.rodTipNow = tip;
  const ax = ANGLER.x, ay = ANGLER.y;
  ctx.strokeStyle = '#33404f'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax - 4, ay - 12); ctx.lineTo(ax - 12, ay - 56); ctx.stroke(); // back leg
  ctx.beginPath(); ctx.moveTo(ax + 12, ay - 12); ctx.lineTo(ax + 6, ay - 56); ctx.stroke(); // front leg
  ctx.fillStyle = '#26313d';
  ctx.fillRect(ax - 22, ay - 14, 20, 8); ctx.fillRect(ax + 4, ay - 14, 20, 8); // boots
  ctx.fillStyle = '#2e7d6b'; // jacket
  ctx.beginPath();
  ctx.moveTo(ax - 17, ay - 52); ctx.quadraticCurveTo(ax - 20, ay - 104, ax - 4, ay - 112);
  ctx.quadraticCurveTo(ax + 18, ay - 108, ax + 17, ay - 54); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f0c8a0'; // head
  ctx.beginPath(); ctx.arc(ax + 3, ay - 128, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b13c'; // straw hat
  ctx.beginPath(); ctx.ellipse(ax + 3, ay - 138, 27, 7, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(ax + 3, ay - 144, 15, 9, -0.08, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b85c1e'; ctx.fillRect(ax - 12, ay - 141, 30, 4);
  // Arms to the rod grip, leaning into a fight.
  const lean = g.mode === 'reel' ? g.tension * 9 : 0;
  ctx.strokeStyle = '#2e7d6b'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(ax + 8, ay - 100); ctx.lineTo(ax + 38 - lean, ay - 84); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 6, ay - 92); ctx.lineTo(ax + 52 - lean, ay - 96); ctx.stroke();
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath(); ctx.arc(ax + 40 - lean, ay - 84, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ax + 54 - lean, ay - 96, 6, 0, Math.PI * 2); ctx.fill();
  // Rod: cork grip, blank curving to the tip, reel spool.
  ctx.strokeStyle = '#5a4028'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(ax + 26 - lean, ay - 78); ctx.lineTo(ax + 58 - lean, ay - 98); ctx.stroke();
  ctx.strokeStyle = '#37424e'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(ax + 54 - lean, ay - 96);
  ctx.quadraticCurveTo((ax + 54 + tip.x) / 2 + 18, (ay - 96 + tip.y) / 2 - 26 + bend * 0.5, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = '#c8a24a';
  ctx.beginPath(); ctx.arc(ax + 44 - lean, ay - 74, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#37424e';
  ctx.beginPath(); ctx.arc(ax + 44 - lean, ay - 74, 4, 0, Math.PI * 2); ctx.fill();

  // Reeds framing the shore.
  ctx.strokeStyle = '#2f6b4a'; ctx.lineWidth = 4;
  for (const rx of REEDS) {
    for (let i = 0; i < 4; i++) {
      const sway = Math.sin(time * 1.6 + rx + i) * 5;
      ctx.beginPath();
      ctx.moveTo(rx + i * 5, VIEW_H);
      ctx.quadraticCurveTo(rx + i * 5 - 4, 620, rx + i * 5 + sway, 520 + ((rx + i * 37) % 60));
      ctx.stroke();
    }
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(rx + 8, 512 + (rx % 40), 6, 30);
  }
}

export function drawParticles(ctx, g) {
  for (const p of g.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
