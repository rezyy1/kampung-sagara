'use strict';
/* Kampung Sagara - Phase 1 (v0.1.0)
   Game life-simulation pixel art desa pesisir Indonesia.
   Semua sprite digambar lewat kode, hanya logo yang berupa gambar. */
(() => {
const T = 16, MW = 48, MH = 34;
const DX = [0, 0, -1, 1], DY = [1, -1, 0, 0]; // 0 bawah, 1 atas, 2 kiri, 3 kanan
const KEY = 'kampungsagara_save_v1';
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
let S = 4, VW = 320, VH = 180, W = 1, H = 1;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function R(g, col, x, y, w, h) { g.fillStyle = col; g.fillRect(x, y, w || 1, h || 1); }
function disc(g, cx, cy, r, col) { g.fillStyle = col; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y) + 0.5); g.fillRect(cx - w, cy + y, w * 2 + 1, 1); } }
const money = n => 'Rp ' + String(Math.round(n * 1000)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/* ================= SPRITES ================= */
const spr = {};
const F35 = { W: ['10001', '10001', '10101', '11011', '10001'], A: ['010', '101', '111', '101', '101'], R: ['110', '101', '110', '101', '101'], U: ['101', '101', '101', '101', '111'], N: ['101', '111', '111', '111', '101'], G: ['011', '100', '101', '101', '011'] };
function t35(g, s, x, y, col) { g.fillStyle = col; for (const ch of s) { const gl = F35[ch]; if (!gl) continue; gl.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '1') g.fillRect(x + i, y + j, 1, 1); }); x += gl[0].length + 1; } }

function leaf(g, cx, cy, ang, len) {
  for (let t = 0; t <= len; t++) {
    const x = Math.round(cx + Math.cos(ang) * t), y = Math.round(cy + Math.sin(ang) * t + t * t * 0.035);
    R(g, t % 3 === 0 ? '#2e8b3a' : '#4cc04e', x, y, 2, t < len * 0.7 ? 2 : 1);
    if (t % 2 === 0) R(g, '#72dd68', x, y - 1, 1, 1);
  }
}
function mkTree(seed) {
  const r = rng(seed), [c, g] = mk(24, 30);
  R(g, 'rgba(0,0,0,.18)', 4, 27, 16, 3);
  R(g, '#6a3f1e', 10, 20, 5, 9); R(g, '#8b5a2b', 10, 20, 3, 9); R(g, '#4b2c14', 9, 28, 7, 1);
  const b = [[12, 10, 9], [7, 13, 6], [17, 13, 6], [12, 6, 6]];
  b.forEach(o => disc(g, o[0], o[1], o[2] + 1, '#25602b'));
  b.forEach(o => disc(g, o[0], o[1], o[2], '#357f35'));
  b.forEach(o => disc(g, o[0] - 1, o[1] - 1, Math.max(2, o[2] - 3), '#4a9e44'));
  for (let i = 0; i < 16; i++) R(g, '#7bd25a', Math.round(12 + r() * 10 - 5), Math.round(8 + r() * 8 - 4), 2, 1);
  return c;
}
function mkPalm(seed) {
  const [c, g] = mk(24, 38);
  R(g, 'rgba(0,0,0,.18)', 6, 35, 14, 3);
  for (let i = 0; i < 26; i++) { const y = 36 - i, x = 10 + Math.round(Math.sin(i * 0.18) * 2.5 + i * 0.08); R(g, i % 4 === 0 ? '#7a5128' : '#a8743c', x, y, 3, 1); R(g, '#5d3b1c', x + 3, y, 1, 1); }
  [-3.0, -2.5, -2.0, -1.2, -0.6, -0.1, 0.35].forEach(a => leaf(g, 11, 11, a, 10));
  disc(g, 11, 13, 1, '#6b4a2a'); disc(g, 13, 13, 1, '#6b4a2a');
  return c;
}
function mkFence(vert) {
  const [c, g] = mk(T, T);
  if (!vert) { R(g, '#8b5a2b', 0, 7, T, 2); R(g, '#8b5a2b', 0, 11, T, 2); R(g, '#b88444', 0, 7, T, 1); R(g, '#b88444', 0, 11, T, 1); R(g, '#6b4425', 6, 4, 4, 11); R(g, '#b88444', 6, 4, 2, 11); }
  else { R(g, '#8b5a2b', 6, 0, 2, T); R(g, '#b88444', 6, 0, 1, T); R(g, '#8b5a2b', 9, 0, 1, T); R(g, '#6b4425', 4, 2, 8, 3); R(g, '#6b4425', 4, 10, 8, 3); R(g, '#b88444', 4, 2, 8, 1); R(g, '#b88444', 4, 10, 8, 1); }
  return c;
}
function mkChar(p) {
  const out = [];
  for (let dir = 0; dir < 4; dir++) {
    out[dir] = [];
    for (let fr = 0; fr < 3; fr++) {
      const [c, g] = mk(16, 18); g.translate(0, 2);
      R(g, 'rgba(0,0,0,.25)', 3, 14, 10, 2);
      const l1 = fr === 1 ? -1 : 0, l2 = fr === 2 ? -1 : 0;
      R(g, p.pants, 5, 11, 2, 3 + l1); R(g, p.pants, 9, 11, 2, 3 + l2);
      R(g, p.shoe, 5, 14 + l1, 2, 1); R(g, p.shoe, 9, 14 + l2, 2, 1);
      if (p.skirt) R(g, p.skirt, 4, 10, 8, 4);
      R(g, p.shirt, 4, 6, 8, 5);
      const a1 = fr === 1 ? 1 : 0, a2 = fr === 2 ? 1 : 0;
      R(g, p.skin, 3, 7 + a2, 1, 3); R(g, p.skin, 12, 7 + a1, 1, 3);
      R(g, p.skin, 5, 1, 6, 6);
      if (dir === 1) { R(g, p.hair, 5, 0, 6, 6); R(g, p.hair, 4, 1, 1, 4); R(g, p.hair, 11, 1, 1, 4); }
      else {
        R(g, p.hair, 5, 0, 6, 2); R(g, p.hair, 4, 1, 1, 3); R(g, p.hair, 11, 1, 1, 3);
        if (dir === 0) { R(g, '#222', 6, 4); R(g, '#222', 9, 4); R(g, '#c9777a', 7, 5, 2, 1); }
        if (dir === 2) { R(g, '#222', 5, 4); R(g, p.hair, 9, 1, 3, 4); }
        if (dir === 3) { R(g, '#222', 10, 4); R(g, p.hair, 4, 1, 3, 4); }
        if (p.beard) R(g, '#ececec', 6, 6, 4, 1);
      }
      if (p.bun) R(g, p.hair, 7, -1, 2, 1);
      if (p.hat) { R(g, p.hat, 2, 0, 12, 1); R(g, p.hat, 5, -1, 6, 1); R(g, p.hat, 6, -2, 4, 1); }
      out[dir][fr] = c;
    }
  }
  return out;
}
function mkHouse() {
  const [c, g] = mk(96, 80);
  R(g, '#b98350', 6, 34, 84, 46);
  for (let y = 36; y < 80; y += 4) R(g, '#a2703f', 6, y, 84, 1);
  R(g, '#9a9a9a', 5, 74, 86, 6); for (let x = 5; x < 91; x += 8) R(g, '#7e7e7e', x, 74, 1, 6); R(g, '#7e7e7e', 5, 77, 86, 1);
  for (let r = 0; r < 36; r++) {
    const inset = Math.round(22 * (35 - r) / 35), band = Math.floor(r / 6);
    R(g, '#c8482f', inset, r, 96 - inset * 2, 1);
    if (r % 6 === 5) R(g, '#8e2c1d', inset, r, 96 - inset * 2, 1);
    for (let x = inset; x < 96 - inset; x++) if ((x + (band % 2) * 4) % 8 === 0 && r % 6 !== 5) R(g, '#a83a26', x, r, 1, 1);
  }
  R(g, '#ee6f4e', 22, 0, 52, 1); R(g, 'rgba(0,0,0,.28)', 6, 36, 84, 3);
  R(g, '#5e371b', 34, 58, 12, 22); R(g, '#7a4a26', 35, 59, 10, 9); R(g, '#7a4a26', 35, 69, 10, 10); R(g, '#ffd23f', 43, 70, 1, 2); R(g, '#bdbdbd', 32, 78, 16, 2);
  [12, 66].forEach(x => {
    R(g, '#6b4425', x, 46, 16, 14); R(g, '#9bdcff', x + 2, 48, 12, 10); R(g, '#6b4425', x + 7, 48, 2, 10); R(g, '#6b4425', x + 2, 52, 12, 1); R(g, '#e2f6ff', x + 3, 49, 3, 2);
    R(g, '#7a4b26', x, 60, 16, 3); for (let i = 0; i < 5; i++) R(g, i % 2 ? '#ff7aa8' : '#ffd23f', x + 1 + i * 3, 59, 2, 1);
  });
  return c;
}
function mkWarung() {
  const [c, g] = mk(96, 64);
  R(g, '#d6a566', 4, 12, 88, 52); for (let y = 14; y < 64; y += 4) R(g, '#c39350', 4, y, 88, 1);
  R(g, '#3a2417', 32, 46, 16, 18); R(g, '#5a3a1e', 34, 50, 12, 1); R(g, '#5a3a1e', 34, 56, 12, 1);
  [[4, 28], [48, 44]].forEach(a => { R(g, '#8a5a2b', a[0], 46, a[1], 18); R(g, '#b57c3e', a[0], 44, a[1], 3); });
  R(g, '#e24b4b', 8, 38, 6, 6); R(g, '#ff7a6a', 9, 38, 2, 2); R(g, '#ffd23f', 18, 38, 8, 6); R(g, '#5fb046', 18, 37, 8, 1); R(g, '#7fb7e6', 56, 39, 12, 5); R(g, '#e8f4ff', 57, 40, 4, 1); R(g, '#ff9f45', 74, 38, 8, 6);
  for (let i = 0; i < 12; i++) { const x = i * 8; R(g, i % 2 ? '#f6efe0' : '#d9463b', x, 12, 8, 14); R(g, i % 2 ? '#f6efe0' : '#d9463b', x + 2, 26, 4, 1); }
  R(g, 'rgba(0,0,0,.2)', 0, 26, 96, 2);
  R(g, '#6b4425', 2, 26, 2, 20); R(g, '#6b4425', 92, 26, 2, 20);
  R(g, '#6b4425', 26, 0, 44, 12); R(g, '#f0d9a0', 27, 1, 42, 10); t35(g, 'WARUNG', 35, 3, '#7a3b1c');
  return c;
}
function buildSprites() {
  const r = rng(7);
  spr.grass = [];
  for (let v = 0; v < 4; v++) {
    const [c, g] = mk(T, T); R(g, '#5fb046', 0, 0, T, T);
    for (let i = 0; i < 14; i++) R(g, r() < .5 ? '#4f9d3a' : '#74c457', (r() * T) | 0, (r() * T) | 0, 1, 1);
    for (let i = 0; i < 3; i++) { const x = (r() * 14) | 0, y = (r() * 14) | 0; R(g, '#4f9d3a', x, y, 1, 2); R(g, '#7ccf5c', x + 1, y, 1, 1); }
    if (v >= 2) { const fc = v === 2 ? ['#ff7aa8', '#ffd6e5'] : ['#ffe36b', '#ffffff']; for (let k = 0; k < 3; k++) { const x = 2 + ((r() * 11) | 0), y = 2 + ((r() * 10) | 0); R(g, fc[0], x, y); R(g, fc[0], x + 1, y + 1); R(g, fc[1], x + 1, y); R(g, '#3f8a33', x, y + 2); } }
    spr.grass.push(c);
  }
  spr.sand = [];
  for (let v = 0; v < 3; v++) { const [c, g] = mk(T, T); R(g, '#efd9a0', 0, 0, T, T); for (let i = 0; i < 10; i++) R(g, r() < .5 ? '#dcc084' : '#f8e8bb', (r() * T) | 0, (r() * T) | 0, 1, 1); if (v === 2) { R(g, '#f4b9a8', 5, 9, 2, 1); R(g, '#fff0e6', 6, 9, 1, 1); } spr.sand.push(c); }
  spr.water = [0, 1].map(f => { const [c, g] = mk(T, T); R(g, '#2f93dc', 0, 0, T, T); for (let k = 0; k < 4; k++) { const y = k * 4 + 1, x0 = (k * 5 + f * 6) % 12; R(g, '#69bdf3', x0, y, 4, 1); R(g, '#c9ecff', x0 + 1, y, 2, 1); R(g, '#2480c6', x0 + 2, y + 2, 3, 1); } return c; });
  { const [c, g] = mk(T, T); R(g, '#cfa56e', 0, 0, T, T); for (let i = 0; i < 14; i++) R(g, r() < .5 ? '#bd8f58' : '#dfbb86', (r() * T) | 0, (r() * T) | 0, 1, 1); R(g, '#e8d5b0', 4, 10, 2, 1); spr.path = c; }
  { const [c, g] = mk(T, T); R(g, '#a9743d', 0, 0, T, T); for (let y = 0; y < T; y += 4) R(g, '#7f5128', 0, y, T, 1); for (let y = 0; y < T; y += 4) { R(g, '#d8b27a', 1, y + 1); R(g, '#d8b27a', 14, y + 1); } R(g, '#bd8a50', 4, 2, 6, 1); R(g, '#bd8a50', 8, 10, 6, 1); spr.dock = c; }
  [['soil', '#7b4d2c', '#5e3920', '#935f38'], ['soilWet', '#5a3822', '#43291a', '#6d452b']].forEach(a => { const [c, g] = mk(T, T); R(g, a[1], 0, 0, T, T); for (let y = 3; y < T; y += 4) { R(g, a[2], 0, y, T, 1); R(g, a[3], 1, y - 1, 5, 1); R(g, a[3], 9, y - 1, 4, 1); } spr[a[0]] = c; });
  { const [c, g] = mk(T, T); R(g, '#5fb046', 0, 0, T, T); R(g, '#6dc04f', 1, 1, 14, 14); [[1, 1], [13, 1], [1, 13], [13, 13]].forEach(p => R(g, '#a98050', p[0], p[1], 2, 2)); for (let i = 0; i < 8; i++) R(g, '#4f9d3a', (r() * 13 + 1) | 0, (r() * 13 + 1) | 0); spr.plotEmpty = c; }
  spr.plant = [0, 1, 2].map(s => {
    const [c, g] = mk(T, T);
    if (s === 0) { R(g, '#4caf50', 7, 9, 2, 4); R(g, '#7ee07a', 5, 8, 2, 1); R(g, '#7ee07a', 9, 7, 2, 1); }
    else { R(g, '#3d9a3f', 7, s === 1 ? 5 : 2, 2, s === 1 ? 8 : 11); R(g, '#63c25a', 4, 6, 3, 1); R(g, '#63c25a', 9, 8, 3, 1); R(g, '#63c25a', 4, 10, 3, 1); R(g, '#63c25a', 9, 11, 3, 1); if (s === 2) { R(g, '#4aa845', 5, 5, 6, 4); R(g, '#ffd23f', 6, 3, 4, 5); R(g, '#ffea7d', 6, 3, 1, 4); R(g, '#e7b21f', 9, 4, 1, 4); } }
    return c;
  });
  spr.tree = [mkTree(1), mkTree(2), mkTree(3)]; spr.palm = [mkPalm(1), mkPalm(2)];
  spr.fenceH = mkFence(false); spr.fenceV = mkFence(true);
  spr.house = mkHouse(); spr.warung = mkWarung();
  { const [c, g] = mk(24, 20); R(g, '#8a5a2b', 2, 13, 20, 1); R(g, '#a8743c', 2, 14, 20, 2); R(g, '#6b4425', 4, 16, 16, 2); R(g, '#5b3a1c', 11, 1, 1, 12); for (let i = 0; i < 10; i++) R(g, '#f7f2e4', 12, 2 + i, 1 + Math.floor(i * 0.9), 1); for (let i = 0; i < 6; i++) R(g, '#f7f2e4', 10 - Math.floor(i * 0.8), 6 + i, 1 + Math.floor(i * 0.8), 1); R(g, '#d9463b', 12, 8, 6, 1); spr.boat = c; }
  spr.chars = {
    player: mkChar({ skin: '#f0b98a', hair: '#2a1a12', shirt: '#1fb0a8', pants: '#3a4f86', shoe: '#4a2b18' }),
    joko: mkChar({ skin: '#d99c6e', hair: '#dcdcdc', shirt: '#3c6fb5', pants: '#6b5a46', shoe: '#3a2a1a', hat: '#e2c15a', beard: true }),
    sari: mkChar({ skin: '#e8b08a', hair: '#1c1412', shirt: '#f0708a', pants: '#7a4b2a', skirt: '#8b5a3c', shoe: '#3a2a1a', bun: true })
  };
}

/* ================= MAP ================= */
const GRASS = 0, SAND = 2, WATER = 3, PATH = 4, DOCK = 5;
const sandStart = y => 33 + Math.round(Math.sin(y * 0.45) * 1.3);
const waterStart = y => sandStart(y) + 4;
let ground, gvar, solid, statics = [], npcs = [], BOAT;
const HOUSE = { x: 6, y: 3, w: 6, h: 5, door: [8, 7] }, WARUNG = { x: 19, y: 4, w: 6, h: 4, door: [21, 7] };
function buildMap() {
  const r = rng(42);
  ground = []; gvar = []; solid = []; statics = [];
  for (let y = 0; y < MH; y++) { ground.push([]); gvar.push([]); solid.push([]); for (let x = 0; x < MW; x++) { ground[y][x] = x >= waterStart(y) ? WATER : x >= sandStart(y) ? SAND : GRASS; gvar[y][x] = r() < .07 ? 2 : r() < .06 ? 3 : (r() * 2) | 0; solid[y][x] = false; } }
  for (let x = 8; x < sandStart(13); x++) ground[13][x] = PATH;
  for (let y = 8; y <= 16; y++) ground[y][8] = PATH;
  for (let y = 8; y <= 13; y++) ground[y][21] = PATH;
  for (let y = 13; y <= 14; y++) for (let x = sandStart(13); x <= waterStart(13) + 6; x++) ground[y][x] = DOCK;
  const addStatic = (img, x, y, sy, tx, ty) => { statics.push({ img, x, y, sy, tx, ty }); };
  const tree = (tx, ty) => { solid[ty][tx] = true; addStatic(spr.tree[(tx * 7 + ty * 3) % 3], tx * T + 8 - 12, (ty + 1) * T - 28, (ty + 1) * T); };
  const palm = (tx, ty) => { solid[ty][tx] = true; addStatic(spr.palm[(tx + ty) % 2], tx * T + 8 - 12, (ty + 1) * T - 37, (ty + 1) * T); };
  // bangunan
  [[HOUSE, spr.house], [WARUNG, spr.warung]].forEach(([b, img]) => { for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) solid[y][x] = true; addStatic(img, b.x * T, b.y * T + (b === HOUSE ? 0 : 0), (b.y + b.h) * T - 1); });
  // pagar kebun
  const fence = (tx, ty, v) => { solid[ty][tx] = true; addStatic(v ? spr.fenceV : spr.fenceH, tx * T, ty * T, ty * T + 12); };
  for (let x = 6; x <= 12; x++) { if (x !== 8) fence(x, 16, false); fence(x, 20, false); }
  for (let y = 17; y <= 19; y++) { fence(6, y, true); fence(12, y, true); }
  // pohon batas & sebar
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const edge = x <= 1 || y <= 1 || y >= MH - 2; if (!edge) continue;
    if (ground[y][x] === GRASS && r() < .9) tree(x, y); else if (ground[y][x] === SAND && r() < .45) palm(x, y);
  }
  [6, 9, 17, 20, 24, 27].forEach(y => { const x = sandStart(y) + 1; if (!solid[y][x] && ground[y][x] === SAND) palm(x, y); });
  const nearPath = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = ground[y + j] && ground[y + j][x + i]; if (a === PATH || a === DOCK) return true; } return false; };
  let placed = 0, guard = 0;
  while (placed < 26 && guard++ < 800) {
    const x = 3 + ((r() * (sandStart(10) - 6)) | 0), y = 3 + ((r() * (MH - 7)) | 0);
    if (ground[y][x] !== GRASS || solid[y][x] || nearPath(x, y)) continue;
    if (x >= HOUSE.x - 2 && x <= HOUSE.x + HOUSE.w + 1 && y >= HOUSE.y - 2 && y <= HOUSE.y + HOUSE.h + 1) continue;
    if (x >= WARUNG.x - 2 && x <= WARUNG.x + WARUNG.w + 1 && y >= WARUNG.y - 2 && y <= WARUNG.y + WARUNG.h + 1) continue;
    if (x >= 4 && x <= 14 && y >= 14 && y <= 22) continue;
    tree(x, y); placed++;
  }
  statics.sort((a, b) => a.sy - b.sy);
  BOAT = { x: waterStart(19) + 4, y: 19 };
  npcs = [
    { id: 'joko', name: 'Pak Joko', x: (sandStart(12) + 1) * T + 8, y: 12 * T + 14, dir: 2, spr: spr.chars.joko },
    { id: 'sari', name: 'Bu Sari', x: 22 * T + 8, y: 8 * T + 14, dir: 0, spr: spr.chars.sari }
  ];
}
const solidTile = (tx, ty) => tx < 0 || ty < 0 || tx >= MW || ty >= MH || solid[ty][tx] || ground[ty][tx] === WATER;
function npcBlock(x, y) { return npcs.some(n => Math.abs(n.x - x) < 8 && Math.abs(n.y - y) < 5); }
function blocked(x, y) {
  return solidTile(Math.floor((x - 4) / T), Math.floor((y - 5) / T)) || solidTile(Math.floor((x + 3.99) / T), Math.floor((y - 5) / T)) ||
    solidTile(Math.floor((x - 4) / T), Math.floor(y / T)) || solidTile(Math.floor((x + 3.99) / T), Math.floor(y / T)) || npcBlock(x, y);
}

/* ================= STATE ================= */
const ITEMS = { benih: ['Benih Jagung', 0], jagung: ['Jagung', 18], teri: ['Ikan Teri', 6], tongkol: ['Ikan Tongkol', 14], kakap: ['Ikan Kakap', 25], kerapu: ['Ikan Kerapu', 60], sepatu: ['Sepatu Butut', 1] };
const FISH = [['teri', 50, 0.34], ['tongkol', 25, 0.26], ['kakap', 15, 0.2], ['kerapu', 7, 0.13], ['sepatu', 3, 0.4]];
let mode = 'title', G = null, P = { x: 0, y: 0, dir: 0, fr: 0, ft: 0, moving: false };
let anim = 0, muted = false, menu = null, dlg = null, fishing = null, fade = null, pendingEnd = false, toasts = [], btns = [];
const inp = { A: false, B: false }, keys = {}, joy = { id: null, cx: 0, cy: 0, x: 0, y: 0 };
let logoImg = new Image(); logoImg.src = 'assets/logo.png';

function newGame() {
  G = { money: 30, energy: 100, day: 1, min: 360, inv: { benih: 0, jagung: 0, teri: 0, tongkol: 0, kakap: 0, kerapu: 0, sepatu: 0 }, plots: {}, qi: 0, st: { fish: 0, planted: 0, harvest: 0, sold: 0, joko: false, tip: 0, end: false } };
  for (let y = 17; y <= 19; y++) for (let x = 7; x <= 11; x++) G.plots[x + ',' + y] = { s: 0, d: 0, w: false };
  P.x = 8 * T + 8; P.y = 9 * T + 14; P.dir = 0; pendingEnd = false;
}
function hasSave() { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } }
function save(show) { if (!G) return; G.px = P.x; G.py = P.y; G.dir = P.dir; try { localStorage.setItem(KEY, JSON.stringify({ v: 1, G })); if (show) toast('Permainan tersimpan'); } catch (e) { if (show) toast('Gagal menyimpan'); } }
function loadGame() { try { const d = JSON.parse(localStorage.getItem(KEY)); if (!d || d.v !== 1 || !d.G || !d.G.plots) return false; G = d.G; P.x = G.px || 8 * T + 8; P.y = G.py || 9 * T + 14; P.dir = G.dir || 0; pendingEnd = false; return true; } catch (e) { return false; } }
function toast(s) { toasts.push({ s, t: 3.2 }); if (toasts.length > 3) toasts.shift(); }

let ac = null;
function sfx(type) {
  if (muted) return;
  try {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const seq = { blip: [[660, .05]], ok: [[523, .07], [784, .1]], bad: [[180, .15]], coin: [[988, .05], [1319, .12]], splash: [[300, .05], [200, .08]], catch: [[523, .08], [659, .08], [784, .08], [1047, .16]], alert: [[880, .1], [0, .05], [880, .1]], dig: [[140, .06], [110, .06]] };
    let t = ac.currentTime;
    (seq[type] || []).forEach(([f, d]) => { if (f) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d); } t += d; });
  } catch (e) { }
}

/* ================= QUEST ================= */
const QUESTS = [
  { t: 'Temui Pak Joko di dermaga', done: () => G.st.joko },
  { t: 'Tangkap 3 ikan di dermaga', prog: () => Math.min(G.st.fish, 3) + '/3', done: () => G.st.fish >= 3, reward: 10 },
  { t: 'Tanam 3 benih jagung di kebun', prog: () => Math.min(G.st.planted, 3) + '/3', done: () => G.st.planted >= 3 },
  { t: 'Panen 3 jagung (siram tiap hari)', prog: () => Math.min(G.st.harvest, 3) + '/3', done: () => G.st.harvest >= 3, reward: 10 },
  { t: 'Jual hasil di warung Bu Sari', prog: () => Math.min(G.st.sold, 50) + '/50', done: () => G.st.sold >= 50, reward: 20 },
  { t: 'Tidur di rumahmu', done: () => G.day >= 2 }
];
function checkQuest() {
  let guard = 0;
  while (G.qi < QUESTS.length && QUESTS[G.qi].done() && guard++ < 10) {
    const q = QUESTS[G.qi]; G.qi++; if (q.reward) G.money += q.reward;
    toast('Misi selesai: ' + q.t + (q.reward ? ' (+' + money(q.reward) + ')' : '')); sfx('ok');
  }
  if (G.qi >= QUESTS.length && !G.st.end) { G.st.end = true; pendingEnd = true; }
}
const objective = () => G.qi < QUESTS.length ? QUESTS[G.qi].t + (QUESTS[G.qi].prog ? ' ' + QUESTS[G.qi].prog() : '') : 'Phase 1 selesai! Bebas bertani & memancing';

/* ================= ACTIONS ================= */
function useEnergy(n) { if (G.energy < n) { toast('Terlalu lelah! Tidur atau makan dulu.'); sfx('bad'); return false; } G.energy -= n; return true; }
function say(name, lines, cb) { dlg = { name, lines, i: 0, shown: 0, cb }; mode = 'dialog'; }
function talk(n) {
  if (n.id === 'joko') {
    if (!G.st.joko) {
      G.st.joko = true; G.inv.benih += 5;
      say('Pak Joko', ['Eh, orang baru ya? Selamat datang di Kampung Sagara!', 'Aku Pak Joko, nelayan sini. Berdiri di dermaga, hadap laut, lalu tekan A untuk memancing.', 'Nih, 5 benih jagung buatmu. Cangkul tanah di kebun dekat rumahmu, tanam, lalu siram tiap hari.', 'Hasilnya jual saja di warung Bu Sari. Semangat!'], () => { toast('Dapat 5 Benih Jagung'); sfx('coin'); checkQuest(); });
    } else {
      const tips = ['Ikan kerapu itu langka, tapi harganya mahal!', 'Tekan A tepat saat tanda seru (!) muncul.', 'Jangan lupa tidur. Kalau energi habis, nanti pingsan di jalan.', 'Jagung butuh 3 hari disiram sebelum bisa dipanen.', 'Laut Sagara paling tenang kalau pagi hari.'];
      say('Pak Joko', [tips[G.st.tip++ % tips.length]]);
    }
  } else {
    say('Bu Sari', [G.st.sari ? 'Mau belanja apa, Nak?' : 'Selamat datang di Warung Bu Sari! Benih, kopi, dan nasi bungkus ada semua. Hasil tangkapan dan panen juga Ibu beli.'], () => { G.st.sari = true; openShop(); });
  }
}
const sellValue = () => Object.keys(ITEMS).reduce((s, k) => s + (k === 'benih' ? 0 : G.inv[k] * ITEMS[k][1]), 0);
function buy(k, price) { if (G.money < price) { toast('Uangmu kurang'); sfx('bad'); return true; } G.money -= price; G.inv[k]++; sfx('coin'); toast('Beli ' + ITEMS[k][0]); return true; }
function eat(price, en, name) { if (G.money < price) { toast('Uangmu kurang'); sfx('bad'); return true; } if (G.energy >= 100) { toast('Kamu masih kenyang'); return true; } G.money -= price; G.energy = Math.min(100, G.energy + en); sfx('ok'); toast(name + ' enak! Energi +' + en); return true; }
function sellAll() { const v = sellValue(); if (!v) return true; Object.keys(ITEMS).forEach(k => { if (k !== 'benih') G.inv[k] = 0; }); G.money += v; G.st.sold += v; sfx('coin'); toast('Terjual! +' + money(v)); checkQuest(); return true; }
function openShop() {
  openMenu('Warung Bu Sari', () => [
    { label: 'Benih Jagung', sub: money(5), fn: () => buy('benih', 5) },
    { label: 'Kopi Kampung (+25 energi)', sub: money(8), fn: () => eat(8, 25, 'Kopi') },
    { label: 'Nasi Bungkus (+50 energi)', sub: money(15), fn: () => eat(15, 50, 'Nasi bungkus') },
    { label: 'Jual semua hasil', sub: money(sellValue()), disabled: sellValue() === 0, fn: sellAll },
    { label: 'Tutup' }
  ]);
}
function askSleep() { openMenu('Tidur sekarang?', () => [{ label: 'Tidur (lanjut ke hari berikutnya)', fn: () => startFade(false) }, { label: 'Nanti saja' }]); }
function startFade(forced) { fade = { t: 0, phase: 0, forced }; mode = 'fade'; }
function nextDay(forced) {
  Object.values(G.plots).forEach(p => { if (p.s === 2 && p.w) { p.d++; if (p.d >= 3) p.s = 3; } p.w = false; });
  G.day++; G.min = 360; G.energy = forced ? 60 : 100; P.x = 8 * T + 8; P.y = 9 * T + 14; P.dir = 0;
  save(false); checkQuest(); toast('Hari ' + G.day + ' dimulai' + (forced ? ' (kamu ketiduran di jalan...)' : ''));
}
function startFish(tx, ty) {
  if (!useEnergy(3)) return;
  fishing = { phase: 'wait', t: 0, wait: 1.2 + Math.random() * 2.6, tx, ty }; mode = 'fish'; sfx('splash');
}
function pickFish() { let tot = FISH.reduce((s, f) => s + f[1], 0), v = Math.random() * tot; for (const f of FISH) { v -= f[1]; if (v <= 0) return f; } return FISH[0]; }
function fishInput() {
  const f = fishing;
  if (f.phase === 'wait') { f.phase = 'result'; f.t = 0; f.msg = 'Terlalu cepat! Ikannya belum menggigit.'; sfx('bad'); }
  else if (f.phase === 'bite') { const fi = pickFish(); f.fish = fi; f.phase = 'reel'; f.t = 0; f.pos = 0; f.dir = 1; f.zw = fi[2]; f.zc = 0.25 + Math.random() * 0.5; f.speed = 1.1 + (0.45 - fi[2]) * 2.2; sfx('blip'); }
  else if (f.phase === 'reel') {
    if (Math.abs(f.pos - f.zc) <= f.zw / 2) {
      const k = f.fish[0]; G.inv[k]++; if (k !== 'sepatu') G.st.fish++;
      f.msg = 'Dapat ' + ITEMS[k][0] + '! (' + money(ITEMS[k][1]) + ')'; sfx(k === 'sepatu' ? 'bad' : 'catch'); f.phase = 'result'; f.t = 0; checkQuest();
    } else { f.phase = 'result'; f.t = 0; f.msg = 'Ikannya lepas...'; sfx('bad'); }
  }
}
function updateFish(dt) {
  const f = fishing; f.t += dt;
  if (inp.B) { mode = 'play'; fishing = null; return; }
  if (inp.A) fishInput();
  if (!fishing) return;
  if (f.phase === 'wait' && f.t >= f.wait) { f.phase = 'bite'; f.t = 0; sfx('alert'); }
  else if (f.phase === 'bite' && f.t > 1.0) { f.phase = 'result'; f.t = 0; f.msg = 'Ikannya kabur...'; }
  else if (f.phase === 'reel') { f.pos += f.dir * f.speed * dt; if (f.pos >= 1) { f.pos = 1; f.dir = -1; } if (f.pos <= 0) { f.pos = 0; f.dir = 1; } }
  else if (f.phase === 'result' && f.t > 1.4) { mode = 'play'; fishing = null; }
}
function plotAt(tx, ty) { return G.plots[tx + ',' + ty]; }
function getAction() {
  const tx = Math.floor(P.x / T) + DX[P.dir], ty = Math.floor((P.y - 4) / T) + DY[P.dir];
  for (const n of npcs) { const dx = n.x - P.x, dy = n.y - P.y; if (Math.hypot(dx, dy) < 22 && dx * DX[P.dir] + dy * DY[P.dir] >= 0) return { label: 'Bicara', run: () => talk(n) }; }
  if (tx === HOUSE.door[0] && ty === HOUSE.door[1]) return { label: 'Tidur', run: askSleep };
  if (tx === WARUNG.door[0] && ty === WARUNG.door[1]) return { label: 'Belanja', run: openShop };
  const p = plotAt(tx, ty);
  if (p) {
    if (p.s === 0) return { label: 'Cangkul', run: () => { if (useEnergy(3)) { p.s = 1; sfx('dig'); } } };
    if (p.s === 1) return G.inv.benih > 0 ? { label: 'Tanam', run: () => { if (useEnergy(1)) { G.inv.benih--; p.s = 2; p.d = 0; p.w = false; G.st.planted++; sfx('blip'); checkQuest(); } } } : { label: 'Butuh benih', run: () => { toast('Beli benih di warung Bu Sari'); sfx('bad'); } };
    if (p.s === 2) return !p.w ? { label: 'Siram', run: () => { if (useEnergy(2)) { p.w = true; sfx('splash'); } } } : { label: 'Sudah disiram', run: () => toast('Tanaman ini sudah disiram hari ini') };
    if (p.s === 3) return { label: 'Panen', run: () => { if (useEnergy(1)) { const n = 1 + (Math.random() < .3 ? 1 : 0); G.inv.jagung += n; p.s = 1; p.d = 0; p.w = false; G.st.harvest += n; sfx('coin'); toast('Panen ' + n + ' jagung'); checkQuest(); } } };
  }
  if (tx >= 0 && ty >= 0 && tx < MW && ty < MH && ground[ty][tx] === WATER) return { label: 'Memancing', run: () => startFish(tx, ty) };
  return null;
}

/* ================= MENU ================= */
function openMenu(title, build) { menu = { title, build, items: build(), sel: 0, bg: mode === 'title' ? 'title' : 'play' }; mode = 'menu'; }
function closeMenu() { if (!menu) return; mode = menu.bg; menu = null; }
function menuMove(d) { if (!menu) return; const n = menu.items.length; menu.sel = (menu.sel + d + n) % n; sfx('blip'); }
function menuActivate(i) {
  const m = menu; if (!m) return; const it = m.items[i]; if (!it) return;
  if (it.disabled) { sfx('bad'); return; }
  sfx('blip'); const keep = it.fn ? it.fn() : false;
  if (keep === true && menu === m) { m.items = m.build(); m.sel = Math.min(m.sel, m.items.length - 1); return; }
  if (menu === m && mode === 'menu') closeMenu(); else if (mode !== 'menu') menu = null;
}
function pauseMenu() {
  openMenu('Jeda', () => [{ label: 'Lanjutkan' }, { label: 'Simpan permainan', fn: () => { save(true); } }, { label: 'Suara: ' + (muted ? 'MATI' : 'HIDUP'), fn: () => { muted = !muted; return true; } }, { label: 'Keluar ke menu utama', fn: () => { save(true); mode = 'title'; } }]);
}
function startNew() {
  newGame(); mode = 'play'; menu = null;
  say('Narator', ['Kamu tiba di Kampung Sagara, desa pesisir yang tenang dengan suara ombak dan aroma kelapa.', 'Rumah kecil di dekat kebun kini jadi milikmu. Temui Pak Joko di dermaga untuk memulai harimu.']);
}
function startContinue() { if (loadGame()) { mode = 'play'; toast('Selamat datang kembali!'); } else startNew(); }

/* ================= UPDATE ================= */
function update(dt) {
  anim += dt;
  toasts.forEach(t => t.t -= dt); toasts = toasts.filter(t => t.t > 0);
  const a = inp.A, b = inp.B;
  if (mode === 'title') { if (a) { if (hasSave()) startContinue(); else startNew(); } }
  else if (mode === 'menu') { if (a) menuActivate(menu.sel); else if (b) closeMenu(); }
  else if (mode === 'dialog') {
    const d = dlg, len = d.lines[d.i].length;
    if (d.shown < len) d.shown = Math.min(len, d.shown + dt * 45);
    if (a) { if (d.shown < len) d.shown = len; else { sfx('blip'); d.i++; d.shown = 0; if (d.i >= d.lines.length) { dlg = null; mode = 'play'; if (d.cb) d.cb(); } } }
  }
  else if (mode === 'fish') updateFish(dt);
  else if (mode === 'fade') {
    fade.t += dt;
    if (fade.phase === 0 && fade.t >= 0.8) { nextDay(fade.forced); fade.phase = 1; fade.t = 0; }
    else if (fade.phase === 1 && fade.t >= 0.8) { fade = null; mode = 'play'; }
  }
  else if (mode === 'play') {
    if (pendingEnd) { pendingEnd = false; save(false); say('Kampung Sagara', ['Selamat! Kamu menyelesaikan Phase 1.', 'Kamu sudah belajar memancing, bertani, berdagang, dan menjalani hari di kampung.', 'Phase 2 segera hadir. Sampai saat itu, silakan terus bertani dan memancing sepuasnya!']); return; }
    G.min += dt / 0.7;
    if (G.min >= 1440) { startFade(true); return; }
    if (b) { pauseMenu(); return; }
    let ix = 0, iy = 0;
    if (keys['arrowleft'] || keys['a']) ix -= 1; if (keys['arrowright'] || keys['d']) ix += 1;
    if (keys['arrowup'] || keys['w']) iy -= 1; if (keys['arrowdown'] || keys['s']) iy += 1;
    if (joy.id !== null) { const r = 16 * S, jx = (joy.x - joy.cx) / r, jy = (joy.y - joy.cy) / r, d = Math.hypot(jx, jy); if (d > 0.25) { ix = jx / Math.max(1, d); iy = jy / Math.max(1, d); } }
    const mag = Math.hypot(ix, iy);
    P.moving = mag > 0.05;
    if (P.moving) {
      if (Math.abs(ix) > Math.abs(iy)) P.dir = ix < 0 ? 2 : 3; else P.dir = iy < 0 ? 1 : 0;
      const sp = 56 * dt / Math.max(1, mag), nx = P.x + ix * sp, ny = P.y + iy * sp;
      if (!blocked(nx, P.y)) P.x = nx; if (!blocked(P.x, ny)) P.y = ny;
      P.ft += dt; if (P.ft > 0.14) { P.ft = 0; P.fr = P.fr === 1 ? 2 : 1; }
    } else P.fr = 0;
    if (a) { const act = getAction(); if (act) act.run(); }
  }
  inp.A = false; inp.B = false;
}

/* ================= DRAW ================= */
const fs = () => Math.max(13, Math.round(4.8 * S));
function txt(s, x, y, size, col, align, sh) {
  ctx.font = 'bold ' + size + 'px "Courier New",monospace'; ctx.textAlign = align || 'left'; ctx.textBaseline = 'top';
  if (sh !== false) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillText(s, x + Math.max(1, size / 12), y + Math.max(1, size / 12)); }
  ctx.fillStyle = col || '#fff'; ctx.fillText(s, x, y);
}
function panel(x, y, w, h, bg) { const b = Math.max(2, Math.round(S * .6)); ctx.fillStyle = '#1a2b3c'; ctx.fillRect(x - b, y - b, w + b * 2, h + b * 2); ctx.fillStyle = bg || 'rgba(24,44,64,.88)'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#f3e2b0'; ctx.fillRect(x, y, w, Math.max(1, b / 2)); }
function addBtn(x, y, w, h, fn) { btns.push({ x, y, w, h, fn }); }
function button(label, x, y, w, h, fn, primary) {
  const b = Math.max(2, Math.round(S * .6));
  ctx.fillStyle = '#16283a'; ctx.fillRect(x - b, y - b, w + b * 2, h + b * 2);
  ctx.fillStyle = primary ? '#ff8a4c' : '#2a7fc4'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(x, y, w, Math.max(2, h * .12));
  txt(label, x + w / 2, y + (h - fs()) / 2, fs(), '#fff', 'center'); addBtn(x, y, w, h, fn);
}
function wrap(s, maxW) { const words = s.split(' '), out = []; let line = ''; words.forEach(w => { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }); out.push(line); return out; }

function drawTitle() {
  ctx.setTransform(S, 0, 0, S, 0, 0); ctx.imageSmoothingEnabled = false;
  const hl = Math.round(VH * 0.6);
  ['#7cc9f5', '#8fd3f8', '#a4dcfa', '#bbe5fb', '#d1eefc'].forEach((c, i) => R(ctx, c, 0, Math.round(hl * i / 5), VW, Math.ceil(hl / 5) + 1));
  disc(ctx, Math.round(VW * 0.82), Math.round(VH * 0.2), 10, '#ffe27a'); disc(ctx, Math.round(VW * 0.82), Math.round(VH * 0.2), 8, '#ffd23f');
  for (let i = 0; i < 4; i++) { const cx = ((i * 140 + anim * 6) % (VW + 80)) - 40, cy = 14 + i * 17 % 50; R(ctx, '#ffffff', Math.round(cx), cy, 34, 6); R(ctx, '#ffffff', Math.round(cx) + 6, cy - 4, 20, 4); R(ctx, '#dbeeff', Math.round(cx), cy + 5, 34, 1); }
  for (let y = hl; y < VH; y += T) for (let x = 0; x < VW; x += T) ctx.drawImage(spr.water[(Math.floor(anim * 1.6) + (x >> 4) + (y >> 4)) & 1], x, y);
  for (let x = 0; x < VW; x += T) { ctx.drawImage(spr.sand[(x >> 4) % 2], x, VH - T * 2); ctx.drawImage(spr.sand[(x >> 4) % 3], x, VH - T); }
  ctx.drawImage(spr.palm[0], 4, VH - T * 2 - 34); ctx.drawImage(spr.palm[1], VW - 30, VH - T * 2 - 34);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (logoImg.complete && logoImg.naturalWidth) {
    const sc = Math.min(W * 0.7 / logoImg.naturalWidth, H * 0.6 / logoImg.naturalHeight), lw = logoImg.naturalWidth * sc, lh = logoImg.naturalHeight * sc;
    ctx.imageSmoothingEnabled = true; ctx.drawImage(logoImg, (W - lw) / 2, H * 0.04 + Math.sin(anim * 2) * S, lw, lh); ctx.imageSmoothingEnabled = false;
  } else txt('Kampung Sagara', W / 2, H * 0.25, fs() * 3, '#fff', 'center');
  const bw = 66 * S, bh = 15 * S, gap = 8 * S, by = H * 0.76, x0 = W / 2 - (hasSave() ? bw + gap / 2 : bw / 2);
  if (hasSave()) {
    button('Lanjutkan', x0, by, bw, bh, startContinue, true);
    button('Mulai Baru', x0 + bw + gap, by, bw, bh, () => openMenu('Timpa data lama?', () => [{ label: 'Ya, mulai baru', fn: startNew }, { label: 'Batal' }]), false);
  } else button('Mulai Bermain', x0, by, bw, bh, startNew, true);
  txt('Phase 1  -  v0.1.0', W / 2, H - fs() * 1.6, Math.round(fs() * .8), '#143049', 'center', false);
}

function worldTint() {
  const hr = G.min / 60; if (hr < 17) return;
  const f = clamp((hr - 17) / 3, 0, 1), g2 = clamp((hr - 20) / 4, 0, 1);
  const r = Math.round(255 + (15 - 255) * f), g = Math.round(150 + (25 - 150) * f), b = Math.round(60 + (80 - 60) * f), a = 0.16 + (0.5 - 0.16) * f + 0.1 * g2;
  ctx.fillStyle = 'rgba(' + r + ',' + g + ',' + b + ',' + a.toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
}
function drawWorld() {
  let camX = MW * T > VW ? clamp(Math.round(P.x - VW / 2), 0, MW * T - VW) : -Math.round((VW - MW * T) / 2);
  let camY = MH * T > VH ? clamp(Math.round(P.y - 10 - VH / 2), 0, MH * T - VH) : -Math.round((VH - MH * T) / 2);
  ctx.fillStyle = '#17497a'; ctx.fillRect(0, 0, W, H);
  ctx.setTransform(S, 0, 0, S, -camX * S, -camY * S); ctx.imageSmoothingEnabled = false;
  const x0 = Math.max(0, Math.floor(camX / T)), x1 = Math.min(MW - 1, Math.floor((camX + VW) / T)), y0 = Math.max(0, Math.floor(camY / T)), y1 = Math.min(MH - 1, Math.floor((camY + VH) / T));
  const fr = Math.floor(anim * 1.6);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const g = ground[y][x]; let img;
    if (g === GRASS) img = spr.grass[gvar[y][x]]; else if (g === SAND) img = spr.sand[gvar[y][x] % 3]; else if (g === WATER) img = spr.water[(fr + x + y) & 1]; else if (g === PATH) img = spr.path; else img = spr.dock;
    const p = plotAt(x, y); if (p) img = p.s === 0 ? spr.plotEmpty : p.w ? spr.soilWet : spr.soil;
    ctx.drawImage(img, x * T, y * T);
    if (g === WATER && ground[y][x - 1] === SAND) { R(ctx, '#e8f6ff', x * T, y * T, 1 + ((fr + y) & 1), T); }
  }
  ctx.drawImage(spr.boat, BOAT.x * T, BOAT.y * T + Math.round(Math.sin(anim * 1.5)));
  const list = [];
  for (const s of statics) { if (s.sy < camY - 4 || s.y > camY + VH + 4 || s.x > camX + VW + 4 || s.x + s.img.width < camX - 4) continue; list.push(s); }
  for (const k in G.plots) { const p = G.plots[k]; if (p.s < 2) continue; const [tx, ty] = k.split(',').map(Number); list.push({ sy: ty * T + 12, img: spr.plant[p.s === 3 ? 2 : p.d >= 1 ? 1 : 0], x: tx * T, y: ty * T }); }
  npcs.forEach(n => list.push({ sy: n.y, img: n.spr[n.dir][0], x: n.x - 8, y: n.y - 17 }));
  list.push({ sy: P.y, img: spr.chars.player[P.dir][P.fr], x: Math.round(P.x) - 8, y: Math.round(P.y) - 17 });
  list.sort((a, b) => a.sy - b.sy);
  list.forEach(o => ctx.drawImage(o.img, o.x, o.y));
  if (fishing) {
    const f = fishing, sx = Math.round(P.x + DX[P.dir] * 5), sy = Math.round(P.y - 11), bx = f.tx * T + 8, by = f.ty * T + 8 + (f.phase === 'bite' ? 2 + Math.round(Math.sin(anim * 30)) : Math.round(Math.sin(anim * 3) * .8));
    for (let i = 0; i <= 24; i++) R(ctx, 'rgba(255,255,255,.85)', Math.round(sx + (bx - sx) * i / 24), Math.round(sy + (by - sy) * i / 24 + Math.sin(i / 24 * Math.PI) * 3), 1, 1);
    R(ctx, '#ffffff', bx - 1, by - 1, 3, 2); R(ctx, '#e24b4b', bx - 1, by - 2, 3, 1);
    R(ctx, 'rgba(255,255,255,.6)', bx - 4, by + 2, 9, 1);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  worldTint();
  if (G.min / 60 >= 17.5) {
    ctx.setTransform(S, 0, 0, S, -camX * S, -camY * S); const a = clamp((G.min / 60 - 17.5) / 1.5, 0, 0.95); ctx.globalAlpha = a; ctx.fillStyle = '#ffe08a';
    [[14, 48], [68, 48]].forEach(w => ctx.fillRect(HOUSE.x * T + w[0] + 2, HOUSE.y * T + w[1], 12, 10)); ctx.fillRect(WARUNG.x * T + 32, WARUNG.y * T + 46, 16, 18);
    ctx.globalAlpha = 1; ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  return [camX, camY];
}
function drawHUD() {
  const f = fs(), pad = 3 * S, lh = Math.round(f * 1.35), inv = G.inv, fishN = inv.teri + inv.tongkol + inv.kakap + inv.kerapu;
  const hh = String(Math.floor(G.min / 60) % 24).padStart(2, '0'), mm = String(Math.floor(G.min % 60)).padStart(2, '0');
  const lines = ['Hari ' + G.day + '   ' + hh + ':' + mm, money(G.money), 'Energi', 'Benih ' + inv.benih + '  Jagung ' + inv.jagung + '  Ikan ' + fishN, 'Misi: ' + objective()];
  ctx.font = 'bold ' + f + 'px "Courier New",monospace';
  const w = Math.min(W - pad * 4 - 20 * S, Math.max(...lines.map(l => ctx.measureText(l).width)) + pad * 2), h = lh * lines.length + pad * 2;
  panel(pad, pad, w, h);
  lines.forEach((l, i) => { if (i === 2) return; txt(l, pad * 2, pad * 1.5 + i * lh, f, i === 4 ? '#ffe27a' : '#fff'); });
  txt('Energi', pad * 2, pad * 1.5 + 2 * lh, f, '#fff');
  const bx = pad * 2 + ctx.measureText('Energi ').width, bw = 40 * S, bh = Math.round(f * .6), by = pad * 1.5 + 2 * lh + (f - bh) / 2;
  ctx.fillStyle = '#111'; ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4); ctx.fillStyle = G.energy > 30 ? '#4fd06a' : '#e24b4b'; ctx.fillRect(bx, by, bw * G.energy / 100, bh);
  // tombol menu
  const ms = 15 * S, mx = W - ms - pad, my = pad;
  panel(mx, my, ms, ms); for (let i = 0; i < 3; i++) { ctx.fillStyle = '#f3e2b0'; ctx.fillRect(mx + ms * .22, my + ms * (.27 + i * .2), ms * .56, Math.max(2, ms * .09)); }
  addBtn(mx, my, ms, ms, () => { inp.B = true; });
  // toast
  toasts.forEach((t, i) => { ctx.font = 'bold ' + f + 'px "Courier New",monospace'; const tw = Math.min(W - 10 * S, ctx.measureText(t.s).width + pad * 2); const y = H * 0.14 + i * (lh + pad * 1.6); ctx.globalAlpha = Math.min(1, t.t); panel(W / 2 - tw / 2, y, tw, lh + pad * .6); txt(t.s, W / 2, y + pad * .3, f, '#fff', 'center'); ctx.globalAlpha = 1; });
}
function drawControls(act) {
  const r = 17 * S, cx = W - r - 12 * S, cy = H - r - 10 * S;
  ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.lineWidth = Math.max(2, S * .6); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.stroke();
  txt('A', cx, cy - fs() * .55, fs() * 1.3, '#fff', 'center');
  addBtn(cx - r, cy - r, r * 2, r * 2, () => { inp.A = true; });
  if (act) { const f = fs(); ctx.font = 'bold ' + f + 'px "Courier New",monospace'; const tw = ctx.measureText(act.label).width + 6 * S; panel(cx - tw / 2, cy - r - f * 2.2, tw, f * 1.5); txt(act.label, cx, cy - r - f * 2.2 + f * .25, f, '#ffe27a', 'center'); }
  const jr = 16 * S, jx = joy.id !== null ? joy.cx : 28 * S, jy = joy.id !== null ? joy.cy : H - 28 * S;
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(jx, jy, jr, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.stroke();
  let kx = jx, ky = jy; if (joy.id !== null) { const dx = joy.x - joy.cx, dy = joy.y - joy.cy, d = Math.hypot(dx, dy) || 1, m = Math.min(d, jr); kx = jx + dx / d * m; ky = jy + dy / d * m; }
  ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.arc(kx, ky, jr * .45, 0, 7); ctx.fill();
}
function drawDialog() {
  const d = dlg, f = fs(), lh = Math.round(f * 1.4), pad = 4 * S, w = Math.min(W - 8 * S, 330 * S);
  addBtn(0, 0, W, H, () => { inp.A = true; });
  ctx.font = 'bold ' + f + 'px "Courier New",monospace';
  const line = d.lines[d.i], ls = wrap(line.slice(0, Math.floor(d.shown)), w - pad * 2), full = wrap(line, w - pad * 2), h = lh * (full.length + 1) + pad * 2, x = (W - w) / 2, y = H - h - 6 * S;
  panel(x, y, w, h, 'rgba(24,44,64,.94)');
  txt(d.name, x + pad, y + pad * .8, f, '#ffe27a');
  ls.forEach((l, i) => txt(l, x + pad, y + pad * .8 + lh * (i + 1), f, '#fff'));
  if (d.shown >= line.length && Math.floor(anim * 2) % 2 === 0) txt('v', x + w - pad * 2, y + h - lh - pad * .3, f, '#ffe27a');
}
function drawMenu() {
  const f = fs(), lh = Math.round(f * 2.2), pad = 4 * S, items = menu.items;
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, W, H); addBtn(0, 0, W, H, () => { });
  const pw = Math.min(W - 8 * S, 170 * S), ph = lh * items.length + f * 2.4 + pad, px = (W - pw) / 2, py = Math.max(2 * S, (H - ph) / 2);
  panel(px, py, pw, ph, 'rgba(24,44,64,.97)'); txt(menu.title, W / 2, py + pad * .8, f, '#ffe27a', 'center');
  items.forEach((it, i) => {
    const ry = py + f * 2.2 + i * lh, rx = px + pad, rw = pw - pad * 2, rh = lh - S * 1.5;
    ctx.fillStyle = i === menu.sel ? 'rgba(255,138,76,.9)' : 'rgba(255,255,255,.1)'; ctx.fillRect(rx, ry, rw, rh);
    txt(it.label, rx + pad, ry + (rh - f) / 2, f, it.disabled ? '#8899aa' : '#fff'); if (it.sub) txt(it.sub, rx + rw - pad, ry + (rh - f) / 2, f, it.disabled ? '#8899aa' : '#ffe27a', 'right');
    addBtn(rx, ry, rw, rh, () => { menu.sel = i; menuActivate(i); });
  });
}
function drawFishUI(cam) {
  const f = fishing, fz = fs();
  addBtn(0, 0, W, H, () => { inp.A = true; });
  if (f.phase === 'bite') txt('!', (P.x - cam[0]) * S, (P.y - 34 - cam[1]) * S, fz * 2.4, '#ff4040', 'center');
  if (f.phase === 'wait') txt('Menunggu ikan' + '.'.repeat(1 + Math.floor(anim * 2) % 3), W / 2, H * 0.14, fz, '#fff', 'center');
  if (f.phase === 'reel') {
    const bw = Math.min(W * 0.7, 160 * S), bh = 10 * S, bx = (W - bw) / 2, by = H * 0.72;
    panel(bx - 3 * S, by - fz * 2, bw + 6 * S, bh + fz * 2 + 3 * S); txt('Ketuk A di zona hijau!', W / 2, by - fz * 1.6, fz, '#fff', 'center');
    ctx.fillStyle = '#26485f'; ctx.fillRect(bx, by, bw, bh); ctx.fillStyle = '#4fd06a'; ctx.fillRect(bx + (f.zc - f.zw / 2) * bw, by, f.zw * bw, bh);
    ctx.fillStyle = '#fff'; ctx.fillRect(bx + f.pos * bw - S, by - S, 2 * S, bh + 2 * S);
  }
  if (f.phase === 'result') { ctx.font = 'bold ' + fz + 'px "Courier New",monospace'; const tw = Math.min(W - 8 * S, ctx.measureText(f.msg).width + 10 * S); panel(W / 2 - tw / 2, H * 0.3, tw, fz * 2); txt(f.msg, W / 2, H * 0.3 + fz * .5, fz, '#ffe27a', 'center'); }
}
function draw() {
  btns = []; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1;
  const bgTitle = mode === 'title' || (mode === 'menu' && menu && menu.bg === 'title');
  if (bgTitle) { drawTitle(); if (mode === 'menu') drawMenu(); return; }
  const cam = drawWorld();
  drawHUD();
  if (mode === 'play') drawControls(getAction());
  else if (mode === 'fish') drawFishUI(cam);
  else if (mode === 'dialog') drawDialog();
  else if (mode === 'menu') drawMenu();
  else if (mode === 'fade') {
    const a = fade.phase === 0 ? clamp(fade.t / 0.8, 0, 1) : 1 - clamp(fade.t / 0.8, 0, 1);
    ctx.fillStyle = 'rgba(5,10,25,' + a.toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
    if (a > .6) txt(fade.forced ? 'Kamu kelelahan dan tertidur...' : 'Selamat malam...', W / 2, H / 2 - fs() / 2, fs() * 1.3, '#fff', 'center');
  }
}

/* ================= INPUT & LOOP ================= */
function resize() {
  const dpr = window.devicePixelRatio || 1;
  W = cv.width = Math.max(2, Math.floor(window.innerWidth * dpr)); H = cv.height = Math.max(2, Math.floor(window.innerHeight * dpr));
  S = Math.max(2, Math.round(H / 200)); VW = Math.ceil(W / S); VH = Math.ceil(H / S);
}
function ptr(e) { return [e.clientX * (W / window.innerWidth), e.clientY * (H / window.innerHeight)]; }
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) { }
  const [x, y] = ptr(e);
  for (let i = btns.length - 1; i >= 0; i--) { const b = btns[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.fn(); return; } }
  if (mode === 'play' && x < W * 0.6 && joy.id === null) { joy.id = e.pointerId; joy.cx = joy.x = x; joy.cy = joy.y = y; }
});
cv.addEventListener('pointermove', e => {
  if (e.pointerId !== joy.id) return; const [x, y] = ptr(e); joy.x = x; joy.y = y;
  const dx = x - joy.cx, dy = y - joy.cy, d = Math.hypot(dx, dy), m = 16 * S; if (d > m) { joy.cx += dx * (d - m) / d; joy.cy += dy * (d - m) / d; }
});
const pend = e => { if (e.pointerId === joy.id) joy.id = null; };
cv.addEventListener('pointerup', pend); cv.addEventListener('pointercancel', pend);
cv.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); keys[k] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (!e.repeat) {
    if (k === 'e' || k === ' ' || k === 'enter' || k === 'z') inp.A = true;
    if (k === 'escape' || k === 'm') inp.B = true;
    if (mode === 'menu') { if (k === 'arrowup' || k === 'w') menuMove(-1); else if (k === 'arrowdown' || k === 's') menuMove(1); }
  }
});
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; joy.id = null; });
document.addEventListener('visibilitychange', () => { if (document.hidden && G && (mode === 'play' || mode === 'menu')) save(false); });
window.addEventListener('resize', resize);

let last = 0;
function frame(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
  update(dt); draw(); requestAnimationFrame(frame);
}
buildSprites(); buildMap(); resize();
if (typeof window !== 'undefined') window.__KS = { get G() { return G; }, get mode() { return mode; }, P, startNew, update, draw, getAction, inp, keys, fishing: () => fishing, nextDay, QUESTS };
requestAnimationFrame(frame);
})();
