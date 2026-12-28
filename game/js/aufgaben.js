// Spielmodi der Rollen: Kasse, Wasserschlacht, Fangen, Fliehen. Einsätze (feuer.js) und Aufträge (auftraege.js) laufen über dieselbe Schnittstelle. Friedlich: niemand wird verletzt, nur nass.
import * as THREE from 'three';
import { person } from './figuren.js';
import { auftraege } from './auftraege.js';
import { feuerwehr, hausfronten } from './feuer.js';
import { WASSER } from './partikel.js';
import { abenteuer } from './abenteuer.js';
import { gelaende } from './gelaende.js';
import { undercover } from './undercover.js';
export function aufgaben(ctx) {
  const { scene, W, S, camera, klang, toast, rollen, orte } = ctx; let A = null;
  const H = (x, z) => W.groundH(x, z), look = id => rollen.find(r => r.id === id).look, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const npc = (l, x, z) => { const g = person(l); [x, z] = W.freeNear(x, z, .5); g.position.set(x, H(x, z), z); scene.add(g); return { g, x, z, v: 0, nass: 0 }; };
  const geh = (n, tx, tz, v, dt) => { const d = Math.hypot(tx - n.x, tz - n.z); if (d < .15) { n.v = 0; return true; } n.v = v; const p = { x: n.x + (tx - n.x) / d * Math.min(d, v * dt), z: n.z + (tz - n.z) / d * Math.min(d, v * dt) }; W.collide(p, .3, true); n.x = p.x; n.z = p.z; n.g.rotation.y = Math.atan2(tx - n.x, tz - n.z); return false; };
  const zeig = (n, dt) => { n.g.position.set(n.x, H(n.x, n.z), n.z); n.g.animate(dt, n.v); };
  const pathI = (x, z) => W.path.reduce((b, q, i) => Math.hypot(q[0] - x, q[2] - z) < Math.hypot(W.path[b][0] - x, W.path[b][2] - z) ? i : b, 0);
  // Wasserbomben und Spritzer
  const balls = [], bg = new THREE.SphereGeometry(.13, 14, 10), cols = ['#2f8fe8', '#e8482f', '#f2c21a', '#35b36a'].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .2 }));
  const spritz = (x, y, z) => { for (let i = 0; i < 26; i++) ctx.P.neu(WASSER, x, y, z, (Math.random() - .5) * 4.5, 1 + Math.random() * 3, (Math.random() - .5) * 4.5, .7, .06, { g: 9, w: .8 }); };
  const fronten = hausfronten(W), X = auftraege({ ...ctx, npc, geh, zeig, look, fronten }), F = feuerwehr({ ...ctx, fronten }), AB = abenteuer(ctx), GE = gelaende(ctx), UC = undercover({ ...ctx, npc, geh, zeig, look }), MEHR = [AB, GE, UC], dran = () => MEHR.find(q => q.A);
  const wurf = (x, y, z, dir, v, von) => { const m = new THREE.Mesh(bg, cols[Math.random() * 4 | 0]); m.castShadow = true; m.position.set(x, y, z); scene.add(m); balls.push({ m, v: dir.clone().multiplyScalar(v), von, t: 0 }); };
  const wirf = () => { if (S.auto || S.cd > 0 || S.nass > 0) return false; S.cd = .45 - .07 * ctx.werte().wurf; const d = camera.getWorldDirection(new THREE.Vector3()); d.y += .1; d.normalize(); ctx.spieler().throwT = 1; wurf(S.x - Math.cos(S.yaw) * .3, S.y + 1.6, S.z + Math.sin(S.yaw) * .3, d, 21 + 2 * ctx.werte().wurf, 'ich'); klang.spiel('wurf', { v: .5 }); return true; };
  let back = false; const BK = ctx.laden.back;
  function start(s) {
    stop(); if (s.typ === 'backen') { back = true; return void ctx.laden.back.start(s); } if (s.typ === 'loeschen') return void F.start({ ...s, ort: s.ort && orte[s.ort].pos, name: s.ort && orte[s.ort].name }); if (X.TYPEN.includes(s.typ)) return void X.start(s); { const q = MEHR.find(q => q.TYPEN.includes(s.typ)); if (q) return void q.start(s); } const o = s.ort && orte[s.ort].pos; A = { s, n: 0, npcs: [], fertig: false, extra: [] };
    if (s.typ === 'wasserschlacht') for (let i = 0; i < (s.gegnerzahl || 5); i++) { const n = npc(look(s.gegner), o[0] + Math.cos(i * 1.26) * 6, o[1] + Math.sin(i * 1.26) * 6); n.hx = n.x; n.hz = n.z; n.wt = 1.5 + i * .6; n.tx = n.x; n.tz = n.z; A.npcs.push(n); }
    if (s.typ === 'kasse') neuerKunde();
    if (s.typ === 'fangen') { const i = Math.min(W.path.length - 20, pathI(S.x, S.z) + 14), q = W.path[i], n = npc(look('verbrecher'), q[0], q[2]); n.i = i; n.dir = 1; A.npcs.push(n); }
    if (s.typ === 'fliehen') { for (let i = 0; i < (s.verfolger || 1); i++) A.npcs.push(npc(look('polizist'), S.x + 16 + i * 5, S.z + 8 + i * 7)); A.t = 0; toast('Halt, stehen bleiben! Polizei!'); }
  }
  const WARE = ['Brezel', 'Brötchen', 'Bauernbrot', 'Hefezopf'], PREIS = [.9, .45, 4.2, 5.5];
  function neuerKunde() { const farb = ['#4d6b4f', '#3a4a78', '#c49a3a', '#7a4a6d', '#8a3a30'], t = orte.theke.pos, L = ctx.laden.weg, n = npc({ top: farb[A.n % 5], hair: ['#3a2618', '#a8a49c', '#8a6a3a'][A.n % 3] }, ...L[0]); n.w = 1; void t; n.will = Math.random() * 4 | 0; n.phase = 'kommt'; n.warte = 0; n.geduld = A.s.geduld || 14; A.npcs.push(n); A.kunde = n; }
  function taste(i) { if (A?.s.typ !== 'kasse' || A.kunde?.phase !== 'wartet' || i > 3) return; if (Math.hypot(S.x - orte.theke.pos[0], S.z - orte.theke.pos[1]) > 2.6) return toast('Du musst hinter der Theke stehen'); const k = A.kunde; if (i === k.will) { const tg = k.geduld > (A.s.geduld || 14) * .6 ? .5 : 0; S.geld += tg; A.trink = (A.trink || 0) + tg; ctx.zaehle('verkauft'); klang.spiel('kasse', { v: .5 }); A.n++; k.phase = 'geht'; A.kunde = null; ctx.hud(); if (A.n >= A.s.anzahl) A.fertig = true; else neuerKunde(); } else { klang.spiel('klirr', { v: .3 }); A.fehler = (A.fehler || 0) + 1; toast('„Das hab ich nicht bestellt!“'); } }
  function stop() { if (back) { BK.stop(); back = false; } X.stop(); MEHR.forEach(q => q.stop()); F.stop(); balls.splice(0).forEach(b => scene.remove(b.m)); if (!A) return; A.npcs.forEach(n => scene.remove(n.g)); A.extra.forEach(g => scene.remove(g)); A = null; }
  function tick(dt, werfen) {
    S.cd = Math.max(0, (S.cd || 0) - dt); S.nass = Math.max(0, (S.nass || 0) - dt);
    for (let i = balls.length - 1; i >= 0; i--) { const b = balls[i], p = b.m.position; b.t += dt; b.v.y -= 11 * dt; p.addScaledVector(b.v, dt); let hit = p.y < H(p.x, p.z) || b.t > 5; const h = W.buildingAt(p.x, p.z); if (h && p.y < h.y1) hit = true;
      if (b.von === 'ich' && AB.getroffen(p)) { hit = true; ctx.zaehle('treffer'); } else if (b.von === 'ich') { for (const n of A?.npcs || []) if (!n.nass && Math.hypot(p.x - n.x, p.z - n.z) < .65 && Math.abs(p.y - H(n.x, n.z) - 1) < 1.15) { hit = true; n.nass = 2.6; A.n++; ctx.zaehle('treffer'); if (A.s.anzahl && A.n >= A.s.anzahl) A.fertig = true; break; } }
      else if (Math.hypot(p.x - S.x, p.z - S.z) < .5 && Math.abs(p.y - S.y - 1) < 1.1 && !S.auto) { hit = true; if (!S.nass) { S.nass = 1.6; if (A) A.fehler = (A.fehler || 0) + 1; toast('Platsch! Du bist nass.'); } }
      if (hit) { spritz(p.x, p.y, p.z); klang.spiel('platsch' + (1 + Math.random() * 3 | 0), { v: .9, r: 1.1 + Math.random() * .4, x: p.x, z: p.z, reich: 45 }); if (b.von === 'ich' && !A) ctx.getroffen(p); scene.remove(b.m); balls.splice(i, 1); } }
    if (back) return BK.tick(dt);
    const xf = X.tick(dt), ff = F.tick(dt, werfen), af = dran()?.tick(dt); AB.feiern(dt); if (xf || ff || af) return xf || ff || af;
    if (!A || A.fertig) return A?.fertig ? 'fertig' : null; const s = A.s; A.dauer = (A.dauer || 0) + dt;
    if (s.typ === 'wasserschlacht') for (const n of A.npcs) { n.nass = Math.max(0, n.nass - dt); const d = dist(n, S); if (n.nass) { n.v = 0; n.g.rotation.y += dt * 9; } else { if (geh(n, n.tx, n.tz, 2.8, dt) || Math.random() < dt * .4) { const [x, z] = [n.hx + (Math.random() - .5) * 14, n.hz + (Math.random() - .5) * 14]; if (!W.buildingAt(x, z)) { n.tx = x; n.tz = z; } } n.wt -= dt; if (d < 24 && !S.auto) { n.g.rotation.y = Math.atan2(S.x - n.x, S.z - n.z); if (n.wt < 0) { n.wt = 2.4 + Math.random() * 2; n.g.throwT = 1; const t = d / 15, v = new THREE.Vector3((S.x - n.x) / t + (Math.random() - .5) * 3, 5.5 * t - .5, (S.z - n.z) / t + (Math.random() - .5) * 3); wurf(n.x, H(n.x, n.z) + 1.7, n.z, v, 1, 'npc'); } } } zeig(n, dt); }
    if (s.typ === 'kasse') { const t = orte.theke.pos, L = ctx.laden.weg; for (const n of [...A.npcs]) { if (n.phase === 'kommt' && (geh(n, ...L[n.w], 1.9, dt) || Math.hypot(n.x - L[n.w][0], n.z - L[n.w][1]) < .25 || (n.warte += dt) > 14) && (n.warte > 14 || ++n.w >= L.length)) { n.phase = 'wartet'; n.v = 0; n.g.rotation.y = Math.atan2(t[0] - n.x, t[1] - n.z); } if (n.phase === 'wartet' && (n.geduld -= dt) < 0) { n.phase = 'geht'; A.fehler = (A.fehler || 0) + 1; toast('„Des dauert mir zu lang!“'); if (A.kunde === n) neuerKunde(); } if (n.phase === 'geht') { n.weg = (n.weg || 0) + dt; n.w = Math.min(n.w, L.length - 1); if ((geh(n, ...L[n.w], 1.9, dt) || Math.hypot(n.x - L[n.w][0], n.z - L[n.w][1]) < .3) && n.w > 0) n.w--; if (n.weg > 7) { scene.remove(n.g); A.npcs.splice(A.npcs.indexOf(n), 1); continue; } } zeig(n, dt); } }
    if (s.typ === 'fangen') { const n = A.npcs[0], d = dist(n, S), q = W.path[n.i]; if (d < 1.5 && !S.auto) { return A.fertig = true, 'fertig'; } if (geh(n, q[0], q[2], d < 45 ? s.tempo || 6.5 : 2.8, dt) || Math.hypot(q[0] - n.x, q[2] - n.z) < 1) { n.i += n.dir; if (n.i < 1 || n.i > W.path.length - 2) { n.dir *= -1; n.i += n.dir * 2; } } const me = pathI(S.x, S.z); if (d < 14 && Math.sign(me - n.i) === n.dir) n.dir *= -1; zeig(n, dt); }
    if (s.typ === 'fliehen') { A.t += dt; for (const n of A.npcs) { if (A.t > 2) geh(n, S.x, S.z, dist(n, S) > 40 ? 7.3 : s.tempo || 6.3, dt); zeig(n, dt); if (dist(n, S) < 1.2 && A.t > 2.5) return 'erwischt'; } const t = orte[s.ort].pos; if (Math.hypot(S.x - t[0], S.z - t[1]) < s.radius) return 'fertig'; }
    return null;
  }
  const status = () => { if (back) return BK.status(); if (X.A) return X.status(); if (dran()) return dran().status(); if (!A) return ''; const s = A.s; if (s.typ === 'wasserschlacht') return `${A.n} von ${s.anzahl} Treffern`; if (s.typ === 'kasse') return `${A.n} von ${s.anzahl} Kunden`; if (s.typ === 'fangen') return `Dieb ${dist(A.npcs[0], S) | 0} m entfernt`; if (s.typ === 'fliehen') return `Polizei ${Math.min(...A.npcs.map(n => dist(n, S))) | 0} m hinter dir`; return ''; };
  const hinweis = () => { const h = back ? BK.hinweis() : F.hinweis() || X.hinweis() || dran()?.hinweis(); if (h) return h; if (A?.s.typ === 'kasse' && A.kunde?.phase === 'wartet') return `„${['Eine', 'Ein', 'Ein', 'Einen'][A.kunde.will]} ${WARE[A.kunde.will]}, bitte!“   ` + WARE.map((w, i) => `${i + 1} ${w}`).join('   '); return ''; };
  const ziel = () => back ? BK.ziel() : F.ziel() || X.ziel() || dran()?.ziel() || (A?.s.typ === 'fangen' ? { name: 'Dieb', pos: [A.npcs[0].x, A.npcs[0].z] } : null);
  // Sterne je nach Fehlern; ohne eigene Wertung zählt die Zeit (main.js)
  const wertung = () => { if (back) return BK.wertung(); if (F.A) return F.wertung(); if (X.A) return X.wertung(); if (dran()) return dran().wertung(); if (!A) return null; const f = A.fehler || 0; if (A.s.typ === 'kasse') return { sterne: f < 1 ? 3 : f < 3 ? 2 : 1, zeilen: [['Trinkgeld', (A.trink || 0).toFixed(2).replace('.', ',') + ' €'], ['Fehler', String(f)]] }; if (A.s.typ === 'wasserschlacht') return { sterne: f < 3 ? 3 : f < 6 ? 2 : 1, zeilen: [['Selbst nass geworden', f + ' ×']] }; if (A.s.typ === 'fangen') return { sterne: A.dauer < 45 ? 3 : A.dauer < 90 ? 2 : 1, zeilen: [] }; return null; };
  return { start, stop, tick, wirf, taste, status, hinweis, ziel, wertung, fronten, F, X, AB, GE, UC, TYPEN: MEHR.flatMap(q => q.TYPEN), benutze: () => back ? BK.benutze() : F.benutze() || X.benutze() || !!dran()?.benutze(), text: () => F.text(), get aktiv() { return A; } };
}
