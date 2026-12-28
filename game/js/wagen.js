// Echte Automodelle: lädt autos/<name>.glb (gebaut mit tools/npm/autobacken.mjs), zwei Detailstufen, eigene Räder, Lackfarbe je Wagen.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// Fahrwerte: vmax m/s, acc m/s², griff Kurvengriff, ego Augenpunkt [x links +, y, z], sitz Platz der Figur
export const WAGEN = {
  kombi: { name: 'Passat Kombi', ps: 140, preis: 2900, vmax: 55, acc: 6.0, griff: 8.2, auge: 1.14, tief: .12, cockpit: [.62, .93] },
  golf: { name: 'VW Golf R32', ps: 241, preis: 7900, vmax: 68, acc: 8.4, griff: 9.4, auge: 1.13, cockpit: [.52, .86] },
  focus: { name: 'Ford Focus ST', ps: 250, preis: 12900, vmax: 68, acc: 8.6, griff: 9.6, auge: 1.22 },
  bulli: { name: 'VW Bulli T2', ps: 50, preis: 18900, vmax: 30, acc: 3.0, griff: 5.6, wank: .06, auge: 1.45, tief: 1.02, cockpit: [1.72, 1.12], fest: true },
  eklasse: { name: 'Mercedes E-Klasse', ps: 204, preis: 16900, vmax: 65, acc: 7.6, griff: 8.8, auge: 1.18 },
  ranger: { name: 'Ford Ranger Raptor', ps: 213, preis: 34900, vmax: 47, acc: 6.6, griff: 7.6, wank: .05, auge: 1.52, tief: .1, cockpit: [.72, 1.24] },
  mustang67: { name: 'Mustang Fastback 1967', ps: 355, preis: 52000, vmax: 62, acc: 9.2, griff: 7.4, auge: 1.08, fest: true },
  mustang: { name: 'Ford Mustang ROUSH', ps: 710, preis: 59900, vmax: 80, acc: 12.4, griff: 10.2, auge: 1.12 },
  rs6: { name: 'Audi RS 6 Avant', ps: 605, preis: 84900, vmax: 84, acc: 12.6, griff: 11.2, auge: 1.17 },
  porsche: { name: 'Porsche 911 GT3 RS', ps: 500, preis: 149000, vmax: 86, acc: 13.6, griff: 13.2, auge: 1.03 },
  urus: { name: 'Lamborghini Urus', ps: 650, preis: 189000, vmax: 84, acc: 12.8, griff: 11, auge: 1.36, cockpit: [.6, 1.1] },
  aventador: { name: 'Lamborghini Aventador SVJ', ps: 770, preis: 289000, vmax: 97, acc: 16, griff: 14, auge: .93, cockpit: [.66, .7] },
};
export const MASSE = { mustang: [4.79, 2.07, 1.36], mustang67: [4.66, 2.05, 1.36], aventador: [4.94, 2.27, 1.14], urus: [5.11, 2.26, 1.65], focus: [4.36, 1.98, 1.51], ranger: [5.36, 2.22, 1.86], rs6: [4.98, 2.13, 1.46], golf: [4.15, 1.95, 1.35], porsche: [4.55, 1.98, 1.3], bulli: [4.5, 1.99, 1.95], kombi: [4.77, 1.82, 1.5], eklasse: [4.87, 2.08, 1.45] };
for (const [k, w] of Object.entries(WAGEN)) { const [L, B] = MASSE[k]; w.L = L / 2 - .1; w.R = B / 2 - .1; w.sicht = L * 1.32 + .2; w.ego = [.36, w.auge, w.tief ?? -.12]; }

// Ein Material für alles außer Lack, Glas und Bildern: Rauheit, Metall und Leuchten stecken im Eckpunkt
const buntM = (vorn, hinten) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uLv = { value: vorn }; s.uniforms.uLh = { value: hinten }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _mr; varying vec3 vMR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMR = _mr.xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMR; uniform float uLv; uniform float uLh;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vMR.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMR.y;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (vMR.z > .8) totalEmissiveRadiance += vec3(1., .95, .82) * uLv; else if (vMR.z > .3) totalEmissiveRadiance += vec3(1., .03, .02) * uLh;'); }; m.customProgramCacheKey = () => 'wagen_bunt'; return m; };
const BUNT = { aus: buntM(.06, .05), an: buntM(3.2, .9), bremse: buntM(.06, 3.4), beides: buntM(3.2, 3.4) };
const GLASM = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: .04, metalness: .1, side: THREE.DoubleSide }), SCHATTEN = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const LACK = new Map(), lack = f => { const c = new THREE.Color(f), k = c.getHexString(); if (!LACK.has(k)) LACK.set(k, innenDunkel(new THREE.MeshPhysicalMaterial({ color: c, roughness: .34, metalness: .42, clearcoat: 1, clearcoatRoughness: .05, side: THREE.DoubleSide }))); return LACK.get(k); };
// Blech von innen ist dunkel verkleidet, nicht lackiert
const innenDunkel = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(.012);'); }; m.customProgramCacheKey = () => 'wagen_lack'; return m; };
// Schlichtes Cockpit für Modelle ohne Innenraum: Armaturenbrett, Lenkrad, Instrumente. [z, y] der Oberkante
const CM = [new THREE.MeshStandardMaterial({ color: 0x161618, roughness: .8 }), new THREE.MeshStandardMaterial({ color: 0x8a8d92, roughness: .3, metalness: .9 })]; let CT = null;
const cockpit = ([z, y], b) => { const g = new THREE.Group(), add = (geo, m, x, h, t, rx = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, h, t); q.rotation.x = rx; g.add(q); return q; }; if (!CT) { const c = document.createElement('canvas'); c.width = 512; c.height = 160; const q = c.getContext('2d'); q.fillStyle = '#060708'; q.fillRect(0, 0, 512, 160); for (const [x, t] of [[110, 8], [402, 280]]) { q.strokeStyle = '#d6dade'; q.lineWidth = 3; q.beginPath(); q.arc(x, 86, 62, 2.4, 7.0); q.stroke(); for (let i = 0; i <= 8; i++) { const a = 2.4 + i * .575; q.beginPath(); q.moveTo(x + Math.cos(a) * 62, 86 + Math.sin(a) * 62); q.lineTo(x + Math.cos(a) * 50, 86 + Math.sin(a) * 50); q.stroke(); } q.fillStyle = '#d6dade'; q.font = '17px Arial'; q.textAlign = 'center'; q.fillText(t > 9 ? 'km/h' : 'x1000', x, 120); q.strokeStyle = '#ff4a2a'; q.lineWidth = 5; q.beginPath(); q.moveTo(x, 86); q.lineTo(x - 38, 112); q.stroke(); } CT = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }); CT.map.colorSpace = THREE.SRGBColorSpace; }
  const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.02, .1, .14, .11); s.lineTo(.62, .02); s.lineTo(.62, -.4); s.lineTo(.12, -.4); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: b, bevelEnabled: false }); e.translate(0, 0, -b / 2); e.rotateY(-Math.PI / 2); add(e, CM[0], 0, y - .12, z); add(new THREE.BoxGeometry(.4, .1, .16), CM[0], .36, y + .015, z + .1); add(new THREE.PlaneGeometry(.32, .1), CT, .36, y - .02, z - .006).rotation.y = Math.PI; add(new THREE.BoxGeometry(.26, .15, .02), CM[0], 0, y - .06, z - .01); add(new THREE.BoxGeometry(.26, .4, .5), CM[0], 0, y - .4, z - .1);
  const l = new THREE.Group(); l.position.set(.36, y - .12, z - .2); l.rotation.x = .38; g.add(l); const r = new THREE.Mesh(new THREE.TorusGeometry(.18, .017, 10, 36), CM[0]); l.add(r, new THREE.Mesh(new THREE.CylinderGeometry(.055, .06, .04, 20).rotateX(Math.PI / 2), CM[0])); for (const a of [0, Math.PI, -Math.PI / 2]) { const q = new THREE.Mesh(new THREE.BoxGeometry(.13, .026, .012), CM[1]); q.position.set(Math.cos(a) * .11, Math.sin(a) * .11, 0); q.rotation.z = a; l.add(q); } g.lenkrad = l; return g; };

const D = {}, L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export const wagenLaden = n => D[n] ||= L.loadAsync(new URL('../autos/' + n + '.glb', import.meta.url).href).then(g => { const T = { n: [], f: [], r: {} }; g.scene.updateMatrixWorld(true);
  for (const k of g.scene.children) if (/^r\d$/.test(k.name)) T.r[k.name] = { p: k.position.clone(), r: k.userData.r }; g.scene.traverse(m => { if (!m.isMesh) return; const nm = /^[nf]_/.test(m.name) ? m.name : m.parent.name; let rad = null, q = m; while (q && q !== g.scene) { if (/^r\d$/.test(q.name)) rad = q; q = q.parent; } const M = rad ? rad.matrixWorld.clone().invert().multiply(m.matrixWorld) : m.matrixWorld.clone(); T[nm[0]].push({ art: nm.slice(2).replace(/\d.*$/, ''), g: m.geometry, m: m.material, M, rad: rad?.name }); }); return T; });

// Baut einen Wagen in die Gruppe G; füllt sich, sobald das Modell da ist. farbe färbt nur den Lack
export function wagenBauen(G, n, farbe) {
  const A = WAGEN[n], lod = new THREE.LOD(), H = { raeder: [], bunt: [], glas: [], fertig: false, L: A.L }; G.add(lod); G.wagen = H; let zustand = 'aus';
  H.bereit = wagenLaden(n).then(T => { for (const [s, ab] of [['n', 0], ['f', 26]]) { const g = new THREE.Group(), R = {};
      for (const [k, w] of Object.entries(T.r)) { const p = new THREE.Group(), d = new THREE.Group(); p.position.copy(w.p); p.add(d); g.add(p); R[k] = d; H.raeder.push({ p, d, r: w.r, vorn: w.p.z > 0 }); }
      for (const t of T[s]) { const mat = t.art === 'lack' ? lack(farbe) : t.art === 'glas' ? GLASM : t.art === 'tex' ? t.m : BUNT[zustand], m = new THREE.Mesh(t.g, mat); t.M.decompose(m.position, m.quaternion, m.scale); m.receiveShadow = t.art !== 'glas'; m.castShadow = s === 'f' && t.art !== 'glas'; if (t.art === 'glas') { m.renderOrder = 2; H.glas.push(m); } if (mat === BUNT[zustand]) H.bunt.push(m); (t.rad ? R[t.rad] : g).add(m); }
      if (s === 'n' && A.cockpit) { H.cockpit = cockpit(A.cockpit, A.R * 2 - .3); H.cockpit.visible = n !== 'bulli'; g.add(H.cockpit); }
      // Schatten der nahen Stufe wirft das grobe Modell
      if (s === 'n') for (const t of T.f) if (t.art !== 'glas') { const m = new THREE.Mesh(t.g, SCHATTEN); t.M.decompose(m.position, m.quaternion, m.scale); if (t.rad) m.position.add(T.r[t.rad].p); m.castShadow = true; g.add(m); }
      lod.addLevel(g, ab, .1); } lod.addLevel(new THREE.Group(), 420); H.fertig = true; });
  H.licht = z => { if (z === zustand) return; zustand = z; for (const m of H.bunt) m.material = BUNT[z]; };
  H.farbe = f => { farbe = f; const neu = lack(f); lod.traverse(m => { if (m.isMesh && m.material.isMeshPhysicalMaterial) m.material = neu; }); };
  // Ego-Ansicht: eigene Scheiben ausblenden, damit man klar sieht
  H.ego = an => { if (H.innen === an) return; H.innen = an; for (const m of H.glas) m.visible = !an; if (H.cockpit) H.cockpit.visible = an || n !== 'bulli'; };
  H.drehen = (weg, lenk) => { for (const w of H.raeder) { w.d.rotation.x = (w.d.rotation.x + weg / w.r) % 6.2832; if (w.vorn) w.p.rotation.y = lenk * .5; } };
  return H;
}
