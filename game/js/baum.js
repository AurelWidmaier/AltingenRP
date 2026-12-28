// Bäume: Laub aus einzelnen Blättern an Zweigen, Kronen aus mehreren Ballen, Stamm mit Ästen und Rinde
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// Durchsichtige Stellen bekommen Laubgrün statt Schwarz, sonst hätten ferne Blätter dunkle Ränder
export function laubTextur(rng) {
  const s = 512, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d', { willReadFrequently: true }), r = rng(55);
  const blatt = (x, y, a, l, v) => { g.save(); g.translate(x, y); g.rotate(a); const b = l * .3, q = g.createLinearGradient(0, -b, 0, b); q.addColorStop(0, `rgb(${v * .8 | 0},${v * .97 | 0},${v * .5 | 0})`); q.addColorStop(.49, `rgb(${v * .86 | 0},${v | 0},${v * .56 | 0})`); q.addColorStop(.51, `rgb(${v * .7 | 0},${v * .84 | 0},${v * .45 | 0})`); q.addColorStop(1, `rgb(${v * .76 | 0},${v * .9 | 0},${v * .5 | 0})`); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .2, -b * 1.35, l * .65, -b, l, 0); g.bezierCurveTo(l * .65, b, l * .2, b * 1.35, 0, 0); g.fill(); g.strokeStyle = `rgba(${v | 0},${v * 1.05 | 0},${v * .7 | 0},.55)`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * .92, 0); g.stroke(); g.restore(); };
  // Viele kurze Zweige kreuz und quer, hinten dunkel, vorne hell. Kein Mittelpunkt, sonst sieht man in jeder Krone Sterne
  for (let i = 0; i < 46; i++) { const e = r() * 6.283, d = Math.sqrt(r()) * s * .33; let a = r() * 6.283, x = s / 2 + Math.cos(e) * d - Math.cos(a) * 45, y = s / 2 + Math.sin(e) * d - Math.sin(a) * 45; const n = 5, h = 118 + i / 46 * 88; g.strokeStyle = '#6a6438'; for (let k = 0; k < n; k++) { const nx = x + Math.cos(a) * 19, ny = y + Math.sin(a) * 19; g.lineWidth = 2.6 - k * .4; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; a += (r() - .5) * .5; for (const q of [-1, 1]) blatt(x, y, a + q * (.55 + r() * .7), 26 + r() * 15, h + r() * 34); if (k === n - 1) blatt(x, y, a, 36, h + 26); } }
  const im = g.getImageData(0, 0, s, s), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = 120; d[i + 1] = 146; d[i + 2] = 78; }
  const t = new THREE.DataTexture(new Uint8Array(d.buffer), s, s, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// Kleine Bildstufen verlieren Deckung: Das gleicht der Shader aus, damit Bäume in der Ferne nicht dünn werden
export const DECKUNG = `#include <map_fragment>
  { vec2 lq=vMapUv*512.; float ll=.5*log2(max(max(dot(dFdx(lq),dFdx(lq)),dot(dFdy(lq),dFdy(lq))),1.)); diffuseColor.a*=1.+ll*.24; }`;
export function baumTeile({ rng, wiegen, blatt, fest }) {
  const lm = new THREE.MeshStandardMaterial({ map: blatt, alphaTest: .42, alphaToCoverage: true, side: 2, roughness: .82, vertexColors: true });
  lm.onBeforeCompile = s => { wiegen(s, '.03+.05*max(0.,position.y+.4)'); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', DECKUNG).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal=normalize(vNormal);').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS > 0
    { float gg=max(0.,dot(normalize(vViewPosition),-directionalLights[0].direction)); reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*vec3(1.15,1.2,.35)*(.03+.24*gg*gg*gg); }
    #endif`); };
  lm.customProgramCacheKey = () => 'krone';
  const krone = (saat, form) => {
    const r = rng(saat), L = [], ballen = [];
    // Ballen: einer in der Mitte, die übrigen ringsum in verschiedenen Höhen
    ballen.push([0, .28, 0, .62]); const n = 9; for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), y = form(i / (n - 1), r), q = Math.sqrt(Math.max(.08, 1 - y * y)) * (.5 + r() * .16); ballen.push([Math.cos(a) * q, y * .72, Math.sin(a) * q, .36 + r() * .14]); }
    for (const [bx, by, bz, br] of ballen) { const k = Math.round(br * 34); for (let i = 0; i < k; i++) { const y = 1 - 2 * (i + .5) / k, a = i * 2.4 + bx * 9, q = Math.sqrt(1 - y * y), d = br * (.72 + r() * .34), n0 = V(Math.cos(a) * q, y, Math.sin(a) * q), c = V(bx + n0.x * d, by + n0.y * d * .9, bz + n0.z * d), g = new THREE.PlaneGeometry(.5, .5); const b = .85 + r() * .4; g.scale(b, b, b); g.rotateZ(r() * 6.28);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n0.clone().add(V((r() - .5) * 1.5, (r() - .5) * 1.5, (r() - .5) * 1.5)).normalize())); g.scale(1, .66, 1); g.translate(c.x, c.y, c.z);
      const p = g.attributes.position, N = g.attributes.normal, f = new Float32Array(12); for (let j = 0; j < 4; j++) { const v = V(p.getX(j), p.getY(j), p.getZ(j)), w = v.clone().sub(V(bx, by, bz)).normalize().multiplyScalar(.65).add(v.clone().multiplyScalar(.55)).add(V(0, .18, 0)).normalize(); N.setXYZ(j, w.x, w.y, w.z); const tief = Math.min(1, Math.max(0, (v.length() - .35) / .6)), h = (.42 + .58 * tief) * (.8 + .2 * Math.min(1, Math.max(0, v.y + .7))); f.set([h, h * (.98 + tief * .02), h], j * 3); } g.setAttribute('color', new THREE.BufferAttribute(f, 3)); g.mitte = c; L.push(g); } }
    return L;
  };
  const gross = (L, jedes, faktor) => fest(mergeGeometries(L.filter((_, i) => i % jedes === 0).map(q => { const g = q.clone(), c = q.mitte; g.translate(-c.x, -c.y, -c.z); g.scale(faktor, faktor, faktor); g.translate(c.x * .9, c.y * .9, c.z * .9); return g; })));
  const A = krone(77, (t, r) => -.55 + t * 1.35), B = krone(131, (t, r) => -.8 + t * 1.75), kronen = [fest(mergeGeometries(A)), fest(mergeGeometries(B))], grob = gross(A, 5, 2), klein = gross(A, 3, 1.25);
  // Stamm mit Wurzelanlauf und Ästen. Höhe 1 liegt in der Mitte der Krone
  const ast = (x0, y0, z0, x1, y1, z1, r0, r1) => { const a = V(x0, y0, z0), b = V(x1, y1, z1), l = a.distanceTo(b), g = new THREE.CylinderGeometry(r1, r0, l, 5, 1, true).translate(0, l / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())); return g.translate(x0, y0, z0); };
  const holz = [new THREE.LatheGeometry([[.2, 0], [.135, .025], [.105, .08], [.09, .4], [.075, .75], [.05, 1], [.02, 1.22]].map(q => new THREE.Vector2(...q)), 9)]; { const r = rng(9); for (let i = 0; i < 7; i++) { const a = i * 2.4, y = .56 + i * .075, e = .42 + r() * .25, m = [Math.cos(a) * e * .5, y + .1, Math.sin(a) * e * .5]; holz.push(ast(0, y, 0, ...m, .04, .028), ast(...m, Math.cos(a + .3) * e, y + .24, Math.sin(a + .3) * e, .028, .01)); } }
  const stamm = fest(mergeGeometries(holz.map(g => { g = g.index ? g.toNonIndexed() : g; return g; })));
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; { const g = c.getContext('2d'), r = rng(12); g.fillStyle = '#8d8071'; g.fillRect(0, 0, 128, 256); for (let i = 0; i < 520; i++) { const v = r(), x = r() * 128, y = r() * 256, h = 14 + r() * 46; g.strokeStyle = v < .55 ? `rgba(48,38,30,${.25 + r() * .45})` : `rgba(190,176,156,${.12 + r() * .3})`; g.lineWidth = 1 + r() * 2.6; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + r() * 8 - 4, y + h * .3, x + r() * 8 - 4, y + h * .7, x + r() * 4 - 2, y + h); g.stroke(); } for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(110,128,72,${r() * .22})`; g.beginPath(); g.ellipse(r() * 128, r() * 256, 5 + r() * 14, 8 + r() * 22, 0, 0, 7); g.fill(); } }
  const rinde = new THREE.CanvasTexture(c); rinde.wrapS = rinde.wrapT = THREE.RepeatWrapping; rinde.repeat.set(2, 5); rinde.colorSpace = THREE.SRGBColorSpace; rinde.anisotropy = 4; const km = new THREE.MeshStandardMaterial({ map: rinde, bumpMap: rinde, bumpScale: 1.6, roughness: 1 });
  return { lm, km, kronen, grob, klein, stamm };
}
