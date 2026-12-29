// Baut die sichtbare Welt aus data/world.json. Einheiten: Meter, x = Ost, z = Süd.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { wahrzeichen, EIGENBAU } from './wahrzeichen.js';
import { zaeune } from './zaun.js';
import { raumGlas } from './raum.js';
import { laubTextur, baumTeile, DECKUNG } from './baum.js';
import { spiegelt, pbrVon } from './effekte.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
// Gemeinsame Werte für alle Materialien: Nacht 0..1 (Fensterlicht), Wind (Laub, Gras), Nässe 0..1 (Straße)
export const UMWELT = { nacht: { value: 0 }, wind: { value: 0 }, zeit: { value: 0 }, nass: { value: 0 } };
export const wiegen = (s, staerke) => { s.uniforms.uZeit = UMWELT.zeit; s.uniforms.uWind = UMWELT.wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uZeit,uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>
  #ifdef USE_INSTANCING
  { vec3 wp=(instanceMatrix*vec4(position,1.)).xyz; float h=${staerke}; transformed.x+=sin(uZeit*1.7+wp.x*.35+wp.z*.2)*h*uWind+sin(uZeit*4.3+wp.x*1.9+wp.y*2.)*h*.35*uWind; transformed.z+=cos(uZeit*1.3+wp.z*.4)*h*.7*uWind; }
  #endif`); };
const nassMat = m => { m.onBeforeCompile = s => { s.uniforms.uNass = UMWELT.nass; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNass;').replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  { float pf=smoothstep(.30,.62,sin(vMapUv.x*1.9+sin(vMapUv.y*1.3))*.25+sin(vMapUv.y*2.3+vMapUv.x*.7)*.25+.4); roughnessFactor=mix(roughnessFactor,mix(.42,.07,pf),uNass); diffuseColor.rgb*=1.-.45*uNass; }`); }; return m; };
export function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296); }

// ---------- Texturen ----------
function canvasTex(size, draw, { srgb = true, repeat = true } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; return t;
}
function noise(g, s, base, amp, seed = 1) {
  const r = rng(seed), im = g.createImageData(s, s);
  const low = Array.from({ length: 17 * 17 }, r);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const u = x / s * 16, v = y / s * 16, i = u | 0, j = v | 0, a = u - i, b = v - j;
    const L = (p, q) => low[(q % 16) * 17 + p % 16];
    const n = (L(i, j) * (1 - a) + L(i + 1, j) * a) * (1 - b) + (L(i, j + 1) * (1 - a) + L(i + 1, j + 1) * a) * b;
    const q = base + ((n - .5) * .9 + (r() - .5)) * amp, k = (y * s + x) * 4;
    im.data[k] = im.data[k + 1] = im.data[k + 2] = q; im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0);
}
function textures() {
  const T = {};
  T.plaster = canvasTex(256, (g, s) => noise(g, s, 240, 12, 3));
  T.plasterB = canvasTex(256, (g, s) => noise(g, s, 128, 60, 4), { srgb: false });
  T.asphalt = canvasTex(512, (g, s) => {
    noise(g, s, 214, 38, 5); const r = rng(9);
    g.strokeStyle = 'rgba(60,60,60,.35)'; for (let i = 0; i < 5; i++) { g.beginPath(); let x = r() * s, y = r() * s; g.moveTo(x, y); for (let k = 0; k < 14; k++) g.lineTo(x += (r() - .5) * 40, y += (r() - .3) * 26); g.stroke(); }
  });
  // Straßenbelag: feines Korn, helle und dunkle Steinchen, wenige Flickstellen
  T.strasse = canvasTex(1024, (g, s) => { noise(g, s, 206, 16, 15); const r = rng(29); for (let i = 0; i < 26000; i++) { const v = r() < .5 ? 120 + r() * 50 : 225 + r() * 30; g.fillStyle = `rgba(${v | 0},${v | 0},${v * .98 | 0},.55)`; g.fillRect(r() * s, r() * s, 1 + r() * 2, 1 + r() * 2); } g.fillStyle = 'rgba(95,95,98,.16)'; g.fillRect(120, 300, 210, 150); g.strokeStyle = 'rgba(40,40,42,.4)'; g.lineWidth = 1.5; for (let i = 0; i < 3; i++) { g.beginPath(); let x = r() * s, y = r() * s; g.moveTo(x, y); for (let k = 0; k < 16; k++) g.lineTo(x += (r() - .5) * 26, y += r() * 34); g.stroke(); } });
  const pave = (col) => (g, s) => {
    const r = rng(12), n = 8, q = s / n; g.fillStyle = col ? '#8f8b84' : '#333'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < n; y++) for (let x = -1; x < n; x++) { const v = 200 + r() * 45 | 0; g.fillStyle = col ? `rgb(${v},${v - 4},${v - 12})` : `rgb(${v},${v},${v})`; g.fillRect((x + (y % 2) / 2) * q + 1.5, y * q + 1.5, q - 3, q - 3); if (x === -1 && y % 2) g.fillRect((n - .5) * q + 1.5, y * q + 1.5, q, q - 3); }
  };
  T.pave = canvasTex(256, pave(1)); T.paveB = canvasTex(256, pave(0), { srgb: false });
  // Biberschwanz-/Ziegeldeckung: 8 x 8 Ziegel pro 2 m
  const tile = (col) => (g, s) => {
    const r = rng(21), n = 8, q = s / n; g.fillStyle = col ? '#6b6460' : '#000'; g.fillRect(0, 0, s, s);
    for (let y = n; y >= -1; y--) for (let x = -1; x <= n; x++) {
      const px = (x + (y & 1) / 2) * q, py = y * q, v = 195 + (Math.sin(((x + n) % n) * 12.9 + ((y + n) % n) * 78.2) * .5 + .5) * 60 | 0;
      const gr = g.createLinearGradient(0, py, 0, py + q * 1.25);
      if (col) { gr.addColorStop(0, `rgb(${v * .62 | 0},${v * .6 | 0},${v * .6 | 0})`); gr.addColorStop(.35, `rgb(${v},${v},${v})`); gr.addColorStop(1, `rgb(${v},${v},${v})`); }
      else { gr.addColorStop(0, '#222'); gr.addColorStop(1, '#fff'); }
      g.fillStyle = gr; g.beginPath(); g.moveTo(px + 1, py); g.lineTo(px + q - 1, py); g.lineTo(px + q - 1, py + q * .85); g.quadraticCurveTo(px + q / 2, py + q * 1.35, px + 1, py + q * .85); g.fill();
    }
  };
  T.roof = canvasTex(512, tile(1)); T.roofB = canvasTex(512, tile(0), { srgb: false });
  const stone = (col) => (g, s) => {
    const r = rng(33); g.fillStyle = col ? '#a79c88' : '#222'; g.fillRect(0, 0, s, s);
    let y = 0; while (y < s) { const h = Math.min(26 + r() * 26, s - y); let x = 0; while (x < s) { const w = Math.min(34 + r() * 70, s - x), v = 170 + r() * 75; g.fillStyle = col ? `rgb(${v | 0},${v * .95 | 0},${v * .84 | 0})` : `rgb(${v | 0},${v | 0},${v | 0})`; g.beginPath(); g.roundRect(x + 2, y + 2, w - 4, h - 4, 6); g.fill(); x += w; } y += h; }
  };
  T.stone = canvasTex(512, stone(1)); T.stoneB = canvasTex(512, stone(0), { srgb: false });
  T.quader = canvasTex(512, (g, s) => { const r = rng(31), h = s / 8; g.fillStyle = '#b3a78f'; g.fillRect(0, 0, s, s); for (let y = 0; y < 8; y++) { let x = -r() * 80; while (x < s) { const w = 75 + r() * 60, v = 214 + r() * 41 | 0; g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; g.fillRect(x + 1, y * h + 1, w - 2, h - 2); for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(90,70,40,${r() * .1})`; g.fillRect(x + r() * w, y * h + r() * h, 3 + r() * 12, 2); } x += w; } } });
  T.boards = canvasTex(256, (g, s) => { const r = rng(44); for (let i = 0; i < 12; i++) { const v = 165 + r() * 80 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * s / 12, 0, s / 12, s); g.fillStyle = '#333'; g.fillRect(i * s / 12, 0, 2, s); g.fillStyle = 'rgba(40,40,40,.12)'; for (let k = 0; k < 7; k++) g.fillRect(i * s / 12 + r() * s / 12, r() * s, 1, 60 + r() * 90); } });
  T.leaf = laubTextur(rng);
  T.blade = canvasTex(128, (g, s) => {
    g.clearRect(0, 0, s, s); const r = rng(66);
    for (let i = 0; i < 26; i++) { const x = 8 + r() * (s - 16), h = s * (.4 + r() * .55), l = (r() - .5) * 34, v = 130 + r() * 110; g.fillStyle = `rgb(${v * .8 | 0},${v | 0},${v * .5 | 0})`; g.beginPath(); g.moveTo(x - 3, s); g.quadraticCurveTo(x, s - h * .6, x + l, s - h); g.quadraticCurveTo(x + 3, s - h * .5, x + 3, s); g.fill(); }
  }, { repeat: false });
  return T;
}

// ---------- Häuser nach Foto (Wikimedia Commons, Friedi13) ----------
const T_BR = 0x3a2a20;
const STYLES = {
  'Schwedenstraße 28': { wall: 0xe6e0d2, timber: { from: 1, c: 0x33291f }, base: { h: 3.0, c: 0xb9ab92, tex: 'stone' }, shutters: null },
  'Schwedenstraße 15': { wall: 0xf3f0ea, timber: { from: 2, c: 0x54251e }, shutters: 0xb08a45 },
  'Schwedenstraße 14': { wall: 0xe9d8bd, timber: { from: 1, c: 0x47271d }, shutters: 0x4a2b20 },
  'Schwedenstraße 24': { wall: 0xe8d0c0, shutters: 0x2f3b33, base: { h: .8, c: 0x9a6a52, tex: 'stone' } },
  'Schwedenstraße 27': { wall: 0xdcc3a5, shutters: 0xa49488, sign: 'Schwedenstraße 27' },
  'Schwedenstraße 30': { wall: 0xccd1d6, shutters: 0x583a48 },
  'Schwedenstraße 39': { wall: 0xe9e7a6, shutters: null, base: { h: .6, c: 0x9c9c98, tex: 'plaster' } },
  'Schwedenstraße 19': { wall: 0xf4f0cf, shutters: 0x1f62c4, roof: 0xb4512f },
  '@-158,212': { wall: 0xefe6d0, timber: { from: 0, c: 0x33291f }, barn: true, shutters: null, roof: 0xb4512f },
  'Mühlstraße 46': { wall: 0xf4f3ee, shutters: null, leer: true, roof: 0x7a5a49 },
  '@-69,37': { wall: 0xf1efe8, shutters: null, barn: true, roof: 0x9c4f3a },
  'Schwedenstraße 22': { wall: 0xe5d2bd, shutters: 0x4a4038, barn: true },
  'Schwedenstraße 21': { wall: 0xeadfc6, timber: { from: 1, c: 0x3b2519 }, noGround: true, base: { h: 3.0, c: 0xc9b48c, tex: 'stone' }, shutters: 0x49301f, roof: 0xb4512f, rathaus: true },
  'Magnusweg 5': { wall: 0xf0e3da, timber: { from: 1, c: 0x77726f }, noGround: true, base: { h: 2.9, c: 0xe3cfb4, tex: 'plaster' }, shutters: 0x7a1f28 },
  'Magnusweg 2': { wall: 0xe6c48c, shutters: 0x1f5a3f, roof: 0xb7613c },
  'Mühlstraße 2': { wall: 0xf4f4f2, shutters: 0xa3a1ab, base: { h: 3.0, c: 0xd9b7a0, tex: 'stone' } },
  'Mühlstraße 3': { wall: 0xece2c6, shutters: 0x3b2b25 },
  'Mühlstraße 5': { wall: 0xd8cdb8, timber: { from: 0, c: 0x2c241e }, barn: true },
  'Mühlstraße 7': { wall: 0xf5f5f3, shutters: 0x27457f, roof: 0xb95a35 },
  'Schulstraße 6': { wall: 0xc2b9a5, wallTex: 'stone', shutters: 0x7e8f8c },
  'Mühlstraße 13': { wall: 0xf4f1ea, church: true, roof: 0xb35a38 },
  'Rosenstraße 13': { wall: 0xf0e8d6, shutters: null, leer: true, roof: 0xcb8a3e },
  'Rosenstraße 11/1': { wall: 0xffdcc4, shutters: null, roof: 0xc98a42 },
  'Rosenstraße 15': { wall: 0xf3f1ec, shutters: null, roof: 0x8a3f2c },
  'Rosenstraße 17': { wall: 0xf1f2f2, shutters: null, roof: 0x3f454b },
  'Nelkenstraße 7': { wall: 0xeef0f1, shutters: null, roof: 0x4a4641 },
  'Talstraße 17': { wall: 0xf2ecd8, shutters: null, roof: 0xa8482c },
  'Talstraße 15': { wall: 0xe0a868, shutters: null, roof: 0xc4552c },
  'Hechinger Straße 3': { wall: 0xe0c994, wallTex: 'quader', shutters: null, leer: true, roof: 0x7d3f35 },
  'Hechinger Straße 2': { wall: 0x5a3b2b, wallTex: 'boards', shutters: null, base: { h: 5.9, c: 0xd3b48e, tex: 'plaster' }, roof: 0x5b3a30 },
  'Tailfinger Straße 4': { wall: 0xf3f0e8, shutters: 0x2f4b3c, roof: 0x6a4438 },
  'Tailfinger Straße 4/1': { wall: 0xe9e7dc, shutters: 0x8b8478, roof: 0xa8573c },
  'Tailfinger Straße 2': { wall: 0xe6c993, shutters: null, roof: 0x573a32 },
  'Schwedenstraße 1': { wall: 0xa93a32, shutters: null, roof: 0x7a4334 },
  'Schwedenstraße 3': { wall: 0xf1eee8, shutters: 0x7a3a2c, roof: 0x6d4032 },
  'Schwedenstraße 6': { wall: 0xf4f3ef, shutters: null },
  'Schulstraße 3': { wall: 0xf4f3ef, shutters: null },
  'Schwedenstraße 59': { wall: 0xf4f6fa, shutters: null, leer: true, roof: 0x3c3f43 },
};
const PLASTER = [0xf2eee4, 0xece2cc, 0xe9d9b8, 0xf4f3ef, 0xe4d3bf, 0xe6e2d8, 0xead7c6, 0xdedfd9, 0xf0e6c0, 0xe7c9ae];
const SHUT = [0x4f3a2c, 0x35503f, 0x6b2a28, 0x7b7f82, 0x2f4668, 0x8a6b42];

export async function buildWorld(scene, quality, progress, ST) {
  const [natur, world, tb, gb, ortho] = await Promise.all([
    fetch('data/natur.json').then(r => r.json()),
    fetch('data/world.json').then(r => r.json()),
    fetch('data/terrain.bin').then(r => r.arrayBuffer()),
    fetch('data/grass.bin').then(r => r.arrayBuffer()),
    new THREE.TextureLoader().loadAsync('data/ortho.jpg')]);
  progress('Häuser werden gebaut …');
  const M = world.meta, hgt = new Float32Array(tb), T = textures();
  const SX = (M.nx - 1) * M.step, SZ = (M.ny - 1) * M.step, zTop = M.z0 - SZ;
  const mainH = (x, z) => {
    const u = Math.min(Math.max((x - M.x0) / M.step, 0), M.nx - 1.001), v = Math.min(Math.max((M.z0 - z) / M.step, 0), M.ny - 1.001);
    const i = u | 0, j = v | 0, a = u - i, b = v - j, h = (p, q) => hgt[q * M.nx + p];
    return a + b <= 1 ? h(i, j) + a * (h(i + 1, j) - h(i, j)) + b * (h(i, j + 1) - h(i, j)) : h(i + 1, j + 1) + (1 - a) * (h(i, j + 1) - h(i + 1, j + 1)) + (1 - b) * (h(i + 1, j) - h(i + 1, j + 1));
  };

  const drinMain = (x, z) => x >= M.x0 && x <= M.x0 + SX && z >= zTop && z <= M.z0, terrainH = (x, z) => drinMain(x, z) ? mainH(x, z) : ST.h(x, z);
  // Bahndamm: Gelände unter das Schotterbett drücken
  for (const r of ST.rails) for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i]; if (!drinMain(a[0], a[2]) && !drinMain(b[0], b[2])) continue; const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2])); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n, z = a[2] + (b[2] - a[2]) * k / n, I = Math.round((x - M.x0) / M.step), J = Math.round((M.z0 - z) / M.step); for (let q = -2; q <= 2; q++) for (let w = -2; w <= 2; w++) { const m = I + q, o = J + w; if (m < 0 || o < 0 || m >= M.nx || o >= M.ny) continue; const d = Math.hypot(M.x0 + m * M.step - x, M.z0 - o * M.step - z); if (d < 3.4) hgt[o * M.nx + m] = Math.min(hgt[o * M.nx + m], y - .45 + Math.max(0, d - 2) * .3); } } }
  // Boden aus eigenen Kacheln (Wiese, Waldboden, Erde). Das Luftbild gibt nur noch weich verwischt den Farbton und die Art des Bodens vor.
  const bodenTex = (() => { const S_ = 1024, kachelBild = (seed, grund, mal) => { const t = canvasTex(S_, (g, s) => { const r = rng(seed); g.fillStyle = grund; g.fillRect(0, 0, s, s); const rund = (x, y, w, f) => { for (const a of [0, -s, s]) for (const b of [0, -s, s]) if (x + a > -w && x + a < s + w && y + b > -w && y + b < s + w) { g.save(); g.translate(x + a, y + b); f(g); g.restore(); } }; mal(g, s, r, rund); }, { srgb: false }); t.anisotropy = 16; return t; }, rgb = (a, b, c) => `rgb(${a | 0},${b | 0},${c | 0})`;
    const wiese = kachelBild(301, '#585d49', (g, s, r, rund) => { g.lineCap = 'round'; for (let i = 0; i < 15000; i++) { const v = 45 + i / 15000 * 105 + r() * 55, gelb = r() < .16, l = 14 + r() * 26, a = r() * 6.283, k = (r() - .5) * 14; g.strokeStyle = gelb ? rgb(v * 1.12, v * 1.04, v * .72) : rgb(v * .92, v * 1.04, v * .8); g.lineWidth = 1.6 + r() * 1.8; rund(r() * s, r() * s, 44, g => { g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .5, k, l, k * 1.6); g.stroke(); }); } });
    const wald = kachelBild(302, '#5a5046', (g, s, r, rund) => { for (let i = 0; i < 5200; i++) { const v = 55 + i / 5200 * 80 + r() * 60, l = 9 + r() * 15, a = r() * 6.283, w = r(); g.fillStyle = w < .55 ? rgb(v * 1.15, v * .92, v * .68) : w < .8 ? rgb(v * 1.25, v * 1.02, v * .6) : w < .92 ? rgb(v * .85, v * .72, v * .62) : rgb(v * .8, v * 1.1, v * .62); rund(r() * s, r() * s, 28, g => { g.rotate(a); g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * .62, l, 0); g.quadraticCurveTo(0, l * .62, -l, 0); g.fill(); g.strokeStyle = 'rgba(30,22,14,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); }); } g.strokeStyle = 'rgba(48,36,26,.9)'; for (let i = 0; i < 130; i++) { const l = 30 + r() * 80, a = r() * 6.283; g.lineWidth = 2 + r() * 4; rund(r() * s, r() * s, 120, g => { g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.lineTo(l * .5, 6); g.lineTo(l, 0); g.stroke(); }); } });
    const erde = kachelBild(303, '#6d6862', (g, s, r, rund) => { for (let i = 0; i < 6500; i++) { const v = 70 + r() * 95, q = 3 + r() ** 3 * 24, a = r() * 6.283; rund(r() * s, r() * s, 34, g => { g.rotate(a); g.fillStyle = 'rgba(28,22,18,.5)'; g.beginPath(); g.ellipse(2, 3, q, q * .72, 0, 0, 7); g.fill(); g.fillStyle = rgb(v * 1.05, v * .98, v * .9); g.beginPath(); g.ellipse(0, 0, q * .92, q * .64, 0, 0, 7); g.fill(); }); } });
    return { tW: { value: wiese }, tF: { value: wald }, tE: { value: erde } }; })();
  const bodenMat = (karte, gx, gz) => { karte.colorSpace = THREE.SRGBColorSpace; karte.anisotropy = 16; const m = new THREE.MeshStandardMaterial({ map: karte, roughness: 1 }); m.onBeforeCompile = s => {
      s.uniforms.detail = { value: T.asphalt }; s.uniforms.detailN = { value: pbrVon(T.asphalt).normal }; s.uniforms.uGr = { value: new THREE.Vector2(gx, gz) }; Object.assign(s.uniforms, bodenTex, { uZeit: UMWELT.zeit, uWind: UMWELT.wind });
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D detail,detailN,tW,tF,tE;uniform vec2 uGr;uniform float uZeit,uWind;\nvec3 zwei(sampler2D t,vec2 p,float m){ return mix(texture2D(t,p).rgb,texture2D(t,vec2(p.y*.73+p.x*.31,p.x*.73-p.y*.31)+.37).rgb,m)*2.; }')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 wq=vMapUv*uGr; float na=1.-smoothstep(8.,55.,vViewPosition.z); if(na>.01){ vec2 dq=(texture2D(detailN,wq*.55).xy+texture2D(detailN,wq*1.9).xy-1.)*na*.95; normal=normalize(normal+(viewMatrix*vec4(dq.x,0.,-dq.y,0.)).xyz); } }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 wp=vMapUv*uGr;
        float dn=texture2D(detail,wp*.55).g*.6+texture2D(detail,wp*.13).g*.4;
        float sicht_=vViewPosition.z, fern=smoothstep(70.,420.,sicht_);
        float px=float(textureSize(map,0).x)/uGr.x, stufe=log2(max(1.,px*5.)); // etwa fünf Meter weich
        vec3 weich=textureLod(map,vMapUv,stufe).rgb, foto=mix(textureLod(map,vMapUv,max(0.,stufe-1.6)).rgb,weich,.35);
        float hl=dot(weich,vec3(.3,.6,.1)), gruen=smoothstep(-.002,.02,weich.g-max(weich.r,weich.b)*.98), dunkel=max(1.-smoothstep(.055,.095,dot(textureLod(map,vMapUv,stufe+3.).rgb,vec3(.3,.6,.1))),gruen*(1.-smoothstep(.04,.08,hl))), braun=(1.-gruen)*smoothstep(.012,.05,weich.r-weich.b);
        float gross=texture2D(detail,wp*.021).g, mitte=texture2D(detail,wp*.083+.3).g, mi=smoothstep(.35,.65,mitte);
        vec3 hell=mix(weich*vec3(1.18,1.1,.82)+vec3(.012,.016,.004),weich,smoothstep(.02,.11,hl))*(1.+1.1*(1.-smoothstep(.0,.1,hl)));
        vec3 wiese=mix(hell*vec3(1.1,1.28,.55),vec3(.105,.165,.04),.5)*(.8+gross*.45), waldb=mix(vec3(hl+.03)*vec3(1.15,.95,.6),vec3(.1,.072,.04),.65)*(.75+gross*.5), erde=mix(hell,vec3(.2,.145,.095),.35);
        vec3 nW=zwei(tW,wp*.42,mi), nF=zwei(tF,wp*.36,mi), nE=mix(zwei(tE,wp*.95,mi),vec3(.78),.35); float weg=smoothstep(25.,120.,sicht_); vec3 eins=vec3(.78);
        // Wind streicht in Wellen über das Gras
        float welle=sin(dot(wp,vec2(.21,.13))-uZeit*1.5+sin(wp.y*.09+uZeit*.3)*2.)*.5+sin(dot(wp,vec2(-.07,.33))-uZeit*2.1)*.3; wiese*=1.+welle*.1*min(1.4,uWind+.25)*(1.-smoothstep(60.,260.,sicht_));
        vec3 bg=wiese*mix(nW,eins,weg); bg=mix(bg,waldb*mix(nF,eins,weg),dunkel); vec3 be=erde*mix(nE,eins,weg);
        vec3 grau=mix(foto,weich,.4)*(.42+dn*.95)*mix(1.,.55+texture2D(detail,wp*2.3).g*.62,1.-smoothstep(12.,70.,sicht_));
        vec3 neu=mix(mix(grau,be,braun),bg,max(gruen,dunkel)); vec3 weit=mix(foto,hell,.55)*mix(vec3(1.),vec3(1.05,1.12,.72),gruen)*(.72+gross*.4);
        diffuseColor.rgb=mix(neu,weit,fern*.75);`); }; return m; };
  // ---------- Gelände ----------
  {
    const pos = new Float32Array(M.nx * M.ny * 3), uv = new Float32Array(M.nx * M.ny * 2), idx = [];
    for (let j = 0; j < M.ny; j++) for (let i = 0; i < M.nx; i++) { const k = j * M.nx + i; pos.set([M.x0 + i * M.step, hgt[k], M.z0 - j * M.step], k * 3); uv.set([i / (M.nx - 1), j / (M.ny - 1)], k * 2); if (i < M.nx - 1 && j < M.ny - 1) idx.push(k, k + 1, k + M.nx, k + 1, k + M.nx + 1, k + M.nx); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = bodenMat(ortho, SX, SZ);
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; scene.add(mesh);
    { const p = [], ix = [], rand = []; for (let i = 0; i < M.nx; i++) rand.push([i, 0]); for (let j = 1; j < M.ny; j++) rand.push([M.nx - 1, j]); for (let i = M.nx - 2; i >= 0; i--) rand.push([i, M.ny - 1]); for (let j = M.ny - 2; j >= 0; j--) rand.push([0, j]); rand.forEach(([i, j], k) => { const h = hgt[j * M.nx + i], x = M.x0 + i * M.step, z = M.z0 - j * M.step; p.push(x, h, z, x, h - 4, z); if (k) ix.push(2 * k - 2, 2 * k - 1, 2 * k, 2 * k, 2 * k - 1, 2 * k + 1); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x6b7a4c, roughness: 1, side: 2 }))); }
  }

  // ---------- Hausumrisse: Kollision ----------
  const CELL = 8, segGrid = new Map(), bGrid = new Map(), key = (a, b) => a * 4096 + b;
  const push = (m, k, v) => { let a = m.get(k); if (!a) m.set(k, a = []); a.push(v); };
  const addSeg = (a, b, art = 0, feld = null) => { const s = [a[0], a[1], b[0], b[1], art, feld], x0 = Math.floor(Math.min(a[0], b[0]) / CELL), x1 = Math.floor(Math.max(a[0], b[0]) / CELL), z0 = Math.floor(Math.min(a[1], b[1]) / CELL), z1 = Math.floor(Math.max(a[1], b[1]) / CELL); for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) push(segGrid, key(i, j), s); return s; };
  // Rettungszentrum: die Fahrzeughalle bleibt begehbar, fest ist nur der übrige Baukörper
  { const h = world.buildings.find(b => b.a === 'Römerstraße 21'), q = (u, o) => [567.9 + .7657 * u - .64319 * o, -69.7 + .64319 * u + .7657 * o]; if (h) { h.fest = [[q(27.5, 0), q(68.56, 0), q(65.3, -25.6), q(-2.9, -23.2), q(-1.75, -14), q(27.5, -14)]]; addSeg(q(0, 0), q(-1.75, -14)); } }
  // Autohaus Asch: Verkaufsraum begehbar (js/autohaus.js), fest sind nur der hintere Bau und die Halle. innen: zählt für Kamera als Haus, sperrt aber nicht
  { const h = world.buildings.find(b => b.a === 'Talstraße 19'), q = (u, v) => [23.91 + .546 * u - .8378 * v, -222.43 + .8378 * u + .546 * v]; if (h) { h.fest = [[q(24.3, 7.3), q(28.2, 7.3), q(28.4, 47.3), q(16.6, 47.5), q(16.2, 24.1), q(6.6, 24.2), q(5.4, 21.8), q(1, 12.2), q(24.3, 12.2)]]; h.innen = [[q(.5, 2.5), q(24.3, 2.5), q(24.3, 12.1), q(.5, 12.1)]]; } }
  // Bäckerei Gehr: der Seitenflügel ist begehbar (js/baecker.js), fest bleibt der Hauptbau
  { const h = world.buildings.find(b => b.n === 'Ehem. Bahnhofsgebäude'), q = (u, w) => [248.05 + .8216 * u - .57 * w, -313.71 + .57 * u + .8216 * w]; if (h) { h.fest = [[q(-8.52, .3), q(0, .3), q(0, -8.76), q(-8.52, -8.76)]]; h.innen = [[q(0, 0), q(7.9, 0), q(7.9, -8.53), q(0, -8.53)]]; for (const [a, b] of [[q(0, 0), q(4.62, 0)], [q(5.78, 0), q(7.9, 0)], [q(7.9, 0), q(7.9, -8.53)], [q(7.9, -8.53), q(0, -8.53)]]) addSeg(a, b); } }
  const regHaus = b => { if (b.n === 'REWE Supermarkt') { const q = (u, v) => [190.8 - .6172 * u - .7868 * v, -717.5 + .7868 * u - .6172 * v]; b.fest = [[q(.2, 27), q(47.6, 27), q(47.6, 34), q(.2, 34)]]; b.innen = [[q(.1, .2), q(47.7, .2), q(47.7, 27), q(.1, 27)]]; } for (const g of b.innen || []) { const xs = g.map(p => p[0]), zs = g.map(p => p[1]); for (let i = Math.floor(Math.min(...xs) / CELL); i <= Math.floor(Math.max(...xs) / CELL); i++) for (let j = Math.floor(Math.min(...zs) / CELL); j <= Math.floor(Math.max(...zs) / CELL); j++) push(bGrid, key(i, j), { g, b }); } for (const g of b.fest || b.g) {
    g.forEach((p, i) => addSeg(p, g[(i + 1) % g.length]));
    const xs = g.map(p => p[0]), zs = g.map(p => p[1]);
    for (let i = Math.floor(Math.min(...xs) / CELL); i <= Math.floor(Math.max(...xs) / CELL); i++) for (let j = Math.floor(Math.min(...zs) / CELL); j <= Math.floor(Math.max(...zs) / CELL); j++) push(bGrid, key(i, j), { g, b });
  } }; world.buildings.forEach(regHaus);
  // Dachüberstand von Nr. 11/1 endet an der gemeinsamen Wand mit Nr. 13
  { const b = world.buildings.find(b => b.a === 'Rosenstraße 11/1'); for (const q of b?.r || []) for (const p of q[0]) { const u = (p[0] - 139.98) * .9116 + (p[2] + 223.45) * .4111; if (u < 9.8) { p[0] += (9.8 - u) * .9116; p[2] += (9.8 - u) * .4111; } } }
  const inPoly = (x, z, P) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
  const buildingAt = (x, z, not) => { for (const q of bGrid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || []) if (q.b !== not && inPoly(x, z, q.g)) return q.b; return null; };

  // Fester Baukörper: Verkaufsräume und Hallen, in die man hineindarf, zählen nicht
  const imHaus = (x, z) => { for (const q of bGrid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || []) if (!q.b.innen?.includes(q.g) && inPoly(x, z, q.g)) return q.b; return null; };

  // ---------- Straßen ----------
    const segD = (x, z, s) => { const dx = s.b[0] - s.a[0], dz = s.b[2] - s.a[2], L = dx * dx + dz * dz || 1, t = Math.min(1, Math.max(0, ((x - s.a[0]) * dx + (z - s.a[2]) * dz) / L)); return [Math.hypot(x - s.a[0] - t * dx, z - s.a[2] - t * dz), t]; };
  const rGrid = new Map(), regWeg = r => { for (let i = 1; i < r.p.length; i++) { const s = { a: r.p[i - 1], b: r.p[i], r }, R = 8; for (let i = Math.floor((Math.min(s.a[0], s.b[0]) - R) / CELL); i <= Math.floor((Math.max(s.a[0], s.b[0]) + R) / CELL); i++) for (let j = Math.floor((Math.min(s.a[2], s.b[2]) - R) / CELL); j <= Math.floor((Math.max(s.a[2], s.b[2]) + R) / CELL); j++) push(rGrid, key(i, j), s); } }; world.roads.forEach(regWeg);
  const roadsAt = (x, z) => rGrid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || [];
  const aufWeg = q => [0, .5, 1].some(t => { const x = q[1] + (q[3] - q[1]) * t, z = q[2] + (q[4] - q[2]) * t; return roadsAt(x, z).some(s => segD(x, z, s)[0] < s.r.w / 2); });
  // Gebaute Böden über dem Gelände (Halle, Treppe, Bahnsteig)
  const platten = [], platte = (P, h) => { const X = P.map(p => p[0]), Z = P.map(p => p[1]); platten.push({ P, h, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) }); };
  const groundH = (x, z) => { let h = terrainH(x, z); for (const s of roadsAt(x, z)) if (s.r.bridge) { const [d, t] = segD(x, z, s); if (d < s.r.w / 2 + 2) h = Math.max(h, s.a[1] + t * (s.b[1] - s.a[1])); } for (const q of platten) if (x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1 && inPoly(x, z, q.P)) h = Math.max(h, q.h(x, z) - .05); return h + .05; };
  const PAVED = new Set(['secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service', 'pedestrian', 'footway']);
  const leer = () => ({ asphalt: [], pave: [], kerb: [], mark: [], rail: [] }); let quads = leer();
  const quad = (o, a, b, c, d, col) => o.push([a, b, c, d, col]);
  const wegBauen = r => {
    if (!PAVED.has(r.kind)) return; const n = r.p.length, hw = r.w / 2, L = [];
    for (let i = 0; i < n; i++) { const a = r.p[Math.max(0, i - 1)], b = r.p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; L.push([-(b[2] - a[2]) / l, (b[0] - a[0]) / l]); }
    const at = (i, o, h) => { const p = r.p[i], x = p[0] + L[i][0] * o, z = p[2] + L[i][1] * o; return V(x, (r.bridge ? p[1] : Math.max(terrainH(x, z), hw + 2 > Math.abs(o) ? Math.min(p[1], terrainH(x, z) + .12) : -99)) + h, z); };
    const paved = r.kind === 'footway' || r.kind === 'pedestrian' || /paving|sett|cobble/.test(r.surface), lift = r.kind === 'tertiary' || r.kind === 'secondary' ? .06 : paved ? .035 : .048;
    for (let i = 1; i < n; i++) {
      const N = r.w > 4 ? 4 : 2; for (let k = 0; k < N; k++) { const o0 = -hw + r.w * k / N, o1 = -hw + r.w * (k + 1) / N; quad(paved ? quads.pave : quads.asphalt, at(i - 1, o0, lift), at(i - 1, o1, lift), at(i, o1, lift), at(i, o0, lift), paved ? 0xb5aea2 : 0x77777a); }
      if (r.kind === 'secondary' && i % 3) quad(quads.mark, at(i - 1, -.07, .085), at(i - 1, .07, .085), at(i, .07, .085), at(i, -.07, .085), 0xe8e8e2);
      if (r.sidewalk && !['no', 'none', 'separate'].includes(r.sidewalk)) for (const s of [-1, 1]) {
        if (r.sidewalk === 'left' && s > 0 || r.sidewalk === 'right' && s < 0) continue;
        const m = at(i, s * (hw + .8), 0), m0 = at(i - 1, s * (hw + .8), 0);
        // Vor dem Autohaus Asch reicht der Vorplatz bis an die Fahrbahn: abgesenkter Rand statt Gehweg (js/autohaus.js)
        if ([m, m0].some(q => { const dx = q.x - 23.91, dz = q.z + 222.43, u = dx * .546 + dz * .8378, v = -dx * .8378 + dz * .546; return u > -.8 && u < 31 && v > -8 && v < -3; })) continue;
        if ([m, m0].some(q => roadsAt(q.x, q.z).some(t => t.r !== r && t.r.name !== r.name && t.r.kind !== 'footway' && t.r.kind !== 'path' && segD(q.x, q.z, t)[0] < t.r.w / 2 + .5))) continue;
        const I = s * hw, O = s * (hw + 1.55), h = .15, f = (a, b, c, d, o, q) => s > 0 ? quad(o, a, b, c, d, q) : quad(o, b, a, d, c, q);
        f(at(i - 1, I + s * .14, h), at(i - 1, O, h), at(i, O, h), at(i, I + s * .14, h), quads.pave, 0xa9a59d);
        f(at(i - 1, I, h + .01), at(i - 1, I + s * .15, h + .01), at(i, I + s * .15, h + .01), at(i, I, h + .01), quads.kerb, 0xc9c6bf);
        f(at(i - 1, I, -.05), at(i - 1, I, h + .01), at(i, I, h + .01), at(i, I, -.05), quads.kerb, 0xaaa79f);
        f(at(i - 1, O, h), at(i - 1, O, -.25), at(i, O, -.25), at(i, O, h), quads.kerb, 0x99968f);
      }
      if (r.bridge) for (const s of [-1, 1]) { const o = s * (hw + 1.7), a = at(i - 1, o, 0), b = at(i, o, 0), up = V(0, .95, 0); const w = s * .12; for (const q of [o, o + w]) { const c = at(i - 1, q, -.8), d = at(i, q, -.8); quad(quads.kerb, c, d, d.clone().add(V(0, 1.85, 0)), c.clone().add(V(0, 1.85, 0)), 0xa59a86); quad(quads.kerb, d, c, c.clone().add(V(0, 1.85, 0)), d.clone().add(V(0, 1.85, 0)), 0xa59a86); } quad(quads.kerb, a.clone().add(up), at(i - 1, o + w, .95), at(i, o + w, .95), b.clone().add(up), 0xb5aa96); }
    }
  };
  world.roads.forEach(wegBauen);
  // Bäche (die Gleise baut bahn.js)
  const ribbon = (P, w, lift, o, col, off = 0) => { for (let q = 1; q < P.length; q++) { const a = P[q - 1], b = P[q], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = Math.ceil(l / 4), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; for (let i = 0; i < n; i++) { const f = (t, s) => { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; return V(x + nx * (off + s * w / 2), terrainH(x, z) + lift, z + nz * (off + s * w / 2)); }; quad(o, f(i / n, -1), f(i / n, 1), f((i + 1) / n, 1), f((i + 1) / n, -1), col); } } };
  const water = [];
  for (const l of world.lines) {
    if (l.k === 'waterway' && l.v !== 'ditch') ribbon(l.p, l.v === 'river' ? 4 : 2.2, .18, water, 0x3d4a3c);
  }
  const col = new THREE.Color();
  const quadMesh = (list, mat, uvS, ziel = scene) => {
    if (!list.length) return;    const p = [], u = [], c = [], n = []; const e1 = V(), e2 = V();
    for (const [a, b, cc, d, k] of list) { col.set(k); e1.subVectors(b, a); e2.subVectors(d, a); const N = e1.cross(e2).normalize(), flat = Math.abs(N.y) > .5; let q = [a, b, cc, a, cc, d]; if (flat && N.y < 0) { q = [a, cc, b, a, d, cc]; N.negate(); } for (const v of q) { p.push(v.x, v.y, v.z); u.push(flat ? v.x * uvS : (v.x + v.z) * uvS, flat ? v.z * uvS : v.y * uvS); c.push(col.r, col.g, col.b); n.push(N.x, N.y, N.z); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; ziel.add(m); return m;
  };
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, ...o });
  const SM = { asphalt: nassMat(std({ map: T.strasse, bumpMap: T.strasse, bumpScale: .5, side: 2 })), pave: nassMat(std({ map: T.pave, bumpMap: T.paveB, bumpScale: .8, side: 2 })), kerb: std({ map: T.plaster, side: 2 }), mark: std({ side: 2 }), rail: std({ metalness: .8, roughness: .35, side: 2 }) }, US_ = { asphalt: .25, pave: .6, kerb: .5, mark: 1, rail: 1 };
  spiegelt(SM.asphalt, 1.5); spiegelt(SM.pave, 1.2);
  const wegeAus = ziel => { for (const k in SM) quadMesh(quads[k], SM[k], US_[k], ziel); quads = leer(); }; wegeAus(scene);
  quadMesh(water, spiegelt(std({ roughness: .08, metalness: .2, transparent: true, opacity: .85, side: 2 }), 1.6, UMWELT.zeit), 1); const wasser = water.filter((_, i) => i % 2 === 0).map(q => [(q[0].x + q[2].x) / 2, (q[0].y + q[2].y) / 2, (q[0].z + q[2].z) / 2]);

  // ---------- Häuser ----------
  let bufs = {}; const buf = k => bufs[k] ||= { p: [], n: [], u: [], c: [] };
  const leerI = () => ({ frame: [], glass: [], shutter: [], beam: [], door: [] }); let inst = leerI(); const tueren = [];
  const tri = (B, a, b, c, n, ua, ub, uc, k) => { const e = V().subVectors(b, a).cross(V().subVectors(c, a)); if (e.dot(n) < 0) { [b, c] = [c, b];[ub, uc] = [uc, ub]; } col.set(k); for (const [v, u] of [[a, ua], [b, ub], [c, uc]]) { B.p.push(v.x, v.y, v.z); B.n.push(n.x, n.y, n.z); B.u.push(u[0], u[1]); B.c.push(col.r, col.g, col.b); } };
  const newell = P => { const n = V(); P.forEach((a, i) => { const b = P[(i + 1) % P.length]; n.x += (a.y - b.y) * (a.z + b.z); n.y += (a.z - b.z) * (a.x + b.x); n.z += (a.x - b.x) * (a.y + b.y); }); return n.normalize(); };
  const clipV = (P, h, above) => { const o = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length], ia = above ? a[1] >= h : a[1] <= h, ib = above ? b[1] >= h : b[1] <= h; if (ia) o.push(a); if (ia !== ib) { const t = (h - a[1]) / (b[1] - a[1]); o.push([a[0] + t * (b[0] - a[0]), h]); } }); return o; };
  const clipSeg = (a, b, P) => { const ts = [0, 1], d = [b[0] - a[0], b[1] - a[1]]; P.forEach((p, i) => { const q = P[(i + 1) % P.length], e = [q[0] - p[0], q[1] - p[1]], k = d[0] * e[1] - d[1] * e[0]; if (Math.abs(k) < 1e-9) return; const t = ((p[0] - a[0]) * e[1] - (p[1] - a[1]) * e[0]) / k, s = ((p[0] - a[0]) * d[1] - (p[1] - a[1]) * d[0]) / k; if (t > 0 && t < 1 && s >= 0 && s <= 1) ts.push(t); }); ts.sort((x, y) => x - y); const o = []; for (let i = 1; i < ts.length; i++) { const m = (ts[i] + ts[i - 1]) / 2; if (ts[i] - ts[i - 1] > 1e-4 && inPoly(a[0] + d[0] * m, a[1] + d[1] * m, P)) o.push([[a[0] + d[0] * ts[i - 1], a[1] + d[1] * ts[i - 1]], [a[0] + d[0] * ts[i], a[1] + d[1] * ts[i]]]); } return o; };
  const shade = (hex, f) => { col.set(hex); col.multiplyScalar(f); return col.getHex(); };
  const styleOf = {}, tGrid = new Map(); const tuerBei = (x, z, R = 2) => { let m = null, d = R; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const t of tGrid.get(key(Math.floor(x / CELL) + i, Math.floor(z / CELL) + j)) || []) { const e = Math.hypot(t[0] - x, t[1] - z); if (e < d) { d = e; m = t; } } return m; };
  const hausBauen = (b, bi) => {
    if (EIGENBAU.has(b.a) || b.n === 'REWE Supermarkt' || b.a === 'Rosenstraße 13' || b.f === '31001_2723' && Math.hypot(b.c[0] - 136.5, b.c[1] + 201.5) < 7) return;
    const r = rng(bi * 7919 + 13), g = b.g[0]; let area = 0; g.forEach((p, i) => { const q = g[(i + 1) % g.length]; area += p[0] * q[1] - q[0] * p[1]; }); area = Math.abs(area) / 2;
    const H = b.y1 - b.y0, shed = !STYLES['@' + b.c.map(Math.round)] && (area < 38 || H < 4 || /2723|2463|1610|_9|garage|shed/.test(b.f + b.t)), named = STYLES[b.a || '@' + b.c.map(Math.round)];
    const oldTown = Math.hypot(b.c[0] + 90, b.c[1] - 215) < 170;
    let s = named && (area > 45 || !shed || !b.a) ? named : { wall: PLASTER[r() * PLASTER.length | 0], shutters: r() < (oldTown ? .75 : .25) ? SHUT[r() * SHUT.length | 0] : null };
    const barn = s.barn || !named && (b.t === 'barn' || oldTown && !b.a && area > 60 && r() < .5);
    if (!named && oldTown && !shed && r() < .16) s = { ...s, timber: { from: r() < .5 ? 1 : 2, c: T_BR } };
    if (barn && !named) s = { wall: r() < .5 ? 0x6d523b : 0xd9ccb6, wallTex: r() < .5 ? 'boards' : 'plaster', shutters: null };
    styleOf[b.a] ||= b;
    const [cr, cg, cb] = b.rc || [150, 95, 75]; const f = v => Math.min(1, Math.max(.03, Math.pow(v / 255, 2.0) * 1.05)), avg = (cr + cg + cb) / 3;
    const rc = s.roof ?? new THREE.Color().setRGB(f(avg + (cr - avg) * 1.7), f(avg + (cg - avg) * 1.6), f(avg + (cb - avg) * 1.6)).getHex();
    // Dach
    const RB = buf('roof'), EB = buf('plaster');
    for (const [ring, outer] of b.r) {
      const P = ring.map(p => V(...p)), n = newell(P); if (n.y < 0) n.negate(); if (!(n.lengthSq() > .5)) continue;
      const h = n.y > .995 ? V(1, 0, 0) : V().crossVectors(UP, n).normalize(), sl = V().crossVectors(n, h), pl = P.map(p => new THREE.Vector2(p.dot(h), p.dot(sl)));
      for (const t of THREE.ShapeUtils.triangulateShape(pl, [])) { const q = t.map(i => P[i]), u = t.map(i => [pl[i].x / 2, pl[i].y / 2]); tri(n.y > .985 ? EB : RB, q[0].clone().add(V(0, .03, 0)), q[1].clone().add(V(0, .03, 0)), q[2].clone().add(V(0, .03, 0)), n, ...u, n.y > .985 ? shade(rc, .8) : rc); const d = V(0, -.13, 0), m = n.clone().negate(); tri(EB, ...q.map(v => v.clone().add(d)), m, ...u, 0x6a5444); }
      for (const i of outer) { const a = P[i], c = P[(i + 1) % P.length], d = V(0, -.13, 0), t = V(0, .03, 0), N = V().crossVectors(V().subVectors(c, a), n).normalize(); const a1 = a.clone().add(t), c1 = c.clone().add(t), a2 = a.clone().add(d), c2 = c.clone().add(d); tri(EB, a1, c1, c2, N, [0, 0], [1, 0], [1, 1], 0x5a4637); tri(EB, a1, c2, a2, N, [0, 0], [1, 1], [0, 1], 0x5a4637); }
    }
    // Wände
    let doorWall = -1, bestD = 1e9;
    const walls = b.w.map(ring => { const P = ring.map(p => V(...p)), n = newell(P); if (Math.abs(n.y) > .3 || !(n.lengthSq() > .5)) return null; n.y = 0; n.normalize(); const ux = V().crossVectors(UP, n).normalize(), o = P[0], pl = P.map(p => [(p.x - o.x) * ux.x + (p.z - o.z) * ux.z, p.y - b.y0]); const us = pl.map(p => p[0]), u0 = Math.min(...us), u1 = Math.max(...us); return { P, n, ux, o, pl, u0, u1, top: Math.max(...pl.map(p => p[1])), bot: Math.min(...pl.map(p => p[1])) }; });
    walls.forEach((w, i) => { if (!w || w.u1 - w.u0 < 3 || w.bot > 1) return; const m = (w.u0 + w.u1) / 2, x = w.o.x + w.ux.x * m + w.n.x * 2, z = w.o.z + w.ux.z * m + w.n.z * 2; if (buildingAt(x, z, null)) return; let d = 99; for (const q of roadsAt(x, z)) d = Math.min(d, segD(x, z, q)[0]); d += r(); if (d < bestD) { bestD = d; doorWall = i; } });
    walls.forEach((w, wi) => {
      if (!w) return; const at = (u, v, off = 0) => V(w.o.x + w.ux.x * u + w.n.x * off, b.y0 + v, w.o.z + w.ux.z * u + w.n.z * off);
      const face = (poly, tex, c, uvS) => { if (poly.length < 3) return; const pl = poly.map(p => new THREE.Vector2(p[0], p[1])); for (const t of THREE.ShapeUtils.triangulateShape(pl, [])) tri(buf(tex), ...t.map(i => at(poly[i][0], poly[i][1])), w.n, ...t.map(i => [poly[i][0] * uvS, poly[i][1] * uvS]), c); };
      const tex = s.wallTex || 'plaster', US = { plaster: .4, stone: .33, boards: .5, quader: .4 };
      const poly = w.bot < .6 ? [...w.pl] : w.pl;
      if (s.base && w.bot < s.base.h) { face(clipV(poly, s.base.h, false), s.base.tex, s.base.c, US[s.base.tex]); face(clipV(poly, s.base.h, true), tex, s.wall, US[tex]); } else face(poly, tex, s.wall, US[tex]);
      // Sockel bis unter das Gelände
      if (w.bot < .6) { const a = at(w.u0, w.bot), c = at(w.u1, w.bot), d = V(0, -2.5, 0); const a2 = a.clone().add(d), c2 = c.clone().add(d); tri(buf('plaster'), a, c, c2, w.n, [0, 0], [1, 0], [1, 1], 0x9b958a); tri(buf('plaster'), a, c2, a2, w.n, [0, 0], [1, 1], [0, 1], 0x9b958a); }
      const wid = w.u1 - w.u0, mid = (w.u0 + w.u1) / 2, FL = 2.85;
      const basis = new THREE.Matrix4().makeBasis(w.ux, UP, w.n);
      const put = (list, u, v, off, sx, sy, sz, c, rot = 0) => { const m = basis.clone(); if (rot) m.multiply(new THREE.Matrix4().makeRotationZ(rot)); m.scale(V(sx, sy, sz)); m.setPosition(at(u, v, off)); list.push([m, c]); };
      const free = (u) => { const p = at(u, 1, .5); const q = buildingAt(p.x, p.z, null); return !q; };
      const rectIn = (u, v, hw, hh) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([a, c]) => inPoly(u + a * hw, v + c * hh, w.pl));
      if (s.church || s.leer) return;
      const ground = terrainH(at(mid, 0, 1).x, at(mid, 0, 1).z) - b.y0;
      const holes = [];
      if (shed || barn) {
        if (wi === doorWall && wid > 3) { const gw = barn ? 3.4 : 2.5, gh = barn ? Math.min(3.4, H - 1.6) : 2.1; if (rectIn(mid, ground + gh / 2 + .1, gw / 2, gh / 2 - .15)) put(inst.door, mid, ground + gh / 2, .04, gw, gh, .08, barn ? 0x4b3526 : 0xc9c6bf); }
      }
      if (!shed && wid > 1.9) {
        const n = Math.max(1, Math.floor((wid - .5) / (barn ? 4.5 : 2.55))), sp = Math.min(3.1, (wid - .3) / n);
        for (let fl = 0; fl < 6; fl++) for (let k = 0; k < n; k++) {
          const u = mid + (k - (n - 1) / 2) * sp, v = Math.max(0, fl ? 0 : ground) + fl * FL + 1.65; if (v > w.top || v < w.bot) continue;
          if (barn && fl === 0) continue;
          if (fl === 0 && wi === doorWall && k === (n >> 1)) { if (rectIn(u, ground + 1.2, .5, .9) && free(u)) { put(inst.door, u, ground + 1.08, .03, 1.05, 2.15, .1, s.shutters ?? 0x5a3b28); put(inst.beam, u, ground + .08, .45, 1.6, .18, .9, 0x9a958c); { const t = at(u, ground, .9), e = [t.x, t.z, Math.atan2(w.n.x, w.n.z), b]; tueren.push(e); push(tGrid, key(Math.floor(t.x / CELL), Math.floor(t.z / CELL)), e); } holes.push([u, fl]); } continue; }
          if (fl === 0 && s.noGround) { if (k % 2 === 0 && rectIn(u, v, .4, .4) && free(u)) put(inst.beam, u, v + .2, .02, .7, .45, .06, 0x2a2624); continue; } const gable = !rectIn(u, v, .95, 1.0), sc = gable ? .72 : 1; if (!rectIn(u, v, .5 * sc + .12, .65 * sc + .15) || !free(u)) continue;
          holes.push([u, fl]);
          put(inst.frame, u, v, .02, sc, sc, 1, 0xf4f2ec); put(inst.glass, u, v, .035, .94 * sc, 1.2 * sc, 1, r() < .18 ? 0xcfc3a5 : 0x55626c);
          if (s.shutters != null && (!gable || rectIn(u, v, .95 * sc + .1, .7 * sc))) for (const q of [-1, 1]) put(inst.shutter, u + q * .78 * sc, v, .05, .48 * sc, 1.28 * sc, .05, s.shutters);
        }
        // Fachwerk
        if (s.timber && w.top > s.timber.from * FL) {
          const c = s.timber.c, v0 = s.base ? Math.max(s.base.h, s.timber.from * FL) : s.timber.from * FL + .02;
          const beam = (a, d, th) => { for (const [p, q] of clipSeg(a, d, w.pl)) { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L > .25) put(inst.beam, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, .02, L, th, .07, c, Math.atan2(q[1] - p[1], q[0] - p[0])); } };
          const e = .1; for (let fl = 0; fl < 6; fl++) {
            const lo = v0 + fl * FL, hi = lo + FL; if (lo > w.top) break;
            beam([w.u0 - 1, lo + e], [w.u1 + 1, lo + e], .22); if (hi > w.top) { } else beam([w.u0 - 1, hi - .14], [w.u1 + 1, hi - .14], .16);
            const f = Math.round(lo / FL), H2 = holes.filter(q => q[1] === f).map(q => q[0]).sort((a, d) => a - d), hw = .62; const v1 = [w.u0 + .1, ...H2.flatMap(q => [q - hw, q + hw]), w.u1 - .1];
            v1.forEach(u => beam([u, lo], [u, hi], .16));
            const sill = f * FL + .93; if (H2.length) beam([w.u0, sill], [w.u1, sill], .13);
            for (let i = 1; i < v1.length; i += 2) { const a = v1[i - 1], d = v1[i], W = d - a; if (W < .5) continue; if (W > 2.4) { const m = (a + d) / 2; beam([m, lo], [m, hi], .16); beam([a, lo], [m, hi], .14); beam([d, lo], [m, hi], .14); } else if (fl % 2 || i === 1 || i === v1.length - 1) i < v1.length / 2 ? beam([a, lo], [d, hi], .14) : beam([d, lo], [a, hi], .14); else { beam([a, lo], [d, sill], .12); beam([d, lo], [a, sill], .12); } }
            for (const q of H2) { beam([q - hw, lo], [q + hw, sill], .11); beam([q + hw, lo], [q - hw, sill], .11); }
          }
          w.pl.forEach((p, i) => { const q = w.pl[(i + 1) % w.pl.length]; if (Math.min(p[1], q[1]) >= v0 - .1 || Math.abs(p[0] - q[0]) > .5) { if (Math.max(p[1], q[1]) > v0 && Math.min(p[1], q[1]) > 1) { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); put(inst.beam, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - .1, .02, L, .2, .07, c, Math.atan2(q[1] - p[1], q[0] - p[0])); } } });
        }
      }
    });
    // Schornstein
    if (!shed && !barn && !s.church && !s.rathaus && !s.leer && b.r.length > 1) { const top = b.r.flatMap(q => q[0]).reduce((a, c) => c[1] > a[1] ? c : a); const x = top[0] * .72 + b.c[0] * .28, z = top[2] * .72 + b.c[1] * .28; const m = new THREE.Matrix4().makeScale(.55, 1.7, .55); m.setPosition(x, b.y1 + .1, z); inst.beam.push([m, 0x8a5a48]); (world.kamine ||= []).push([x, b.y1 + .95, z]); }
  }; world.buildings.forEach(hausBauen);
  const MAT = {
    plaster: std({ map: T.plaster, bumpMap: T.plasterB, bumpScale: .7, side: 2 }), stone: std({ map: T.stone, bumpMap: T.stoneB, bumpScale: 2.2 }), quader: std({ map: T.quader, bumpMap: T.quader, bumpScale: .8 }), boards: std({ map: T.boards, bumpMap: T.boards, bumpScale: 1.5 }), roof: std({ map: T.roof, bumpMap: T.roofB, bumpScale: 2.4, roughness: .85 }),
  };
  const huelleAus = ziel => { for (const k in bufs) { const B = bufs[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); const m = new THREE.Mesh(g, MAT[k]); m.castShadow = m.receiveShadow = true; ziel.add(m); } bufs = {}; }; huelleAus(scene);
  const instMesh = (geo, mat, list, cast = false, ziel = scene) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((l, i) => { m.setMatrixAt(i, l[0]); m.setColorAt(i, col.set(l[1])); l[2]?.push([m, i]); }); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; m.matrixAutoUpdate = false; ziel.add(m); return m; };
  // Kleinteile in Kacheln: was hinter der Kamera oder weit weg ist, wird nicht gezeichnet
  const kacheln = [], kachel = (geo, mat, list, weit, ziel = scene, gr = 90, ab = 0, cast = false) => { if (weit >= 200 && !ab && gr > 40) gr = Math.max(gr, weit >= 600 ? 250 : 170); const t = new Map(), gruppen = new Map(); for (const l of list) push(t, Math.floor(l[0].elements[12] / gr) + ':' + Math.floor(l[0].elements[14] / gr), l); for (const a of t.values()) { const m = instMesh(geo, mat, a, cast, ziel); m.computeBoundingSphere(); m.frustumCulled = true; m.weit = weit; m.ab = ab; m.rand = Math.max(60, gr * .6); m.visible = false; kacheln.push(m); if (ab) push(gruppen, Math.floor(a[0][0].elements[12] / gr / 4) + ':' + Math.floor(a[0][0].elements[14] / gr / 4), [m, a]); }
    // Ferne Bäume: vier mal vier Kacheln werden zu einer, sobald sie weit genug weg sind
    for (const G of gruppen.values()) { const m = instMesh(geo, mat, G.flatMap(q => q[1]), false, ziel); m.computeBoundingSphere(); m.frustumCulled = true; m.weit = weit; m.ab = 0; m.rand = 170; m.visible = false; m.teile = G.map(q => q[0]); m.teile.forEach(q => q.teil = true); kacheln.push(m); } };
  const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const frameG = mergeGeometries([box(1.06, .09, .1, 0, .62), box(1.22, .08, .2, 0, -.68, .04), box(.09, 1.3, .1, -.49), box(.09, 1.3, .1, .49), box(.06, 1.2, .07), box(.94, .045, .06, 0, .2)]);
  const fest = g => { g.userData.geteilt = true; return g; }, GP = fest(new THREE.PlaneGeometry(1, 1)), GB = fest(box(1, 1, 1)), rahmenM = new THREE.MeshStandardMaterial({ roughness: .6 }), holzM = new THREE.MeshStandardMaterial({ map: T.boards, roughness: .8 }), balkenM = new THREE.MeshStandardMaterial({ map: T.plaster, roughness: .9 }), glasM = raumGlas(UMWELT); fest(frameG);
  let nFenster = 0, nBalken = 0; const teileAus = ziel => { nFenster += inst.frame.length; nBalken += inst.beam.length; kachel(frameG, rahmenM, inst.frame, 260, ziel); kachel(GP, glasM, inst.glass, 1400, ziel); kachel(GB, holzM, inst.shutter, 420, ziel); kachel(GB, holzM, inst.door, 500, ziel); kachel(GB, balkenM, inst.beam, 1400, ziel); inst = leerI(); }; teileAus(scene);

  // ---------- Besondere Bauten ----------
  const mesh = (g, c, o = {}) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, roughness: .9, ...o })); m.castShadow = m.receiveShadow = true; return m; };
  const add = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };
  const pyramid = (w, h) => { const g = new THREE.ConeGeometry(w / Math.SQRT2, h, 4, 1).rotateY(Math.PI / 4).toNonIndexed(); g.computeVertexNormals(); return g; };
  { // St. Magnus: Turm mit Spitzhelm (fehlt im amtlichen Modell)
    const y = 5.2, x = -103.6, z = 151.1, R = -.029, G = new THREE.Group(); add(G, x, y, z, R);
    const pm = MAT.plaster.clone(); pm.vertexColors = false; pm.color.set(0xf4f1ea);
    const body = new THREE.Mesh(new THREE.BoxGeometry(10.3, 24, 10.2), pm); body.castShadow = body.receiveShadow = true; body.position.y = 10; G.add(body);
    const add2 = (m, a, b, c, ry = 0) => { m.position.set(a, b, c); m.rotation.y = ry; G.add(m); return m; };
    add2(mesh(new THREE.BoxGeometry(10.7, .35, 10.6), 0xcdbf9f), 0, 17, 0); add2(mesh(new THREE.BoxGeometry(11, .4, 10.9), 0x6a4a38), 0, 22.1, 0);
    const rm = { map: T.roof, bumpMap: T.roofB, bumpScale: 2 };
{ const pr = [[0, 5.75], [.05, 4.95], [.11, 4.15], [.19, 3.4], [.3, 2.75], [.45, 2.1], [.65, 1.38], [.85, .62], [1, .04]], H = 14.2, ring = ([t, w]) => { const e = Math.min(1, t / .22), o = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8, q = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), c = Math.PI / 4 * Math.round((a - Math.PI / 4) / (Math.PI / 2)) * 2 + Math.PI / 4; /* Quadrat: beide Punkte wandern zur Ecke */ const A = V(Math.cos(c) * w * Math.SQRT2, 0, Math.sin(c) * w * Math.SQRT2), B = V(Math.cos(a) * w * 1.08, 0, Math.sin(a) * w * 1.08); const v = A.lerp(B, e); v.y = t * H; o.push(v); } return o; }, P = [], U = [], Rg = pr.map(ring);
      for (let k = 1; k < Rg.length; k++) for (let i = 0; i < 8; i++) { const a = Rg[k - 1][i], b = Rg[k - 1][(i + 1) % 8], c = Rg[k][(i + 1) % 8], d = Rg[k][i], l = a.distanceTo(b) / 2, m = d.distanceTo(c) / 2, h0 = a.y / 1.7, h1 = d.y / 1.7; for (const [p, u, v] of [[a, -l / 2, h0], [c, m / 2, h1], [b, l / 2, h0], [a, -l / 2, h0], [d, -m / 2, h1], [c, m / 2, h1]]) { P.push(p.x, p.y, p.z); U.push(u, v); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); add2(mesh(g, 0xcf6040, { ...rm, side: 2 }), 0, 22.2, 0); }
    add2(mesh(new THREE.SphereGeometry(.28), 0xd9a93a, { metalness: .9, roughness: .3 }), 0, 36.5, 0); add2(mesh(box(.08, 1.9, .08), 0x333333), 0, 37.4, 0); add2(mesh(box(.8, .08, .08), 0x333333), 0, 37.5, 0); add2(mesh(box(.5, .32, .04), 0x333333), .2, 38.1, 0);
    const clock = canvasTex(256, (g, s) => { g.fillStyle = '#1f4a45'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#e6c25a'; g.lineWidth = 7; for (let i = 0; i < 12; i++) { g.save(); g.translate(128, 128); g.rotate(i * Math.PI / 6); g.fillRect(-4, -114, 8, 24); g.restore(); } g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 48, 128 - 30); g.moveTo(128, 128); g.lineTo(128, 34); g.stroke(); }, { repeat: false });
    const arch = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h * .65); s.quadraticCurveTo(w / 2, h * .88, 0, h); s.quadraticCurveTo(-w / 2, h * .88, -w / 2, h * .65); return new THREE.ShapeGeometry(s, 8); };
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, d = (k % 2 ? 5.15 : 5.1) + .04, S = Math.sin(a), C = Math.cos(a), q = (m, u, v, o = 0) => add2(m, S * (d + o) + C * u, v, C * (d + o) - S * u, a); q(mesh(new THREE.PlaneGeometry(2.05, 2.05), 0xa9bfa6), 0, 19.6, -.015); q(new THREE.Mesh(new THREE.CircleGeometry(.95, 32), new THREE.MeshStandardMaterial({ map: clock, roughness: .5 })), 0, 19.6); for (const u of [-3.2, 3.2]) { q(mesh(new THREE.PlaneGeometry(1.5, 2.3), 0xd9cfb8), u, 19.6, -.01); q(mesh(new THREE.PlaneGeometry(1.2, 2), 0x1f1c1a), u, 19.6); for (let i = 0; i < 7; i++) q(mesh(box(1.2, .05, .14), 0x3a332e), u, 18.75 + i * .28, .04); } q(mesh(arch(1.8, 4.2), 0xcbbd9d), 0, 11.6); q(mesh(arch(1.3, 3.7), 0x20262b, { roughness: .15, metalness: .5 }), 0, 11.8, .02); q(mesh(arch(1.5, 3.4), 0xcbbd9d), 0, 3.4); q(mesh(arch(1.1, 3), 0x20262b, { roughness: .15, metalness: .5 }), 0, 3.55, .02); }
    { const Q = []; for (let k = 0; k < 4; k++) for (const e of [-1, 1]) for (let i = 0; i < 20; i++) { const w = i % 2 ? .95 : .55; Q.push(new THREE.BoxGeometry(w, .56, .08).translate(e * (5.17 - w / 2), -.6 + i * .86, 5.14).rotateY(k * Math.PI / 2)); } G.add(mesh(mergeGeometries(Q), 0xd3c6a6)); }
    // Gotische Fenster am Schiff
    for (const [z0, ry, sgn] of [[155.35, 0, 1], [145.7, Math.PI, -1]]) for (let i = 0; i < 4; i++) { const xx = -122.6 + i * 3.9; if (sgn < 0 && i > 0) continue; const zz = z0 + (xx + 111) * .035 + sgn * .06; add(mesh(arch(1.6, 4), 0xcbbd9d), xx, y + 1.5, zz, ry); add(mesh(arch(1.15, 3.55), 0x20262b, { roughness: .15, metalness: .5 }), xx, y + 1.7, zz + sgn * .03, ry); }
  }
  { // Rathaus: Dachreiter
    const G = new THREE.Group(); add(G, -146.7, 15.5, 227.7, .24); const p = (m, a, b, c) => { m.position.set(a, b, c); G.add(m); };
    p(mesh(box(1.3, .7, 1.3), 0x4a4f45), 0, .2, 0); for (const a of [-1, 1]) for (const c of [-1, 1]) p(mesh(box(.12, 1.3, .12), 0x3f463f), a * .5, 1.1, c * .5);
    p(mesh(new THREE.SphereGeometry(.32, 14, 10), 0xa9823a, { metalness: .8, roughness: .35 }), 0, 1.1, 0); p(mesh(pyramid(1.9, 1.2), 0x3d4a42), 0, 2.3, 0); p(mesh(box(.06, 1.1, .06), 0x222222), 0, 3.2, 0);
  }
  const textPlane = (txt, w, h, bg, fg, font = 'bold 84px Georgia') => { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d'); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); } g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 512, c.height / 2, 980); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .6 })); };
  world.trees = natur.trees; world.busch = natur.busch; world.gleisH = ST.gleisH;
  wahrzeichen({ scene, T, canvasTex, rng, groundH, buildingAt, addSeg, platte, world });
  { // Brunnen auf dem Dorfplatz
    const x = -126.3, z = 195.3, y = groundH(x, z); add(mesh(box(3.2, .75, 3.2), 0xb9ad93, { map: T.stone }), x, y + .37, z); add(mesh(box(2.6, .05, 2.6), 0x4f7d86, { roughness: .05, metalness: .3 }), x, y + .76, z);
    for (const [a, b] of [[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]].map((p, i, A) => [p, A[(i + 1) % 4]])) addSeg([x + a[0], z + a[1]], [x + b[0], z + b[1]]);
  }
  { const u = [49.18, 238.0]; const x = 32.5, z = 236.6; if (!buildingAt(x, z)) { const y = groundH(x, z), w = { map: T.boards }; add(mesh(box(.2, 3, .2), 0x4a3728, w), x, y + 1.5, z); add(mesh(box(1.5, .16, .16), 0x4a3728, w), x, y + 2.25, z); for (const s of [-1, 1]) { const r = add(mesh(box(1.2, .06, .6), 0x30271f), x + s * .48, y + 2.95, z); r.rotation.z = -s * .75; } } }
  // Laternen, Ampeln, Bänke, Haltestellen
  const lampen = [], lamp = (x, z) => lampen.push([x, groundH(x, z), z]);
  world.points.filter(p => p.k === 'street_lamp').forEach(p => lamp(...p.p));
  const main = world.roads.filter(r => r.name === 'Schwedenstraße'); let acc = 0;
  for (const r of main) for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], l = Math.hypot(b[0] - a[0], b[2] - a[2]); acc += l; if (acc > 32 && !r.bridge) { acc = 0; const s = r.w / 2 + 1.4, x = b[0] - (b[2] - a[2]) / l * s, z = b[2] + (b[0] - a[0]) / l * s; if (!buildingAt(x, z)) lamp(x, z); } }
  for (const p of world.points) {
    const [x, z] = p.p;
    if (p.k === 'bench') { const y = groundH(x, z); add(mesh(box(1.7, .07, .45), 0x7a5233, { map: T.boards }), x, y + .46, z); for (const s of [-.65, .65]) add(mesh(box(.08, .45, .4), 0x444444), x + s, y + .22, z); }
    if (p.k === 'traffic_signals') for (const s of [-1, 1]) { let q = roadsAt(x, z).filter(t => t.r.name === 'Schwedenstraße').sort((a, b) => segD(x, z, a)[0] - segD(x, z, b)[0])[0]; if (!q) continue; const l = Math.hypot(q.b[0] - q.a[0], q.b[2] - q.a[2]) || 1, o = s * (q.r.w / 2 + .5), X = x - (q.b[2] - q.a[2]) / l * o, Z = z + (q.b[0] - q.a[0]) / l * o, y = groundH(X, Z); add(mesh(new THREE.CylinderGeometry(.06, .06, 3, 8), 0x8a8f90), X, y + 1.5, Z); const ry = Math.atan2(q.b[0] - q.a[0], q.b[2] - q.a[2]) + (s > 0 ? 0 : Math.PI); add(mesh(box(.32, .95, .25), 0x15181a), X, y + 3, Z, ry); [0xff3322, 0x55430f, 0x0f4a22].forEach((c, i) => add(mesh(new THREE.SphereGeometry(.1, 10, 8), c, { emissive: c, emissiveIntensity: i ? .2 : 1.4 }), X + Math.sin(ry) * .12, y + 3.3 - i * .29, Z + Math.cos(ry) * .12)); }
    if (p.k === 'bus_stop') { const y = groundH(x, z); add(mesh(new THREE.CylinderGeometry(.04, .04, 2.6, 8), 0x9a9a9a), x, y + 1.3, z); add(mesh(new THREE.CylinderGeometry(.32, .32, .04, 24).rotateX(Math.PI / 2), 0xf2c418), x, y + 2.7, z); const t = textPlane('H', .4, .4, null, '#0a7a3b', 'bold 700px Arial'); t.material.transparent = true; add(t, x, y + 2.7, z + .025); }
  }
  { const kopf = new THREE.MeshStandardMaterial({ color: 0xf3efdf, emissive: 0xffc777, emissiveIntensity: 1 }); kopf.onBeforeCompile = s => { s.uniforms.uNacht = UMWELT.nacht; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNacht;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance*=.06+uNacht*6.;'); };
    const an = (g, m, y) => { const q = new THREE.InstancedMesh(g, m, lampen.length); lampen.forEach((l, i) => q.setMatrixAt(i, new THREE.Matrix4().makeTranslation(l[0], l[1] + y, l[2]))); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; scene.add(q); };
    const eisen = new THREE.MeshStandardMaterial({ color: 0x2b3330, metalness: .5, roughness: .7 }); an(new THREE.CylinderGeometry(.05, .08, 4.2, 8), eisen, 2.1); an(new THREE.CylinderGeometry(.26, .16, .5, 4), kopf, 4.4); an(pyramid(.7, .25), eisen, 4.77); }
  // Straßenschilder an den Einmündungen
  const seen = new Set(); for (const r of world.roads) if (r.name && !seen.has(r.name) && ['residential', 'tertiary'].includes(r.kind)) { const p = r.p.find(q => main.some(m => m !== r && m.p.some(w => Math.hypot(w[0] - q[0], w[2] - q[2]) < 14))); if (!p) continue; seen.add(r.name); const x = p[0] + 4.6, z = p[2] + 4.6; if (buildingAt(x, z) || roadsAt(x, z).some(t => segD(x, z, t)[0] < t.r.w / 2)) continue; const y = groundH(x, z); add(mesh(new THREE.CylinderGeometry(.035, .035, 2.7, 8), 0x9a9a9a), x, y + 1.35, z); for (const s of [0, Math.PI]) { const t = textPlane(r.name, 1.5, .3, '#1d3f8f', '#ffffff', 'bold 110px Arial'); add(t, x + Math.sin(s) * .02, y + 2.6, z + Math.cos(s) * .04, s); } }
  // Parkende Autos (Positionen aus dem Luftbild)
  const geparkt = [[-125.4, 188.7, 0, 0xb8431f], [-126, 191.6, 0, 0x2b4f86], [-138.8, 212.8, .15, 0x4b5157], [-138.9, 215.6, .1, 0xb01c22], [-122.5, 209, 0, 0x1b1d20], [-121.8, 213.9, 0, 0x33373b], [-137, 226, .2, 0xe8e9ea], [-164.2, 229.6, .3, 0xc9ccd0], [-163.8, 232.4, .3, 0x3a3f46], [-97.7, 230.2, 0, 0x55595c], [-83, 209.5, 1.5, 0xf0f0f0], [-75.6, 204, 1.5, 0xf5f5f5], [241.5, -312.3, 1, 0x2f3336], [227.3, -292.8, 1.2, 0xe5e6e8]].filter(a => !buildingAt(a[0], a[1]));

  // ---------- Bäume und Gras ----------
  let baeume, buesche, zaunBau;
  // Jeder Baum ist einzeln bekannt: zum Fällen, Nachwachsen und damit ein Neubau der Kachel keine doppelten Stämme anlegt
  const BAUM = new Map(), BGRID = new Map(), gefaellt = new Set(), baumKey = (x, z) => x + '|' + z; let BTEILE = null, LAUBM = null; const BUSCH = new Map(), BUGRID = new Map(), buschWeg = new Set();
  {
    const r = rng(77), BT = BTEILE = baumTeile({ rng, wiegen, blatt: T.leaf, fest });
    const lm = LAUBM = new THREE.MeshStandardMaterial({ map: T.leaf, alphaTest: .42, alphaToCoverage: true, side: 2, roughness: .9 }); lm.onBeforeCompile = s => { wiegen(s, '.045'); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', DECKUNG).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal=normalize(vNormal);'); };
    baeume = (liste, ziel) => { const L = [[], []], K = [], F_ = new THREE.Color(); for (const [x, z, R0, F, H0] of liste) { const y = terrainH(x, z), q = r(), H = H0 || R0 * (2.6 + r() * .7) + .6, schlank = Math.min(1, Math.max(0, H / R0 / 2 - 1.6)), R = R0 * (1 + schlank * .12), kh = Math.min(H * .43, R * (1.35 + schlank * 1.1)), my = H - kh, art = q * 7 % 1 < .55 ? 0 : 1, m = r();
      F ? F_.setHSL(F, .9, .34) : m > .975 ? F_.setHSL(.01, .3, .22) : m > .93 ? F_.setHSL(.16, .42, .36) : F_.setHSL(.215 + q * .075, .27 + r() * .16, .27 + r() * .13); const id = baumKey(x, z), weg = gefaellt.has(id); let B = BAUM.get(id); if (!B) { B = { id, x, z, R, H, my, art, teile: [], seg: null }; BAUM.set(id, B); push(BGRID, Math.floor(x / 20) + ':' + Math.floor(z / 20), B); } B.teile = []; B.farbe = 0; L[art].push([new THREE.Matrix4().compose(V(x, y + my, z), new THREE.Quaternion().setFromAxisAngle(UP, r() * 6), V(R * (.94 + r() * .16), kh, R * (.94 + r() * .16))), B.farbe = F_.getHex(), B.teile]); if (weg) L[art].at(-1)[0].makeScale(0, 0, 0).setPosition(x, y, z); K.push([new THREE.Matrix4().compose(V(x, y - .15, z), new THREE.Quaternion().setFromAxisAngle(UP, r() * 6), V(R * .72, my + .15, R * .72)), m > .93 && m < .975 ? 0xf2efe6 : F_.setHSL(.08, .12 + r() * .14, .5 + r() * .22).getHex(), B.teile]); if (weg) K.at(-1)[0].makeScale(0, 0, 0).setPosition(x, y, z); if (R0 > 1.6 && !B.seg) { B.seg = addSeg([x - .12, z], [x + .12, z]); B.seg[6] = B; if (weg) B.seg[4] = { an: false }; } }
      BT.kronen.forEach((g, i) => kachel(g, BT.lm, L[i], 95, ziel, 60, 0, true)); kachel(BT.grob, BT.lm, L.flat(), 1500, ziel, 60, 95); kachel(BT.stamm, BT.km, K, 330, ziel, 60, 0, true); };
    buesche = (liste, ziel) => { const L = liste.filter(b => !buildingAt(b[0], b[1]) && !buschWeg.has(b[0] + ':' + b[1])).map(([x, z, h]) => { const q = r(), id = x + ':' + z, teile = []; let B = BUSCH.get(id); if (B) B.teile = teile; else { BUSCH.set(id, B = { id, x, z, h, teile }); push(BUGRID, key(Math.floor(x / CELL), Math.floor(z / CELL)), B); } return [new THREE.Matrix4().compose(V(x, terrainH(x, z) + h * .42, z), new THREE.Quaternion().setFromAxisAngle(UP, q * 6), V(h * .5 + .2, h * .52, h * .5 + .2)), q > .93 ? [0xb0506a, 0xc9a23a, 0xd8d2c8][q * 900 % 3 | 0] : new THREE.Color().setHSL(.22 + q * .08, .36, .24 + r() * .14).getHex(), teile]; }); kachel(BT.klein, BT.lm, L, 210, ziel, 60); };
    zaunBau = zaeune({ T, terrainH, addSeg, kachel, fest, blatt: Object.assign(lm.clone(), { color: new THREE.Color(0x9aa38c), onBeforeCompile: lm.onBeforeCompile }), canvasTex, rng, buildingAt }); const eigen = [[140, -235, 42], [-120, 185, 30], [598, -65, 50], [817, 12, 30]]; zaunBau(natur.zaun.filter(q => !aufWeg(q) && !eigen.some(e => Math.hypot(q[1] - e[0], q[2] - e[1]) < e[2]) && !(world.kahl || []).some(P => inPoly((q[1] + q[3]) / 2, (q[2] + q[4]) / 2, P))), scene);
    baeume(world.trees, scene); buesche(natur.busch.filter(q => !eigen.some(e => Math.hypot(q[0] - e[0], q[1] - e[1]) < e[2]) && !(world.kahl || []).some(P => inPoly(q[0], q[1], P))), scene);
    {
      const G = new Float32Array(gb), bl = mergeGeometries([0, 1.05, 2.1].map(a => new THREE.PlaneGeometry(.75, .34).translate(0, .15, 0).rotateY(a))); const nn = bl.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0);
      const gt = new Map(), lim = G.length; for (let i = 0; i < lim; i += 2) if (!(world.kahl || []).some(P => inPoly(G[i], G[i + 1], P))) push(gt, Math.floor(G[i] / 60) + ':' + Math.floor(G[i + 1] / 60), [new THREE.Matrix4().compose(V(G[i], terrainH(G[i], G[i + 1]), G[i + 1]), new THREE.Quaternion().setFromAxisAngle(UP, r() * 6), V(1, .7 + r() * .8, 1)), new THREE.Color().setHSL(.22 + r() * .05, .4, .33 + r() * .14).getHex()]);
      const gm = lm.clone(); gm.onBeforeCompile = s => { wiegen(s, 'max(0.,position.y)*.35'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal=normalize(vNormal);'); }; gm.customProgramCacheKey = () => 'gras'; gm.map = T.blade; gm.alphaTest = .4; world.grassTiles = []; for (const a of gt.values()) { const m = instMesh(bl, gm, a); m.computeBoundingSphere(); m.frustumCulled = true; m.voll = m.count; world.grassTiles.push(m); }
    }
  }
  const collide = (p, R, hoch = false) => { collide.niedrig = false; for (let it = 0; it < 3; it++) for (let i = Math.floor((p.x - R) / CELL); i <= Math.floor((p.x + R) / CELL); i++) for (let j = Math.floor((p.z - R) / CELL); j <= Math.floor((p.z + R) / CELL); j++) for (const s of segGrid.get(key(i, j)) || []) { if (s[4] && (s[4] === 1 ? (hoch === 'auto' ? s[5] : hoch) : !s[4].an)) continue; const dx = s[2] - s[0], dz = s[3] - s[1], L = dx * dx + dz * dz || 1, t = Math.min(1, Math.max(0, ((p.x - s[0]) * dx + (p.z - s[1]) * dz) / L)), ex = p.x - s[0] - t * dx, ez = p.z - s[1] - t * dz, d = Math.hypot(ex, ez); if (d < R && d > 1e-5) { if (s[4] === 1) collide.niedrig = true; p.x += ex / d * (R - d); p.z += ez / d * (R - d); } } };
  // Laufweg für Passanten: Schwedenstraße als Kette
  const path = []; { const pool = main.map(r => r.p); let cur = pool.splice(pool.indexOf(pool.reduce((a, b) => Math.min(...a.map(q => q[0])) < Math.min(...b.map(q => q[0])) ? a : b)), 1)[0]; if (cur[0][0] > cur.at(-1)[0]) cur = [...cur].reverse(); path.push(...cur); for (; ;) { const e = path.at(-1); let bi = -1, rev = false; pool.forEach((q, i) => { if (Math.hypot(q[0][0] - e[0], q[0][2] - e[2]) < .5) { bi = i; rev = false; } else if (Math.hypot(q.at(-1)[0] - e[0], q.at(-1)[2] - e[2]) < .5) { bi = i; rev = true; } }); if (bi < 0) break; const q = pool.splice(bi, 1)[0]; path.push(...(rev ? [...q].reverse() : q).slice(1)); } }
  // Autos brechen durch leichte Zäune: Feld verschwindet, Kollision auch
  // Hohe Hecken und Sichtschutz brauchen Schwung. wucht: Tempo in m/s, bereits mit dem Gewicht des Fahrzeugs verrechnet
  const NULL4 = new THREE.Matrix4().makeScale(0, 0, 0), leeren = teile => { for (const [m, q] of teile) { m.setMatrixAt(q, NULL4); m.instanceMatrix.needsUpdate = true; } };
  const noetig = f => f.art === 'sicht' ? 7 : f.art === 'hecke' && f.h > 1.5 ? Math.min(14, 3 + f.h * 1.4) : 0;
  const amSeg = (p, R, s) => { const dx = s[2] - s[0], dz = s[3] - s[1], L = dx * dx + dz * dz || 1, t = Math.min(1, Math.max(0, ((p.x - s[0]) * dx + (p.z - s[1]) * dz) / L)); return Math.hypot(p.x - s[0] - t * dx, p.z - s[1] - t * dz) < R; };
  const umfeld = function* (p, R) { for (let i = Math.floor((p.x - R) / CELL); i <= Math.floor((p.x + R) / CELL); i++) for (let j = Math.floor((p.z - R) / CELL); j <= Math.floor((p.z + R) / CELL); j++) yield* segGrid.get(key(i, j)) || []; };
  const brich = (p, R, wucht = 99) => { let n = null; for (const s of umfeld(p, R)) { const f = s[5]; if (!f || s[4] !== 1 && s[4] !== 0 || noetig(f) > wucht || !amSeg(p, R, s)) continue; s[4] = { an: false }; if (!f.weg) { f.weg = true; zaunBau.kaputt.add(f.k); leeren(f.teile); for (const [m, ab, zahl] of f.netz || []) { const q = m.geometry.attributes.position; for (let i = ab; i < ab + zahl; i++) q.setXYZ(i, f.x, -50, f.z); q.needsUpdate = true; } } f.noetig = noetig(f); n = f; } return n; };
  const heckeBei = (x, z, R = 1.5) => { for (const s of umfeld({ x, z }, R)) if (s[4] === 0 && s[5]?.art === 'hecke' && amSeg({ x, z }, R, s)) return s[5]; return null; };
  // Baum im Weg: erst der mit festem Stamm, sonst ein junger ohne eigene Kollision
  const baumImWeg = (p, R) => { for (const s of umfeld(p, R)) if (s[6] && !s[4] && amSeg(p, R, s)) return s[6]; const b = baumBei(p.x, p.z, R); return b && !b.seg ? b : null; };
  const buschImWeg = (p, R) => { let n = null; for (let i = Math.floor((p.x - R) / CELL); i <= Math.floor((p.x + R) / CELL); i++) for (let j = Math.floor((p.z - R) / CELL); j <= Math.floor((p.z + R) / CELL); j++) for (const b of BUGRID.get(key(i, j)) || []) if (!buschWeg.has(b.id) && Math.hypot(b.x - p.x, b.z - p.z) < R) { buschWeg.add(b.id); leeren(b.teile); n = b; } return n; };
  // Bewegung in kurzen Schritten, damit bei hohem Tempo niemand durch eine Wand rutscht
  const gleite = (x, z, p, R, hoch) => { const dx = p.x - x, dz = p.z - z, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (R * .6))); let tief = false; p.x = x; p.z = z; for (let i = 0; i < n; i++) { p.x += dx / n; p.z += dz / n; collide(p, R, hoch); tief ||= collide.niedrig; } collide.niedrig = tief; };
  const baumBei = (x, z, weit = 2.2) => { let b = null, d = weit; const i = Math.floor(x / 20), j = Math.floor(z / 20); for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) for (const q of BGRID.get((i + a) + ':' + (j + c)) || []) { if (gefaellt.has(q.id)) continue; const e = Math.hypot(q.x - x, q.z - z); if (e < d) { d = e; b = q; } } return b; };
  const faelle = B => { gefaellt.add(B.id); if (B.seg) B.seg[4] = { an: false }; for (const q of B.teile) { const [m, i] = q; m.getMatrixAt(i, q[2] ||= new THREE.Matrix4()); m.setMatrixAt(i, NULL4); m.instanceMatrix.needsUpdate = true; } };
  // Nachwachsen: Stamm und Krone kommen zurück; wurde die Kachel inzwischen neu gebaut, erst beim nächsten Bau
  const wachsen = B => { gefaellt.delete(B.id); if (B.seg) B.seg[4] = 0; for (const [m, i, M] of B.teile) if (M) { m.setMatrixAt(i, M); m.instanceMatrix.needsUpdate = true; } };
  const freeNear = (x, z, R = 1.2) => { for (let d = 0; d < 40; d += .7) for (let a = 0; a < 6.28; a += .4) { const X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (buildingAt(X, Z)) continue; const p = { x: X, z: Z }; collide(p, R); if (Math.hypot(p.x - X, p.z - Z) < .01) return [X, Z]; } return [x, z]; };
  const sign = (txt, x, z, bg, fg, w = 4) => { const y = groundH(x, z), ry = Math.atan2(...(() => { const q = path.reduce((a, b) => Math.hypot(b[0] - x, b[2] - z) < Math.hypot(a[0] - x, a[2] - z) ? b : a); return [q[0] - x, q[2] - z]; })()); for (const s of [0, Math.PI]) add(textPlane(txt, w, .8, bg, fg, 'bold 110px Arial'), x + Math.sin(ry + s) * .05, y + 2.9, z + Math.cos(ry + s) * .05, ry + s); for (const k of [-1, 1]) add(mesh(box(.1, 3.3, .1), 0x777777), x + Math.cos(ry) * k * w * .45, y + 1.65, z - Math.sin(ry) * k * w * .45); };
  // ---------- Bau einer Streckenkachel in kleinen Schritten ----------
  const neueWege = [];
  function* kachelBau(D, ziel, neu) {
    if (neu) { D.buildings.forEach(regHaus); D.roads.forEach(regWeg); neueWege.push(D.roads); yield; }
    for (const [i, r] of D.roads.entries()) { wegBauen(r); if (i % 12 === 11) yield; } wegeAus(ziel); yield;
    for (const [i, b] of D.buildings.entries()) { hausBauen(b, Math.round(b.c[0] * 7 + b.c[1])); if (i % 5 === 4) yield; } huelleAus(ziel); yield; teileAus(ziel); yield;
    zaunBau(D.zaun.filter(q => !aufWeg(q)), ziel, !neu); yield; baeume(D.trees, ziel); yield; buesche(D.busch, ziel); yield;
  }
  const bauteile = { GP, glasM, T, std, SM, quadMesh, kachel, fest, GB, MAT, textPlane, mesh, box, canvasTex, inPoly, platte, terrainH, bodenMat, holzM, UMWELT };
  return { get laubM() { return LAUBM; }, baumBei, faelle, wachsen, gefaellt, BAUM, get baumteile() { return BTEILE; }, wasser, neueWege, brich, heckeBei, baumImWeg, buschImWeg, gleite, imHaus, kachelBau, bauteile, tuerBei, tueren, drinMain, geparkt, lampen: [...lampen, ...(world.zusatzlampen || [])], kacheln, addSeg, world, groundH, collide, buildingAt, freeNear, sign, roadsAt, segD, path, bounds: { x0: M.x0 + 8, x1: M.x0 + SX - 8, z0: zTop + 8, z1: M.z0 - 18 }, drin: (x, z) => drinMain(x, z) || ST.drin(x, z), ortho: { x0: M.x0, z0: zTop, w: SX, h: SZ }, stats: { get fenster() { return nFenster; }, get balken() { return nBalken; }, haeuser: world.buildings.length } };
}
