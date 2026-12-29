// Holzfällen: jeder Baum lässt sich fällen, zersägen, aufladen und verkaufen. Im Schönbuch ist es erlaubt, im Dorf gibt es Ärger.
import * as THREE from 'three';
import { SPLITTER, LAUB } from './partikel.js';
import { AUTOS } from './figuren.js';
import { euro } from './menue.js';
import { halte, trageStamm, abgesetzt, wirf, flugTick } from './arbeit.js';
import { RAUCH } from './partikel.js';
import { spaeter } from './abgang.js';
export const WERKZEUG = [['Opas Axt', 0, 5.2], ['Motorsäge', 900, 2.3], ['Profi-Motorsäge', 4800, 1.1]], LADUNG = { holzlaster: 14, ranger: 5, traktor: 6, bulli: 4, kombi: 2 };
const SORTE = [['Wertholz-Eiche', 4.2, 0x9a6a3a], ['Eiche', 1.9, 0x8d6d49], ['Buche', 1.2, 0xb59a78], ['Kiefer', .85, 0xc08a55]];
export function holz({ scene, W, S, K, P, klang, toast, KA, IM, FA, autos, hud, spieler }) {
  const Z = () => IM.Z, L = [], F = [], NACH = []; let b = null, sT = 0, schlag = 0, saegt = 0, t = 0, kranT = 0; const d2 = (x, z) => Math.hypot(S.x - x, S.z - z);
  const wald = (x, z) => z < -2180 && x > 1400, sorte = B => { const h = Math.abs(Math.sin(B.x * 12.9898 + B.z * 78.233) * 43758.5453) % 1; return SORTE[h < .035 ? 0 : h < .2 ? 1 : h < .68 ? 2 : 3]; }, wert = B => Math.round(B.H * B.H * .42 * sorte(B)[1] * (1 + (Z().holz || 0) * .15));
  const rinde = new THREE.MeshStandardMaterial({ map: W.bauteile.T.bark || W.bauteile.T.boards, color: 0x8a7258, roughness: 1 }), schnitt = SORTE.map(q => new THREE.MeshStandardMaterial({ color: new THREE.Color(q[2]).multiplyScalar(1.35), roughness: .85 })), LEN = 3.7;
  const stammNetz = (so, r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.06, LEN, 14).rotateX(Math.PI / 2), [rinde, schnitt[SORTE.indexOf(so)], schnitt[SORTE.indexOf(so)]]); m.castShadow = m.receiveShadow = true; return m; };
  const teile = B => Math.max(2, Math.min(6, Math.round(B.H / 5)));
  function stelle(B) { const y = W.groundH(B.x, B.z), g = new THREE.Group(); g.position.set(B.x, y, B.z); const inv = new THREE.Matrix4().makeTranslation(-B.x, -y, -B.z), M = new THREE.Matrix4(), da = new Set(); for (const [m, i] of B.teile) { if (m.teile || m.ab || da.has(m.geometry.uuid)) continue; da.add(m.geometry.uuid); m.getMatrixAt(i, M); const q = new THREE.InstancedMesh(m.geometry, m.material, 1); q.setMatrixAt(0, M.premultiply(inv)); if (m.instanceColor) { const c = new THREE.Color(); m.getColorAt(i, c); q.setColorAt(0, c); } q.frustumCulled = false; q.castShadow = true; g.add(q); } return g; }
  // stoss: vom Fahrzeug umgefahren, { a: Richtung, v: Schwung }
  function faellt(B, stoss) {
    const a = stoss?.a ?? Math.atan2(B.x - S.x, B.z - S.z), g = stelle(B); W.faelle(B); scene.add(g); F.push({ g, B, a, w: stoss ? .08 : .02, v: stoss?.v || .05, t: 0, leise: stoss?.leise }); NACH.push({ B, t: 900 }); if (stoss) return; klang.spiel('knarz', { v: .9, x: B.x, z: B.z, reich: 90 }); KA.zaehle('baeume'); Z().baeume = (Z().baeume || 0) + 1; toast('Baum fällt!');
    if (!wald(B.x, B.z)) FA.tat(1, 'Baumfrevel! Im Dorf darfst du nicht fällen, jemand ruft die Polizei.'); if (S.wackel != null) S.wackel = .4;
  }
  function liegt(f) {
    const { B, a } = f, so = sorte(B), n = teile(B), w = wert(B) / n, s = Math.sin(a), c = Math.cos(a), r = Math.max(.17, Math.min(.42, B.H * .0155)); klang.spiel('rumms', { v: 1, r: .55, x: B.x, z: B.z, reich: 140, echo: true }); klang.spiel('flattern', { v: .6, x: B.x, z: B.z });
    for (let i = 0; i < 70; i++) { const q = Math.random() * B.H, x = B.x + s * q + (Math.random() - .5) * 3, z = B.z + c * q + (Math.random() - .5) * 3; P.neu(LAUB, x, W.groundH(x, z) + .3 + Math.random(), z, (Math.random() - .5) * 5, 1.5 + Math.random() * 3, (Math.random() - .5) * 5, 1.8, .13, { g: 4 }); }
    for (let i = 0; i < n; i++) { const q = 1.9 + i * (LEN + .25), x = B.x + s * q, z = B.z + c * q; if (W.buildingAt(x, z)) continue; const m = stammNetz(so, r * (1 - i * .09)); leg(m, x, z, a); scene.add(m); L.push({ g: m, x, z, wert: w * (1.25 - i * .5 / n), so, r }); }
    const st = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.1, r * 1.35, .5, 14), [rinde, schnitt[SORTE.indexOf(so)], rinde]); st.position.set(B.x, W.groundH(B.x, B.z) + .12, B.z); scene.add(st); NACH.at(-1).st = st; while (L.length > 60) scene.remove(L.shift().g); if (so === SORTE[0]) { klang.spiel('rang', { v: .5 }); toast(`Volltreffer: ${so[0]}! Dieser Baum ist ${euro(wert(B))} wert.`); }
  }
  const leg = (m, x, z, a) => { const s = Math.sin(a) * 1.7, c = Math.cos(a) * 1.7, hv = W.groundH(x + s, z + c), hh = W.groundH(x - s, z - c); m.rotation.order = 'YXZ'; m.rotation.set(Math.atan2(hh - hv, 3.4), a, 0); m.position.set(x, (hv + hh) / 2 + m.geometry.parameters.radiusTop * .9, z); };
  const platz = g => LADUNG[g.typ] || 0, voll = g => (g.ladung ||= []).length >= platz(g), wagen = (weit = 4.6) => { let r = null, d = weit; for (const g of autos) if (platz(g)) { const e = d2(g.position.x, g.position.z) - (AUTOS[g.typ].L - 1.5); if (e < d) { d = e; r = g; } } return r; };
  function lade(g, l) { const i = g.ladung.length, reihe = g.typ === 'holzlaster' ? 5 : 2, k = i % reihe, e = i / reihe | 0; g.ladung.push(l); if (!S.traegt) abgesetzt(spieler()); const m = l.g; const [y, z] = { holzlaster: [1.05, -.95], ranger: [1.1, -1.6], traktor: [2.6, 0], bulli: [2.1, 0], kombi: [1.6, 0] }[g.typ]; const d = l.r > .2 ? .2 / l.r : 1; wirf(m, g, [(k - (reihe - 1) / 2) * .4 + (e % 2) * .12, y + l.r + e * .38, z], 0, .75, () => klang.spiel('rumms', { v: .4, r: 1.5, x: g.position.x, z: g.position.z }), [d, d, g.typ === 'holzlaster' ? 1.08 : .8]); }
  const summe = l => Math.round(l.reduce((a, q) => a + q.wert, 0)), nahStamm = () => { let r = null, d = 2.1; for (const l of L) { const s = Math.sin(l.g.rotation.y), c = Math.cos(l.g.rotation.y), x = S.x - l.x, z = S.z - l.z, q = Math.max(-1.8, Math.min(1.8, x * s + z * c)), e = Math.hypot(x - s * q, z - c * q); if (e < d) { d = e; r = l; } } return r; };
  function trage(l) { L.splice(L.indexOf(l), 1); S.traegt = l; l.hoch = 0; S.dreh = Math.atan2(l.x - S.x, l.z - S.z); halte(spieler(), null); trageStamm(spieler(), l, 0); klang.spiel('papier', { v: .5 }); }
  function ablegen() { const l = S.traegt; if (!l) return; S.traegt = null; abgesetzt(spieler()); l.g.removeFromParent(); l.g.scale.setScalar(1); l.x = S.x + Math.sin(S.yaw) * 1.4; l.z = S.z + Math.cos(S.yaw) * 1.4; scene.add(l.g); leg(l.g, l.x, l.z, S.yaw + 1.57); L.push(l); klang.spiel('rumms', { v: .3, r: 1.6 }); }
  // ---------- Verkauf ----------
  const HOF = [{ name: 'Sägewerk Kayh', pos: [825, -1725], f: 1 }, { name: 'Holzplatz Kayher Sattel', pos: [2478, -2348], f: .65 }], hof = () => HOF.find(h => d2(...h.pos) < 17), faktor = h => h.f * (IM.hat('saege') ? 1.5 : 1);
  // Abliefern: Stamm für Stamm vom Laster auf den Holzstapel, Geld gibt es, wenn alles unten ist
  let AB = null;
  function haufen(g) { const ry = g ? g.rotation.y : S.yaw, s = Math.sin(ry), c = Math.cos(ry), X = g ? g.position.x : S.x, Z_ = g ? g.position.z : S.z, seite = [1, -1].find(q => !W.buildingAt(X + c * q * 3.4, Z_ - s * q * 3.4)) || 1, p = new THREE.Group(); p.position.set(X + c * seite * (g ? 2.6 : 1.4), 0, Z_ - s * seite * (g ? 2.6 : 1.4)); p.position.y = W.groundH(p.position.x, p.position.z); p.rotation.y = ry; scene.add(p); spaeter(p, null, 160); return { p, seite }; }
  function aufHaufen({ p, seite }, l, i, n) { const je = Math.max(2, Math.ceil(n / 2.2)), reihe = i < je ? 0 : 1, k = i < je ? i : i - je; wirf(l.g, p, [seite * (k * .45 + reihe * .22), .22 + reihe * .38, 0], 0, .7, () => klang.spiel('rumms', { v: .45, r: 1.3, x: p.position.x, z: p.position.z }), [.9, .9, 1]); }
  function verkaufe(h) {
    if (AB) return true; const g = S.auto || wagen(9), A = [...(g?.ladung || [])].reverse(); if (S.traegt) { A.unshift(S.traegt); S.traegt = null; abgesetzt(spieler()); } if (!A.length) return false;
    const c = haufen(g);
    AB = { g, h, A, n: A.length, e: Math.round(summe(A) * faktor(h)), t: 0, i: 0, c, p: c.p, x: g ? g.position.x : S.x, z: g ? g.position.z : S.z }; toast('Wird abgeladen …'); return true;
  }
  function abladen(dt) {
    if (!AB) return; const { g, A } = AB; if (g && AB.i < AB.n && Math.hypot(g.position.x - AB.x, g.position.z - AB.z) > 5) { const weg = A.slice(AB.i); AB.e = Math.round(AB.e * AB.i / AB.n); AB.n = AB.i; void weg; toast('Halt! Der Rest ist noch auf dem Laster.'); }
    if ((AB.t -= dt) > 0) return; if (AB.i < AB.n) { const l = A[AB.i], i = AB.i++; AB.t = AB.n > 8 ? .3 : .45; const q = g?.ladung?.indexOf(l) ?? -1; if (q >= 0) g.ladung.splice(q, 1); aufHaufen(AB.c, l, i, AB.n); if (AB.i === AB.n) AB.t = 1; return; }
    const n = AB.n, e = AB.e; AB = null; if (!n) return; IM.lohn(e, `${n} ${n === 1 ? 'Stamm' : 'Stämme'} abgeliefert: ${euro(e)}`); KA.zaehle('holz', n); Z().verkauft = (Z().verkauft || 0) + n; hud();
  }
  const hinweis = () => {
    if (AB) return `Wird abgeladen, ${AB.i} von ${AB.n}`; if (S.y < -2 || S.zug || S.sitz) return ''; const h = hof(), g = S.auto || h && wagen(9), n = (g?.ladung?.length || 0) + (S.traegt ? 1 : 0); if (h && n && (!S.auto || Math.abs(S.auto.v) < 2)) return `E  ${n} ${n === 1 ? 'Stamm' : 'Stämme'} abliefern: ${euro(Math.round(summe([...(g?.ladung || []), ...(S.traegt ? [S.traegt] : [])]) * faktor(h)))}`; if (S.auto) return '';
    const w = wagen(); if (S.traegt) return w ? voll(w) ? `${AUTOS[w.typ].name} ist voll, E  Stamm ablegen` : `E  Aufladen (${w.ladung.length} von ${platz(w)})` : `E  Stamm ablegen (${S.traegt.so[0]}, ${euro(Math.round(S.traegt.wert))})`;
    if (w && Z().kran && w.typ === 'holzlaster' && !voll(w)) { const k = L.filter(l => Math.hypot(l.x - w.position.x, l.z - w.position.z) < 45).length; if (k) return `E  Kran: ${Math.min(k, platz(w) - w.ladung.length)} Stämme aufladen`; }
    const l = nahStamm(); if (l) return `E  ${l.so[0]} auf die Schulter nehmen (${euro(Math.round(l.wert))})`; if (b) { const q = sorte(b), p = b.schnitt || 0; return p ? `E halten  ${WERKZEUG[Z().werkzeug || 0][0]}  ${'▮'.repeat(p * 12 | 0)}${'▯'.repeat(12 - (p * 12 | 0))}` : `E halten  ${q[0]} fällen, ${Math.round(b.H)} m, etwa ${euro(wert(b))}${wald(b.x, b.z) ? '' : '  (verboten!)'}`; } return '';
  };
  function benutze() {
    if (S.y < -2 || S.zug || S.sitz) return false; const h = hof(); if (h && (!S.auto || Math.abs(S.auto.v) < 2) && verkaufe(h)) return true; if (S.auto) return false; const w = wagen(); if (S.traegt) { if (w && !voll(w)) { const l = S.traegt; S.traegt = null; lade(w, l); } else ablegen(); return true; }
    if (w && Z().kran && w.typ === 'holzlaster' && !voll(w)) { const A = L.filter(l => Math.hypot(l.x - w.position.x, l.z - w.position.z) < 45); if (A.length) { A.slice(0, platz(w) - w.ladung.length).forEach((l, i) => { L.splice(L.indexOf(l), 1); setTimeout(() => lade(w, l), i * 160); }); return true; } }
    const l = nahStamm(); if (l) { trage(l); return true; } return !!b;
  }
  function tick(dt) {
    t += dt; if ((sT -= dt) < 0) { sT = .15; b = S.auto || S.zug || S.sitz || S.y < -2 || S.traegt || nahStamm() ? null : W.baumBei(S.x, S.z, 2.3); if (b && (b.R <= 1.6 || b.H < 7 || Math.abs(W.groundH(b.x, b.z) - S.y) > 3)) b = null; if (S.auto && S.traegt) ablegen(); }
    const saege = b && K.KeyE && S.playing && S.speed < .6; if (saege) {
      const w = Z().werkzeug || 0; b.schnitt = (b.schnitt || 0) + dt / (WERKZEUG[w][2] * (.6 + b.H / 45)); S.dreh = Math.atan2(b.x - S.x, b.z - S.z); if ((schlag -= dt) < 0) { schlag = w ? .09 : .62; const p = spieler(); if (!w) { klang.spiel('hack', { v: .8, r: .9 + Math.random() * .2 }); } const x = b.x - Math.sin(S.dreh) * .4, z = b.z - Math.cos(S.dreh) * .4; for (let i = 0; i < (w ? 2 : 9); i++) P.neu(SPLITTER, x, S.y + .8, z, (Math.random() - .5) * 4 - Math.sin(S.dreh) * 2, 1 + Math.random() * 2.5, (Math.random() - .5) * 4 - Math.cos(S.dreh) * 2, .7, .05, { g: 9 }); } saegt = w ? .15 : 0; if (b.schnitt >= 1) { const B = b; b = null; B.schnitt = 0; faellt(B); }
    } if (saegt > 0) { saegt -= dt; klang.dauer('saege', 'saege', saegt > 0 ? .5 : 0, b ? .88 : 1.15); }
    { const p = spieler(), nahBaum = b && wald(b.x, b.z) && !S.traegt && S.speed < 3, w = Z().werkzeug || 0; if (S.traegt) { if (S.auto) ablegen(); else { const l = S.traegt; l.hoch = Math.min(1, l.hoch + dt / .9); trageStamm(p, l, l.hoch, t * S.speed * 4.2); } } else if (saege || nahBaum) { const g = halte(p, w ? 'saege' : 'axt', { an: !!saege, takt: 1 - Math.max(0, schlag) / .62, tiefe: b?.schnitt || 0, dt }); if (w && saege && g && Math.random() < dt * 16) P.neu(RAUCH, S.x + Math.sin(S.dreh ?? 0) * .3, S.y + .95, S.z + Math.cos(S.dreh ?? 0) * .3, (Math.random() - .5) * .4, .5, (Math.random() - .5) * .4, .9, .09, { w: 1.2 }); } else halte(p, null); if (p.werkzeug && !(saege || nahBaum)) { p.werkzeug.removeFromParent(); p.werkzeug = null; } }
    abladen(dt); fallen(dt);
  }
  function fallen(dt) {
    flugTick(dt);
    for (let i = F.length - 1; i >= 0; i--) { const f = F[i]; f.t += dt; if (f.unten) { f.unten += dt; const ab = f.leise ? 45 : 0; f.g.scale.setScalar(Math.max(.01, 1 - Math.max(0, f.unten - .5 - ab) * 1.6)); if (f.unten > 1.1 + ab) { scene.remove(f.g); F.splice(i, 1); } continue; } f.v += (Math.sin(f.w) * 1.7 + .12) * dt; f.w += f.v * dt; const s = Math.sin(f.a), c = Math.cos(f.a), end = Math.PI / 2 + Math.atan2(f.g.position.y - W.groundH(f.B.x + s * 10, f.B.z + c * 10), 10); f.g.quaternion.setFromAxisAngle(new THREE.Vector3(c, 0, -s), Math.min(f.w, end)); if (f.w >= end) { f.unten = .01; if (f.leise) klang.spiel('rumms', { v: .8, r: .55, x: f.B.x, z: f.B.z, reich: 140, echo: true }); else liegt(f); } }
    for (let i = NACH.length - 1; i >= 0; i--) { const n = NACH[i]; n.t -= dt; if (n.t < 0 && d2(n.B.x, n.B.z) > 90) { W.wachsen(n.B); if (n.st) scene.remove(n.st); NACH.splice(i, 1); } }
  }
  return { tick, fallen, haufen, aufHaufen, lade, rinde, stammNetz, SORTE, faktor, hof: HOF, get AB() { return AB; }, hinweis, benutze, L, HOF, wert, sorte, wagen, faellt, ablegen, get baum() { return b; }, wald };
}
