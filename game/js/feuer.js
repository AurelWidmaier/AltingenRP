// Feuerwehreinsätze: Alarm, Anfahrt, Schlauch holen, Hydrant anschließen, zielen und löschen, Schlauch zurückbringen
import * as THREE from 'three';
import { auto, person, AUTOS } from './figuren.js';
import { FLAMME, RAUCH, WASSER, DAMPF, FUNKE } from './partikel.js';
export const ARTEN = {
  muell: { name: 'Müllcontainer brennt', zellen: 4, zaeh: 1 }, auto: { name: 'Auto brennt', zellen: 7, zaeh: 1.2 }, heu: { name: 'Heuballen brennen', zellen: 10, zaeh: 1.2 },
  huette: { name: 'Gartenhütte brennt', zellen: 12, zaeh: 1.3 }, haus: { name: 'Wohnhaus brennt, alle sind draußen', zellen: 14, zaeh: 1.7 }, dach: { name: 'Dachstuhl brennt, alle sind draußen', zellen: 20, zaeh: 2 },
};
const FAHRBAR = new Set(['secondary', 'tertiary', 'residential', 'unclassified', 'living_street']), LAENGE = 55;
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .8, ...o });
const teil = (p, g, m, x, y, z) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; p.add(q); return q; };

// Hauswände an befahrbaren Straßen: für Brände und Lieferungen
export function hausfronten(W) {
  const o = [];
  for (const b of W.world.buildings) {
    if (!b.a || b.a === 'Schwedenstraße 28' || !['yes', 'residential', 'detached', 'house', 'apartments'].includes(b.t) || b.g.length !== 1) continue; const P = b.g[0]; let F = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; F += p[0] * q[1] - q[0] * p[1]; } if (Math.abs(F) / 2 < 55 || Math.abs(F) / 2 > 420) continue;
    let best = null; for (let i = 0; i < P.length; i++) {
      const p = P[i], q = P[(i + 1) % P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 6) continue; const s = Math.sign(F), nx = (q[1] - p[1]) / l * s, nz = -(q[0] - p[0]) / l * s, mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, x = mx + nx * 7, z = mz + nz * 7; if (W.buildingAt(x, z) || W.buildingAt(mx + nx * 3, mz + nz * 3)) continue;
      let d = 99, st = null; for (const t of W.roadsAt(x, z)) if (FAHRBAR.has(t.r.kind)) { const e = W.segD(x, z, t)[0]; if (e < d) { d = e; st = t; } } if (d < 7 && (!best || d < best.d)) best = { d, b, p, q, l, nx, nz, mx, mz, x, z, st, adresse: b.a };
    } if (best && best.x > W.bounds.x0 + 30 && best.x < W.bounds.x1 - 30 && best.z > W.bounds.z0 + 30 && best.z < W.bounds.z1 - 30) o.push(best);
  } return o;
}

export function feuerwehr({ scene, W, S, P, camera, klang, toast, licht, autos, spieler, fronten, werte }) {
  const H = W.groundH; let A = null;
  // Schlauch: Punkte liegen auf dem Boden und werden nachgezogen
  const N = 46, R = 5, sp = new Float32Array((N + 1) * R * 3), sn = new Float32Array((N + 1) * R * 3), si = []; for (let i = 0; i < N; i++) for (let k = 0; k < R; k++) { const a = i * R + k, b = i * R + (k + 1) % R; si.push(a, a + R, b, b, a + R, b + R); }
  const schlauchNetz = farbe => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(sp.slice(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(sn.slice(), 3)); g.setIndex(si); const m = new THREE.Mesh(g, mat(farbe, { roughness: .7 })); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = false; scene.add(m); return { m, p: [], frei: 0 }; };
  const hand = schlauchNetz('#d8d2bf'), zuleitung = schlauchNetz('#b8322b');
  const legen = (s, a, b) => { s.p = Array.from({ length: N + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / N, a[2] + (b[2] - a[2]) * i / N]); s.frei = Math.hypot(b[0] - a[0], b[2] - a[2]) + 1; s.m.visible = true; malen(s, a, b); };
  function ziehen(s, a, b) { const L = s.p; let weg = 0; for (let i = 1; i <= N; i++) weg += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); s.frei = Math.min(LAENGE + 6, Math.max(s.frei, Math.min(weg, s.frei + .4), Math.hypot(b[0] - a[0], b[2] - a[2]) * 1.02)); const seg = s.frei / N; L[0] = [a[0], a[2]]; L[N] = [b[0], b[2]]; for (let it = 0; it < 7; it++) { for (let i = N; i > 0; i--) { const p = L[i], q = L[i - 1], dx = p[0] - q[0], dz = p[1] - q[1], d = Math.hypot(dx, dz) || 1e-4; if (d <= seg) continue; const f = (d - seg) / d; if (i === N) { q[0] += dx * f; q[1] += dz * f; } else if (i === 1) { p[0] -= dx * f; p[1] -= dz * f; } else { p[0] -= dx * f / 2; p[1] -= dz * f / 2; q[0] += dx * f / 2; q[1] += dz * f / 2; } } } malen(s, a, b); }
  function malen(s, a, b) { const L = s.p, g = s.m.geometry, po = g.attributes.position.array, no = g.attributes.normal.array, h = i => { const g0 = H(L[i][0], L[i][1]) + .05, u = i / N; return u > .94 ? g0 + (b[1] - g0) * ((u - .94) / .06) ** 1.6 : u < .05 ? g0 + (a[1] - g0) * (1 - u / .05) ** 1.6 : g0; }; for (let i = 0; i <= N; i++) { const p = L[i], v = L[Math.min(N, i + 1)], u = L[Math.max(0, i - 1)], dx = v[0] - u[0], dz = v[1] - u[1], l = Math.hypot(dx, dz) || 1, y = h(i); for (let k = 0; k < R; k++) { const w = k / R * 6.2832, c = Math.cos(w), t = Math.sin(w), nx = -dz / l * c, nz = dx / l * c, o = (i * R + k) * 3; po[o] = p[0] + nx * .045; po[o + 1] = y + t * .045; po[o + 2] = p[1] + nz * .045; no[o] = nx; no[o + 1] = t; no[o + 2] = nz; } } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; }
  const lf = () => autos.find(g => g.typ === 'feuerwehr'), pumpe = () => { const g = lf(), s = Math.sin(g.rotation.y), c = Math.cos(g.rotation.y); return [g.position.x - s * 3.6, g.position.y + .9, g.position.z - c * 3.6]; };
  const amAuto = () => { const g = lf(); if (S.auto) return false; const s = Math.sin(g.rotation.y), c = Math.cos(g.rotation.y), dx = S.x - g.position.x, dz = S.z - g.position.z; return Math.abs(dx * s + dz * c) < 5.4 && Math.abs(dx * c - dz * s) < 3.4; };
  const duese = new THREE.Group(); teil(duese, new THREE.CylinderGeometry(.035, .05, .42, 10).rotateX(Math.PI / 2), mat('#c62a22', { metalness: .4, roughness: .4 }), 0, 0, .1); teil(duese, new THREE.CylinderGeometry(.05, .04, .1, 10).rotateX(Math.PI / 2), mat('#1b1b1b'), 0, 0, .34); duese.visible = false; scene.add(duese);

  function ort(s) {
    if (s.ort) { const [x, z] = W.freeNear(...s.ort, 2.2); return { x, z, name: s.name }; }
    const g = lf(), nah = f => { const d = Math.hypot(f.x - g.position.x, f.z - g.position.z); return d > 170 && d < 950; }, L = fronten.filter(nah), f = (L.length ? L : fronten)[Math.random() * (L.length || fronten.length) | 0]; return { ...f, name: f.adresse, front: f };
  }
  function start(s) {
    stop(); const art = ARTEN[s.art] ? s.art : 'muell', D = ARTEN[art], o = ort(s), haus = (art === 'haus' || art === 'dach') && o.front; let [x, z] = haus ? [o.mx, o.mz] : W.freeNear(o.x, o.z, 2.4); const y = H(x, z), G = new THREE.Group(), z0 = []; let dach = null; G.position.set(x, y, z); scene.add(G);
    const zelle = (a, b, c, gr = 1) => z0.push({ x: a, y: b, z: c, gr, glut: 0, ruhe: 0, aus: false });
    let ry = o.st ? Math.atan2(o.st.b[0] - o.st.a[0], o.st.b[2] - o.st.a[2]) : Math.random() * 6; const lok = (a, b, c) => [x + Math.cos(ry) * a + Math.sin(ry) * c, y + b, z - Math.sin(ry) * a + Math.cos(ry) * c], rad = { muell: 1.2, auto: 2.3, heu: 2.6, huette: 2.4 }[art] || 0;
    if (!haus) G.rotation.y = ry;
    if (art === 'muell') { teil(G, new THREE.BoxGeometry(1.35, 1.05, 1.05), mat('#3f4a45'), 0, .75, 0); const d = teil(G, new THREE.BoxGeometry(1.4, .08, 1.1), mat('#2d3531'), 0, 1.55, -.5); d.rotation.x = -1.1; for (const a of [-.5, .5]) for (const c of [-.4, .4]) teil(G, new THREE.CylinderGeometry(.1, .1, .08, 12).rotateZ(1.57), mat('#111'), a, .1, c); for (const a of [-.35, .35]) for (const c of [-.2, .2]) zelle(...lok(a, 1.3, c), .8); }
    if (art === 'auto') { const c = auto('pkw', '#2a2522'); G.add(c); for (const [a, b, d] of [[-.4, 1, 1.4], [.4, 1, 1.4], [0, 1.1, .9], [-.4, 1.2, 0], [.4, 1.2, 0], [0, 1.5, -.5], [0, 1, -1.5]]) zelle(...lok(a, b, d), .95); }
    if (art === 'heu') { const m = mat('#c9a54e', { roughness: 1 }); for (const [a, c, h] of [[-1.3, 0, 0], [0, 0, 0], [1.3, 0, 0], [-.65, 0, 1], [.65, 0, 1]]) teil(G, new THREE.CylinderGeometry(.62, .62, 1.25, 20).rotateX(1.57), m, a, .62 + h * 1.08, c); for (let i = 0; i < 10; i++) zelle(...lok(-1.5 + (i % 5) * .75, i < 5 ? .8 : 1.95, i % 2 ? .5 : -.4), 1); }
    if (art === 'huette') { const m = mat('#6d4a2e'); teil(G, new THREE.BoxGeometry(3, 2.1, 2.4), m, 0, 1.05, 0); for (const k of [-1, 1]) { const d = teil(G, new THREE.BoxGeometry(3.4, .1, 1.7), mat('#4a3a33'), 0, 2.45, k * .68); d.rotation.x = k * .52; } teil(G, new THREE.BoxGeometry(.85, 1.7, .06), mat('#3b2a1c'), -.6, .85, 1.22); for (let i = 0; i < 12; i++) zelle(...lok(-1.3 + (i % 4) * .87, i < 4 ? .9 : i < 8 ? 1.9 : 2.9, i < 8 ? (i % 2 ? 1.35 : -1.35) : 0), 1.05); }
    if (haus) {
      const f = o.front, dx = (f.q[0] - f.p[0]) / f.l, dz = (f.q[1] - f.p[1]) / f.l, dachY = f.b.y1, traufe = Math.max(y + 2.8, dachY - Math.min(5, f.l * .45)); ry = Math.atan2(f.nx, f.nz); dach = { b: f.b, f, traufe, dachY, halb: Math.max(1, (f.mx - f.b.c[0]) * f.nx + (f.mz - f.b.c[1]) * f.nz) };
      const n = Math.min(art === 'dach' ? 4 : 5, Math.max(2, Math.floor(f.l / 2.6))), [cx, cz] = f.b.c;
      for (const h of art === 'dach' ? [traufe - y - .9] : [1.6, 4.3].filter(h => y + h < traufe)) for (let i = 0; i < n; i++) { const u = f.l * (i + .5) / n; zelle(f.p[0] + dx * u + f.nx * .3, y + h, f.p[1] + dz * u + f.nz * .3, 1.05); }
      const frei = art === 'dach' ? 8 : 3; for (let i = 0; i < frei; i++) { const t = (i + .5) / frei - .5; zelle(cx + dx * f.l * t * .8, dachY + .1, cz + dz * f.l * t * .8, 1.35); }
      if (art === 'dach') for (let i = 0; i < 5; i++) { const t = (i + .5) / 5 - .5; zelle((cx + f.mx) / 2 + dx * f.l * t * .8, (dachY + traufe) / 2 + .5, (cz + f.mz) / 2 + dz * f.l * t * .8, 1.2); }
    }
    z0.sort(() => Math.random() - .5).forEach((c, i) => c.glut = i < Math.ceil(z0.length * .5) ? .8 : .25);
    // Hydrant an der Straße, 12 bis 34 m entfernt
    const hy = new THREE.Group(), rot = mat('#c4201d', { roughness: .4 }); teil(hy, new THREE.CylinderGeometry(.11, .13, .95, 14), rot, 0, .48, 0); teil(hy, new THREE.SphereGeometry(.14, 14, 10), rot, 0, 1, 0); for (const k of [-1, 1]) teil(hy, new THREE.CylinderGeometry(.07, .07, .16, 12).rotateZ(1.57), mat('#d9d9d6', { metalness: .5 }), k * .15, .75, 0);
    let hp = null; const V = W.world.roads.filter(r => FAHRBAR.has(r.kind)); for (const r of V) for (let i = 1; i < r.p.length; i++) { const p = r.p[i], q = r.p[i - 1], l = Math.hypot(p[0] - q[0], p[2] - q[2]) || 1, X = p[0] - (p[2] - q[2]) / l * (r.w / 2 + 1.1), Z = p[2] + (p[0] - q[0]) / l * (r.w / 2 + 1.1), d = Math.hypot(X - x, Z - z); if (d > 12 && d < 34 && !W.buildingAt(X, Z) && !W.roadsAt(X, Z).some(t => W.segD(X, Z, t)[0] < t.r.w / 2 + .3) && (!hp || Math.abs(d - 20) < Math.abs(hp[2] - 20))) hp = [X, Z, d]; }
    if (!hp) { const [X, Z] = W.freeNear(x + 16, z + 8, .6); hp = [X, Z, 18]; } hy.position.set(hp[0], H(hp[0], hp[1]), hp[1]); scene.add(hy);
    // Schaulustige mit Abstand
    const leute = Array.from({ length: 4 }, (_, i) => { const a = Math.atan2(o.nx ?? 1, o.nz ?? 0) + (i - 1.5) * .5, d = 17 + i, g = person({ top: ['#4d6b4f', '#7a4a6d', '#c49a3a', '#3a4a78'][i], hair: ['#3a2618', '#a8a49c'][i % 2] }), [X, Z] = W.freeNear(x + Math.sin(a) * d, z + Math.cos(a) * d, .5); g.position.set(X, H(X, Z), Z); g.rotation.y = Math.atan2(x - X, z - Z); scene.add(g); return g; });
    A = { s, dach, art, D, G, hy, hp, leute, z: z0, x, y, zz: z, rad, name: o.name, phase: 'anfahrt', t: 0, tank: werte().tank, voll: werte().tank, schlauch: false, zu: false, spritzt: 0, voll_: true, schaden: 0, verbrauch: 0, rest: 1, ziel: haus ? [o.x, o.z] : [x, z], fertig: false, aussen: 0 };
    klang.spiel('alarm', { v: .6 }); toast(`${D.name}: ${o.name || 'im Ort'}`); return A;
  }
  function stop() { if (!A) return; [A.G, A.hy, ...A.leute].forEach(g => scene.remove(g)); hand.m.visible = zuleitung.m.visible = duese.visible = false; licht.intensity = 0; const p = spieler(); if (p) p.halten = false; A = null; }
  const griff = () => { const s = Math.sin(S.yaw), c = Math.cos(S.yaw); return [S.x + s * .42 - c * .16, S.y + 1.18, S.z + c * .42 + s * .16]; };
  const amHydrant = () => A && Math.hypot(S.x - A.hp[0], S.z - A.hp[1]) < 2.2;
  // E am Fahrzeug oder Hydranten. true, wenn die Taste hier verbraucht wurde
  function benutze() {
    if (!A || S.auto) return false;
    if (A.schlauch && amHydrant() && !A.zu) { A.zu = true; A.schlauch = false; hand.m.visible = duese.visible = false; spieler().halten = false; legen(zuleitung, pumpe(), [A.hp[0], A.hy.position.y + .75, A.hp[1]]); klang.spiel('rumms', { v: .4, r: 2 }); toast('Hydrant angeschlossen: Wasser ohne Ende'); A.erfolgHydrant = true; return true; }
    if (!amAuto()) return false;
    if (A.schlauch) { A.schlauch = false; hand.m.visible = duese.visible = false; spieler().halten = false; klang.spiel('papier', { v: .5 }); if (A.phase === 'aufraeumen') A.fertig = true; return true; }
    if (A.phase === 'aufraeumen') { A.fertig = true; return true; }
    A.schlauch = true; spieler().halten = true; duese.visible = true; const p = pumpe(); legen(hand, p, griff()); klang.spiel('papier', { v: .6, r: .7 }); if (!A.gelernt) { A.gelernt = true; toast('Linke Maustaste: Wasser. R: Vollstrahl oder Sprühstrahl'); } return true;
  }
  function wechsel() { if (!A?.schlauch) return false; A.voll_ = !A.voll_; klang.spiel('klirr', { v: .15, r: 3 }); toast(A.voll_ ? 'Vollstrahl: weit und gezielt' : 'Sprühstrahl: nah und breit, spart Wasser'); return true; }
  const v3 = new THREE.Vector3(), v4 = new THREE.Vector3();
  function strahl(dt, werfen) {
    A.spritzt = Math.max(0, A.spritzt - dt); if (!werfen || !A.schlauch) return; if (A.tank <= 0 && !A.zu) { if (!A.leer) { A.leer = true; klang.spiel('klirr', { v: .4 }); toast('Tank leer! Hol einen Schlauch und schließ ihn am Hydranten an.'); } return; }
    const w = werte(), voll = A.voll_, g = griff(), l = (voll ? 20 : 12) * dt; if (!A.zu) A.tank = Math.max(0, A.tank - l); A.verbrauch += l; A.spritzt = .15; camera.getWorldDirection(v3); v4.copy(camera.position).addScaledVector(v3, voll ? 22 : 9).sub({ x: g[0], y: g[1], z: g[2] }).normalize();
    A.aussen += dt * (voll ? 150 : 150); const v = voll ? 27 + w.druck * 3 : 14 + w.druck * 1.5, st = voll ? .5 : 4.2, kraft = (voll ? .003 : .0029) * (1 + w.druck * .22);
    while (A.aussen > 1) { A.aussen--; const e = () => (Math.random() - .5) * st, q = Math.random() * dt; P.neu(WASSER, g[0] + v4.x * (.4 + q * v), g[1] + v4.y * (.4 + q * v), g[2] + v4.z * (.4 + q * v), v4.x * v + e(), v4.y * v + e() + .5, v4.z * v + e(), 1.7, voll ? .11 : .12, { g: 6.5, w: 3.2, treffer: p => treffer(p, kraft, voll) }); }
    S.dreh = Math.atan2(v3.x, v3.z);
  }
  function treffer(p, kraft, voll) {
    if (!A) return true; for (const c of A.z) if (!c.aus) { const dx = p.x - c.x, dy = p.y - c.y - .35, dz = p.z - c.z, r = c.gr * (voll ? 1.05 : 1.3) + .15; if (dx * dx + dy * dy * .7 + dz * dz < r * r) { c.glut -= kraft / A.D.zaeh; c.ruhe = 1.6; if (Math.random() < .22) P.neu(DAMPF, p.x, p.y, p.z, (Math.random() - .5) * 1.2, 1.6 + Math.random(), (Math.random() - .5) * 1.2, 1.5, .4, { w: 2.6, z2: .5 }); if (Math.random() < .035) klang.spiel('zisch', { v: .4, x: c.x, z: c.z, reich: 45, r: .8 + Math.random() * .5 }); if (c.glut <= .04) { c.glut = 0; c.aus = true; for (let i = 0; i < 6; i++) P.neu(DAMPF, c.x, c.y, c.z, (Math.random() - .5) * 2, 1.5 + Math.random() * 1.5, (Math.random() - .5) * 2, 2.4, .6, { w: 2.5, z2: .5 }); } return true; } }
    const boden = H(p.x, p.z); if (p.y < boden) { if (Math.random() < .3) P.neu(WASSER, p.x, boden + .05, p.z, (Math.random() - .5) * 2, 1.6, (Math.random() - .5) * 2, .3, .04, { g: 9 }); return true; } const b = W.buildingAt(p.x, p.z); if (!b) return false;
    // Am brennenden Haus folgt der Aufprall der Dachschräge, sonst käme kein Wasser an die Flammen auf dem Dach
    const D = A.dach; if (D && b === D.b) return p.y < D.traufe + (D.dachY - D.traufe) * Math.min(1, Math.max(0, (D.f.mx - p.x) * D.f.nx + (D.f.mz - p.z) * D.f.nz) / D.halb) - .3; return p.y < b.y1 - 1.6;
  }
  const maxZahl = c => c.gr * 9;
  function tick(dt, werfen) {
    if (!A) return null; if (A.fertig) return 'fertig'; A.t += dt; const an = A.z.filter(c => !c.aus), summe = an.reduce((a, c) => a + c.glut, 0); A.rest = summe / A.z.length; const nah = Math.hypot(S.x - A.x, S.z - A.zz), sicht = nah < 420;
    for (const c of an) {
      c.ruhe = Math.max(0, c.ruhe - dt); if (!c.ruhe) c.glut = Math.min(1, c.glut + dt * (A.phase === 'anfahrt' ? .006 : .02));
      if (!sicht) continue; c.k = (c.k || 0) + dt * maxZahl(c) * (.35 + c.glut) * (nah > 120 ? .45 : 1); while (c.k > 1) { c.k--; const r = c.gr * .42 * (.4 + c.glut), e = () => (Math.random() - .5) * 2 * r; P.neu(FLAMME, c.x + e(), c.y + e() * .4, c.z + e(), (Math.random() - .5) * .5, 1.1 + c.glut * 1.7, (Math.random() - .5) * .5, .55 + Math.random() * .45, c.gr * (.42 + c.glut * .55), { w: -.25 }); if (Math.random() < .3) P.neu(RAUCH, c.x + e(), c.y + 1.1 * c.gr, c.z + e(), (Math.random() - .5) * .6, 2 + Math.random() * 1.4, (Math.random() - .5) * .6, 3.6 + Math.random() * 2, .55 * c.gr, { w: 4.6, z2: .15 }); if (Math.random() < .035) P.neu(FUNKE, c.x + e(), c.y + .6, c.z + e(), (Math.random() - .5) * 2.4, 3 + Math.random() * 2.5, (Math.random() - .5) * 2.4, 1.3, .022, { g: 1.4 }); }
    }
    if (A.phase !== 'aufraeumen') for (const c of A.z) if (c.aus && sicht && Math.random() < dt * .8) P.neu(DAMPF, c.x, c.y, c.z, 0, .9, 0, 2.6, .35, { w: 2.4, z2: .3 });
    licht.position.set(A.x + (camera.position.x - A.x) * .1, A.y + 2.6, A.zz + (camera.position.z - A.zz) * .1); licht.intensity = summe > .01 ? Math.min(110, 18 + summe * 9) * (.82 + .18 * Math.sin(A.t * 17) * Math.sin(A.t * 7.3)) : 0;
    A.schaden = Math.min(100, A.schaden + A.rest * dt * (A.phase === 'anfahrt' ? .22 : .5));
    if (A.phase === 'anfahrt' && Math.hypot(lf().position.x - A.x, lf().position.z - A.zz) < LAENGE - 4 && nah < LAENGE) { A.phase = 'loeschen'; if (S.auto?.sirene) A.sirene = true; toast('Am Einsatzort. Halt an, steig aus und hol den Schlauch.'); }
    if (S.auto?.typ === 'feuerwehr' && S.auto.sirene) A.sirene = true;
    strahl(dt, werfen);
    if (!an.length && A.phase !== 'aufraeumen') { A.phase = 'aufraeumen'; klang.spiel('gut', { v: .5 }); toast('Feuer aus! Bring den Schlauch zurück zum Fahrzeug.'); A.leute.forEach(g => g.throwT = 1); }
    // Hitze: zu nah am Feuer geht nicht
    if (!S.auto && summe > .05) for (const c of an) { const dx = S.x - c.x, dz = S.z - c.z, d = Math.hypot(dx, dz), r = 1.1 + c.glut * 1.5; if (c.y - S.y < 3 && d < r && d > .01) { S.x += dx / d * (r - d); S.z += dz / d * (r - d); if (!(A.heiss > 0)) { toast('Zu heiß! Halt Abstand.'); A.heiss = 5; } } } A.heiss = Math.max(0, (A.heiss || 0) - dt);
    if (A.rad && !S.auto) { const dx = S.x - A.x, dz = S.z - A.zz, d = Math.hypot(dx, dz), r = A.rad * .72; if (d < r && d > .01) { S.x += dx / d * (r - d); S.z += dz / d * (r - d); } }
    if (A.schlauch) { const p = pumpe(), dx = S.x - p[0], dz = S.z - p[2], d = Math.hypot(dx, dz); if (d > LAENGE) { S.x = p[0] + dx / d * LAENGE; S.z = p[2] + dz / d * LAENGE; if (!(A.kurz > 0)) { toast('Der Schlauch ist zu kurz. Fahr das Auto näher ran.'); A.kurz = 5; } } A.kurz = Math.max(0, (A.kurz || 0) - dt); const g = griff(); ziehen(hand, p, g); duese.position.set(...g); camera.getWorldDirection(v3); duese.lookAt(g[0] + v3.x, g[1] + v3.y, g[2] + v3.z); }
    for (const g of A.leute) g.animate(dt, 0); return null;
  }
  // Drei Sterne für wenig Schaden, ein Hinweis erklärt die Wertung
  const wertung = () => ({ sterne: A.schaden < 32 ? 3 : A.schaden < 55 ? 2 : 1, zeilen: [['Schaden', Math.round(A.schaden) + ' %'], ['Wasser', Math.round(A.verbrauch) + ' Liter'], ['Hydrant', A.zu ? 'angeschlossen' : 'nicht gebraucht'], ['Blaulicht', A.sirene ? 'ja' : 'vergessen']], bonus: A.sirene ? 10 : 0, hydrant: !!A.erfolgHydrant });
  const hinweis = () => { if (!A || S.auto) return ''; if (A.schlauch && amHydrant() && !A.zu) return 'E  Hydrant anschließen'; if (amAuto()) return A.phase === 'aufraeumen' ? 'E  Schlauch aufrollen, Einsatz beenden' : A.schlauch ? 'E  Schlauch zurücklegen' : 'E  Schlauch holen      F  einsteigen'; return ''; };
  const text = () => !A ? '' : A.phase === 'anfahrt' ? `${A.D.name}. Fahr mit Blaulicht (Q) zum Einsatzort: ${A.name || ''}` : A.phase === 'aufraeumen' ? 'Feuer aus! Bring den Schlauch zurück zum Fahrzeug' : !A.schlauch ? (A.tank <= 0 && !A.zu ? 'Tank leer: Schlauch holen und am roten Hydranten anschließen' : 'Hol den Schlauch hinten am Löschfahrzeug') : A.tank < A.voll * .35 && !A.zu ? 'Wasser wird knapp! Bring diesen Schlauch zum roten Hydranten' : 'Ziel auf den Fuß der Flammen (linke Maustaste)';
  const ziel = () => { if (!A) return null; const g = lf(); if (A.phase === 'aufraeumen' || A.phase === 'loeschen' && !A.schlauch && !S.auto) { const p = pumpe(); return { name: 'Löschfahrzeug', pos: [p[0], p[2]] }; } if (A.schlauch && !A.zu && A.tank < A.voll * .35) return { name: 'Hydrant', pos: [A.hp[0], A.hp[1]] }; return { name: 'Einsatzort', pos: A.ziel }; };
  return { start, stop, tick, benutze, wechsel, hinweis, text, ziel, wertung, get A() { return A; }, sperrt: () => A?.schlauch || A?.zu && A.phase !== 'aufraeumen', get hand() { return !!A?.schlauch; } };
}
