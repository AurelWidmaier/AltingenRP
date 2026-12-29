// Figuren mit Outfits und fahrbare Fahrzeuge
import { traktor } from './tiere.js';
import { loeschfahrzeug } from './feuerwehr.js';
import * as THREE from 'three';
import { WAGEN, wagenBauen } from './wagen.js';
import { flugmodell } from './flugmodelle.js';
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
  let ruhe = Math.random(); G.throwT = 0; G.sit = false; G.halten = false; G.art = null; G.neige = 0; G.kopf = kopf; G.hand = K.Bip01_R_Hand;
  const umw = G.updateMatrixWorld; G.updateMatrixWorld = function (f) { this.updateMatrix(); this.parent ? this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix) : this.matrixWorld.copy(this.matrix); const e = this.matrixWorld.elements, d = (e[12] - SICHT.x) ** 2 + (e[14] - SICHT.z) ** 2; H.visible = d < 19600 || d > 4e8; if (H.visible) umw.call(this, true); };
  // Arme und Beine an Lenker und Pedale: zwei Gelenke in der Seitenebene
  const QP = new THREE.Vector3(), ort = b => G.worldToLocal(b.getWorldPosition(QP)).clone(), glied = (s, a, b, c, ty, tz, knie) => { const A_ = K['Bip01_' + s + a], B_ = K['Bip01_' + s + b], C_ = K['Bip01_' + s + c]; if (!A_ || !B_ || !C_) return; const p = ort(A_), q = ort(B_), r = ort(C_), l1 = Math.hypot(q.y - p.y, q.z - p.z) || .01, dx = Math.abs(q.x - p.x), L1 = Math.hypot(l1, dx * .5), L2 = q.distanceTo(r), dy = ty - p.y, dz = tz - p.z, d = Math.min(L1 + L2 - .004, Math.max(.12, Math.hypot(dy, dz))), w = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))), z1 = Math.atan2(dz, dy) + knie * w; dreh(s + a, XA, z1 - Math.atan2(q.z - p.z, q.y - p.y)); const q2 = ort(B_), r2 = ort(C_); dreh(s + b, XA, Math.atan2(tz - q2.z, ty - q2.y) - Math.atan2(r2.z - q2.z, r2.y - q2.y)); };
  G.aufRad = g => { const a = AUTOS[g.typ], o = a.sitz, h = G.position.y; void h; for (const [s, k] of [['L_', 1], ['R_', -1]]) { let fy, fz; if (g.kurbel) { const f = g.phase; fy = .29 + k * Math.cos(f) * .165 + .1; fz = -.05 + k * Math.sin(f) * .165 - .04; } else [fy, fz] = [a.raste[0] + .1, a.raste[1] - .05]; glied(s, 'Thigh', 'Calf', 'Foot', fy - o[1], fz - o[2], -1); glied(s, 'UpperArm', 'Forearm', 'Hand', a.lenker[0] + .03 - o[1], a.lenker[1] - .06 - o[2], 1); } };
  // Setzt die Figur auf ein Zweirad und dreht sie mit
  G.reiten = (g, dt) => { const a = AUTOS[g.typ]; G.sit = true; G.neige = a.neige; G.lenkt = G.halten = false; G.rotation.order = g.rotation.order = 'YXZ'; G.rotation.copy(g.rotation); G.position.set(...a.sitz).applyEuler(g.rotation).add(g.position); G.animate(dt, 0); if (H.visible) G.aufRad(g); };
  G.absteigen = () => { G.sit = false; G.neige = 0; G.rotation.x = G.rotation.z = 0; };
  G.animate = (dt, v) => {
    G.throwT = Math.max(0, G.throwT - dt * 3); if (!H.visible) return; v = Math.abs(v); const z = { steh: 0, geh: 0, lauf: 0, renn: 0, sitz: 0, red: 0, wink: 0, tel: 0 };
    if (G.sit) z.sitz = 1; else if (v < .15) z[G.art || 'steh'] = 1; else if (v < 1.5) { z.geh = Math.min(1, v / .8); z.steh = 1 - z.geh; } else if (v < 3) { z.lauf = (v - 1.5) / 1.5; z.geh = 1 - z.lauf; } else { z.renn = Math.min(1, Math.max(0, (v - 3.6) / 2.4)); z.lauf = 1 - z.renn; }
    const k = Math.min(1, dt * 8); for (const n in A) { W[n] += (z[n] - W[n]) * k; if (W[n] < .004 && !z[n]) W[n] = 0; A[n].setEffectiveWeight(W[n]); }
    // Schrittfolge aller Gangarten gleich halten, damit beim Übergang nichts rutscht
    const g = W.geh * A.geh.clip.tempo + W.lauf * A.lauf.clip.tempo + W.renn * A.renn.clip.tempo, sum = W.geh + W.lauf + W.renn, takt = sum > .01 ? Math.min(1.9, Math.max(.55, v / (g / sum))) : 1; for (const n of ['geh', 'lauf', 'renn']) A[n].setEffectiveTimeScale(takt);
    X.update(dt); M.updateMatrixWorld?.(); if (G.neige || G.beugt) dreh('Spine', XA, (G.neige || 0) + (G.beugt || 0));
    if (G.throwT) { const q = Math.sin(G.throwT * Math.PI); dreh('R_UpperArm', XA, -2.5 * q); dreh('R_Forearm', XA, -.5 * q); }
    if (G.halten) { dreh('R_UpperArm', XA, -.75); dreh('R_Forearm', XA, -.75); dreh('L_UpperArm', XA, -1.1); dreh('L_Forearm', XA, -.45); dreh('L_UpperArm', ZA, -.25); }
    if (G.haengt) { dreh('R_UpperArm', XA, -2.7); dreh('L_UpperArm', XA, -2.7); }
    if (G.trinkt != null) { const q = G.trinkt; dreh('R_UpperArm', XA, -.45 - q * .55); dreh('R_Forearm', XA, -.95 - q * 1.15); }
    if (G.greift) for (const s of ['R', 'L']) if (G.greift[s]) glied(s + '_', 'UpperArm', 'Forearm', 'Hand', ...G.greift[s], 1);
    if (G.lenkt) { for (const s of ['L', 'R']) { dreh(s + '_UpperArm', XA, -.75); dreh(s + '_Forearm', XA, -.55); } }
  };
  return G;
}

// Fahrzeuge: Front zeigt nach +z. vmax in m/s
export const AUTOS = {
  ...WAGEN,
  '45er': { name: '45er', vmax: 12.5, acc: 3.2, L: 1.15, R: .72, wank: .08, griff: 7, sitz: [.0, .02, -.1], sicht: 5.2, ego: [0, 1.28, .12] },
  fahrrad: { name: 'Fahrrad', vmax: 10.5, acc: 2.7, L: .84, R: .34, wank: -.42, griff: 7, offen: true, sitz: [0, .3, -.24], lenker: [.99, .3], neige: .16, sicht: 4.1, ego: [0, 1.62, .12], fest: true },
  motorrad: { name: 'Motorrad', vmax: 50, acc: 9.5, L: 1.06, R: .4, wank: -.62, griff: 10.5, offen: true, sitz: [0, .19, -.2], lenker: [1.0, .4], raste: [.36, -.12], neige: .26, sicht: 4.9, ego: [0, 1.46, .2] },
  polizei: { ...WAGEN.kombi, name: 'Streifenwagen', vmax: 62, acc: 8.4, griff: 9.6 },
  traktor: { name: 'Traktor', vmax: 12.5, acc: 5.2, L: 1.6, R: 1, wank: .05, griff: 8.5, sicht: 7.4, ego: [0, 2.1, -.5] },
  holzlaster: { name: 'Holzlaster', vmax: 25, acc: 4.4, wank: .04, griff: 7.6, L: 2.75, R: 1.12, sicht: 9.6, ego: [.5, 2.15, 1.75] },
  flieger: { name: 'Propellermaschine', flug: 'flaeche', vmax: 64, acc: 8.5, hebt: 23, wendig: .8, L: 1.8, R: 1.3, sicht: 14, ego: [0, 1.95, .2] },
  doppeldecker: { name: 'Doppeldecker', flug: 'flaeche', vmax: 50, acc: 9, hebt: 17, wendig: 1.1, L: 1.7, R: 1.2, sicht: 12.5, ego: [0, 2.02, -.95] },
  heli: { name: 'Hubschrauber', flug: 'heli', vmax: 55, acc: 5, L: 1.9, R: 1.5, sicht: 14.5, ego: [.3, 1.72, 1.0] },
  polheli: { name: 'Polizeihubschrauber', flug: 'heli', vmax: 55, acc: 5, L: 1.9, R: 1.5, sicht: 14.5, ego: [.3, 1.72, 1.0] },
  segler: { name: 'Segelflugzeug', flug: 'deko', vmax: 1, acc: 1, L: 2, R: .6, sicht: 12 },
  feuerwehr: { name: 'Löschfahrzeug', vmax: 27, acc: 4.2, wank: .035, griff: 7.5, L: 2.7, R: 1.15, sicht: 10, ego: [.55, 2.36, 2.4] },
};
function text(t, w, h, bg, fg) { const c = document.createElement('canvas'); c.width = 512; c.height = 512 * h / w | 0; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.fillStyle = fg; g.font = `bold ${c.height * .74 | 0}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 256, c.height / 2, 490); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: x, roughness: .5 })); }
// Zweiräder: Rahmen aus Rohren, Speichenräder, lenkbare Gabel, drehende Kurbel
function zweirad(G, typ, farbe, wheels) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), m = typ === 'motorrad', lack = mat(farbe, { roughness: .2, metalness: m ? .4 : .25 }), schwarz = mat('#141618', { roughness: .6 }), alu = mat('#c3c8cb', { metalness: .85, roughness: .25 }), rohr = (a, b, r, q, p = G) => { const d = V(...b).sub(V(...a)), g = C(r, r, d.length(), 10); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); return mk(g, q, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, p); };
  const R = m ? .31 : .335, zv = m ? .72 : .53, gabel = new THREE.Group(), kopf = m ? [0, .82, .4] : [0, .74, .34]; gabel.position.set(...kopf); G.add(gabel); const rel = (x, y, z) => [x - kopf[0], y - kopf[1], z - kopf[2]];
  const rad = (z, p) => { const q = new THREE.Group(), br = m ? (z > 0 ? .055 : .075) : .018; q.position.set(...(p === G ? [0, R, z] : rel(0, R, z))); p.add(q); mk(new THREE.TorusGeometry(R - br, br, 12, 36).rotateY(Math.PI / 2), schwarz, 0, 0, 0, q); mk(new THREE.TorusGeometry(R - br * 2.1, m ? .02 : .009, 8, 36).rotateY(Math.PI / 2), alu, 0, 0, 0, q); mk(C(m ? .07 : .02, m ? .07 : .02, m ? .12 : .09).rotateZ(Math.PI / 2), alu, 0, 0, 0, q); for (let i = 0; i < (m ? 7 : 18); i++) { const a = i / (m ? 7 : 18) * Math.PI * 2, e = V(0, Math.cos(a), Math.sin(a)).multiplyScalar(R - br * 2); rohr([m ? 0 : (i % 2 ? .03 : -.03), 0, 0], [0, e.y, e.z], m ? .014 : .0016, alu, q); } if (m) for (const s of [-1, 1]) mk(C(.13, .13, .008, 24).rotateZ(Math.PI / 2), alu, s * .07, 0, 0, q); buendeln(q); wheels.push([q, R, false]); return q; };
  const vorn = rad(zv, gabel), hinten = rad(-zv, G); void vorn; void hinten;
  if (!m) {
    const T = [0, .29, -.05], S_ = [0, .72, -.19], K1 = [0, .74, .34], K0 = [0, .62, .38]; for (const [a, b, r] of [[T, S_, .016], [S_, K1, .016], [T, K0, .019]]) rohr(a, b, r, lack); for (const s of [-.055, .055]) { rohr([s, R, -zv], [s * .3, .29, -.05], .009, lack); rohr([s, R, -zv], [s * .3, .7, -.19], .008, lack); } rohr(S_, [0, .87, -.235], .013, alu); const sa = mk(S(.1), schwarz, 0, .9, -.24, G); sa.scale.set(.85, .32, 1.35);
    for (const s of [-.05, .05]) rohr(rel(s, .62, .385), rel(s, R, zv), .011, lack, gabel); rohr(rel(-.05, .62, .385), rel(.05, .62, .385), .014, lack, gabel); rohr(rel(0, .6, .39), rel(0, .97, .3), .014, alu, gabel); rohr(rel(-.27, .99, .27), rel(.27, .99, .27), .011, alu, gabel); for (const s of [-1, 1]) { rohr(rel(s * .18, .99, .27), rel(s * .3, .985, .255), .016, schwarz, gabel); } mk(C(.03, .024, .05, 14).rotateX(Math.PI / 2), mat('#fff6d8', { emissive: '#fff6d8', emissiveIntensity: .4 }), ...rel(0, .86, .4), gabel); mk(S(.022), alu, ...rel(.13, 1.01, .27), gabel);
    for (const z of [zv, -zv]) { const b = mk(new THREE.TorusGeometry(R + .025, .012, 5, 20, 2.2).rotateY(Math.PI / 2), schwarz, 0, 0, 0, z > 0 ? gabel : G); b.position.set(...(z > 0 ? rel(0, R, z) : [0, R, z])); b.scale.x = 2.4; b.rotation.x = z > 0 ? -.35 : -.75; } for (const s of [-.06, .06]) rohr([s, .7, -.62], [s, .7, -.24], .007, alu); for (let i = 0; i < 4; i++) rohr([-.06, .7, -.6 + i * .1], [.06, .7, -.6 + i * .1], .005, alu); for (const s of [-.06, .06]) rohr([s, R, -zv], [s, .7, -.55], .006, alu); mk(B(.05, .04, .02), mat('#c01818', { emissive: '#c01818', emissiveIntensity: .6 }), 0, .68, -.64, G); const ko = mk(C(.17, .13, .2, 18), mat('#8a6238', { roughness: .95 }), 0, .81, -.46, G); ko.scale.z = .8;
    const k = new THREE.Group(); k.position.set(0, .29, -.05); G.add(k); mk(C(.085, .085, .008, 26).rotateZ(Math.PI / 2), alu, .055, 0, 0, k); for (const s of [-1, 1]) { rohr([s * .07, 0, 0], [s * .08, s * .165, 0], .009, alu, k); mk(B(.09, .02, .07), schwarz, s * .13, s * .165, 0, k); } buendeln(k); G.kurbel = k; G.phase = 0; G.kurbeln = dt => { G.phase += G.tritt === false ? 0 : Math.max(0, G.v) * dt / R * .42; k.rotation.x = G.phase; gabel.rotation.y = (G.steer || 0) * .55; }; G.beweglich = [gabel, k];
  } else {
    const motor = mat('#5b6064', { metalness: .7, roughness: .4 }); mk(B(.3, .3, .4), motor, 0, .45, .02, G); for (let i = 0; i < 6; i++) mk(B(.26, .016, .22), motor, 0, .6 + i * .026, .12, G).rotation.x = -.25; for (const s of [-1, 1]) mk(C(.1, .1, .05).rotateZ(Math.PI / 2), alu, s * .17, .42, .0, G);
    const ta = mk(S(.2, 26, 18), lack, 0, .86, .13, G); ta.scale.set(.82, .72, 1.5); const s1 = mk(S(.17, 22, 14), schwarz, 0, .8, -.25, G); s1.scale.set(.9, .38, 1.5); const s2 = mk(S(.15, 22, 14), lack, 0, .84, -.6, G); s2.scale.set(.75, .45, 1.6); rohr([0, .78, .38], [0, .5, -.25], .035, schwarz); rohr([0, .74, .3], [0, .38, .25], .025, schwarz);
    for (const s of [-1, 1]) { rohr([s * .09, R, -zv], [s * .09, .45, -.2], .03, schwarz); rohr([s * .1, R + .05, -zv + .05], [s * .1, .74, -.42], .022, alu); rohr([s * .19, .36, -.12], [s * .3, .36, -.12], .014, alu); rohr(rel(s * .085, .84, .39), rel(s * .085, R, zv), .026, alu, gabel); rohr(rel(s * .06, .92, .37), rel(s * .33, 1.01, .31), .013, schwarz, gabel); rohr(rel(s * .25, 1.0, .325), rel(s * .37, 1.012, .3), .021, schwarz, gabel); rohr(rel(s * .24, 1.0, .33), rel(s * .3, 1.16, .33), .006, schwarz, gabel); const sp = mk(S(.055), schwarz, ...rel(s * .31, 1.17, .33), gabel); sp.scale.set(1.2, .75, .3); licht2(G, s * .13, .74, -.86, '#ff9a2a'); }
    rohr([.2, .4, .15], [.2, .3, -.1], .03, alu); rohr([.2, .3, -.1], [.22, .42, -.85], .05, alu); mk(C(.12, .1, .13, 24).rotateX(Math.PI / 2), schwarz, ...rel(0, .85, .5), gabel); mk(C(.1, .1, .03, 24).rotateX(Math.PI / 2), mat('#fff6d8', { emissive: '#fff6d8', emissiveIntensity: .7 }), ...rel(0, .85, .57), gabel); mk(B(.16, .06, .03), mat('#c01818', { emissive: '#c01818', emissiveIntensity: .7 }), 0, .82, -.85, G); for (const s of [-.05, .05]) mk(C(.045, .045, .04).rotateX(Math.PI / 2 - .5), schwarz, ...rel(s, .97, .42), gabel); const sf = mk(new THREE.TorusGeometry(R + .04, .035, 6, 18, 1.7).rotateY(Math.PI / 2), lack, ...rel(0, R, zv), gabel); sf.scale.x = 1.7; sf.rotation.x = -.35; const n = text('TÜ GTA 6', .2, .13, '#ffffff', '#111111'); n.position.set(0, .64, -.9); n.rotation.y = Math.PI; G.add(n);
    G.kurbeln = () => { gabel.rotation.y = (G.steer || 0) * .4; }; G.beweglich = [gabel]; G.staender = true;
  }
  buendeln(gabel, new Set([gabel.children.find(q => q.isGroup)]));
}
const licht2 = (G, x, y, z, c) => mk(S(.028), mat(c, { emissive: c, emissiveIntensity: .4 }), x, y, z, G);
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
  } else if (typ === 'fahrrad' || typ === 'motorrad') { zweirad(G, typ, farbe, wheels);
  } else if (typ === 'traktor') { const t = traktor(farbe); while (t.children.length) G.add(t.children[0]); for (const [p, r] of t.raeder) wheels.push([p, r, p.position.z > 0]);
  } else if (typ === 'holzlaster') { // Fahrerhaus vorn, Pritsche mit Rungen, Zwillingsreifen
    const l = lack(farbe), st = mat('#2b2f33', { metalness: .4, roughness: .5 }), chr = mat('#d5d9dc', { metalness: .9, roughness: .2 }), brett = mat('#8a6a44', { roughness: .9 });
    prof([[1.35, .62], [2.98, .62], [3.05, 1.15], [2.9, 1.7], [2.62, 2.55], [1.35, 2.6]], 2.12, l); mk(B(1.86, .72, .05), glas, 0, 2.08, 2.8, G).rotation.x = -.31; for (const s of [-1, 1]) { mk(B(.04, .62, .92), glas, s * 1.075, 2.06, 2.0, G); mk(B(.06, .34, .2), st, s * 1.28, 2.05, 2.62, G); mk(B(.2, .04, .04), st, s * 1.18, 2.2, 2.62, G); licht(s * .78, .92, 3.05, '#fff6d8', .3, .2); licht(s * .8, .78, -3.02, '#c01818', .26, .13); mk(C(.07, .07, 1.5), chr, s * .98, 2.1, 1.2, G); }
    mk(B(1.5, .42, .05), st, 0, 1.24, 3.05, G); for (let i = 0; i < 4; i++) mk(B(1.4, .03, .07), chr, 0, 1.1 + i * .1, 3.07, G); mk(B(2.2, .22, .16), chr, 0, .62, 3.05, G); mk(B(.9, .2, 5.6), st, 0, .72, -.2, G); mk(B(2.16, .12, 4.2), brett, 0, .98, -.95, G); mk(B(2.16, 1.05, .1), st, 0, 1.56, 1.18, G); for (const z of [-2.8, -1.4, 0]) for (const s of [-1, 1]) mk(B(.09, 1.25, .09), st, s * 1.04, 1.62, z, G); for (let i = 0; i < 3; i++) mk(B(.26, .06, .16), mat('#ffb21c', { emissive: '#ff9a00', emissiveIntensity: .8 }), (i - 1) * .6, 2.68, 2.2, G);
    for (const s of [-1, 1]) { rad(s * .94, 2.1, .5); rad(s * .92, -1.35, .5); rad(s * .92, -2.4, .5); } const n = text('TÜ HO 1Z', .62, .14, '#ffffff', '#111111'); n.position.set(0, .55, -3.04); n.rotation.y = Math.PI; G.add(n); const t = text('SCHÖNBUCH HOLZ', 1.5, .2, farbe, '#ffffff'); t.position.set(0, 1.5, 3.09); G.add(t); mk(B(2.1, .1, .12), st, 0, .7, -3.0, G);
  } else if (WAGEN[typ]) { wagenBauen(G, typ, farbe);
  } else if (A.flug) { flugmodell(G, typ, farbe);
  } else if (typ === 'polizei') {
    // Streifenwagen: Kombi in Silber mit blauer Bauchbinde, gelbem Reflexstreifen und Dachbalken
    wagenBauen(G, 'kombi', '#c4c9cd'); const b = mat('#1450b4', { roughness: .35 }), gelb = mat('#e6ef3a', { emissive: '#e6ef3a', emissiveIntensity: .1 });
    for (const s of [-1, 1]) { mk(B(.012, .2, 2.32), b, s * .905, .74, .02, G); mk(B(.013, .045, 2.32), gelb, s * .906, .615, .02, G); const t = text('POLIZEI', 1.05, .17, '#1450b4', '#ffffff'); t.position.set(s * .914, .745, .1); t.rotation.y = s * Math.PI / 2; G.add(t); }
    mk(B(1.18, .05, .26), mat('#17191b'), 0, 1.51, -.05, G); mk(B(.36, .1, .22), mat('#dfe3e6'), 0, 1.57, -.05, G); blau(-.4, 1.57, -.05, .42); blau(.4, 1.57, -.05, .42); const h = text('POLIZEI', .62, .1, '#c4c9cd', '#1450b4'); h.position.set(0, .8, -2.36); h.rotation.y = Math.PI; G.add(h);
  } else {
    loeschfahrzeug(G, wheels);
  }
  buendeln(G, new Set([...wheels.map(w => w[0]), ...G.blau, ...(G.beweglich || []), ...(G.wagen ? [G.children.find(c => c.isLOD)] : [])]));
  G.typ = typ; G.farbe = farbe; G.v = 0; G.steer = 0; G.t = 0; G.horn = false;
  G.drehen = (dt, sig) => { G.t += dt; G.fluegel?.(dt); G.wagen?.drehen(G.v * dt, G.steer); G.kurbeln?.(dt); for (const [p, r, f] of wheels) { p.children.forEach(c => c.rotation.x += G.v * dt / r); if (f) p.rotation.y = G.steer * .5; } G.blau.forEach((m, i) => m.material.emissiveIntensity = sig && Math.sin(G.t * 16 + i * Math.PI) > 0 ? 5 : .2); };
  return G;
}
