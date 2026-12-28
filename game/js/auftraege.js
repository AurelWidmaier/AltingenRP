// Weitere Aufträge: sammeln, liefern, Fracht heil ans Ziel fahren, Geschwindigkeit messen
import * as THREE from 'three';
import { person, AUTOS } from './figuren.js';
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, ...o });
const FARBEN = ['#4d6b4f', '#3a4a78', '#c49a3a', '#7a4a6d', '#8a3a30'], HAAR = ['#3a2618', '#a8a49c', '#8a6a3a', '#1a1512'], DANK = ['Vergelt’s Gott!', 'Des isch aber nett!', 'Gerade rechtzeitig!', 'Merci, schöner Tag no!', 'Super, stell’s da na.'];
function ding(was) {
  const G = new THREE.Group(), t = (g, m, x, y, z) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = true; G.add(q); return q; };
  if (was === 'Gartenzwerg') { t(new THREE.CylinderGeometry(.09, .14, .3, 14), mat('#2f5d9a'), 0, .2, 0); t(new THREE.SphereGeometry(.1, 14, 10), mat('#e2b08d'), 0, .42, 0); t(new THREE.ConeGeometry(.11, .3, 14), mat('#c4201d'), 0, .62, 0); t(new THREE.ConeGeometry(.085, .2, 10).rotateX(Math.PI), mat('#f3f1ea'), 0, .33, .07); for (const s of [-1, 1]) t(new THREE.SphereGeometry(.06, 10, 8), mat('#3a2a1c'), s * .07, .05, .04); }
  else if (was === 'Pfandflasche') { const m = mat('#5a9a5c', { roughness: .1, transparent: true, opacity: .8 }); for (const [x, z] of [[0, 0], [.12, .06], [-.09, .1]]) { t(new THREE.CylinderGeometry(.045, .045, .22, 12), m, x, .11, z); t(new THREE.CylinderGeometry(.016, .04, .1, 12), m, x, .27, z); } }
  else { t(new THREE.BoxGeometry(.34, .2, .24), mat('#b98a5a'), 0, .1, 0); t(new THREE.BoxGeometry(.36, .02, .05), mat('#e8e2cf'), 0, .21, 0); }
  const r = new THREE.Mesh(new THREE.RingGeometry(.42, .5, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, .3), transparent: true, opacity: .8, depthWrite: false })); r.position.y = .05; G.add(r); return G;
}
export function auftraege({ scene, W, S, camera, klang, toast, npc, geh, zeig, look, orte, fronten, verkehr }) {
  let A = null; const H = W.groundH, d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const gehorte = (n, weit, mind = 26) => { const L = []; let v = 0; while (L.length < n && v++ < 900) { const f = fronten[Math.random() * fronten.length | 0]; const p = [f.mx + f.nx * 1.5, f.mz + f.nz * 1.5]; const e = Math.hypot(p[0] - S.x, p[1] - S.z); if (e > weit || e < 14 || L.some(q => d2(q.pos, p) < mind)) { if (v % 150 === 0) { weit *= 1.3; mind *= .8; } continue; } const [x, z] = W.freeNear(p[0], p[1], .5); L.push({ pos: [x, z], f }); } return L; };
  function start(s) {
    stop(); A = { s, n: 0, t: 0, extra: [], npcs: [], fertig: false };
    if (s.typ === 'sammeln') { A.L = gehorte(s.anzahl, s.weit || 200); for (const l of A.L) { l.g = ding(s.was); l.g.position.set(l.pos[0], H(...l.pos), l.pos[1]); l.g.rotation.y = Math.random() * 6; scene.add(l.g); A.extra.push(l.g); } for (let i = 0; i < (s.streife || 0); i++) { const l = A.L[(i * 2 + 1) % A.L.length], n = npc(look('polizist'), l.pos[0] + 7, l.pos[1] + 5); n.tx = n.x; n.tz = n.z; n.alarm = 0; A.npcs.push(n); } }
    if (s.typ === 'liefern') { A.L = gehorte(s.anzahl, s.weit || 260, 40); let p = [S.x, S.z], w = 0; const rest = [...A.L], r = []; while (rest.length) { rest.sort((a, b) => d2(a.pos, p) - d2(b.pos, p)); const q = rest.shift(); w += d2(q.pos, p); p = q.pos; r.push(q); } A.L = r; A.zeit = A.max = Math.round((w * 1.45 / (s.auto ? 7 : 5.6) + s.anzahl * 6 + 12) * (s.eng || 1)); haustuer(); }
    if (s.typ === 'fahrt') { A.i = 0; A.heil = 100; A.v = 0; A.dreh = null; }
    if (s.typ === 'blitzen') { verkehr.raser(true); A.pause = 0; toast('Tempo 50 im Ort. Ziel auf ein Auto, linke Maustaste misst.'); }
  }
  function haustuer() { const l = A.L[A.n]; if (!l) return; const n = npc({ top: FARBEN[A.n % 5], hair: HAAR[A.n % 4] }, ...l.pos); n.g.rotation.y = Math.atan2(l.f.nx, l.f.nz); A.npcs = [n]; A.wer = n; A.alte = [...(A.alte || []), n].slice(-6); }
  function stop() { if (!A) return; if (A.s.typ === 'blitzen') verkehr.raser(false); [...A.npcs, ...(A.alte || [])].forEach(n => scene.remove(n.g)); A.extra.forEach(g => scene.remove(g)); A = null; }
  function benutze() {
    if (A?.s.typ !== 'liefern' || S.auto) return false; const l = A.L[A.n]; if (!l || Math.hypot(S.x - A.wer.x, S.z - A.wer.z) > 2.8) return false;
    A.n++; klang.spiel('kasse', { v: .4 }); A.wer.g.throwT = 1; toast('„' + DANK[Math.random() * DANK.length | 0] + '“'); if (A.n >= A.L.length) A.fertig = true; else haustuer(); return true;
  }
  // Tempomessung: das Auto, das der Mitte des Bilds am nächsten ist
  const v = new THREE.Vector3(); const visier = () => { let b = null, bw = .06; for (const g of verkehr.wagen) { v.set(g.position.x, g.position.y + .8, g.position.z); const d = v.distanceTo(camera.position); v.project(camera); if (v.z > 1 || d > 75) continue; const w = Math.hypot(v.x * camera.aspect, v.y) - 1.2 / d; if (w < bw) { bw = w; b = g; } } return b; };
  function klick() {
    if (A?.s.typ !== 'blitzen' || A.pause > 0) return false; A.pause = .8; const g = visier(); if (!g) { klang.spiel('klirr', { v: .12, r: 2 }); return true; } const k = Math.round(g.v * 3.6); A.blitz = .25; klang.spiel('blitz', { v: .5 });
    if (g.gemessen) toast('Den hast du schon gemessen.'); else if (k > 53) { g.gemessen = true; A.n++; toast(`${k} km/h! Das kostet.`); klang.spiel('kasse', { v: .3 }); if (A.n >= A.s.anzahl) A.fertig = true; } else { A.falsch = (A.falsch || 0) + 1; toast(`${k} km/h. Der fährt anständig.`); } return true;
  }
  function tick(dt) {
    if (!A) return null; if (A.fertig) return 'fertig'; const s = A.s; A.t += dt;
    if (s.typ === 'sammeln') {
      for (const l of A.L) if (!l.weg) { l.g.children.at(-1).scale.setScalar(1 + .12 * Math.sin(A.t * 4)); if (!S.auto && Math.hypot(S.x - l.pos[0], S.z - l.pos[1]) < 1.7) { l.weg = true; l.g.visible = false; A.n++; klang.spiel('papier', { v: .6 }); klang.spiel('ladenglocke', { v: .2 }); if (A.n >= A.L.length) A.fertig = true; else toast(`${s.was} eingesteckt, noch ${A.L.length - A.n}`); } }
      for (const n of A.npcs) { const d = Math.hypot(n.x - S.x, n.z - S.z), a = Math.atan2(S.x - n.x, S.z - n.z) - n.g.rotation.y, sieht = d < 17 && Math.cos(a) > .35 && !S.auto; if (sieht && !n.alarm) { klang.spiel('pfeife', { v: .5 }); toast('Die Streife hat dich gesehen!'); } if (sieht) n.alarm = 4; else n.alarm = Math.max(0, n.alarm - dt); n.sperre = Math.max(0, (n.sperre || 0) - dt);
        if (n.alarm && !n.sperre) { geh(n, S.x, S.z, 6.2, dt); if (d < 1.2) { n.sperre = 9; n.alarm = 0; const z = A.L.filter(l => l.weg).slice(0, 2); z.forEach(l => { l.weg = false; l.g.visible = true; A.n--; }); A.gefasst = (A.gefasst || 0) + 1; toast(z.length ? `Erwischt! ${z.length} × ${s.was} zurückgebracht.` : 'Erwischt! Diesmal bleibt’s bei einer Verwarnung.'); } }
        else if (geh(n, n.tx, n.tz, 1.6, dt) || Math.random() < dt * .05) { const l = A.L[Math.random() * A.L.length | 0]; [n.tx, n.tz] = [l.pos[0] + Math.random() * 6 - 3, l.pos[1] + Math.random() * 6 - 3]; } zeig(n, dt); }
    }
    if (s.typ === 'liefern') { const alt = A.zeit; A.zeit -= dt; if (alt > 0 && A.zeit <= 0) toast('Zu spät dran, aber besser als nie!'); for (const n of A.alte || []) { n.v = 0; zeig(n, dt); } }
    if (s.typ === 'fahrt') { const g = S.auto && (!s.mit || S.auto.typ === s.mit) ? S.auto : null, o = orte[s.orte[A.i]].pos; if (g) { const b = Math.abs(g.v - A.v) / Math.max(dt, .008), w = A.dreh == null ? 0 : Math.abs(Math.atan2(Math.sin(g.rotation.y - A.dreh), Math.cos(g.rotation.y - A.dreh))) / Math.max(dt, .008) * Math.abs(g.v), stoss = Math.max(0, b - 12.5) * .055 + Math.max(0, w - 9.2) * .15 * dt * 10; if (stoss > 0 && A.t > 1) { const vor = A.heil; A.heil = Math.max(0, A.heil - Math.min(12, stoss)); if ((vor / 20 | 0) !== (A.heil / 20 | 0)) { klang.spiel('klirr', { v: .3 }); toast(s.fracht === 'Oma' ? '„Net so wild, Bua!“' : 'Vorsicht, die Fracht!'); } } A.v = g.v; A.dreh = g.rotation.y; } else A.dreh = null; if (g && Math.hypot(S.x - o[0], S.z - o[1]) < 9 && Math.abs(g.v) < 4) { A.i++; klang.spiel('ladenglocke', { v: .35 }); if (A.i >= s.orte.length) A.fertig = true; else toast('Weiter: ' + orte[s.orte[A.i]].name); } }
    if (s.typ === 'blitzen') { A.pause = Math.max(0, A.pause - dt); A.blitz = Math.max(0, (A.blitz || 0) - dt); verkehr.heran(S.x, S.z); }
    return null;
  }
  const min = t => `${Math.max(0, t) / 60 | 0}:${String(Math.max(0, t) % 60 | 0).padStart(2, '0')}`;
  const status = () => { if (!A) return ''; const s = A.s; if (s.typ === 'sammeln') return `${A.n} von ${A.L.length} ${s.mehrzahl || s.was}`; if (s.typ === 'liefern') return `${A.n} von ${A.L.length} geliefert, ${A.zeit > 0 ? 'noch ' + min(A.zeit) : 'zu spät'}`; if (s.typ === 'fahrt') return `${s.fracht === 'Oma' ? 'Laune' : s.fracht}: ${Math.round(A.heil)} %`; return `${A.n} von ${s.anzahl} Rasern`; };
  const ziel = () => { if (!A) return null; const s = A.s; if (s.typ === 'sammeln') { const l = A.L.filter(l => !l.weg).sort((a, b) => d2(a.pos, [S.x, S.z]) - d2(b.pos, [S.x, S.z]))[0]; return l && { name: s.was, pos: l.pos }; } if (s.typ === 'liefern') { const l = A.L[A.n]; return l && { name: l.f.adresse, pos: [A.wer.x, A.wer.z] }; } if (s.typ === 'fahrt') return orte[s.orte[A.i]]; return null; };
  const hinweis = () => { if (!A || S.auto) return ''; if (A.s.typ === 'liefern' && A.wer && Math.hypot(S.x - A.wer.x, S.z - A.wer.z) < 2.8) return 'E  ' + (A.s.was || 'Lieferung') + ' übergeben'; return ''; };
  const wertung = () => { const s = A.s; if (s.typ === 'liefern') { const r = A.zeit / A.max; return { sterne: r > .12 ? 3 : r > -.25 ? 2 : 1, zeilen: [['Restzeit', A.zeit > 0 ? min(A.zeit) : 'keine']] }; } if (s.typ === 'fahrt') return { sterne: A.heil > 80 ? 3 : A.heil > 45 ? 2 : 1, zeilen: [[s.fracht === 'Oma' ? 'Laune' : s.fracht, Math.round(A.heil) + ' %']] }; if (s.typ === 'sammeln') return { sterne: Math.max(1, 3 - (A.gefasst || 0)), zeilen: A.s.streife ? [['Erwischt', (A.gefasst || 0) + ' ×']] : [] }; return { sterne: (A.falsch || 0) < 2 ? 3 : A.falsch < 5 ? 2 : 1, zeilen: [['Falsch gemessen', (A.falsch || 0) + ' ×']] }; };
  return { TYPEN: ['sammeln', 'liefern', 'fahrt', 'blitzen'], start, stop, tick, benutze, klick, status, ziel, hinweis, wertung, visier: () => A?.s.typ === 'blitzen' ? visier() : null, get blitz() { return A?.blitz || 0; }, get A() { return A; } };
}
