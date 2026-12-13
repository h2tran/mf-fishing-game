// Lantern Tide — one day of fishing on a small lake.
// Aim with the mouse, cast, read the bite, then reel against the tension bar:
// hold to wind in, ease off when the fish surges, and never let the line go
// slack. Sell the catch, upgrade rod and line, and chase the dusk rarities.
import { BAITS, rollSpecies, rollCatch, drawFish, SPECIES } from './fish.js';
import { VIEW_W, VIEW_H, SCENE_W, WATER_Y, paletteAt, drawSkyAndHills, drawWater, drawDockAndAngler, drawParticles } from './world.js';
import { drawPanel, drawCatchCard, drawDaySummary } from './panel.js';
import { applyDemo } from './demo.js';
import { unlockAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(Number(params.get('seed')) || (Date.now() % 2147483647));

const DAY_SECONDS = 300;
const GREEN_LO = 0.34, GREEN_HI = 0.8;

const g = {
  mode: 'aim', day01: 0.04, palette: null, demo: null, paused: false,
  shadows: [], particles: [], ripples: [], buttons: [],
  log: [], caught: 0, worth: 0, money: 40, streak: 0, bestStreak: 0,
  baitIndex: 0, baitStock: [12, 4, 2], rodLevel: 1, lineLevel: 1, rodCost: 45, lineCost: 40,
  aimX: 620, bobber: null, castAnim: null, waitTimer: 0, nibbleTimer: 0,
  biteTimer: 0, pendingSpecies: null, hooked: null, fishPos: null, fishLeap: false,
  tension: 0, reelProgress: 0, slackTimer: 0, snapTimer: 0, holding: false,
  lastCatch: null, message: 'Aim at a fish shadow — click or press Space to cast!',
  rodTipNow: { x: 356, y: 322 }, reelClickTimer: 0, splashTimer: 0,
  splashAt(x, y, n = 14) {
    for (let i = 0; i < n; i++) {
      g.particles.push({
        x: x + (rng() - 0.5) * 26, y: y - rng() * 6,
        vx: (rng() - 0.5) * 130, vy: -60 - rng() * 150,
        r: 1.6 + rng() * 2.8, age: 0, life: 0.5 + rng() * 0.45,
        color: rng() > 0.4 ? '#eaf7ff' : '#bfe6f7',
      });
    }
    g.ripples.push({ x, y: y + 3, age: 0, life: 1.5 });
  },
};

function setMessage(text) {
  g.message = text;
  if (statusEl) statusEl.textContent = text;
}

function maxCastX() { return Math.min(880, 690 + g.rodLevel * 48); }
function depthAt(x) { return Math.max(0, Math.min(1, (x - 380) / 480)); }

function spawnShadow() {
  const species = SPECIES[Math.floor(rng() * 5)];
  const dir = rng() > 0.5 ? 1 : -1;
  return {
    species, dir, phase: rng() * 9,
    x: 360 + rng() * 500, y: WATER_Y + 52 + rng() * 250,
    len: 42 + rng() * 44, speed: (9 + rng() * 16) * dir,
  };
}
for (let i = 0; i < 7; i++) g.shadows.push(spawnShadow());

function resetDay() {
  Object.assign(g, {
    mode: 'aim', day01: 0.04, demo: null, paused: false, log: [], caught: 0, worth: 0,
    money: 40, streak: 0, bestStreak: 0, baitIndex: 0, baitStock: [12, 4, 2],
    rodLevel: 1, lineLevel: 1, rodCost: 45, lineCost: 40, bobber: null, hooked: null,
    lastCatch: null, tension: 0, holding: false,
  });
  setMessage('A new dawn. Aim at a fish shadow — click or press Space to cast!');
}

function startCast() {
  if (g.baitStock[g.baitIndex] <= 0) {
    setMessage(`Out of ${BAITS[g.baitIndex].name}! Buy more in the shop or pick another bait.`);
    sfx.denied(); return;
  }
  g.baitStock[g.baitIndex]--;
  g.mode = 'cast';
  g.castAnim = { t: 0, dur: 0.75, from: { ...g.rodTipNow }, to: { x: g.aimX, y: WATER_Y } };
  sfx.cast();
  setMessage('Cast away…');
}

function landBobber() {
  g.mode = 'wait';
  g.bobber = { x: g.aimX, y: WATER_Y };
  const bait = BAITS[g.baitIndex];
  g.waitTimer = (2.4 + rng() * 3.6) / bait.biteRate;
  g.nibbleTimer = 0.9 + rng();
  g.splashAt(g.bobber.x, WATER_Y, 12);
  sfx.plop();
  setMessage('Watch the bobber… a shadow is circling.');
}

function startBite() {
  g.mode = 'bite';
  g.biteTimer = 0.95;
  g.pendingSpecies = rollSpecies(rng, BAITS[g.baitIndex], depthAt(g.bobber.x), g.day01);
  g.splashAt(g.bobber.x, WATER_Y, 16);
  sfx.bite();
  setMessage('A bite! Click or press Space NOW to hook it!');
}

function hookFish() {
  const species = g.pendingSpecies || SPECIES[0];
  const rolled = rollCatch(rng, species, g.streak);
  g.hooked = { ...rolled, stamina: 0.55 + species.strength * 0.35, surge: 0, surgeTimer: 1.4 + rng() * 1.6 };
  g.mode = 'reel';
  g.tension = 0.45; g.slackTimer = 0; g.snapTimer = 0;
  g.reelProgress = Math.max(0.05, 1 - (g.bobber.x - 360) / 560);
  g.fishPos = { x: g.bobber.x, y: WATER_Y + 34 };
  g.splashAt(g.bobber.x, WATER_Y, 22);
  sfx.hook(); sfx.splash();
  setMessage(`Hooked a ${species.name}! Hold to reel — keep tension in the green.`);
}

function loseFish(reason) {
  g.hooked = null; g.bobber = null; g.mode = 'aim'; g.tension = 0; g.streak = 0;
  setMessage(reason);
}

function landFish() {
  const c = { species: g.hooked.species, kg: g.hooked.kg, value: g.hooked.value, trophy: g.hooked.trophy };
  g.log.push(c); g.caught++; g.worth += c.value;
  g.streak++; g.bestStreak = Math.max(g.bestStreak, g.streak);
  g.lastCatch = c; g.hooked = null; g.bobber = null; g.mode = 'caught'; g.tension = 0;
  g.splashAt(392, WATER_Y, 30);
  sfx.splash(true); sfx.catchChime(c.species.tier >= 2);
  setMessage(`Landed a ${c.species.name} — ${c.kg.toFixed(2)} kg, worth $${c.value}!`);
}

function update(dt, time) {
  for (const p of g.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; }
  g.particles = g.particles.filter((p) => p.age < p.life);
  for (const r of g.ripples) r.age += dt;
  g.ripples = g.ripples.filter((r) => r.age < r.life);
  if (g.paused || g.demo) return;

  if (g.mode !== 'dayend') g.day01 += dt / DAY_SECONDS;
  if (g.day01 >= 1 && g.mode !== 'reel' && g.mode !== 'cast' && g.mode !== 'dayend') {
    g.mode = 'dayend'; g.bobber = null; sfx.dayEnd();
    setMessage('Dusk. The lanterns go out — here is your day.');
  }

  for (const s of g.shadows) {
    s.x += s.speed * dt;
    s.y += Math.sin(time * 0.9 + s.phase) * 6 * dt;
    if (g.mode === 'wait' && g.bobber) { // the nearest shadow drifts to the bait
      const dx = g.bobber.x - s.x;
      if (Math.abs(dx) < 190) { s.x += Math.sign(dx) * 26 * dt; s.dir = Math.sign(dx) || s.dir; }
    }
    if (s.x < 330) { s.x = 330; s.speed = Math.abs(s.speed); s.dir = 1; }
    if (s.x > 885) { s.x = 885; s.speed = -Math.abs(s.speed); s.dir = -1; }
    s.y = Math.max(WATER_Y + 34, Math.min(748, s.y));
  }

  if (g.mode === 'cast' && g.castAnim) {
    g.castAnim.t += dt;
    if (g.castAnim.t >= g.castAnim.dur) { g.castAnim = null; landBobber(); }
  } else if (g.mode === 'wait') {
    g.waitTimer -= dt; g.nibbleTimer -= dt;
    if (g.nibbleTimer <= 0 && g.waitTimer > 0.6) {
      g.nibbleTimer = 1 + rng() * 1.6;
      g.ripples.push({ x: g.bobber.x, y: WATER_Y + 3, age: 0, life: 1.1 });
      sfx.nibble();
      setMessage('A nibble… wait for the real bite.');
    }
    if (g.waitTimer <= 0) startBite();
  } else if (g.mode === 'bite') {
    g.biteTimer -= dt;
    if (g.biteTimer <= 0) {
      g.bobber = null; g.mode = 'aim'; g.streak = 0;
      sfx.escape();
      setMessage('Too slow — it spat the bait. Cast again!');
    }
  } else if (g.mode === 'reel' && g.hooked) {
    const h = g.hooked, str = h.species.strength;
    h.surgeTimer -= dt;
    if (h.surgeTimer <= 0) { h.surge = 0.75 + rng() * 0.5; h.surgeTimer = 1.8 + rng() * 2.2; sfx.splash(); }
    if (h.surge > 0) h.surge -= dt;
    const surging = h.surge > 0;

    if (g.holding) {
      g.tension += dt * (0.5 + str * 0.22 - g.lineLevel * 0.055 + (surging ? 0.42 * str : 0));
      const inGreen = g.tension >= GREEN_LO && g.tension <= GREEN_HI;
      g.reelProgress += dt * (inGreen ? 0.17 : 0.08) * (1.25 - h.stamina * 0.55) * (surging ? 0.35 : 1);
      if (inGreen) h.stamina = Math.max(0, h.stamina - dt * 0.14);
      g.reelClickTimer -= dt;
      if (g.reelClickTimer <= 0) { g.reelClickTimer = 0.09; sfx.reelClick(); }
    } else {
      g.tension -= dt * 0.85;
      g.reelProgress -= dt * (surging ? 0.05 : 0.018);
      if (surging) g.tension += dt * 0.3 * str;
    }
    g.tension = Math.max(0, Math.min(1.05, g.tension));
    g.reelProgress = Math.max(0, Math.min(1, g.reelProgress));

    g.snapTimer = g.tension > 0.97 ? g.snapTimer + dt : 0;
    g.slackTimer = g.tension < 0.08 ? g.slackTimer + dt : 0;
    if (g.snapTimer > 0.45) { sfx.snap(); loseFish('SNAP! The line broke under the strain. Ease off during surges!'); return; }
    if (g.slackTimer > 2.2) { sfx.escape(); loseFish('Slack line — the fish shook the hook and is gone.'); return; }

    const fx = 780 - g.reelProgress * 392 + Math.sin(time * 2.6) * 14;
    const leapCycle = Math.sin(time * 1.9) > 0.72 && g.reelProgress > 0.35;
    g.fishLeap = leapCycle;
    g.fishPos = { x: fx, y: leapCycle ? WATER_Y - 24 : WATER_Y + 30 - g.reelProgress * 26 + Math.sin(time * 3.1) * 7 };
    g.splashTimer -= dt;
    if (g.splashTimer <= 0) {
      g.splashTimer = 0.4;
      g.splashAt(g.fishPos.x, WATER_Y, leapCycle ? 18 : 7);
      if (leapCycle) sfx.splash();
    }
    if (g.reelProgress >= 1) landFish();
  }
}

// ---------- drawing the play layer ----------
function drawLineTo(ctx2, x, y, sag) {
  const tip = g.rodTipNow;
  ctx2.strokeStyle = g.tension > 0.9 ? 'rgba(255,120,110,0.95)' : 'rgba(240,248,255,0.9)';
  ctx2.lineWidth = g.mode === 'reel' ? 2.4 : 1.8;
  ctx2.beginPath();
  ctx2.moveTo(tip.x, tip.y);
  ctx2.quadraticCurveTo((tip.x + x) / 2, (tip.y + y) / 2 + sag, x, y);
  ctx2.stroke();
}

function drawBobber(ctx2, x, y, time) {
  const bob = Math.sin(time * 2.4) * 2.2;
  ctx2.fillStyle = '#e8f4fa';
  ctx2.beginPath(); ctx2.arc(x, y + bob, 9, 0, Math.PI); ctx2.fill();
  ctx2.fillStyle = '#d63c30';
  ctx2.beginPath(); ctx2.arc(x, y + bob, 9, Math.PI, Math.PI * 2); ctx2.fill();
  ctx2.strokeStyle = '#2c3e4e'; ctx2.lineWidth = 2;
  ctx2.beginPath(); ctx2.moveTo(x, y + bob - 9); ctx2.lineTo(x, y + bob - 20); ctx2.stroke();
  ctx2.fillStyle = '#ffd94d';
  ctx2.beginPath(); ctx2.arc(x, y + bob - 22, 4, 0, Math.PI * 2); ctx2.fill();
}

function drawPlayLayer(time) {
  if (g.mode === 'aim') {
    // Aim rings + cast-power readout.
    const pulse = 1 + Math.sin(time * 3.4) * 0.08;
    ctx.strokeStyle = 'rgba(255,217,77,0.95)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(g.aimX, WATER_Y + 4, 34 * pulse, 10 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(g.aimX, WATER_Y + 4, 17 * pulse, 5.5 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    drawLineTo(ctx, g.aimX, WATER_Y, 46);
    const power = (g.aimX - 380) / 500;
    ctx.fillStyle = 'rgba(8,22,36,0.78)';
    ctx.beginPath(); ctx.roundRect(28, VIEW_H - 64, 300, 44, 10); ctx.fill();
    ctx.fillStyle = '#a9c8dd'; ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('CAST POWER', 44, VIEW_H - 38);
    ctx.fillStyle = '#0a1a29'; ctx.fillRect(150, VIEW_H - 50, 160, 13);
    ctx.fillStyle = power > 0.75 ? '#ff9d5c' : '#ffd94d';
    ctx.fillRect(150, VIEW_H - 50, 160 * Math.max(0.04, power), 13);
    ctx.fillStyle = '#eaf6ff'; ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(depthAt(g.aimX) > 0.66 ? 'deep water' : depthAt(g.aimX) > 0.33 ? 'mid water' : 'the shallows', 44, VIEW_H - 8 - 18);
  }

  if (g.mode === 'cast' && g.castAnim) {
    const a = g.castAnim, t = Math.min(1, a.t / a.dur);
    const x = a.from.x + (a.to.x - a.from.x) * t;
    const y = a.from.y + (a.to.y - a.from.y) * t - Math.sin(Math.PI * t) * 150;
    drawLineTo(ctx, x, y, 12);
    drawBobber(ctx, x, y, time);
  }

  if ((g.mode === 'wait' || g.mode === 'bite') && g.bobber) {
    const dip = g.mode === 'bite' ? 9 : Math.sin(time * 2.4) * 2;
    drawLineTo(ctx, g.bobber.x, g.bobber.y + dip - 18, 26);
    drawBobber(ctx, g.bobber.x, g.bobber.y + dip, time);
    if (g.mode === 'bite') {
      const bounce = Math.abs(Math.sin(time * 10)) * 10;
      ctx.fillStyle = '#ffd94d'; ctx.strokeStyle = '#7a4a08'; ctx.lineWidth = 5;
      ctx.font = 'bold 64px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.strokeText('!', g.bobber.x, g.bobber.y - 52 - bounce);
      ctx.fillText('!', g.bobber.x, g.bobber.y - 52 - bounce);
      ctx.textAlign = 'left';
    }
  }

  if (g.mode === 'reel' && g.hooked && g.fishPos) {
    const len = 96 + g.hooked.kg * 16;
    const headX = g.fishPos.x - len * 0.42;
    drawLineTo(ctx, headX, g.fishPos.y - 4, Math.max(2, 30 - g.tension * 30));
    ctx.save();
    ctx.translate(g.fishPos.x, g.fishPos.y);
    ctx.rotate(g.fishLeap ? -0.55 : Math.sin(time * 4) * 0.12);
    drawFish(ctx, g.hooked.species, len, { flip: true, wiggle: time * 5 });
    ctx.restore();
    drawTensionBar();
  }

  // Message banner
  ctx.fillStyle = 'rgba(8,22,36,0.8)';
  const msgW = Math.min(840, 44 + g.message.length * 9.4);
  ctx.beginPath(); ctx.roundRect((SCENE_W - msgW) / 2, 18, msgW, 46, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#fff6e0'; ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(g.message, SCENE_W / 2, 48);
  ctx.textAlign = 'left';

  if (g.paused) {
    ctx.fillStyle = 'rgba(8,18,30,0.6)'; ctx.fillRect(0, 0, SCENE_W, VIEW_H);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 54px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('Paused', SCENE_W / 2, 400);
    ctx.font = '19px system-ui, sans-serif'; ctx.fillStyle = '#cfe3ee';
    ctx.fillText('Press P to keep fishing', SCENE_W / 2, 438);
    ctx.textAlign = 'left';
  }
}

function drawTensionBar() {
  const x = 190, y = VIEW_H - 86, w = 520, h = 26;
  ctx.fillStyle = 'rgba(8,22,36,0.85)';
  ctx.beginPath(); ctx.roundRect(x - 18, y - 40, w + 36, 104, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(`LINE TENSION — ${g.hooked.species.name} ${g.hooked.kg.toFixed(2)} kg`, x, y - 20);
  const zones = [[0, GREEN_LO, '#5b8fd6'], [GREEN_LO, GREEN_HI, '#57c46a'], [GREEN_HI, 0.97, '#e8a33c'], [0.97, 1, '#e0483c']];
  for (const [a, b, color] of zones) { ctx.fillStyle = color; ctx.fillRect(x + a * w, y, (b - a) * w, h); }
  ctx.fillStyle = '#ffffff';
  const mx = x + Math.min(1, g.tension) * w;
  ctx.beginPath(); ctx.moveTo(mx, y - 3); ctx.lineTo(mx - 7, y - 13); ctx.lineTo(mx + 7, y - 13); ctx.closePath(); ctx.fill();
  ctx.fillRect(mx - 2, y - 4, 4, h + 8);
  ctx.fillStyle = '#a9c8dd'; ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('slack = escape', x, y + h + 20);
  ctx.textAlign = 'right'; ctx.fillText('red = snap!', x + w, y + h + 20); ctx.textAlign = 'left';
  // Distance-to-dock progress
  ctx.fillStyle = '#0a1a29'; ctx.fillRect(x, y + h + 28, w, 10);
  ctx.fillStyle = '#ffd94d'; ctx.fillRect(x, y + h + 28, w * g.reelProgress, 10);
}

function render(time) {
  g.palette = paletteAt(g.day01);
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawSkyAndHills(ctx, g, time);
  drawWater(ctx, g, time);
  drawDockAndAngler(ctx, g, time);
  drawPlayLayer(time);
  drawParticles(ctx, g);
  drawPanel(ctx, g);
  if (g.mode === 'caught') drawCatchCard(ctx, g, time);
  if (g.mode === 'dayend') drawDaySummary(ctx, g);
}

// ---------- input ----------
function fitCanvas() {
  const scale = Math.min(innerWidth / VIEW_W, innerHeight / VIEW_H);
  canvas.width = Math.round(VIEW_W * scale * devicePixelRatio);
  canvas.height = Math.round(VIEW_H * scale * devicePixelRatio);
  canvas.style.width = `${VIEW_W * scale}px`;
  canvas.style.height = `${VIEW_H * scale}px`;
  canvas.style.left = `${(innerWidth - VIEW_W * scale) / 2}px`;
  canvas.style.top = `${(innerHeight - VIEW_H * scale) / 2}px`;
  canvas.style.position = 'fixed';
  ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
}
addEventListener('resize', fitCanvas);
fitCanvas();

function toGame(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) / r.width * VIEW_W, y: (ev.clientY - r.top) / r.height * VIEW_H };
}

function shopAction(id) {
  if (id.startsWith('bait')) {
    g.baitIndex = Number(id.slice(4));
    setMessage(`${BAITS[g.baitIndex].name} on the hook — ${BAITS[g.baitIndex].blurb}.`);
    sfx.buy(); return;
  }
  if (id === 'sell') {
    const total = g.log.reduce((s, c) => s + c.value, 0);
    if (total <= 0) { sfx.denied(); return; }
    g.money += total; g.log = []; g.worth = 0;
    sfx.coin(); setMessage(`Sold the day's catch for $${total}. Wallet $${g.money}.`);
  } else if (id === 'buybait') {
    const cost = BAITS[g.baitIndex].price * 5;
    if (g.money < cost) { sfx.denied(); setMessage('Not enough in the wallet — sell some fish first.'); return; }
    g.money -= cost; g.baitStock[g.baitIndex] += 5;
    sfx.buy(); setMessage(`Bought 5 ${BAITS[g.baitIndex].name}. Stock ${g.baitStock[g.baitIndex]}.`);
  } else if (id === 'rod') {
    if (g.rodLevel >= 4 || g.money < g.rodCost) { sfx.denied(); return; }
    g.money -= g.rodCost; g.rodLevel++; g.rodCost = Math.round(g.rodCost * 1.8);
    sfx.buy(); setMessage(`Rod upgraded to Lv ${g.rodLevel} — cast farther into deep water!`);
  } else if (id === 'line') {
    if (g.lineLevel >= 4 || g.money < g.lineCost) { sfx.denied(); return; }
    g.money -= g.lineCost; g.lineLevel++; g.lineCost = Math.round(g.lineCost * 1.8);
    sfx.buy(); setMessage(`Line upgraded to Lv ${g.lineLevel} — it forgives harder surges.`);
  }
}

function press() {
  unlockAudio();
  if (g.demo) { g.demo = null; g.mode = 'aim'; g.hooked = null; g.bobber = null; setMessage('Your lake, your day — click to cast!'); return; }
  if (g.paused) return;
  if (g.mode === 'aim') startCast();
  else if (g.mode === 'bite') hookFish();
  else if (g.mode === 'reel') g.holding = true;
  else if (g.mode === 'caught') { g.mode = 'aim'; setMessage('Aim at a fish shadow — click to cast!'); }
  else if (g.mode === 'dayend') resetDay();
}

canvas.addEventListener('pointermove', (ev) => {
  const p = toGame(ev);
  if (p.x < SCENE_W) g.aimX = Math.max(380, Math.min(maxCastX(), p.x));
});
canvas.addEventListener('pointerdown', (ev) => {
  const p = toGame(ev);
  unlockAudio();
  const btn = g.buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (btn && !g.demo) { shopAction(btn.id); return; }
  if (p.x < SCENE_W) g.aimX = Math.max(380, Math.min(maxCastX(), p.x));
  press();
});
addEventListener('pointerup', () => { g.holding = false; });

addEventListener('keydown', (ev) => {
  if (ev.code === 'Space' || ev.code === 'Enter') {
    ev.preventDefault();
    if (!ev.repeat) press();
  } else if (ev.code === 'ArrowLeft') g.aimX = Math.max(380, g.aimX - 22);
  else if (ev.code === 'ArrowRight') g.aimX = Math.min(maxCastX(), g.aimX + 22);
  else if (ev.code === 'Digit1' || ev.code === 'Digit2' || ev.code === 'Digit3') shopAction(`bait${Number(ev.code.slice(-1)) - 1}`);
  else if (ev.code === 'KeyP') { g.paused = !g.paused; }
  else if (ev.code === 'KeyR') resetDay();
});
addEventListener('keyup', (ev) => {
  if (ev.code === 'Space' || ev.code === 'Enter') g.holding = false;
});

if (params.get('demo')) applyDemo(g, params.get('demo'));

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt, now / 1000);
  render(now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
