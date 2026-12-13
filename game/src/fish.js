// Species table, rarity rolls, and the fish painter (all original names and art).

export const SPECIES = [
  { id: 'sunperch', name: 'Sunperch', rarity: 'Common', tier: 0, minKg: 0.2, maxKg: 1.1, pricePerKg: 14,
    body: '#f2a541', belly: '#ffe3ae', fin: '#d97b2f', stripe: '#b85c1e', shape: 'round', depth: [0.1, 0.55], strength: 0.55 },
  { id: 'moonminnow', name: 'Moonminnow', rarity: 'Common', tier: 0, minKg: 0.08, maxKg: 0.4, pricePerKg: 22,
    body: '#b9c9d6', belly: '#eef6fb', fin: '#8fa9ba', stripe: '#6e8a9c', shape: 'slim', depth: [0.05, 0.4], strength: 0.4 },
  { id: 'embertrout', name: 'Ember Trout', rarity: 'Uncommon', tier: 1, minKg: 0.5, maxKg: 2.4, pricePerKg: 30,
    body: '#c65b39', belly: '#f6c99b', fin: '#93391f', stripe: '#7c2d18', shape: 'trout', depth: [0.3, 0.75], strength: 0.85 },
  { id: 'glasspike', name: 'Glass Pike', rarity: 'Rare', tier: 2, minKg: 0.8, maxKg: 3.6, pricePerKg: 48,
    body: '#7fd4c9', belly: '#e2fff8', fin: '#3f9e93', stripe: '#2b7a70', shape: 'pike', depth: [0.45, 0.9], strength: 1.15 },
  { id: 'lanterncat', name: 'Lantern Catfish', rarity: 'Rare', tier: 2, minKg: 1.2, maxKg: 5.2, pricePerKg: 44,
    body: '#5b5f97', belly: '#c9cbe8', fin: '#3d406e', stripe: '#ffd97a', shape: 'catfish', depth: [0.6, 1], strength: 1.3 },
  { id: 'giltarrow', name: 'Gilt Arrowfish', rarity: 'Epic', tier: 3, minKg: 0.6, maxKg: 2.2, pricePerKg: 120,
    body: '#f6c945', belly: '#fff3c4', fin: '#d99a16', stripe: '#a86f08', shape: 'arrow', depth: [0.2, 0.6], strength: 1.45 },
  { id: 'starsturgeon', name: 'Starfall Sturgeon', rarity: 'Legendary', tier: 4, minKg: 4, maxKg: 11, pricePerKg: 95,
    body: '#3c4a7a', belly: '#aebbe0', fin: '#28335c', stripe: '#ffe9a8', shape: 'sturgeon', depth: [0.75, 1], strength: 1.9 },
];

export const RARITY_COLORS = ['#cfe3ee', '#8fe3a8', '#6fc7ff', '#d99bff', '#ffd94d'];

export const BAITS = [
  { id: 'worm', name: 'Worm', price: 2, blurb: 'steady bites', tierBoost: [1.5, 1.1, 0.8, 0.5, 0.25], biteRate: 1.25 },
  { id: 'spinner', name: 'Spinner Lure', price: 6, blurb: 'predators strike', tierBoost: [0.8, 1.2, 1.7, 1.3, 0.7], biteRate: 1.0 },
  { id: 'glow', name: 'Glow Bait', price: 9, blurb: 'deep & rare', tierBoost: [0.55, 0.9, 1.5, 2.0, 2.6], biteRate: 0.85 },
];

const BASE_WEIGHTS = [34, 26, 18, 9, 7, 4, 1.4];

// Roll which species takes the bait. Depth (0 shallow .. 1 deep), time of day and
// the chosen bait all shift the odds, so where and when you cast matters.
export function rollSpecies(rng, bait, depth01, day01) {
  const duskBoost = day01 > 0.8 ? 1.7 : 1; // lantern cats and sturgeon wake at dusk
  const weights = SPECIES.map((sp, i) => {
    const mid = (sp.depth[0] + sp.depth[1]) / 2;
    const depthFit = Math.max(0.15, 1.25 - Math.abs(depth01 - mid) * 1.5);
    const night = (sp.id === 'lanterncat' || sp.id === 'starsturgeon') ? duskBoost : 1;
    return BASE_WEIGHTS[i] * bait.tierBoost[sp.tier] * depthFit * night;
  });
  let total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) { r -= weights[i]; if (r <= 0) return SPECIES[i]; }
  return SPECIES[0];
}

export function rollCatch(rng, species, streak) {
  const t = Math.pow(rng(), 1.6); // most fish run small, a few are trophies
  const kg = species.minKg + (species.maxKg - species.minKg) * t;
  const streakBonus = 1 + Math.min(streak, 8) * 0.04;
  const value = Math.max(1, Math.round(kg * species.pricePerKg * streakBonus));
  return { species, kg: Math.round(kg * 100) / 100, value, trophy: t > 0.86 };
}

// Paint one fish centred at (0,0), head toward +x, `len` pixels long.
export function drawFish(ctx, species, len, opts = {}) {
  const { silhouette = false, flip = false, wiggle = 0 } = opts;
  const h = len * (species.shape === 'round' ? 0.52 : species.shape === 'catfish' ? 0.4 : 0.34);
  ctx.save();
  if (flip) ctx.scale(-1, 1);
  ctx.rotate(Math.sin(wiggle) * 0.06);
  const body = silhouette ? 'rgba(10,34,52,0.38)' : species.body;
  const belly = silhouette ? 'rgba(10,34,52,0.24)' : species.belly;
  const fin = silhouette ? 'rgba(10,34,52,0.42)' : species.fin;
  const wag = Math.sin(wiggle * 2.2) * len * 0.07;

  // Tail fin
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.38, 0);
  ctx.quadraticCurveTo(-len * 0.62, -h * 0.75 + wag, -len * 0.66, -h * 0.62 + wag);
  ctx.quadraticCurveTo(-len * 0.55, wag * 0.4, -len * 0.66, h * 0.62 + wag);
  ctx.quadraticCurveTo(-len * 0.62, h * 0.75 + wag, -len * 0.38, 0);
  ctx.fill();
  // Dorsal fin
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -h * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -h * 0.95, len * 0.2, -h * 0.4);
  ctx.quadraticCurveTo(0, -h * 0.28, -len * 0.18, -h * 0.42);
  ctx.fill();

  // Body
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, body); grad.addColorStop(0.62, body); grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.28, -h * 0.58, -len * 0.08, -h * 0.5);
  ctx.quadraticCurveTo(-len * 0.4, -h * 0.42, -len * 0.44, 0);
  ctx.quadraticCurveTo(-len * 0.4, h * 0.42, -len * 0.08, h * 0.5);
  ctx.quadraticCurveTo(len * 0.28, h * 0.58, len * 0.5, 0);
  ctx.fill();

  if (!silhouette) {
    // Lateral stripe / markings per species
    ctx.strokeStyle = species.stripe; ctx.globalAlpha = 0.75; ctx.lineWidth = Math.max(1.5, len * 0.035);
    ctx.beginPath();
    ctx.moveTo(-len * 0.4, h * 0.05);
    ctx.quadraticCurveTo(0, -h * 0.08, len * 0.42, h * 0.02);
    ctx.stroke();
    ctx.globalAlpha = 1;
    if (species.shape === 'round' || species.shape === 'trout') {
      ctx.fillStyle = species.stripe; ctx.globalAlpha = 0.5;
      for (let i = 0; i < 4; i++) {
        const x = -len * 0.26 + i * len * 0.15;
        ctx.beginPath(); ctx.ellipse(x, 0, len * 0.035, h * 0.34, 0.15, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    if (species.id === 'lanterncat') {
      // Glowing lure bulb on a stalk — the namesake lantern.
      ctx.strokeStyle = species.fin; ctx.lineWidth = Math.max(1.5, len * 0.03);
      ctx.beginPath(); ctx.moveTo(len * 0.34, -h * 0.3);
      ctx.quadraticCurveTo(len * 0.5, -h * 0.85, len * 0.62, -h * 0.8); ctx.stroke();
      const glow = ctx.createRadialGradient(len * 0.64, -h * 0.8, 1, len * 0.64, -h * 0.8, len * 0.3);
      glow.addColorStop(0, 'rgba(255,233,150,0.95)'); glow.addColorStop(1, 'rgba(255,233,150,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(len * 0.64, -h * 0.8, len * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff2b0';
      ctx.beginPath(); ctx.arc(len * 0.64, -h * 0.8, len * 0.055, 0, Math.PI * 2); ctx.fill();
      // Whiskers
      ctx.strokeStyle = species.belly; ctx.lineWidth = Math.max(1, len * 0.02);
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(len * 0.44, h * 0.12 * s);
        ctx.quadraticCurveTo(len * 0.62, h * 0.3 * s, len * 0.72, h * 0.22 * s); ctx.stroke();
      }
    }
    if (species.id === 'starsturgeon') {
      ctx.fillStyle = '#ffe9a8';
      const stars = [[-0.3, -0.18], [-0.12, 0.1], [0.05, -0.22], [0.2, 0.05], [0.32, -0.12]];
      for (const [sx, sy] of stars) {
        ctx.beginPath(); ctx.arc(sx * len, sy * h, len * 0.028, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Pectoral fin
    ctx.fillStyle = fin; ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(len * 0.12, h * 0.18);
    ctx.quadraticCurveTo(-len * 0.05, h * 0.62, -len * 0.14, h * 0.6);
    ctx.quadraticCurveTo(-len * 0.02, h * 0.3, len * 0.12, h * 0.18);
    ctx.fill(); ctx.globalAlpha = 1;
    // Gill curve + eye + mouth
    ctx.strokeStyle = 'rgba(20,30,40,0.35)'; ctx.lineWidth = Math.max(1.2, len * 0.025);
    ctx.beginPath(); ctx.arc(len * 0.22, 0, h * 0.42, -1.1, 1.1); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(len * 0.34, -h * 0.14, len * 0.04, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#16222e';
    ctx.beginPath(); ctx.arc(len * 0.355, -h * 0.14, len * 0.023, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(len * 0.345, -h * 0.2, len * 0.009, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,40,0.55)';
    ctx.beginPath(); ctx.arc(len * 0.47, h * 0.06, len * 0.05, 0.4, 2.2); ctx.stroke();
  }
  ctx.restore();
}
