'use strict';
/* Kampung Sagara - Phase 1 (v0.1.0)
   Game life-simulation pixel art desa pesisir Indonesia.
   Semua sprite digambar lewat kode, hanya logo yang berupa gambar. */
(() => {
const T = 16, MW = 96, MH = 72;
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

/* ================= ASSETS (pixel art dibuat dengan Codixel) ================= */
const SM = window.SPR_MANIFEST;
const spr = {}, imgs = {};
function slice(img, sx, sy, w, h) { const [c, g] = mk(w, h); g.drawImage(img, sx, sy, w, h, 0, 0, w, h); return c; }
function loadAssets(cb) {
  const names = [];
  for (let i = 0; i < 4; i++) names.push('grass' + i, 'water' + i);
  for (let i = 0; i < 3; i++) names.push('sand' + i, 'plant' + i, 'tree' + i);
  for (let i = 0; i < 2; i++) names.push('palm' + i);
  names.push('path', 'dock', 'soil', 'soilWet', 'plotEmpty', 'fenceH', 'fenceV', 'boat', 'warung', 'chars_player', 'f_jamur', 'f_bunga', 'f_kerang', 'scene1', 'scene2', 'scene3', 'scene4');
  Object.keys(SM.houses).forEach(k => { if (k !== 'warung') names.push('house_' + k); });
  SM.npcs.forEach(n => names.push('chars_' + n)); SM.fish.forEach(f => names.push('fish_' + f));
  let left = names.length;
  names.forEach(n => { const im = new Image(); const done = () => { if (--left === 0) cb(); }; im.onload = done; im.onerror = done; im.src = 'assets/sprites/' + n + '.png'; imgs[n] = im; });
}
function assemble() {
  const a = (p, n) => Array.from({ length: n }, (_, i) => imgs[p + i]);
  spr.grass = a('grass', 4); spr.sand = a('sand', 3); spr.water = a('water', 4); spr.plant = a('plant', 3); spr.tree = a('tree', 3); spr.palm = a('palm', 2);
  ['path', 'dock', 'soil', 'soilWet', 'plotEmpty', 'fenceH', 'fenceV', 'boat'].forEach(k => { spr[k] = imgs[k]; });
  spr.houses = {}; Object.keys(SM.houses).forEach(k => { spr.houses[k] = k === 'warung' ? imgs.warung : imgs['house_' + k]; });
  spr.forage = { jamur: imgs.f_jamur, bunga: imgs.f_bunga, kerang: imgs.f_kerang };
  spr.chars = {}; ['player'].concat(SM.npcs).forEach(n => { spr.chars[n] = [0, 1, 2, 3].map(d => [0, 1, 2].map(f => slice(imgs['chars_' + n], f * 18, d * 24, 18, 24))); });
}

/* ================= MAP ================= */
const GRASS = 0, SAND = 2, WATER = 3, PATH = 4, DOCK = 5;
const sandStart = y => 79 + Math.round(Math.sin(y * 0.45) * 1.3);
const waterStart = y => sandStart(y) + 4;
let ground, gvar, solid, part, statics = [], npcs = [], BOAT, glows = [], mmCv = null, clearing = [], reach = null, curDt = 0.016;
const DOORS = { home: [8, 7], shop: [21, 7] };
const BUILD = [
  { k: 'kayu', x: 6, y: 3, home: true }, { k: 'warung', x: 19, y: 4, shop: true }, { k: 'biru', x: 27, y: 3 },
  { k: 'hijau', x: 37, y: 3 }, { k: 'bata', x: 45, y: 3 }, { k: 'joglo', x: 55, y: 2 }, { k: 'panggung', x: 65, y: 3 }, { k: 'pantai', x: 73, y: 3 },
  { k: 'panggung', x: 15, y: 15 }, { k: 'joglo', x: 23, y: 15 }, { k: 'hijau', x: 33, y: 15 },
  { k: 'warung', x: 40, y: 15 }, { k: 'warung', x: 47, y: 15 }, { k: 'warung', x: 54, y: 15 },
  { k: 'biru', x: 62, y: 15 }, { k: 'pantai', x: 70, y: 15 },
  { k: 'hijau', x: 2, y: 22 }, { k: 'bata', x: 9, y: 23 }, { k: 'balai', x: 16, y: 24 }, { k: 'pantai', x: 26, y: 24 },
  { k: 'bata', x: 36, y: 24 }, { k: 'panggung', x: 46, y: 24 }, { k: 'joglo', x: 56, y: 24 }, { k: 'hijau', x: 66, y: 24 }, { k: 'pantai', x: 73, y: 24 },
  { k: 'hijau', x: 38, y: 33 }, { k: 'bata', x: 44, y: 33 }, { k: 'pantai', x: 52, y: 33 }, { k: 'biru', x: 59, y: 33 }, { k: 'panggung', x: 66, y: 33 },
  { k: 'pantai', x: 38, y: 41 }, { k: 'joglo', x: 45, y: 41 }, { k: 'hijau', x: 53, y: 41 }, { k: 'bata', x: 59, y: 41 }, { k: 'biru', x: 67, y: 41 }
];
const NPC_DEFS = [
  { id: 'joko', name: 'Pak Joko', t: [null, 12], dir: 2, loves: ['jagung'] }, { id: 'sari', name: 'Bu Sari', t: [22, 8], dir: 0, loves: ['jagung'] },
  { id: 'rina', name: 'Bu Rina', t: [19, 30], dir: 0, loves: ['bunga'], lines: ['Selamat pagi! Balai desa ini dipakai untuk rapat dan acara kampung.', 'Kalau energimu habis, beli nasi bungkus di warung Bu Sari.', 'Kampung kita makin ramai. Kabar baik akan segera diumumkan di balai ini!', 'Aku suka bunga liar. Kalau ada yang petik, aku senang sekali.'] },
  { id: 'dani', name: 'Pak Dani', t: [17, 22], dir: 0, loves: ['jagung'], lines: ['Aku Pak Dani, tukang kayu. Rumah panggung itu buatanku.', 'Kayu jati paling awet buat tiang rumah di pesisir.', 'Pasar di tengah kampung ramai kalau pagi, mampirlah.', 'Jagung rebus hangat itu favoritku sehabis kerja.'] },
  { id: 'lila', name: 'Mbak Lila', t: [44, 21], dir: 0, loves: ['bunga'], lines: ['Bunga segar! Petik saja bunga liar di padang rumput.', 'Hutan di selatan banyak jamur. Hati-hati jangan tersesat ya.', 'Pasar ini dulu cuma satu lapak, sekarang sudah tiga!', 'Bunga adalah hadiah terbaik, menurutku.'] },
  { id: 'rafi', name: 'Rafi', t: [67, 33], dir: 0, loves: ['kerang'], lines: ['Kak, kerang di pantai bisa dijual lho!', 'Aku mau jadi nelayan hebat seperti Pak Joko!', 'Ada dermaga lain di selatan. Ikannya lebih besar-besar!', 'Aku suka kerang. Cangkangnya bagus buat koleksi.'] },
  { id: 'wira', name: 'Kek Wira', t: [31, 57], dir: 2, loves: ['jamur'], lines: ['Hutan ini sudah kujaga puluhan tahun.', 'Kolam itu dalam. Ikan besar suka sembunyi di sana.', 'Jamur merah berbintik aman dikumpulkan, asal dijual dan jangan dimakan mentah.', 'Kalau ada jamur, kakek senang diberi.'] },
  { id: 'budi', name: 'Pak Budi', t: [74, 49], dir: 0, loves: ['kerang'], lines: ['Aku Pak Budi, pedagang ikan. Tangkapan terbaik selalu kubeli mahal.', 'Makin jauh lemparanmu, makin besar ikannya. Tahan A lebih lama!', 'Umpan udang bikin ikan langka lebih sering mendekat.', 'Kerang? Suka sekali, buat kaldu.'] },
  { id: 'ayu', name: 'Bu Ayu', t: [41, 38], dir: 0, loves: ['jamur'], lines: ['Aku bidan kampung. Jangan lupa makan teratur ya.', 'Kalau lelah, tidur di rumah. Energi pulih sampai penuh.', 'Jamur hutan bagus untuk ramuan, asal diolah benar.', 'Sehat itu mahal, jaga energimu.'] },
  { id: 'tono', name: 'Pak Tono', t: [23, 38], dir: 0, loves: ['jagung'], lines: ['Ladang besar ini warisan keluarga kami.', 'Siram tanaman tiap hari supaya tumbuh dalam tiga hari.', 'Jagung manis hasil kebunmu pasti enak!', 'Petani sejati bangun pagi dan tidur sore.'] },
  { id: 'nina', name: 'Nina', t: [55, 38], dir: 0, loves: ['bunga'], lines: ['Aku sekolah di balai desa, kelasnya di belakang.', 'Kak, aku suka bunga! Boleh minta satu?', 'Cita-citaku jadi guru seperti Bu Rina.', 'Ikan di kolam hutan bagus-bagus, tapi aku takut sendirian.'] },
  { id: 'hasan', name: 'Pak Hasan', t: [63, 38], dir: 0, loves: ['bunga'], lines: ['Assalamualaikum, Nak. Aku marbot di musala kampung.', 'Kampung ini rukun karena warganya saling bantu.', 'Bunga untuk hiasan musala? Terima kasih banyak.', 'Jangan lupa istirahat kalau sudah lelah bekerja.'] },
  { id: 'mira', name: 'Mbak Mira', t: [51, 21], dir: 0, loves: ['jamur'], lines: ['Warkop kecilku buka sore hari, kopinya mantap.', 'Kopi di warung Bu Sari bisa memulihkan energi cepat.', 'Aku lagi cari jamur untuk resep sup baru.', 'Pasar jadi ramai sejak ada pelanggan baru sepertimu.'] },
  { id: 'gani', name: 'Gani', t: [78, 17], dir: 2, loves: ['kerang'], lines: ['Aku tukang perahu. Perahu kecil di sana itu buatanku.', 'Laut tenang pagi hari, ikan lebih sering menggigit.', 'Pernah lihat ikan pari bercahaya? Kata orang ada di laut dalam.', 'Kerang cantik buat hiasan perahu!'] },
  { id: 'yuli', name: 'Bu Yuli', t: [38, 23], dir: 0, loves: ['jamur'], lines: ['Jamu segar! Pahit tapi menyehatkan.', 'Jamur hutan itu bahan ramuan yang bagus.', 'Minum jamu tiap pagi, badan jadi bugar.', 'Kamu orang baru ya? Selamat datang di Sagara.'] },
  { id: 'pakrt', name: 'Pak RT', t: [30, 23], dir: 0, loves: ['jagung'], lines: ['Selamat datang, warga baru! Aku Pak RT.', 'Kampung kita punya banyak tempat. Lihat peta mini di pojok kanan atas.', 'Rajin-rajinlah ngobrol dengan tetangga, nanti jadi akrab.', 'Jagung hasil kebun? Wah, boleh dong!'] }
];
function buildMap() {
  const r = rng(42);
  ground = []; gvar = []; solid = []; part = []; statics = []; glows = []; clearing = [];
  for (let y = 0; y < MH; y++) { ground.push([]); gvar.push([]); solid.push([]); part.push([]); clearing.push([]); for (let x = 0; x < MW; x++) { ground[y][x] = x >= waterStart(y) ? WATER : x >= sandStart(y) ? SAND : GRASS; gvar[y][x] = r() < .07 ? 2 : r() < .06 ? 3 : (r() * 2) | 0; solid[y][x] = false; part[y][x] = null; clearing[y][x] = false; } }
  const setP = (x, y) => { if (x >= 0 && y >= 0 && x < MW && y < MH && ground[y][x] !== WATER) ground[y][x] = PATH; };
  const hRoad = (y, x0, x1) => { for (let x = x0; x <= x1; x++) setP(x, y); };
  const vRoad = (x, y0, y1) => { for (let y = y0; y <= y1; y++) setP(x, y); };
  hRoad(13, 8, sandStart(13) - 1); vRoad(8, 8, 16); vRoad(21, 8, 13); vRoad(29, 8, 13);
  vRoad(21, 14, 22); vRoad(22, 14, 22); hRoad(22, 21, sandStart(22) - 1);
  hRoad(31, 2, sandStart(31) - 1); vRoad(24, 22, 52); vRoad(25, 22, 52);
  hRoad(39, 36, 75); hRoad(47, 38, 75); vRoad(37, 31, 47);
  vRoad(76, 32, 50); hRoad(50, 76, sandStart(50) - 1);
  for (let y = 13; y <= 14; y++) for (let x = sandStart(13); x <= waterStart(13) + 6; x++) ground[y][x] = DOCK;
  for (let y = 50; y <= 51; y++) for (let x = sandStart(50); x <= waterStart(50) + 8; x++) ground[y][x] = DOCK;
  for (let y = 46; y < MH - 2; y++) for (let x = 2; x < 60; x++) { const dx = (x - 27) / 12, dy = (y - 58) / 8; if (dx * dx + dy * dy < 1) clearing[y][x] = true; }
  for (let y = 50; y < 68; y++) for (let x = 12; x < 34; x++) { const d = Math.hypot(x - 21, y - 58); if (d < 3.6) ground[y][x] = WATER; else if (d < 4.8 && ground[y][x] === GRASS) ground[y][x] = SAND; }
  const addStatic = (img, x, y, sy, fade) => { statics.push({ img, x, y, sy, fade: !!fade, a: 1 }); };
  const tree = (tx, ty) => { if (solid[ty][tx]) return; solid[ty][tx] = true; part[ty][tx] = [4, 6, 12, 16]; addStatic(spr.tree[(tx * 7 + ty * 3) % 3], tx * T + 8 - SM.tree.ax, (ty + 1) * T - SM.tree.ay, (ty + 1) * T, true); };
  const palm = (tx, ty) => { if (solid[ty][tx]) return; solid[ty][tx] = true; part[ty][tx] = [5, 8, 11, 16]; addStatic(spr.palm[(tx + ty) % 2], tx * T + 8 - SM.palm.ax, (ty + 1) * T - SM.palm.ay, (ty + 1) * T, true); };
  BUILD.forEach(bd => {
    const m = SM.houses[bd.k]; bd.tw = Math.ceil((m.w - 2) / T); bd.th = Math.ceil((m.h - 2) / T); bd.fh = bd.th >= 5 ? 3 : 2;
    for (let y = bd.y + bd.th - bd.fh; y < bd.y + bd.th; y++) for (let x = bd.x; x < bd.x + bd.tw; x++) solid[y][x] = true;
    addStatic(spr.houses[bd.k], bd.x * T - 1, bd.y * T - 1, (bd.y + bd.th) * T - 1, true);
    const d = [bd.x + m.doorTile, bd.y + bd.th - 1]; if (bd.home) DOORS.home = d; if (bd.shop) DOORS.shop = d;
    m.glow.forEach(g => glows.push([bd.x * T + g[0], bd.y * T + g[1], g[2], g[3]]));
    if (!bd.home) { for (let y = d[1] + 1; y <= 48; y++) { if (solid[y][d[0]]) break; const was = ground[y][d[0]] === PATH; setP(d[0], y); if (was) break; } }
  });
  const fence = (tx, ty, v) => { if (solid[ty][tx]) return; solid[ty][tx] = true; part[ty][tx] = v ? [5, 0, 11, 16] : [0, 6, 16, 13]; addStatic(v ? spr.fenceV : spr.fenceH, tx * T, ty * T, ty * T + 12, false); };
  for (let x = 6; x <= 12; x++) { if (x !== 8) fence(x, 16, false); fence(x, 20, false); }
  for (let y = 17; y <= 19; y++) { fence(6, y, true); fence(12, y, true); }
  for (let x = 13; x <= 35; x++) { if (x !== 24 && x !== 25) { fence(x, 39, false); fence(x, 45, false); } }
  for (let y = 40; y <= 44; y++) { fence(13, y, true); fence(35, y, true); }
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const edge = x <= 1 || y <= 1 || y >= MH - 2; if (!edge) continue;
    if (ground[y][x] === GRASS && r() < .9) tree(x, y); else if (ground[y][x] === SAND && r() < .45) palm(x, y);
  }
  for (let y = 47; y < MH - 2; y++) for (let x = 2; x < 60; x++) {
    if (ground[y][x] !== GRASS || clearing[y][x] || solid[y][x]) continue;
    let nearP = false; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = ground[y + j] && ground[y + j][x + i]; if (a === PATH || a === DOCK) nearP = true; }
    if (!nearP && r() < .55) tree(x, y);
  }
  for (let y = 5; y < MH - 3; y += 4) { if ((y >= 11 && y <= 16) || (y >= 48 && y <= 53)) continue; const x = sandStart(y) + 1; if (!solid[y][x] && ground[y][x] === SAND) palm(x, y); }
  const nearPath = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = ground[y + j] && ground[y + j][x + i]; if (a === PATH || a === DOCK) return true; } return false; };
  const nearBuild = (x, y) => BUILD.some(b => x >= b.x - 2 && x <= b.x + b.tw + 1 && y >= b.y - 2 && y <= b.y + b.th + 1);
  let placed = 0, guard = 0;
  while (placed < 50 && guard++ < 4000) {
    const x = 3 + ((r() * (sandStart(10) - 6)) | 0), y = 3 + ((r() * 44) | 0);
    if (ground[y][x] !== GRASS || solid[y][x] || nearPath(x, y) || nearBuild(x, y)) continue;
    if (x >= 4 && x <= 14 && y >= 14 && y <= 22) continue;
    if (x >= 11 && x <= 37 && y >= 37 && y <= 47) continue;
    tree(x, y); placed++;
  }
  statics.sort((a, b) => a.sy - b.sy);
  BOAT = { x: waterStart(19) + 4, y: 19 };
  const freeNear = (tx, ty) => { for (let d = 0; d < 6; d++) for (let j = -d; j <= d; j++) for (let i = -d; i <= d; i++) { const x = tx + i, y = ty + j; if (x > 1 && y > 1 && x < MW - 2 && y < MH - 2 && !solid[y][x] && ground[y][x] !== WATER && ground[y][x] !== DOCK) return [x, y]; } return [tx, ty]; };
  npcs = NPC_DEFS.map(d => { const t = freeNear(d.t[0] == null ? sandStart(d.t[1]) + 1 : d.t[0], d.t[1]); return { id: d.id, name: d.name, lines: d.lines, loves: d.loves, x: t[0] * T + 8, y: t[1] * T + 14, dir: d.dir, spr: spr.chars[d.id] }; });
  const [mc, mg] = mk(MW, MH); const col = { 0: '#4f9d3a', 2: '#e8cf94', 3: '#2f7fc4', 4: '#b88b57', 5: '#8a5a2b' };
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { mg.fillStyle = col[ground[y][x]]; mg.fillRect(x, y, 1, 1); }
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (solid[y][x]) { mg.fillStyle = '#2d6a2f'; mg.fillRect(x, y, 1, 1); }
  BUILD.forEach(b => { mg.fillStyle = '#c2693a'; mg.fillRect(b.x, b.y + b.th - b.fh, b.tw, b.fh); });
  mmCv = mc;
  reach = Array.from({ length: MH }, () => new Array(MW).fill(false)); const q = [[8, 9]]; reach[9][8] = true;
  while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < MW && ny < MH && !reach[ny][nx] && !solid[ny][nx] && ground[ny][nx] !== WATER) { reach[ny][nx] = true; q.push([nx, ny]); } } }
}
function genForage(day) {
  const r = rng(1234 + day * 977), out = [], taken = {};
  const pick = (t, n, ok) => { let g = 0, c = 0; while (c < n && g++ < 2500) { const x = 3 + ((r() * (MW - 6)) | 0), y = 3 + ((r() * (MH - 6)) | 0), k = x + ',' + y; if (taken[k] || solid[y][x] || !reach[y][x] || !ok(x, y)) continue; taken[k] = 1; out.push({ x, y, t }); c++; } };
  const pathNear = (x, y) => ground[y][x] === PATH || ground[y][x] === DOCK;
  pick('jamur', 12, (x, y) => ground[y][x] === GRASS && y >= 47 && x < 60 && !pathNear(x, y));
  pick('bunga', 16, (x, y) => ground[y][x] === GRASS && y < 47 && !pathNear(x, y) && !(x >= 11 && x <= 37 && y >= 37 && y <= 47) && !(x >= 4 && x <= 14 && y >= 14 && y <= 22));
  pick('kerang', 14, (x, y) => ground[y][x] === SAND);
  return out;
}
function plotKeys() { const ks = []; for (let y = 17; y <= 19; y++) for (let x = 7; x <= 11; x++) ks.push(x + ',' + y); for (let y = 40; y <= 44; y++) for (let x = 14; x <= 34; x++) { if (x === 24 || x === 25) continue; ks.push(x + ',' + y); } return ks; }
function ensureG() {
  G.plots = G.plots || {}; plotKeys().forEach(k => { if (!G.plots[k]) G.plots[k] = { s: 0, d: 0, w: false }; });
  Object.keys(ITEMS).forEach(k => { if (G.inv[k] == null) G.inv[k] = 0; });
  G.st.talk = G.st.talk || {}; G.st.forage = G.st.forage || 0; G.st.rare = G.st.rare || 0; if (!G.forage) G.forage = genForage(G.day);
  G.rod = G.rod || 'bambu'; G.rods = G.rods || { bambu: true }; G.bait = G.bait || { cacing: 0, udang: 0 }; G.catch = G.catch || []; G.index = G.index || {}; G.fr = G.fr || {};
}
function tileBlocks(tx, ty, fx0, fy0, fx1, fy1) {
  if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return true;
  if (ground[ty][tx] === WATER) return true;
  const p = part[ty][tx];
  if (p) { const x0 = tx * T + p[0], y0 = ty * T + p[1], x1 = tx * T + p[2], y1 = ty * T + p[3]; return fx0 < x1 && fx1 > x0 && fy0 < y1 && fy1 > y0; }
  return solid[ty][tx];
}
function npcBlock(x, y) { return npcs.some(n => Math.abs(n.x - x) < 6 && Math.abs(n.y - y) < 4); }
function blocked(x, y) {
  const fx0 = x - 3, fx1 = x + 3, fy0 = y - 3, fy1 = y;
  for (let ty = Math.floor(fy0 / T); ty <= Math.floor((fy1 - 0.01) / T); ty++) for (let tx = Math.floor(fx0 / T); tx <= Math.floor((fx1 - 0.01) / T); tx++) if (tileBlocks(tx, ty, fx0, fy0, fx1, fy1)) return true;
  return npcBlock(x, y);
}

/* ================= STATE ================= */
const ITEMS = { benih: ['Benih Jagung', 0], jagung: ['Jagung', 18], teri: ['Ikan Teri', 6], tongkol: ['Ikan Tongkol', 14], kakap: ['Ikan Kakap', 25], kerapu: ['Ikan Kerapu', 60], sepatu: ['Sepatu Butut', 1], jamur: ['Jamur Hutan', 8], bunga: ['Bunga Liar', 5], kerang: ['Kerang', 10] };
const RARITY = [['Umum', '#d8dde6'], ['Tidak Umum', '#6fdc6f'], ['Langka', '#5aa9ff'], ['Epik', '#c27bff'], ['Legendaris', '#ffa63d'], ['Mitos', '#ff5f8a']];
const RW = [50, 28, 14, 6, 1.8, 0.25];
const FISHES = [
  { id: 'teri', n: 'Ikan Teri', r: 0, p: 6, z: 'sea', w: [.1, .4], spd: .5, err: .2 }, { id: 'bandeng', n: 'Bandeng', r: 0, p: 9, z: 'sea', w: [.5, 1.5], spd: .55, err: .25 },
  { id: 'tongkol', n: 'Tongkol', r: 1, p: 14, z: 'sea', w: [1, 4], spd: .7, err: .35 }, { id: 'kakap', n: 'Kakap Merah', r: 2, p: 25, z: 'sea', w: [2, 8], spd: .85, err: .45 },
  { id: 'kerapu', n: 'Kerapu', r: 3, p: 60, z: 'deep', w: [4, 18], spd: 1, err: .55 }, { id: 'tuna', n: 'Tuna Sirip Kuning', r: 3, p: 80, z: 'deep', w: [10, 40], spd: 1.1, err: .6 },
  { id: 'marlin', n: 'Marlin Biru', r: 4, p: 200, z: 'deep', w: [30, 120], spd: 1.3, err: .75 }, { id: 'pari', n: 'Pari Cahaya', r: 5, p: 600, z: 'deep', w: [20, 60], spd: 1.5, err: .85 },
  { id: 'mujair', n: 'Mujair', r: 0, p: 7, z: 'pond', w: [.3, 1.2], spd: .5, err: .2 }, { id: 'lele', n: 'Lele Besar', r: 1, p: 12, z: 'pond', w: [.8, 3], spd: .65, err: .3 },
  { id: 'gabus', n: 'Gabus Emas', r: 3, p: 70, z: 'pond', w: [1, 5], spd: 1, err: .55 }, { id: 'koi', n: 'Koi Legenda', r: 4, p: 240, z: 'pond', w: [2, 8], spd: 1.2, err: .7 },
  { id: 'sepatu', n: 'Sepatu Butut', r: 0, p: 1, z: 'any', w: [.2, .5], spd: .3, err: .1 }
];
const FISH_BY = {}; FISHES.forEach(f => { FISH_BY[f.id] = f; });
const MUTS = [{ n: 'Berkilau', m: 1.8, c: .04 }, { n: 'Raksasa', m: 1.5, c: .06 }, { n: 'Albino', m: 2.2, c: .015 }];
const RODS = { bambu: { n: 'Joran Bambu', ctl: 0, lure: 1, luck: 0, res: 0, price: 0 }, karbon: { n: 'Joran Karbon', ctl: .07, lure: 1.3, luck: .12, res: .2, price: 150 }, emas: { n: 'Joran Emas', ctl: .14, lure: 1.7, luck: .3, res: .45, price: 500 } };
const BAITS = { cacing: { n: 'Umpan Cacing', lure: .5, luck: 0, price: 10 }, udang: { n: 'Umpan Udang', lure: 0, luck: .35, price: 20 } };
let mode = 'title', G = null, P = { x: 0, y: 0, dir: 0, fr: 0, ft: 0, moving: false };
let anim = 0, muted = false, menu = null, dlg = null, fishing = null, fade = null, pendingEnd = false, toasts = [], btns = [], cs = null, holdA = false, zoneNow = '', zoneT = 0;
const inp = { A: false, B: false, tapX: null, tapY: null }, keys = {}, joy = { id: null, cx: 0, cy: 0, x: 0, y: 0 };
let logoImg = new Image(); logoImg.src = 'assets/logo.png';

function newGame() {
  G = { money: 30, energy: 100, day: 1, min: 360, inv: { benih: 0, jagung: 0, teri: 0, tongkol: 0, kakap: 0, kerapu: 0, sepatu: 0 }, plots: {}, qi: 0, st: { fish: 0, planted: 0, harvest: 0, sold: 0, joko: false, tip: 0, end: false } };
  ensureG();
  P.x = 8 * T + 8; P.y = 9 * T + 14; P.dir = 0; pendingEnd = false;
}
function hasSave() { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } }
function save(show) { if (!G) return; G.px = P.x; G.py = P.y; G.dir = P.dir; try { localStorage.setItem(KEY, JSON.stringify({ v: 1, G })); if (show) toast('Permainan tersimpan'); } catch (e) { if (show) toast('Gagal menyimpan'); } }
function loadGame() { try { const d = JSON.parse(localStorage.getItem(KEY)); if (!d || d.v !== 1 || !d.G || !d.G.plots) return false; G = d.G; ensureG(); P.x = G.px || 8 * T + 8; P.y = G.py || 9 * T + 14; P.dir = G.dir || 0; pendingEnd = false; return true; } catch (e) { return false; } }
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
const idxCount = () => Object.keys(G.index).filter(k => k !== 'sepatu').length;
const hearts = id => Math.min(5, Math.floor(((G.fr[id] || {}).p || 0) / 3));
const maxHearts = () => Math.max(0, ...Object.keys(G.fr).map(hearts));
const metCount = () => Object.keys(G.st.met || {}).length;
const QUESTS = [
  { t: 'Temui Pak Joko di dermaga', done: () => G.st.joko },
  { t: 'Tangkap 3 ikan di dermaga', prog: () => Math.min(G.st.fish, 3) + '/3', done: () => G.st.fish >= 3, reward: 10 },
  { t: 'Tanam 3 benih jagung di kebun', prog: () => Math.min(G.st.planted, 3) + '/3', done: () => G.st.planted >= 3 },
  { t: 'Panen 3 jagung (siram tiap hari)', prog: () => Math.min(G.st.harvest, 3) + '/3', done: () => G.st.harvest >= 3, reward: 10 },
  { t: 'Jual hasil di warung Bu Sari', prog: () => Math.min(G.st.sold, 50) + '/50', done: () => G.st.sold >= 50, reward: 20 },
  { t: 'Tidur di rumahmu', done: () => G.day >= 2 },
  { t: 'Beli Joran Karbon di warung', done: () => !!G.rods.karbon, reward: 20 },
  { t: 'Tangkap ikan Langka (biru) atau lebih', done: () => G.st.rare >= 1, reward: 50 },
  { t: 'Kenalan dengan 6 warga', prog: () => Math.min(metCount(), 6) + '/6', done: () => metCount() >= 6, reward: 30 },
  { t: 'Isi Buku Ikan dengan 6 jenis', prog: () => Math.min(idxCount(), 6) + '/6', done: () => idxCount() >= 6, reward: 100 },
  { t: 'Capai 3 hati dengan seorang warga', done: () => maxHearts() >= 3, reward: 60 }
];
const PHASE_END = {
  5: ['Selamat! Kamu menyelesaikan Phase 1.', 'Kamu sudah belajar memancing, bertani, berdagang, dan menjalani hari di kampung.', 'Phase 2 dimulai! Kampung makin luas, warga makin banyak, dan memancing jadi lebih seru.'],
  10: ['Phase 2 selesai! Kamu sudah akrab dengan warga dan punya Buku Ikan yang terisi.', 'Terima kasih sudah bermain. Phase 3 akan segera hadir!']
};
function checkQuest() {
  let guard = 0;
  while (G.qi < QUESTS.length && QUESTS[G.qi].done() && guard++ < 10) {
    const q = QUESTS[G.qi], i = G.qi; G.qi++; if (q.reward) G.money += q.reward;
    toast('Misi selesai: ' + q.t + (q.reward ? ' (+' + money(q.reward) + ')' : '')); sfx('ok');
    if (PHASE_END[i] && !G.st['pe' + i]) { G.st['pe' + i] = 1; pendingEnd = PHASE_END[i]; }
  }
}
const objective = () => G.qi < QUESTS.length ? QUESTS[G.qi].t + (QUESTS[G.qi].prog ? ' ' + QUESTS[G.qi].prog() : '') : 'Semua misi selesai! Bebas bermain';

/* ================= ACTIONS ================= */
function useEnergy(n) { if (G.energy < n) { toast('Terlalu lelah! Tidur atau makan dulu.'); sfx('bad'); return false; } G.energy -= n; return true; }
function say(name, lines, cb, id) { dlg = { name, lines, i: 0, shown: 0, cb, id, t: 0 }; mode = 'dialog'; }
function giftMenu(n) {
  const gifts = ['jagung', 'jamur', 'bunga', 'kerang'].filter(k => (G.inv[k] || 0) > 0);
  if (!gifts.length) { toast('Kamu belum punya barang untuk diberikan'); sfx('bad'); return; }
  openMenu('Hadiah untuk ' + n.name, () => gifts.filter(k => G.inv[k] > 0).map(k => ({ label: ITEMS[k][0] + ' x' + G.inv[k], sub: (n.loves || []).includes(k) ? 'Favorit!' : '', fn: () => { giveGift(n, k); } })).concat([{ label: 'Batal' }]));
}
function giveGift(n, k) {
  const fr = G.fr[n.id] || (G.fr[n.id] = { p: 0, d: 0, g: 0 });
  if (fr.g === G.day) { toast('Sudah diberi hadiah hari ini'); sfx('bad'); return; }
  fr.g = G.day; G.inv[k]--; const love = (n.loves || []).includes(k); fr.p += love ? 3 : 1;
  toast(love ? n.name + ' sangat suka! (+3)' : n.name + ' berterima kasih (+1)'); sfx('coin'); checkQuest();
}
function talk(n) {
  G.st.met = G.st.met || {}; G.st.met[n.id] = 1;
  const fr = G.fr[n.id] || (G.fr[n.id] = { p: 0, d: 0, g: 0 });
  if (fr.d !== G.day) { fr.d = G.day; fr.p++; if (fr.p % 3 === 0) toast(n.name + ' makin akrab denganmu!'); }
  if (n.lines) { const i = G.st.talk[n.id] || 0; G.st.talk[n.id] = i + 1; say(n.name, [n.lines[i % n.lines.length]], () => checkQuest(), n.id); return; }
  if (n.id === 'joko') {
    if (!G.st.joko) {
      G.st.joko = true; G.inv.benih += 5;
      say('Pak Joko', ['Eh, orang baru ya? Selamat datang di Kampung Sagara!', 'Aku Pak Joko, nelayan sini. Berdiri di dermaga, hadap laut, TAHAN tombol A lalu lepas untuk melempar. Makin lama ditahan, makin jauh dan makin besar ikannya.', 'Saat tanda seru muncul, ketuk tombol yang muncul berkali-kali. Lalu TAHAN A untuk menggerakkan bar hijau supaya ikan tetap di dalamnya.', 'Nih, 5 benih jagung buatmu. Cangkul tanah di kebun dekat rumahmu, tanam, lalu siram tiap hari. Hasilnya jual di warung Bu Sari. Semangat!'], () => { toast('Dapat 5 Benih Jagung'); sfx('coin'); checkQuest(); }, 'joko');
    } else {
      const tips = ['Ikan langka suka di laut dalam. Lemparan sempurna (bar penuh) juga membantu.', 'Joran yang lebih bagus bikin bar hijau lebih lebar. Cek warung Bu Sari.', 'Jangan lupa tidur. Kalau energi habis, nanti pingsan di jalan.', 'Jagung butuh 3 hari disiram sebelum bisa dipanen.', 'Kolam di hutan selatan isinya ikan yang beda dengan laut.'];
      say('Pak Joko', [tips[G.st.tip++ % tips.length]], () => checkQuest(), 'joko');
    }
  } else {
    say('Bu Sari', [G.st.sari ? 'Mau belanja apa, Nak?' : 'Selamat datang di Warung Bu Sari! Benih, kopi, nasi bungkus, joran dan umpan ada semua. Hasil tangkapan dan panen juga Ibu beli.'], () => { G.st.sari = true; openShop(); }, 'sari');
  }
}
const sellValue = () => Object.keys(ITEMS).reduce((s, k) => s + (k === 'benih' ? 0 : (G.inv[k] || 0) * ITEMS[k][1]), 0) + G.catch.reduce((s, c) => s + c.price, 0);
function buy(k, price) { if (G.money < price) { toast('Uangmu kurang'); sfx('bad'); return true; } G.money -= price; G.inv[k]++; sfx('coin'); toast('Beli ' + ITEMS[k][0]); return true; }
function eat(price, en, name) { if (G.money < price) { toast('Uangmu kurang'); sfx('bad'); return true; } if (G.energy >= 100) { toast('Kamu masih kenyang'); return true; } G.money -= price; G.energy = Math.min(100, G.energy + en); sfx('ok'); toast(name + ' enak! Energi +' + en); return true; }
function sellAll() { const v = sellValue(); if (!v) return true; Object.keys(ITEMS).forEach(k => { if (k !== 'benih') G.inv[k] = 0; }); G.catch = []; G.money += v; G.st.sold += v; sfx('coin'); toast('Terjual! +' + money(v)); checkQuest(); return true; }
function buyRod(k) { const r = RODS[k]; if (G.rods[k]) { G.rod = k; toast(r.n + ' dipakai'); sfx('blip'); return true; } if (G.money < r.price) { toast('Uangmu kurang'); sfx('bad'); return true; } G.money -= r.price; G.rods[k] = true; G.rod = k; sfx('catch'); toast('Beli ' + r.n + '!'); checkQuest(); return true; }
function buyBait(k) { const b = BAITS[k]; if (G.money < b.price) { toast('Uangmu kurang'); sfx('bad'); return true; } G.money -= b.price; G.bait[k] += 5; sfx('coin'); toast('+5 ' + b.n); return true; }
function openShop() {
  openMenu('Warung Bu Sari', () => [
    { label: 'Benih Jagung', sub: money(5), fn: () => buy('benih', 5) },
    { label: 'Kopi Kampung (+25 energi)', sub: money(8), fn: () => eat(8, 25, 'Kopi') },
    { label: 'Nasi Bungkus (+50 energi)', sub: money(15), fn: () => eat(15, 50, 'Nasi bungkus') },
    { label: 'Jual semua hasil', sub: money(sellValue()), disabled: sellValue() === 0, fn: sellAll }
  ].concat(Object.keys(RODS).filter(k => k !== 'bambu').map(k => ({ label: RODS[k].n + (G.rods[k] ? (G.rod === k ? ' (dipakai)' : ' (pakai)') : ''), sub: G.rods[k] ? '' : money(RODS[k].price), fn: () => buyRod(k) })))
    .concat([{ label: 'Umpan Cacing x5 (punya ' + G.bait.cacing + ')', sub: money(BAITS.cacing.price), fn: () => buyBait('cacing') }, { label: 'Umpan Udang x5 (punya ' + G.bait.udang + ')', sub: money(BAITS.udang.price), fn: () => buyBait('udang') }, { label: 'Tutup' }]));
}
function fishIndex() {
  openMenu('Buku Ikan', () => FISHES.filter(f => f.id !== 'sepatu').map(f => { const e = G.index[f.id]; return { label: e ? f.n : '???', sub: e ? 'x' + e.n + '  maks ' + e.max + ' kg' : RARITY[f.r][0], fn: () => true }; }).concat([{ label: 'Tutup' }]));
}
function askSleep() { openMenu('Tidur sekarang?', () => [{ label: 'Tidur (lanjut ke hari berikutnya)', fn: () => startFade(false) }, { label: 'Nanti saja' }]); }
function startFade(forced) { fade = { t: 0, phase: 0, forced }; mode = 'fade'; }
function nextDay(forced) {
  Object.values(G.plots).forEach(p => { if (p.s === 2 && p.w) { p.d++; if (p.d >= 3) p.s = 3; } p.w = false; });
  G.day++; G.forage = genForage(G.day); G.min = 360; G.energy = forced ? 60 : 100; P.x = 8 * T + 8; P.y = 9 * T + 14; P.dir = 0;
  save(false); checkQuest(); toast('Hari ' + G.day + ' dimulai' + (forced ? ' (kamu ketiduran di jalan...)' : ''));
}
function startFish(tx, ty) {
  if (G.energy < 2) { toast('Terlalu lelah! Tidur atau makan dulu.'); sfx('bad'); return; }
  fishing = { phase: 'charge', t: 0, power: 0, pd: 1, tx, ty }; mode = 'fish';
}
function castLine(f) {
  const rod = RODS[G.rod], sx = Math.floor(P.x / T), sy = Math.floor((P.y - 4) / T), dist = 2 + Math.round(f.power * 9);
  let last = 0;
  for (let i = 1; i <= dist; i++) { const x = sx + DX[P.dir] * i, y = sy + DY[P.dir] * i; if (x < 0 || y < 0 || x >= MW || y >= MH) break; if (ground[y][x] === WATER) last = i; }
  if (!last) { toast('Lemparanmu tidak sampai air. Tahan A lebih lama.'); sfx('bad'); fishing = null; mode = 'play'; return; }
  if (!useEnergy(2)) { fishing = null; mode = 'play'; return; }
  f.lx = sx + DX[P.dir] * last; f.ly = sy + DY[P.dir] * last; f.depth = last; f.perfect = f.power >= 0.88;
  f.zone = Math.hypot(f.lx - 21, f.ly - 58) < 7 ? 'pond' : last >= 6 ? 'deep' : 'sea';
  let bl = 0, bk = 0;
  if (G.bait.udang > 0) { G.bait.udang--; bk = BAITS.udang.luck; toast('Umpan udang dipakai'); } else if (G.bait.cacing > 0) { G.bait.cacing--; bl = BAITS.cacing.lure; toast('Umpan cacing dipakai'); }
  f.luck = rod.luck + bk + (f.perfect ? 0.1 : 0); f.lure = rod.lure * (1 + bl) * (f.perfect ? 1.3 : 1);
  f.phase = 'fly'; f.t = 0; sfx('splash'); if (f.perfect) toast('Lemparan sempurna!');
}
function pickFish(zone, depth, luck) {
  const c = FISHES.filter(f => (f.z === zone || f.z === 'any' || (zone === 'deep' && f.z === 'sea')) && !(zone === 'deep' && f.id === 'sepatu'));
  const w = c.map(f => { let v = f.id === 'sepatu' ? 3 : RW[f.r] * (1 + luck * f.r * 1.5); if (zone === 'deep' && f.r >= 3) v *= 2; if (depth >= 9 && f.r >= 4) v *= 2; return v; });
  let v = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < c.length; i++) { v -= w[i]; if (v <= 0) return c[i]; }
  return c[0];
}
function rollCatch(fi) {
  let w = fi.w[0] + (fi.w[1] - fi.w[0]) * Math.pow(Math.random(), 1.6), mut = null;
  for (const m of MUTS) if (Math.random() < m.c) { mut = m; break; }
  if (mut && mut.n === 'Raksasa') w *= 1.4;
  const k = (w - fi.w[0]) / (fi.w[1] - fi.w[0] + 0.001);
  return { id: fi.id, w: Math.round(w * 10) / 10, mut: mut ? mut.n : null, price: Math.max(1, Math.round(fi.p * (0.6 + 0.9 * Math.min(1.4, k)) * (mut ? mut.m : 1))) };
}
function newShake(f) { f.sx = 0.28 + Math.random() * 0.44; f.sy = 0.34 + Math.random() * 0.3; f.st = 0; }
function startReel(f) {
  const rod = RODS[G.rod], fi = f.fish;
  f.phase = 'reel'; f.t = 0; f.fp = 0.5; f.ftar = 0.5; f.ft = 0.4; f.bw = clamp(0.2 + rod.ctl - fi.r * 0.012, 0.1, 0.45); f.bp = 0.5; f.bv = 0; f.prog = 0.3; f.timer = 22; sfx('ok');
}
function finishCatch(f) {
  const c = f.catch, fi = FISH_BY[c.id]; G.catch.push(c);
  const first = !G.index[c.id], e = G.index[c.id] || (G.index[c.id] = { n: 0, max: 0 }); e.n++; e.max = Math.max(e.max, c.w);
  if (c.id !== 'sepatu') { G.st.fish++; if (fi.r >= 2) G.st.rare++; }
  f.phase = 'result'; f.t = 0; f.ok = true; f.first = first; sfx(fi.r >= 3 ? 'catch' : 'ok'); checkQuest();
}
function failFish(f, msg) { f.phase = 'result'; f.t = 0; f.ok = false; f.msg = msg; sfx('bad'); }
function updateFish(dt) {
  const f = fishing, rod = RODS[G.rod]; f.t += dt;
  if (inp.B && f.phase !== 'result') { mode = 'play'; fishing = null; return; }
  const tap = inp.A;
  if (f.phase === 'charge') {
    if (holdA) { f.power += f.pd * dt * 0.85; if (f.power >= 1) { f.power = 1; f.pd = -1; } if (f.power <= 0) { f.power = 0; f.pd = 1; } }
    else if (f.t > 0.2) castLine(f);
  } else if (f.phase === 'fly') {
    if (f.t >= 0.5) { f.phase = 'wait'; f.t = 0; f.wait = (1.4 + Math.random() * 3.2) / f.lure; f.fish = pickFish(f.zone, f.depth, f.luck); f.catch = rollCatch(f.fish); }
  } else if (f.phase === 'wait') {
    if (tap) failFish(f, 'Terlalu cepat! Umpan terlepas.');
    else if (f.t >= f.wait) { f.phase = 'shake'; f.t = 0; f.need = 3 + (f.fish.r >= 3 ? 1 : 0) + (f.fish.r >= 5 ? 1 : 0); f.done = 0; newShake(f); sfx('alert'); }
  } else if (f.phase === 'shake') {
    f.st += dt; let hit = false;
    if (tap) hit = inp.tapX == null ? true : Math.hypot(inp.tapX - f.sx * W, inp.tapY - f.sy * H) < 20 * S;
    if (hit) { f.done++; sfx('blip'); if (f.done >= f.need) startReel(f); else newShake(f); }
    else if (f.st > 1.7) failFish(f, 'Ikannya kabur...');
  } else if (f.phase === 'reel') {
    const fi = f.fish; f.ft -= dt;
    if (f.ft <= 0) { f.ftar = 0.05 + Math.random() * 0.9; f.ft = (0.5 + Math.random()) / (0.6 + fi.err); }
    const d = f.ftar - f.fp, sp = 0.18 + fi.spd * 0.28; f.fp += Math.sign(d) * Math.min(Math.abs(d), sp * dt);
    f.fp = clamp(f.fp + (Math.random() - 0.5) * fi.err * 0.7 * dt, 0.02, 0.98);
    f.bv = clamp(f.bv + (holdA ? 2.6 : -2.6) * dt, -0.75, 0.75); f.bp += f.bv * dt;
    if (f.bp < f.bw / 2) { f.bp = f.bw / 2; f.bv = Math.max(0, f.bv); } if (f.bp > 1 - f.bw / 2) { f.bp = 1 - f.bw / 2; f.bv = Math.min(0, f.bv); }
    f.inside = Math.abs(f.fp - f.bp) <= f.bw / 2;
    f.prog += (f.inside ? 0.26 * (1 - fi.r * 0.03) : -(0.17 - rod.res * 0.1 + fi.r * 0.02)) * dt; f.timer -= dt;
    if (f.prog >= 1) finishCatch(f); else if (f.prog <= 0 || f.timer <= 0) failFish(f, 'Ikannya lolos...');
  } else if (f.phase === 'result') { if ((f.t > 0.8 && tap) || f.t > 3.4) { mode = 'play'; fishing = null; } }
}
function plotAt(tx, ty) { return G.plots[tx + ',' + ty]; }
function getAction() {
  const tx = Math.floor(P.x / T) + DX[P.dir], ty = Math.floor((P.y - 4) / T) + DY[P.dir];
  for (const n of npcs) { const dx = n.x - P.x, dy = n.y - P.y; if (Math.hypot(dx, dy) < 22 && dx * DX[P.dir] + dy * DY[P.dir] >= 0) return { label: 'Bicara', run: () => talk(n) }; }
  if (tx === DOORS.home[0] && ty === DOORS.home[1]) return { label: 'Tidur', run: askSleep };
  if (tx === DOORS.shop[0] && ty === DOORS.shop[1]) return { label: 'Belanja', run: openShop };
  const fi = G.forage.findIndex(f => f.x === tx && f.y === ty);
  if (fi >= 0) return { label: 'Ambil', run: () => { const f = G.forage.splice(fi, 1)[0]; G.inv[f.t]++; G.st.forage++; sfx('coin'); toast('Dapat ' + ITEMS[f.t][0]); } };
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
  openMenu('Jeda', () => [{ label: 'Lanjutkan' }, { label: 'Simpan permainan', fn: () => { save(true); } }, { label: 'Suara: ' + (muted ? 'MATI' : 'HIDUP'), fn: () => { muted = !muted; return true; } }, { label: 'Buku Ikan', fn: fishIndex }, { label: 'Putar ulang cutscene', fn: () => { csStart(true); } }, { label: 'Keluar ke menu utama', fn: () => { save(true); mode = 'title'; } }]);
}
function startNew() { newGame(); menu = null; csStart(); }
function startContinue() { if (loadGame()) { mode = 'play'; toast('Selamat datang kembali!'); } else startNew(); }

/* ================= CUTSCENE ================= */
const CUT = [
  { img: 'scene1', n: 24, fps: 6, pan: [0, 1], lines: ['Fajar menyingsing di atas laut Sagara.', 'Perahu kecil ini membawamu menjauh dari hiruk-pikuk kota.'] },
  { img: 'scene2', n: 12, fps: 4, pan: [1, 0], lines: ['Di kejauhan, atap-atap kampung mulai terlihat.', 'Tempat baru. Awal yang baru.'] },
  { img: 'scene3', n: 8, fps: 3, pan: [0.4, 0.4], lines: ['Pak Joko: Hoi! Kamu yang baru datang dari kota itu, ya?', 'Pak Joko: Selamat datang di Kampung Sagara! Rumah kayu dekat kebun itu sudah menunggumu.'] },
  { img: 'scene4', n: 1, fps: 1, pan: [0, 1], lines: ['Sebuah rumah kayu di dekat kebun. Mulai hari ini, itu rumahmu.', 'Hari baru di Kampung Sagara pun dimulai.'] }
];
function parseLine(s) { const m = s.match(/^([A-Za-z ]{2,14}): (.*)$/); return m ? { name: m[1], text: m[2] } : { name: '', text: s }; }
function csStart() { cs = { i: 0, l: 0, shown: 0, wait: 0, t: 0, fade: 1, out: false, end: false }; mode = 'cutscene'; }
function csFinish() { cs = null; mode = 'play'; toast('Temui Pak Joko di dermaga'); sfx('ok'); save(false); }
function csLineDone() { const sc = CUT[cs.i]; cs.l++; cs.shown = 0; cs.wait = 0; if (cs.l >= sc.lines.length) cs.out = true; }
function csUpdate(dt, a) {
  cs.t += dt;
  if (cs.end) { cs.fade = Math.max(0, cs.fade - dt * 1.4); if (a && cs.t > 1.2) csFinish(); return; }
  if (cs.out) { cs.fade = Math.min(1, cs.fade + dt / 0.6); if (cs.fade >= 1) { cs.out = false; cs.i++; cs.l = 0; cs.t = 0; cs.shown = 0; cs.wait = 0; if (cs.i >= CUT.length) { cs.end = true; cs.t = 0; } } return; }
  cs.fade = Math.max(0, cs.fade - dt / 0.6);
  const ln = parseLine(CUT[cs.i].lines[cs.l]).text;
  if (cs.shown < ln.length) cs.shown = Math.min(ln.length, cs.shown + dt * 30); else cs.wait += dt;
  if (a) { if (cs.shown < ln.length) cs.shown = ln.length; else csLineDone(); }
  else if (cs.wait > 2.8) csLineDone();
}
function drawCutscene() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#08080e'; ctx.fillRect(0, 0, W, H);
  const f = fs(), pad = 4 * S;
  if (cs.end) {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#17497a'); g.addColorStop(1, '#2a8fc4'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const r = rng(5); for (let i = 0; i < 34; i++) { const x = r() * W, y = r() * H * 0.6, tw = (Math.sin(cs.t * 2 + i) + 1) / 2; ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.6 * tw).toFixed(2) + ')'; ctx.fillRect(Math.round(x), Math.round(y), S, S); }
    if (logoImg.complete && logoImg.naturalWidth) {
      const e = 1 - Math.pow(1 - clamp(cs.t / 1.2, 0, 1), 3), sc = Math.min(W * 0.7 / logoImg.naturalWidth, H * 0.66 / logoImg.naturalHeight) * (0.9 + 0.1 * e), lw = logoImg.naturalWidth * sc, lh = logoImg.naturalHeight * sc;
      ctx.globalAlpha = e; ctx.imageSmoothingEnabled = true; ctx.drawImage(logoImg, (W - lw) / 2, (H - lh) / 2 - H * 0.04, lw, lh); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1;
    }
    if (cs.t > 1.2 && Math.floor(cs.t * 1.6) % 2 === 0) txt('Ketuk untuk memulai', W / 2, H * 0.88, f, '#fff', 'center');
    addBtn(0, 0, W, H, () => { inp.A = true; });
    ctx.fillStyle = 'rgba(8,8,14,' + cs.fade.toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); return;
  }
  const sc = CUT[cs.i], im = imgs[sc.img], fw = 192, fh = 108, barH = Math.round(H * 0.1), ay = barH, ah = H - barH * 2;
  const prog = clamp(cs.t / (sc.lines.length * 5.5), 0, 1), scale = Math.max(W / fw, ah / fh) * (1 + 0.07 * prog), dw = fw * scale, dh = fh * scale;
  const fr = Math.floor(cs.t * sc.fps) % sc.n, py = sc.pan[0] + (sc.pan[1] - sc.pan[0]) * prog, dy = dh > ah ? -(dh - ah) * py : (ah - dh) / 2;
  ctx.save(); ctx.beginPath(); ctx.rect(0, ay, W, ah); ctx.clip();
  ctx.drawImage(im, fr * fw, 0, fw, fh, (W - dw) / 2, ay + dy, dw, dh);
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.62); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.4)'); ctx.fillStyle = vg; ctx.fillRect(0, ay, W, ah);
  ctx.restore();
  // teks bergaya dialog
  const ln = parseLine(sc.lines[Math.min(cs.l, sc.lines.length - 1)]), w = Math.min(W - 8 * S, 330 * S), lh = Math.round(f * 1.4);
  ctx.font = 'bold ' + f + 'px "Courier New",monospace';
  const full = wrap(ln.text, w - pad * 2), part = wrap(ln.text.slice(0, Math.floor(cs.shown)), w - pad * 2), h = lh * (full.length + (ln.name ? 1 : 0)) + pad * 1.6, x = (W - w) / 2, y = H - barH - h - 3 * S;
  if (!cs.out) {
    panel(x, y, w, h, 'rgba(14,24,40,.9)'); if (ln.name) txt(ln.name, x + pad, y + pad * .6, f, '#ffe27a');
    part.forEach((l, i) => txt(l, x + pad, y + pad * .6 + lh * (i + (ln.name ? 1 : 0)), f, '#fff'));
    if (cs.shown >= ln.text.length && Math.floor(anim * 2) % 2 === 0) txt('v', x + w - pad * 2, y + h - lh - pad * .2, f, '#ffe27a');
  }
  addBtn(0, 0, W, H, () => { inp.A = true; });
  const bw = 40 * S, bh = 11 * S; button('Lewati >>', W - bw - 4 * S, 2 * S, bw, bh, csFinish, false);
  ctx.fillStyle = 'rgba(8,8,14,' + cs.fade.toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
}

function zoneName(tx, ty) {
  if (ground[ty] && (ground[ty][tx] === WATER || tx >= sandStart(ty) - 1)) return 'Pantai Sagara';
  if (tx >= 11 && tx <= 37 && ty >= 37 && ty <= 47) return 'Ladang Sagara';
  if (ty >= 47) return tx < 62 ? 'Hutan Sagara' : 'Pesisir Selatan';
  if (ty >= 32) return 'Perumahan Timur';
  if (ty >= 23) return tx >= 14 && tx <= 32 ? 'Balai Desa' : 'Perumahan Selatan';
  if (ty >= 14) return tx >= 34 ? 'Pasar Sagara' : 'Kampung Sagara';
  return tx >= 35 ? 'Perumahan Utara' : 'Kampung Sagara';
}
/* ================= UPDATE ================= */
function update(dt) {
  anim += dt; curDt = dt;
  toasts.forEach(t => t.t -= dt); toasts = toasts.filter(t => t.t > 0);
  const a = inp.A, b = inp.B;
  if (mode === 'title') { if (a) { if (hasSave()) startContinue(); else startNew(); } }
  else if (mode === 'menu') { if (a) menuActivate(menu.sel); else if (b) closeMenu(); }
  else if (mode === 'dialog') {
    const d = dlg, len = d.lines[d.i].length;
    if (d.shown < len) d.shown = Math.min(len, d.shown + dt * 45);
    if (a) { if (d.shown < len) d.shown = len; else { sfx('blip'); d.i++; d.shown = 0; if (d.i >= d.lines.length) { dlg = null; mode = 'play'; if (d.cb) d.cb(); } } }
  }
  else if (mode === 'cutscene') csUpdate(dt, a);
  else if (mode === 'fish') updateFish(dt);
  else if (mode === 'fade') {
    fade.t += dt;
    if (fade.phase === 0 && fade.t >= 0.8) { nextDay(fade.forced); fade.phase = 1; fade.t = 0; }
    else if (fade.phase === 1 && fade.t >= 0.8) { fade = null; mode = 'play'; }
  }
  else if (mode === 'play') {
    if (pendingEnd) { const L = pendingEnd; pendingEnd = false; save(false); say('Kampung Sagara', L); return; }
    G.min += dt / 0.7;
    if (G.min >= 1440) { startFade(true); return; }
    if (b) { pauseMenu(); return; }
    { const zn = zoneName(Math.floor(P.x / T), Math.floor(P.y / T)); if (zn !== zoneNow) { zoneNow = zn; zoneT = 3.4; } zoneT = Math.max(0, zoneT - dt); }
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
  inp.A = false; inp.B = false; inp.tapX = null; inp.tapY = null;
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
  for (let y = hl; y < VH; y += T) for (let x = 0; x < VW; x += T) ctx.drawImage(spr.water[(Math.floor(anim * 2) + (x >> 4) + (y >> 4)) & 3], x, y);
  for (let x = 0; x < VW; x += T) { ctx.drawImage(spr.sand[(x >> 4) % 2], x, VH - T * 2); ctx.drawImage(spr.sand[(x >> 4) % 3], x, VH - T); }
  ctx.drawImage(spr.palm[0], 4, VH - T * 2 - SM.palm.ay + 6); ctx.drawImage(spr.palm[1], VW - SM.palm.w + 2, VH - T * 2 - SM.palm.ay + 6);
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
  txt('Phase 2  -  v0.4.0', W / 2, H - fs() * 1.6, Math.round(fs() * .8), '#143049', 'center', false);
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
  const fr = Math.floor(anim * 2);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const g = ground[y][x]; let img;
    if (g === GRASS) img = spr.grass[gvar[y][x]]; else if (g === SAND) img = spr.sand[gvar[y][x] % 3]; else if (g === WATER) img = spr.water[(fr + x + y) & 3]; else if (g === PATH) img = spr.path; else img = spr.dock;
    const p = plotAt(x, y); if (p) img = p.s === 0 ? spr.plotEmpty : p.w ? spr.soilWet : spr.soil;
    ctx.drawImage(img, x * T, y * T);
    if (g === WATER && ground[y][x - 1] === SAND) { R(ctx, '#e8f6ff', x * T, y * T, 1 + ((fr + y) & 1), T); }
  }
  ctx.drawImage(spr.boat, BOAT.x * T - SM.boat.ox, BOAT.y * T - SM.boat.oy + Math.round(Math.sin(anim * 1.5)));
  const list = [];
  for (const s of statics) { if (s.sy < camY - 4 || s.y > camY + VH + 4 || s.x > camX + VW + 4 || s.x + s.img.width < camX - 4) continue; list.push(s); }
  for (const k in G.plots) { const p = G.plots[k]; if (p.s < 2) continue; const [tx, ty] = k.split(',').map(Number); list.push({ sy: ty * T + 12, img: spr.plant[p.s === 3 ? 2 : p.d >= 1 ? 1 : 0], x: tx * T, y: ty * T }); }
  G.forage.forEach(f => { if (f.x * T > camX - T && f.x * T < camX + VW && f.y * T > camY - T && f.y * T < camY + VH) list.push({ sy: f.y * T + 10, img: spr.forage[f.t], x: f.x * T, y: f.y * T }); });
  npcs.forEach(n => list.push({ sy: n.y, img: n.spr[n.dir][0], x: n.x - 9, y: n.y - 23 }));
  list.push({ sy: P.y, img: spr.chars.player[P.dir][P.fr], x: Math.round(P.x) - 9, y: Math.round(P.y) - 23 });
  list.forEach(o => { if (o.fade) { const w = o.img.width, h = o.img.height, inside = P.x > o.x - 4 && P.x < o.x + w + 4 && P.y - 22 < o.y + h && P.y > o.y, target = (inside && P.y < o.sy) ? 0.38 : 1; o.a += (target - o.a) * Math.min(1, curDt * 10); } });
  list.sort((a, b) => a.sy - b.sy);
  list.forEach(o => { if (o.fade && o.a < 0.995) { ctx.globalAlpha = o.a; ctx.drawImage(o.img, o.x, o.y); ctx.globalAlpha = 1; } else ctx.drawImage(o.img, o.x, o.y); });
  if (fishing && fishing.lx != null) {
    const f = fishing, sx = Math.round(P.x + DX[P.dir] * 5), sy = Math.round(P.y - 12); let bx = f.lx * T + 8, by = f.ly * T + 8;
    if (f.phase === 'fly') { const u = clamp(f.t / 0.5, 0, 1); bx = sx + (bx - sx) * u; by = sy + (by - sy) * u - Math.sin(u * Math.PI) * 20; }
    else by += (f.phase === 'shake' || f.phase === 'reel') ? 1 + Math.round(Math.sin(anim * 30)) : Math.round(Math.sin(anim * 3) * .8);
    for (let i = 0; i <= 28; i++) { const u = i / 28; R(ctx, 'rgba(255,255,255,.85)', Math.round(sx + (bx - sx) * u), Math.round(sy + (by - sy) * u + Math.sin(u * Math.PI) * 3), 1, 1); }
    R(ctx, '#ffffff', bx - 1, by - 1, 3, 2); R(ctx, '#e24b4b', bx - 1, by - 2, 3, 1);
    if (f.phase !== 'fly') { const rr = 3 + Math.floor((anim * 4) % 3) * 2; R(ctx, 'rgba(255,255,255,.55)', bx - rr, by + 2, rr * 2 + 1, 1); }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  worldTint();
  if (G.min / 60 >= 17.5) {
    ctx.setTransform(S, 0, 0, S, -camX * S, -camY * S); const a = clamp((G.min / 60 - 17.5) / 1.5, 0, 0.95); ctx.globalAlpha = a; ctx.fillStyle = '#ffe08a';
    glows.forEach(g => ctx.fillRect(g[0], g[1], g[2], g[3]));
    ctx.globalAlpha = 1; ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  return [camX, camY];
}
function frameBox(x, y, w, h, fill) {
  const b = Math.max(2, Math.round(S * .7));
  ctx.fillStyle = '#6b2e08'; ctx.fillRect(x - b, y - b, w + 2 * b, h + 2 * b); ctx.fillStyle = '#e8731a'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#f7b25c'; ctx.fillRect(x, y, w, Math.max(1, Math.round(b * .6)));
  if (fill) { ctx.fillStyle = fill; ctx.fillRect(x + b * 1.6, y + b * 1.6, w - b * 3.2, h - b * 3.2); }
}
const HEART = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
function drawHeart(x, y, u, on) { HEART.forEach((row, j) => { for (let i = 0; i < 7; i++) if (row[i] === '1') { ctx.fillStyle = on ? '#e8404f' : '#b9b3a6'; ctx.fillRect(x + i * u, y + j * u, u, u); } }); }
function drawHUD() {
  const f = fs(), pad = 3 * S, inv = G.inv, k = Math.max(1, Math.round(S / 2)), rh = f * 1.5;
  const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'], MON = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const dn = G.day - 1, hr = G.min / 60, hh = String(Math.floor(hr) % 24).padStart(2, '0'), mm = String(Math.floor(G.min % 60)).padStart(2, '0');
  const rows = [(dn % 28 + 1) + ' ' + MON[Math.floor(dn / 28) % 12] + ' Thn ' + (Math.floor(dn / 336) + 1), hh + ':' + mm, money(G.money)];
  ctx.font = 'bold ' + f + 'px "Courier New",monospace';
  const tw = Math.max(...rows.map(r => ctx.measureText(r).width)) + pad * 2, th = rh * 3 + pad * 1.6, sk = rh * 2.2, w = sk + tw + pad * 3, x0 = pad * 1.5, y0 = pad * 1.5 + rh * 1.2;
  // tab hari
  const dw = ctx.measureText(DAYS[dn % 7]).width + pad * 3; frameBox(x0 + pad, y0 - rh * 1.15, dw, rh * 1.1, '#efe2c2'); txt(DAYS[dn % 7], x0 + pad + dw / 2, y0 - rh * 1.15 + (rh * 1.1 - f) / 2, f, '#3a2616', 'center', false);
  frameBox(x0, y0, w, th + rh * 1.5 + pad);
  const skyc = hr < 17 ? '#7cc9f5' : hr < 19.5 ? '#f2a36b' : '#2a2f6b'; ctx.fillStyle = skyc; ctx.fillRect(x0 + pad, y0 + pad, sk, sk * 1.15); ctx.fillStyle = hr < 17 ? '#ffe27a' : '#f7f2e0'; ctx.beginPath(); ctx.arc(x0 + pad + sk * .5, y0 + pad + sk * .45, sk * .16, 0, 7); ctx.fill();
  rows.forEach((r, i) => { const ry = y0 + pad + i * (rh + pad * .3); ctx.fillStyle = '#fff3d6'; ctx.fillRect(x0 + pad * 2 + sk, ry, tw, rh); txt(r, x0 + pad * 3 + sk, ry + (rh - f) / 2, f, '#3a2616', 'left', false); });
  const ey = y0 + th + pad * .4, ew = w - pad * 2; ctx.fillStyle = '#2a1a10'; ctx.fillRect(x0 + pad, ey, ew, rh); ctx.fillStyle = G.energy > 30 ? '#4fd06a' : '#e24b4b'; ctx.fillRect(x0 + pad + 2, ey + 2, (ew - 4) * G.energy / 100, rh - 4);
  txt(Math.round(G.energy) + '%', x0 + pad + ew / 2, ey + (rh - f) / 2, f, '#fff', 'center');
  const fishN = G.catch.length + inv.teri + inv.tongkol + inv.kakap + inv.kerapu;
  const invt = 'Benih ' + inv.benih + '  Jagung ' + inv.jagung + '  Ikan ' + fishN + '  Temuan ' + (inv.jamur + inv.bunga + inv.kerang), iw = Math.min(ctx.measureText(invt).width + pad * 2, W - pad * 6 - MW * k);
  frameBox(x0, ey + rh + pad * 1.2, iw, rh * 1.15, '#fff3d6'); txt(invt, x0 + pad, ey + rh + pad * 1.2 + (rh * 1.15 - f) / 2, f, '#3a2616', 'left', false);
  // tombol menu + peta mini
  const ms = 15 * S, mx = W - ms - pad, my = pad * 1.5;
  frameBox(mx, my, ms, ms, '#e8731a'); for (let i = 0; i < 3; i++) { ctx.fillStyle = '#fff3d6'; ctx.fillRect(mx + ms * .22, my + ms * (.27 + i * .2), ms * .56, Math.max(2, ms * .09)); }
  addBtn(mx, my, ms, ms, () => { inp.B = true; });
  { const mw = MW * k, mh = MH * k, x1 = W - mw - pad * 1.5, y1 = my + ms + pad * 1.8; frameBox(x1 - 2, y1 - 2, mw + 4, mh + 4, null); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = .93; ctx.drawImage(mmCv, x1, y1, mw, mh); ctx.globalAlpha = 1;
    ctx.fillStyle = Math.floor(anim * 3) % 2 ? '#ffffff' : '#ff4d4d'; ctx.fillRect(x1 + (P.x / T) * k - k, y1 + (P.y / T) * k - k * 1.5, k * 2.4, k * 2.4); }
  // banner area + misi
  if (zoneT > 0) { const a = clamp(zoneT / 0.6, 0, 1), bw = Math.max(60 * S, ctx.measureText(zoneNow).width + pad * 6), bx = (W - bw) / 2; ctx.globalAlpha = a; frameBox(bx, pad * 1.5, bw, rh * 1.3, '#d8c89a'); txt(zoneNow.toUpperCase(), W / 2, pad * 1.5 + (rh * 1.3 - f) / 2, f, '#3a2616', 'center', false); ctx.globalAlpha = 1; }
  txt(objective(), W / 2, pad * 1.5 + rh * 1.3 + pad * 1.4, Math.round(f * 1.05), '#ffffff', 'center');
  toasts.forEach((t, i) => { ctx.font = 'bold ' + f + 'px "Courier New",monospace'; const tw2 = Math.min(W - 10 * S, ctx.measureText(t.s).width + pad * 2), y = H * 0.24 + i * (rh * 1.2 + pad); ctx.globalAlpha = Math.min(1, t.t); frameBox(W / 2 - tw2 / 2, y, tw2, rh * 1.1, '#fff3d6'); txt(t.s, W / 2, y + (rh * 1.1 - f) / 2, f, '#3a2616', 'center', false); ctx.globalAlpha = 1; });
}
function drawControls(act) {
  const r = 17 * S, cx = W - r - 12 * S, cy = H - r - 10 * S;
  ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.lineWidth = Math.max(2, S * .6); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.stroke();
  txt('A', cx, cy - fs() * .55, fs() * 1.3, '#fff', 'center');
  addBtn(cx - r, cy - r, r * 2, r * 2, () => { inp.A = true; holdA = true; });
  if (act) { const f = fs(); ctx.font = 'bold ' + f + 'px "Courier New",monospace'; const tw = ctx.measureText(act.label).width + 6 * S; panel(cx - tw / 2, cy - r - f * 2.2, tw, f * 1.5); txt(act.label, cx, cy - r - f * 2.2 + f * .25, f, '#ffe27a', 'center'); }
  const jr = 16 * S, jx = joy.id !== null ? joy.cx : 28 * S, jy = joy.id !== null ? joy.cy : H - 28 * S;
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(jx, jy, jr, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.stroke();
  let kx = jx, ky = jy; if (joy.id !== null) { const dx = joy.x - joy.cx, dy = joy.y - joy.cy, d = Math.hypot(dx, dy) || 1, m = Math.min(d, jr); kx = jx + dx / d * m; ky = jy + dy / d * m; }
  ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.arc(kx, ky, jr * .45, 0, 7); ctx.fill();
}
function drawDialog() {
  const d = dlg, f = fs(), lh = Math.round(f * 1.4), pad = 4 * S; d.t += curDt;
  addBtn(0, 0, W, H, () => { inp.A = true; });
  const img = d.id && imgs['portrait_' + d.id], hasP = !!(img && img.naturalWidth), npc = d.id && npcs.find(n => n.id === d.id);
  const bw = hasP ? Math.min(W * 0.5, 280 * S) : Math.min(W - 8 * S, 330 * S), bx = hasP ? Math.max(3 * S, W * 0.5 - bw * 0.62) : (W - bw) / 2;
  ctx.font = 'bold ' + f + 'px "Courier New",monospace';
  const line = d.lines[d.i], full = wrap(line, bw - pad * 2), part = wrap(line.slice(0, Math.floor(d.shown)), bw - pad * 2);
  const bh = Math.max(lh * 3, lh * full.length) + pad * 2 + (npc && npc.loves ? f * 1.9 : 0), by = H - bh - 5 * S;
  frameBox(bx, by, bw, bh, '#fffaf0');
  if (d.name) { const nw = ctx.measureText(d.name).width + pad * 3; frameBox(bx + pad, by - f * 1.7, nw, f * 1.6, '#ffffff'); txt(d.name, bx + pad * 2.5, by - f * 1.7 + (f * 1.6 - f) / 2, f, '#3a2616', 'left', false); }
  part.forEach((l, i) => txt(l, bx + pad, by + pad * .8 + lh * i, f, '#3a2616', 'left', false));
  if (d.shown >= line.length && Math.floor(anim * 2) % 2 === 0) txt('v', bx + bw - pad * 2 - (hasP ? W * 0.06 : 0), by + bh - lh - (hasP ? f * 1.6 : 0), f, '#e8731a', 'center', false);
  if (hasP) {
    const ph = H * 0.78, pw = ph * img.naturalWidth / img.naturalHeight, slide = Math.max(0, 1 - d.t / 0.25), px = W - pw - 2 * S + slide * pw * .4;
    ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1 - slide * .6; ctx.drawImage(img, px, H - ph + Math.sin(anim * 2) * S * .5, pw, ph); ctx.globalAlpha = 1;
  }
  {
    const ty = by + bh - f * 1.75, th = f * 1.5;
    if (npc && npc.loves) {
      ctx.font = 'bold ' + f + 'px "Courier New",monospace'; const w1 = ctx.measureText('Hint hadiah').width + pad * 2.4, w2 = ctx.measureText('Beri hadiah').width + pad * 2.4;
      frameBox(bx + pad, ty, w1, th, null); txt('Hint hadiah', bx + pad + w1 / 2, ty + (th - f) / 2, f, '#fff', 'center'); addBtn(bx + pad, ty, w1, th, () => { toast(npc.name + ' suka ' + ITEMS[npc.loves[0]][0]); sfx('blip'); });
      frameBox(bx + pad * 1.6 + w1, ty, w2, th, null); txt('Beri hadiah', bx + pad * 1.6 + w1 + w2 / 2, ty + (th - f) / 2, f, '#fff', 'center'); addBtn(bx + pad * 1.6 + w1, ty, w2, th, () => { dlg = null; mode = 'play'; giftMenu(npc); });
      const u = Math.max(2, Math.round(S * .8)), hx = bx + bw - 5 * 8 * u - pad;
      for (let i = 0; i < 5; i++) drawHeart(hx + i * 8 * u, ty + (th - 6 * u) / 2, u, i < hearts(d.id));
    }
  }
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
  const f = fishing, fz = fs(), rod = RODS[G.rod];
  addBtn(0, 0, W, H, (x, y) => { inp.A = true; holdA = true; inp.tapX = x; inp.tapY = y; });
  const bw = Math.min(W * 0.7, 190 * S), bh = 9 * S, bx = (W - bw) / 2, by = H * 0.78;
  if (f.phase === 'charge') {
    frameBox(bx - 3 * S, by - fz * 2.4, bw + 6 * S, bh + fz * 2.4 + 3 * S, '#fff3d6'); txt('Tahan A, lepas untuk melempar', W / 2, by - fz * 2.0, fz, '#3a2616', 'center', false);
    ctx.fillStyle = '#2a1a10'; ctx.fillRect(bx, by, bw, bh); ctx.fillStyle = '#4fd06a'; ctx.fillRect(bx + bw * 0.88, by, bw * 0.12, bh); ctx.fillStyle = '#ffd23f'; ctx.fillRect(bx, by, bw * f.power * 0.88 < bw * 0.88 ? bw * f.power : bw * 0.88, bh * 0.0 + bh);
    ctx.fillStyle = f.power >= 0.88 ? '#4fd06a' : '#ffb03a'; ctx.fillRect(bx, by, bw * f.power, bh); ctx.fillStyle = '#4fd06a'; ctx.fillRect(bx + bw * 0.88, by, bw * 0.12, bh * 0.3);
    ctx.fillStyle = '#fff'; ctx.fillRect(bx + bw * f.power - S, by - S, 2 * S, bh + 2 * S);
  }
  if (f.phase === 'wait') txt('Menunggu ikan' + '.'.repeat(1 + Math.floor(anim * 2) % 3), W / 2, H * 0.14, fz, '#fff', 'center');
  if (f.phase === 'shake') {
    const cx = f.sx * W, cy = f.sy * H, r = 13 * S, u = 1 - f.st / 1.7;
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(cx, cy, r * (1 + u * .6), 0, 7); ctx.fill();
    ctx.fillStyle = '#e8731a'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.lineWidth = Math.max(2, S * .8); ctx.strokeStyle = '#fff'; ctx.stroke();
    txt('!', cx, cy - fz * .75, fz * 1.8, '#fff', 'center');
    txt('Ketuk tombol! ' + f.done + '/' + f.need, W / 2, H * 0.14, fz, '#ffe27a', 'center');
  }
  if (f.phase === 'reel') {
    const fi = f.fish, tw = Math.min(W * 0.8, 230 * S), th = 9 * S, tx = (W - tw) / 2, ty = H * 0.72;
    frameBox(tx - 4 * S, ty - fz * 2.4, tw + 8 * S, th + fz * 2.4 + 12 * S, '#2b3a4a'); txt('TAHAN A untuk menggerakkan bar hijau', W / 2, ty - fz * 1.9, fz, '#fff', 'center');
    ctx.fillStyle = '#1b2733'; ctx.fillRect(tx, ty, tw, th); ctx.fillStyle = f.inside ? '#5fe07a' : '#3f9a5a'; ctx.fillRect(tx + (f.bp - f.bw / 2) * tw, ty, f.bw * tw, th);
    const im = imgs['fish_' + fi.id]; if (im && im.naturalWidth) { const iw = th * 2.2, ih = iw * im.naturalHeight / im.naturalWidth; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, tx + f.fp * tw - iw / 2, ty + th / 2 - ih / 2, iw, ih); }
    const py = ty + th + 3 * S; ctx.fillStyle = '#1b2733'; ctx.fillRect(tx, py, tw, 4 * S); ctx.fillStyle = f.prog > .3 ? '#ffd23f' : '#e24b4b'; ctx.fillRect(tx, py, tw * clamp(f.prog, 0, 1), 4 * S);
  }
  if (f.phase === 'result') {
    const cw = Math.min(W - 8 * S, 150 * S), ch = f.ok ? fz * 7.4 : fz * 3, cx = (W - cw) / 2, cy = H * 0.28;
    frameBox(cx, cy, cw, ch, '#fffaf0');
    if (!f.ok) txt(f.msg, W / 2, cy + (ch - fz) / 2, fz, '#7a3b1c', 'center', false);
    else {
      const c = f.catch, fi = FISH_BY[c.id], im = imgs['fish_' + c.id];
      if (im && im.naturalWidth) { const iw = Math.min(cw * .5, 40 * S), ih = iw * im.naturalHeight / im.naturalWidth; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, W / 2 - iw / 2, cy + fz * .5 + Math.sin(anim * 4) * S * .5, iw, ih); }
      txt((c.mut ? c.mut + ' ' : '') + fi.n, W / 2, cy + fz * 3.3, fz * 1.1, '#3a2616', 'center', false);
      txt(RARITY[fi.r][0].toUpperCase(), W / 2, cy + fz * 4.5, fz, RARITY[fi.r][1], 'center');
      txt(c.w + ' kg   ' + money(c.price) + (f.first ? '   BARU!' : ''), W / 2, cy + fz * 5.7, fz, '#7a3b1c', 'center', false);
    }
  }
}
function draw() {
  btns = []; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1;
  if (mode === 'cutscene') { drawCutscene(); return; }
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
  for (let i = btns.length - 1; i >= 0; i--) { const b = btns[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.fn(x, y); return; } }
  if (mode === 'play' && x < W * 0.6 && joy.id === null) { joy.id = e.pointerId; joy.cx = joy.x = x; joy.cy = joy.y = y; }
});
cv.addEventListener('pointermove', e => {
  if (e.pointerId !== joy.id) return; const [x, y] = ptr(e); joy.x = x; joy.y = y;
  const dx = x - joy.cx, dy = y - joy.cy, d = Math.hypot(dx, dy), m = 16 * S; if (d > m) { joy.cx += dx * (d - m) / d; joy.cy += dy * (d - m) / d; }
});
const pend = e => { if (e.pointerId === joy.id) joy.id = null; holdA = false; };
cv.addEventListener('pointerup', pend); cv.addEventListener('pointercancel', pend);
cv.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); keys[k] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (!e.repeat) {
    if (k === 'e' || k === ' ' || k === 'enter' || k === 'z') { inp.A = true; holdA = true; }
    if (k === 'escape' || k === 'm') inp.B = true;
    if (mode === 'menu') { if (k === 'arrowup' || k === 'w') menuMove(-1); else if (k === 'arrowdown' || k === 's') menuMove(1); }
  }
});
window.addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys[k] = false; if (k === 'e' || k === ' ' || k === 'enter' || k === 'z') holdA = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; joy.id = null; holdA = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden && G && (mode === 'play' || mode === 'menu')) save(false); });
window.addEventListener('resize', resize);

let last = 0;
function frame(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
  update(dt); draw(); requestAnimationFrame(frame);
}
resize();
window.__KS = { setHold: v => { holdA = v; }, FISHES, RODS, hearts, giveGift, talkTo: id => talk(npcs.find(n => n.id === id)), get npcs() { return npcs; }, get dlg() { return dlg; }, get G() { return G; }, get mode() { return mode; }, get cs() { return cs; }, P, startNew, update, draw, getAction, inp, keys, fishing: () => fishing, nextDay, QUESTS, csFinish, ready: () => !!spr.grass, map: () => ({ ground, solid, BUILD, DOORS, MW, MH, npcs, statics }) };
loadAssets(() => { assemble(); buildMap(); requestAnimationFrame(frame); });
})();
