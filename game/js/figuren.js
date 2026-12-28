// Figuren mit Outfits und fahrbare Fahrzeuge
import * as THREE from 'three';
import { WAGEN, wagenBauen } from './wagen.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clone as cloneSkin } from 'three/addons/utils/SkeletonUtils.js';
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .8, ...o });
const mk = (g, m, x = 0, y = 0, z = 0, p) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = true; q.receiveShadow = true; p?.add(q); return q; };
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), S = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b), C = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n);

// Fasst alle starren Netze unter g nach Material zusammen: aus Dutzenden Zeichenaufrufen werden wenige
export function buendeln(g, lassen = new Set()) {
  const L = new Map(), weg = [], M = new THREE.Matrix4(), schluessel = m => [m.type, m.color?.getHex(), m.roughness, m.metalness, m.side, m.map?.uuid, m.emissiveMap?.uuid, m.emissive?.getHex(), m.emissiveIntensity, m.transparent, m.opacity, m.clearcoat, m.flatShading, m.alphaTest].join();
  const geh = (o, mat) => { for (const c of o.children) { if (lassen.has(c)) continue; c.updateMatrix(); const w = new THREE.Matrix4().multiplyMatrices(mat, c.matrix); if (c.isMesh && !c.isInstancedMesh && !c.isSkinnedMesh && !Array.isArray(c.material) && !c.children.length) { const k = schluessel(c.material) + c.castShadow; let e = L.get(k); if (!e) L.set(k, e = { m: c.material, s: c.castShadow, r: c.receiveShadow, l: [] }); let q = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone(); for (const a of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(a)) q.deleteAttribute(a); if (!q.attributes.normal) q.computeVertexNormals(); if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); q.applyMatrix4(w); e.l.push(q); weg.push(c); } else geh(c, w); } };
  geh(g, M); weg.forEach(c => c.removeFromParent()); for (const e of L.values()) { const q = new THREE.Mesh(mergeGeometries(e.l), e.m); q.castShadow = e.s; q.receiveShadow = e.r; q.matrixAutoUpdate = false; g.add(q); } return g;
}
// Kamerastandort: Figuren weiter weg als 140 m werden weder bewegt noch gezeichnet
export const SICHT = new THREE.Vector3();
// ---------- Menschen: Microsoft Rocketbox (MIT) mit aufgezeichneten Bewegungen ----------
const VOR = {}, FIG = 'figuren/', FRAUEN = ['Female_Adult_01', 'Female_Adult_03', 'Female_Adult_09', 'Female_Adult_12', 'Business_Female_01'], MAENNER = ['Male_Adult_01', 'Male_Adult_03', 'Male_Adult_05', 'Male_Adult_08', 'Male_Adult_12', 'Male_Adult_16', 'Gardener_Male_01', 'Delivery_Male_01', 'Business_Male_04', 'Construction_Male_01'], KINDER = ['Female_Child_01', 'Male_Child_01'], BEW = {};
export const LEUTE = [...FRAUEN, ...MAENNER, ...KINDER];
export async function figurenLaden() {
  const L = new GLTFLoader(), TL = new THREE.TextureLoader(), roh = await fetch(FIG + 'bewegung.json').then(r => r.json());
  for (const [n, b] of Object.entries(roh)) {
    const t = Float32Array.from({ length: b.n }, (_, i) => i / 20), tr = [];
    for (const [k, v] of Object.entries(b.T)) { const A = Float32Array.from(v); if (k.startsWith('Motion')) continue; if (k === 'Bip01.position') { const z0 = A[2], weg = A[A.length - 1] - z0; if (/walk|run/.test(n)) for (let i = 0; i < b.n; i++) A[i * 3 + 2] -= z0 + weg * i / (b.n - 1); b.weg = weg / 100; } tr.push(k.endsWith('quaternion') ? new THREE.QuaternionKeyframeTrack(k, t, A) : new THREE.VectorKeyframeTrack(k, t, A)); }
    BEW[n] = new THREE.AnimationClip(n, b.d, tr); BEW[n].tempo = b.weg / b.d;
  }
  const lade = u => { const x = TL.load(FIG + u); x.flipY = true; x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x; };
  await Promise.all([...LEUTE, 'Business_Male_01', 'Chef_Female_01', 'Police_Male_03', 'Fire_Male_01'].map(async n => {
    const g = await L.loadAsync(FIG + n + '.glb'); g.scene.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; if (o.isSkinnedMesh) o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 90, 0), 135); const M = [].concat(o.material).map(m => { const teil = m.name.split('_').at(-1); if (/pistol|gun/.test(teil)) return new THREE.MeshBasicMaterial({ visible: false }); return new THREE.MeshStandardMaterial({ name: teil, roughness: teil === 'head' ? .62 : .85, map: lade(`${n}_${teil}.${teil === 'opacity' ? 'webp' : 'jpg'}`), ...(teil === 'opacity' ? { alphaTest: .35, side: 2 } : {}) }); }); o.material = Array.isArray(o.material) ? M : M[0]; }); g.scene.traverse(o => { if (o.name.startsWith('Bip02')) o.name = o.name.replace('Bip02', 'Bip01'); }); VOR[n] = g.scene;
  }));
}
const KIND = new Map(), hoehe = o => { let y = 0; o.traverse(b => { if (b.name === 'Bip01') y = b.position.length(); }); return y; }; // Kinder: gleiche Bewegung, Wege auf ihre Beinlänge verkleinert
const kind = (wer, c) => { if (!wer.includes('Child')) return c; const k = wer + c.name; if (!KIND.has(k)) { const f = hoehe(VOR[wer]) / hoehe(VOR.Male_Adult_08), q = c.clone(); q.tracks.forEach(t => { if (t.name.endsWith('position')) t.values = t.values.map(v => v * f); }); q.tempo = c.tempo * f; KIND.set(k, q); } return KIND.get(k); };
let zaehler = 0; const QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), QG = new THREE.Quaternion(), XA = new THREE.Vector3(1, 0, 0), ZA = new THREE.Vector3(0, 0, 1);
export function person({ hair = '#3a2618', top, apron, hut, krawatte, zopf, helm = '#e6efb0', wer } = {}) {
  const G = new THREE.Group(); wer ||= apron ? 'Chef_Female_01' : hut === 'polizei' ? 'Police_Male_03' : hut === 'helm' ? 'Fire_Male_01' : hut === 'schieber' ? 'Male_Adult_03' : hut === 'maske' ? 'Male_Adult_05' : krawatte ? (krawatte === '#ffffff' ? 'Business_Male_04' : 'Business_Male_01') : zopf ? 'Female_Adult_01' : top === '#9c2f2a' ? 'Male_Adult_08' : LEUTE[(zaehler++ * 7) % (LEUTE.length - 2)];
  const w = /Female/.test(wer) ? 'f' : 'm', M = cloneSkin(VOR[wer]), H = new THREE.Group(); H.scale.setScalar(.01); H.add(M); G.add(H); const K = {}; M.traverse(o => { if (o.isBone) K[o.name] = o; });
  // Farbtöne für Rollen
  const ton = hut === 'maske' ? 0x3a3a40 : krawatte === '#ffffff' ? 0xff8078 : krawatte ? 0x86a6ff : 0; if (ton) M.traverse(o => { if (o.isMesh) { const f = m => { if (m.name !== 'body') return m; m = m.clone(); m.color.set(ton); return m; }; o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material); } });
  M.updateMatrixWorld(true); const kopf = new THREE.Group(); if (K.Bip01_Head) { const q = new THREE.Vector3(), e = new THREE.Quaternion(), sk = new THREE.Vector3(); K.Bip01_Head.updateWorldMatrix(true, false); K.Bip01_Head.matrixWorld.decompose(q, e, sk); kopf.quaternion.copy(e).invert(); kopf.scale.setScalar(1 / sk.x); K.Bip01_Head.add(kopf); }
  if (hut === 'schieber') { const h = mk(S(.118), mat('#5b5346'), 0, .175, .012, kopf); h.scale.set(1, .42, 1.12); mk(B(.15, .014, .09), mat('#5b5346'), 0, .162, .13, kopf).rotation.x = .2; }
  if (hut === 'polizei') { mk(C(.14, .108, .06), mat('#162642'), 0, .205, .01, kopf); mk(C(.11, .11, .04), mat('#e8e8e8'), 0, .168, .01, kopf); mk(B(.16, .012, .08), mat('#111111'), 0, .155, .125, kopf); }
  if (hut === 'helm') { mk(new THREE.SphereGeometry(.138, 20, 12, 0, 6.3, 0, 1.6), mat(helm, { roughness: .3 }), 0, .112, .012, kopf).scale.set(.95, 1, 1.12); mk(C(.152, .16, .014), mat(helm), 0, .112, .012, kopf); }
  if (hut === 'maske') { mk(new THREE.SphereGeometry(.112, 20, 12, 0, 6.3, 0, 1.5), mat('#1b1b1d'), 0, .108, .006, kopf).scale.set(.92, 1.05, 1.1); mk(B(.15, .035, .03), mat('#111111'), 0, .085, .092, kopf); }
  const X = new THREE.AnimationMixer(M), akt = n => { const c = kind(wer, BEW[w + n] || BEW['m' + n]), a = X.clipAction(c); a.play(); a.setEffectiveWeight(0); a.clip = c; return a; }, A = { steh: akt('_idle_neutral_01'), geh: akt('_walk_neutral'), lauf: akt('_run_neutral'), renn: akt('_run_fast_01'), sitz: akt('_sit_chair_idle_neutral_01'), red: akt('_gestic_talk_neutral_01'), wink: akt('_wave_01'), tel: akt('_cell_phone_talk_01') }, W = {}; for (const k in A) { W[k] = k === 'steh' ? 1 : 0; A[k].time = Math.random() * A[k].clip.duration; } A.steh.setEffectiveWeight(1);
  const dreh = (k, achse, a) => { const b = K['Bip01_' + k]; if (!b) return; b.parent.getWorldQuaternion(QA); G.getWorldQuaternion(QG); QA.premultiply(QG.invert()); QB.setFromAxisAngle(achse, a); b.quaternion.premultiply(QA.clone().invert().multiply(QB).multiply(QA)); };
  let ruhe = Math.random(); G.throwT = 0; G.sit = false; G.halten = false; G.art = null; G.neige = 0; G.kopf = kopf;
  const umw = G.updateMatrixWorld; G.updateMatrixWorld = function (f) { this.updateMatrix(); this.parent ? this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix) : this.matrixWorld.copy(this.matrix); const e = this.matrixWorld.elements, d = (e[12] - SICHT.x) ** 2 + (e[14] - SICHT.z) ** 2; H.visible = d < 19600 || d > 4e8; if (H.visible) umw.call(this, true); };
  G.animate = (dt, v) => {
    G.throwT = Math.max(0, G.throwT - dt * 3); if (!H.visible) return; v = Math.abs(v); const z = { steh: 0, geh: 0, lauf: 0, renn: 0, sitz: 0, red: 0, wink: 0, tel: 0 };
    if (G.sit) z.sitz = 1; else if (v < .15) z[G.art || 'steh'] = 1; else if (v < 1.5) { z.geh = Math.min(1, v / .8); z.steh = 1 - z.geh; } else if (v < 3) { z.lauf = (v - 1.5) / 1.5; z.geh = 1 - z.lauf; } else { z.renn = Math.min(1, Math.max(0, (v - 3.6) / 2.4)); z.lauf = 1 - z.renn; }
    const k = Math.min(1, dt * 8); for (const n in A) { W[n] += (z[n] - W[n]) * k; if (W[n] < .004 && !z[n]) W[n] = 0; A[n].setEffectiveWeight(W[n]); }
    // Schrittfolge aller Gangarten gleich halten, damit beim Übergang nichts rutscht
    const g = W.geh * A.geh.clip.tempo + W.lauf * A.lauf.clip.tempo + W.renn * A.renn.clip.tempo, sum = W.geh + W.lauf + W.renn, takt = sum > .01 ? Math.min(1.9, Math.max(.55, v / (g / sum))) : 1; for (const n of ['geh', 'lauf', 'renn']) A[n].setEffectiveTimeScale(takt);
    X.update(dt); M.updateMatrixWorld?.(); if (G.neige) dreh('Spine', XA, G.neige);
    if (G.throwT) { const q = Math.sin(G.throwT * Math.PI); dreh('R_UpperArm', XA, -2.5 * q); dreh('R_Forearm', XA, -.5 * q); }
    if (G.halten) { dreh('R_UpperArm', XA, -.75); dreh('R_Forearm', XA, -.75); dreh('L_UpperArm', XA, -1.1); dreh('L_Forearm', XA, -.45); dreh('L_UpperArm', ZA, -.25); }
    if (G.lenkt) { for (const s of ['L', 'R']) { dreh(s + '_UpperArm', XA, -.75); dreh(s + '_Forearm', XA, -.55); } }
  };
  return G;
}

// Fahrzeuge: Front zeigt nach +z. vmax in m/s
export const AUTOS = {
  ...WAGEN,
  '45er': { name: '45er', vmax: 12.5, acc: 3.2, L: 1.15, R: .72, wank: .08, griff: 7, sitz: [.0, .02, -.1], sicht: 5.2, ego: [0, 1.28, .12] },
  polizei: { ...WAGEN.kombi, name: 'Streifenwagen', vmax: 62, acc: 8.4, griff: 9.6 },
  feuerwehr: { name: 'Löschfahrzeug', vmax: 27, acc: 4.2, wank: .035, griff: 7.5, L: 2.7, R: 1.15, sicht: 10, ego: [.55, 2.42, 2.75] },
};
function text(t, w, h, bg, fg) { const c = document.createElement('canvas'); c.width = 512; c.height = 512 * h / w | 0; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.fillStyle = fg; g.font = `bold ${c.height * .74 | 0}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 256, c.height / 2, 490); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: x, roughness: .5 })); }
let reihe = 0; const ALLTAG = ['kombi', 'golf', 'focus', 'eklasse', 'kombi', 'ranger', 'golf'];
export function auto(typ, farbe = '#33373b') {
  if (typ === 'pkw') typ = ALLTAG[reihe++ % ALLTAG.length];
  const G = new THREE.Group(), A = AUTOS[typ], lack = c => mat(c, { roughness: .22, metalness: .35 }), glas = mat('#141b20', { roughness: .05, metalness: .6 }), wheels = [];
  // Seitenprofil (z, y) quer extrudiert
  const prof = (P, w, m) => { const s = new THREE.Shape(P.map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: w - .12, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 3 }); g.translate(0, 0, -(w - .12) / 2); g.rotateY(-Math.PI / 2); return mk(g, m, 0, 0, 0, G); };
  const rad = (x, z, r) => { const p = new THREE.Group(); p.position.set(x, r, z); G.add(p); mk(C(r, r, .2).rotateZ(Math.PI / 2), mat('#17181a'), 0, 0, 0, p); mk(C(r * .6, r * .6, .215, 8).rotateZ(Math.PI / 2), mat('#b9bdc0', { metalness: .8, roughness: .3 }), 0, 0, 0, p); wheels.push([p, r, z > 0]); };
  const licht = (x, y, z, c, w = .24, h = .14) => mk(B(w, h, .06), mat(c, { emissive: c, emissiveIntensity: .35 }), x, y, z, G);
  G.blau = [];
  const blau = (x, y, z, w = .3) => { const m = mk(B(w, .13, .2), mat('#1c58ff', { emissive: '#1c58ff', emissiveIntensity: .2 }), x, y, z, G); G.blau.push(m); };
  if (typ === '45er') {
    prof([[-1.15, .3], [1.15, .3], [1.24, .55], [1.12, .82], [.72, .95], [-1.2, .95], [-1.24, .5]], 1.36, lack('#b8d8d2'));
    prof([[-1.12, .96], [.7, .95], [.22, 1.5], [-1.0, 1.52]], 1.24, glas); mk(B(1.2, .07, 1.3), lack('#f3f1ea'), 0, 1.6, -.4, G);
    for (const s of [-1, 1]) { for (const z of [-.78, .78]) rad(s * .62, z, .26); licht(s * .44, .7, 1.27, '#fff6d8', .22, .2); licht(s * .5, .72, -1.29, '#c01818', .14, .2); mk(B(.05, .4, .06), lack('#f3f1ea'), s * .62, 1.25, -.35, G); mk(B(.14, .1, .06), lack('#b8d8d2'), s * .78, 1.02, .5, G); }
    const k = text('45', .34, .34, '#ffffff', '#c01818'); k.position.set(0, .8, -1.32); k.rotation.y = Math.PI; G.add(k); const n = text('TÜ OPA 45', .5, .12, '#ffffff', '#111111'); n.position.set(-.05, .48, -1.32); n.rotation.y = Math.PI; G.add(n);
  } else if (WAGEN[typ]) { wagenBauen(G, typ, farbe);
  } else if (typ === 'polizei') {
    // Streifenwagen: Kombi in Silber mit blauer Bauchbinde, gelbem Reflexstreifen und Dachbalken
    wagenBauen(G, 'kombi', '#c4c9cd'); const b = mat('#1450b4', { roughness: .35 }), gelb = mat('#e6ef3a', { emissive: '#e6ef3a', emissiveIntensity: .1 });
    for (const s of [-1, 1]) { mk(B(.012, .2, 2.32), b, s * .905, .74, .02, G); mk(B(.013, .045, 2.32), gelb, s * .906, .615, .02, G); const t = text('POLIZEI', 1.05, .17, '#1450b4', '#ffffff'); t.position.set(s * .914, .745, .1); t.rotation.y = s * Math.PI / 2; G.add(t); }
    mk(B(1.18, .05, .26), mat('#17191b'), 0, 1.51, -.05, G); mk(B(.36, .1, .22), mat('#dfe3e6'), 0, 1.57, -.05, G); blau(-.4, 1.57, -.05, .42); blau(.4, 1.57, -.05, .42); const h = text('POLIZEI', .62, .1, '#c4c9cd', '#1450b4'); h.position.set(0, .8, -2.36); h.rotation.y = Math.PI; G.add(h);
  } else {
    // Löschgruppenfahrzeug: Fahrerhaus, Aufbau mit Rollläden, Pumpe hinten, Leiter auf dem Dach
    const rot = lack('#b81217'), weiss = mat('#f1f1ec', { roughness: .35 }), schwarz = mat('#15181a'), alu = mat('#b4b9bd', { metalness: .75, roughness: .38 });
    mk(B(2.3, .3, 6.9), schwarz, 0, .72, 0, G); prof([[1.35, .75], [3.35, .75], [3.5, 1.1], [3.46, 1.75], [3.22, 2.85], [3.0, 2.98], [1.35, 2.98]], 2.42, rot); mk(B(2.44, 2.18, 4.72), rot, 0, 1.95, -1.08, G);
    const fs = mk(B(2.1, 1.0, .05), glas, 0, 2.3, 3.38, G); fs.rotation.x = -.21; for (const s of [-1, 1]) { mk(B(.03, .78, .78), glas, s * 1.215, 2.3, 2.72, G); mk(B(.03, .78, .7), glas, s * 1.215, 2.3, 1.82, G); mk(B(.035, 1.9, .03), schwarz, s * 1.215, 1.85, 2.26, G); mk(B(.05, .05, .2), alu, s * 1.23, 1.7, 2.45, G); mk(B(.1, .5, .22), schwarz, s * 1.42, 2.35, 3.25, G); mk(B(.3, .04, .04), schwarz, s * 1.3, 2.55, 3.2, G); mk(B(.12, .06, .7), alu, s * 1.16, .5, 2.72, G); }
    mk(B(2.2, .5, .1), schwarz, 0, 1.42, 3.5, G); for (let i = 0; i < 4; i++) mk(B(2.0, .03, .03), alu, 0, 1.26 + i * .11, 3.56, G); mk(B(2.46, .36, .3), weiss, 0, .82, 3.48, G); const v112 = text('FEUERWEHR', 1.7, .26, '#b81217', '#ffffff'); v112.position.set(0, 1.86, 3.5); v112.rotation.x = -.1; G.add(v112);
    for (const s of [-1, 1]) {
      for (const z of [-2.0, 2.35]) { rad(s * 1.02, z, .52); mk(new THREE.TorusGeometry(.6, .07, 8, 20, Math.PI).rotateY(Math.PI / 2), schwarz, s * 1.2, .53, z, G); }
      licht(s * .92, 1.08, 3.56, '#fff6d8', .3, .22); licht(s * .92, .82, 3.65, '#ffb03a', .2, .1); licht(s * 1.02, 1.0, -3.46, '#d01818', .2, .4); licht(s * 1.02, 1.42, -3.46, '#ff9a2a', .2, .16); blau(s * .82, 3.1, 2.75, .5); blau(s * .95, 3.12, -3.2, .3);
      for (const z of [-2.75, -1.35, .05, .95]) { const w = z > .5 ? .42 : 1.2; if (z > .5) continue; mk(B(.03, 1.45, w), alu, s * 1.225, 2.15, z, G); for (let i = 0; i < 9; i++) mk(B(.012, .02, w), schwarz, s * 1.243, 1.52 + i * .16, z, G); mk(B(.03, .05, w * .5), schwarz, s * 1.25, 1.46, z, G); }
      mk(B(.02, .16, 6.4), mat('#f3f43a', { emissive: '#f3f43a', emissiveIntensity: .12 }), s * 1.232, 1.28, 0, G); mk(B(.02, .07, 6.4), weiss, s * 1.232, 1.13, 0, G); const t = text('FEUERWEHR 112', 2.3, .3, '#b81217', '#ffffff'); t.position.set(s * 1.24, .98, -.05); t.rotation.y = s * Math.PI / 2; G.add(t); mk(B(.05, .05, 4.4), alu, s * .28, 3.2, -1.1, G);
    }
    for (let i = 0; i < 13; i++) mk(B(.56, .035, .045), alu, 0, 3.2, -3.2 + i * .35, G); mk(B(.5, .22, 2.2), alu, .85, 3.16, -1.4, G); mk(C(.09, .09, 2.6).rotateX(Math.PI / 2), schwarz, -.9, 3.15, -1.4, G);
    // Heck: Pumpe mit Abgängen und aufgerolltem Schlauch
    mk(B(1.5, 1.35, .04), schwarz, 0, 1.75, -3.46, G); mk(B(1.3, .5, .05), alu, 0, 1.35, -3.48, G); for (const x of [-.45, -.15, .15, .45]) mk(C(.07, .07, .14).rotateX(Math.PI / 2), mat('#c9a13a', { metalness: .8, roughness: .3 }), x, 1.3, -3.55, G); for (const x of [-.38, 0, .38]) { mk(new THREE.TorusGeometry(.13, .055, 8, 20), mat('#d8d2bf'), x, 2.1, -3.5, G); } for (let i = 0; i < 6; i++) { const q = mk(B(.42, .1, .03), i % 2 ? mat('#f3f43a') : mat('#c4201d'), -1.0 + i * .4, .78, -3.47, G); q.rotation.z = .5; }
  }
  buendeln(G, new Set([...wheels.map(w => w[0]), ...G.blau, ...(G.wagen ? [G.children.find(c => c.isLOD)] : [])]));
  G.typ = typ; G.v = 0; G.steer = 0; G.t = 0; G.horn = false;
  G.drehen = (dt, sig) => { G.t += dt; G.wagen?.drehen(G.v * dt, G.steer); for (const [p, r, f] of wheels) { p.children.forEach(c => c.rotation.x += G.v * dt / r); if (f) p.rotation.y = G.steer * .5; } G.blau.forEach((m, i) => m.material.emissiveIntensity = sig && Math.sin(G.t * 16 + i * Math.PI) > 0 ? 5 : .2); };
  return G;
}
