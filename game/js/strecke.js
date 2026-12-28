// Umgebung zwischen Herrenberg und Entringen: Höhen, Kacheln, die im Hintergrund entstehen, und das grobe Umland
import * as THREE from 'three';
export async function streckeLaden() {
  const o = 'data/strecke/', [D, hb, ub, fb] = await Promise.all([fetch(o + 'index.json').then(r => r.json()), ...['hoehen.bin', 'umland.bin', 'fern.bin'].map(f => fetch(o + f).then(r => r.arrayBuffer()))]);
  const N = 126, H = new Float32Array(hb), U = new Float32Array(ub), L = D.umland, K = new Map(D.kacheln.map(([i, j], n) => [i * 100 + j, n])), nr = (x, z) => K.get(Math.floor(x / 500) * 100 + Math.floor(z / 500));
  const bil = (A, off, nx, nz, u, v) => { u = Math.min(Math.max(u, 0), nx - 1.001); v = Math.min(Math.max(v, 0), nz - 1.001); const i = u | 0, j = v | 0, a = u - i, b = v - j, h = (p, q) => A[off + q * nx + p]; return a + b <= 1 ? h(i, j) + a * (h(i + 1, j) - h(i, j)) + b * (h(i, j + 1) - h(i, j)) : h(i + 1, j + 1) + (1 - a) * (h(i, j + 1) - h(i + 1, j + 1)) + (1 - b) * (h(i + 1, j) - h(i + 1, j + 1)); };
  const h = (x, z) => { const n = nr(x, z); if (n != null) return bil(H, n * N * N, N, N, (x - Math.floor(x / 500) * 500) / 4, (z - Math.floor(z / 500) * 500) / 4); return bil(U, 0, L.nx, L.nz, (x - L.x0) / L.step, (z - L.z0) / L.step); };
  // Gleishöhe an der nächsten Stelle der Strecke
  const G = D.gleis, gleisI = (x, z) => { let b = 0, d = 1e9; for (let i = 0; i < G.length; i += 6) { const e = (G[i][0] - x) ** 2 + (G[i][2] - z) ** 2; if (e < d) { d = e; b = i; } } const c = b; for (let i = Math.max(0, c - 6); i < Math.min(G.length, c + 7); i++) { const e = (G[i][0] - x) ** 2 + (G[i][2] - z) ** 2; if (e < d) { d = e; b = i; } } return [b, Math.sqrt(d)]; };
  return { D, N, H, U, rails: D.rails, h, drin: (x, z) => nr(x, z) != null, gleisI, gleisH: (x, z) => G[gleisI(x, z)[0]][1], fb };
}
export function strecke({ scene, W, ST, bahn }) {
  const { D, N, H, U, fb } = ST, L = D.umland, B = W.bauteile, lader = new THREE.TextureLoader(), K = new Map(), daten = 'data/strecke/';
  { // Umland mit Luftbild, unter den Kacheln abgesenkt
    const p = [], uv = [], ix = [], drin = (x, z) => [[-10, -10], [10, -10], [10, 10], [-10, 10]].some(([a, b]) => W.drin(x + a, z + b)); for (let j = 0; j < L.nz; j++) for (let i = 0; i < L.nx; i++) { const x = L.x0 + i * L.step, z = L.z0 + j * L.step; p.push(x, U[j * L.nx + i] - (drin(x, z) ? 4 : 0), z); uv.push(i / (L.nx - 1), 1 - j / (L.nz - 1)); if (i < L.nx - 1 && j < L.nz - 1) { const k = j * L.nx + i; ix.push(k, k + L.nx, k + 1, k + 1, k + L.nx, k + L.nx + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, B.bodenMat(lader.load(daten + 'umland.jpg'), (L.nx - 1) * L.step, (L.nz - 1) * L.step)));
    const rand = new THREE.Mesh(new THREE.RingGeometry(4000, 14000, 48, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6f8450, roughness: 1 })); rand.position.set(100, -14, -1600); scene.add(rand);
    const n = new Uint32Array(fb, 0, 1)[0], q = new Int16Array(fb, 4, n * 3), P = new Float32Array(n * 3); for (let i = 0; i < P.length; i++) P[i] = q[i] / 4; const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.BufferAttribute(P, 3)); const c = new Uint8Array(fb, 4 + n * 6, n * 3), C = new Float32Array(n * 3); for (let i = 0; i < C.length; i++) C[i] = (c[i] / 255) ** 2.2; f.setAttribute('color', new THREE.BufferAttribute(C, 3)); f.computeVertexNormals(); scene.add(new THREE.Mesh(f, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: 2 })));
  }
  function* gelaende(i, j, n, ziel) {
    const x0 = i * 500, z0 = j * 500, p = new Float32Array(N * N * 3), uv = new Float32Array(N * N * 2), ix = [], M = (x, z) => W.drinMain(x + 2, z + 2) && W.drinMain(x + 2.01, z + 2.01); for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const k = b * N + a, x = x0 + a * 4, z = z0 + b * 4; p.set([x, H[n * N * N + k], z], k * 3); uv.set([a / 125, 1 - b / 125], k * 2); if (a < 125 && b < 125 && !M(x, z)) ix.push(k, k + N, k + 1, k + 1, k + N, k + N + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const t = lader.load(`${daten}k_${i}_${j}.jpg`), m = new THREE.Mesh(g, B.bodenMat(t, 500, 500)); m.receiveShadow = true; m.userData.eigen = true; ziel.add(m);
    const s = [], si = []; for (const [f, g2] of [[a => [a, 0]], [a => [a, 125]], [a => [0, a]], [a => [125, a]]]) for (let a = 0; a < 125; a++) { const q = [f(a), f(a + 1)].map(([u, v]) => (v * N + u) * 3), o = s.length / 3; for (const k of q) s.push(p[k], p[k + 1], p[k + 2], p[k], p[k + 1] - 5, p[k + 2]); si.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(s, 3)); sg.setIndex(si); sg.computeVertexNormals(); const sm = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: 0x6b7a4c, roughness: 1, side: 2 })); sm.userData.eigen = true; ziel.add(sm); yield;
  }
  const ab = (x, z, k) => Math.hypot(Math.max(k.i * 500 - x, 0, x - k.i * 500 - 500), Math.max(k.j * 500 - z, 0, z - k.j * 500 - 500));
  const alle = D.kacheln.map(([i, j], n) => ({ i, j, n, da: false, reg: false })); let arbeit = null, holt = null;
  function* baue(k) { const ziel = k.ziel = new THREE.Group(); scene.add(ziel); yield* gelaende(k.i, k.j, k.n, ziel); yield* W.kachelBau(k.D, ziel, !k.reg); yield* bahn.kachel(k.i, k.j, ziel, !k.reg, W); ziel.traverse(o => { if (!o.userData.beweglich) { o.updateMatrix(); o.matrixAutoUpdate = false; } }); k.reg = true; k.da = true; k.D = null; }
  function weg(k) { W.kacheln.splice(0, W.kacheln.length, ...W.kacheln.filter(m => m.parent !== k.ziel)); k.ziel.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !o.geometry.userData.geteilt) o.geometry.dispose(); if (o.userData.eigen) { o.material.map?.dispose(); o.material.dispose(); } }); scene.remove(k.ziel); k.ziel = null; k.da = false; }
  const naechste = (x, z, weit) => alle.filter(k => !k.da && !k.ziel && ab(x, z, k) < weit).sort((a, b) => ab(x, z, a) - ab(x, z, b))[0];
  const lade = async k => { k.D = await fetch(`${daten}k_${k.i}_${k.j}.json`).then(r => r.json()); };
  function tick(x, z, weit = 900, ms = 4) {
    if (arbeit) { const t = performance.now(); do { if (arbeit.next().done) { arbeit = null; break; } } while (performance.now() - t < ms); return; }
    if (holt) return; const k = naechste(x, z, weit); if (k) { holt = lade(k).then(() => { arbeit = baue(k); holt = null; }); return; } const f = alle.find(k => k.da && ab(x, z, k) > weit + 700); if (f) weg(f);
  }
  // Für Sprünge (Zeitraffer, Fotos): alles in der Nähe sofort bauen
  async function sofort(x, z, weit = 450) { while (holt) await holt; while (arbeit) if (arbeit.next().done) arbeit = null; let k; while (k = naechste(x, z, weit)) { await lade(k); for (const _ of baue(k)); } }
  const bereit = (x, z) => { const k = alle.find(k => ab(x, z, k) === 0); return !k || k.reg; };
  return { tick, sofort, bereit, alle };
}
