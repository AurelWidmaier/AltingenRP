import * as THREE from 'three';
import { buildWorld, rng, UMWELT } from './world.js';
import { person, auto, AUTOS } from './figuren.js';
import { aufgaben } from './aufgaben.js';
import { klang } from './klang.js';
import { inventar } from './inventar.js';
import { verkehr } from './verkehr.js';
import { einstellungen, grafik } from './grafik.js';
import { partikel, FLAMME, DAMPF } from './partikel.js';
import { karriere } from './karriere.js';
import { menue, euro, sterne } from './menue.js';

const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search);
const ES = einstellungen(Q.get('q')), E = ES.E;
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(E.sichtfeld, 1, .1, 9000);
const GR = grafik({ scene, camera, renderer, E, klangRegen: r => TON.bereit && TON.dauer('regen', 'regen', r * .5) });

// ---------- Start ----------
const msg = t => $('loading').textContent = t;
const missionsP = fetch('data/missions.json').then(r => r.json()), rollenP = fetch('data/rollen.json').then(r => r.json());
const W = await buildWorld(scene, E.stufe, msg), MD = await missionsP, RO = await rollenP, KA = karriere(await fetch('data/karriere.json').then(r => r.json()), MD.missionen, RO);
scene.userData.gras = W.world.grassTiles; GR.anwenden(); GR.himmel(0, true); addEventListener('resize', GR.groesse);
ES.bei(k => { if (['tageszeit', 'wetter'].includes(k)) GR.himmel(0, true); GR.anwenden(); if (k === 'tageszeit') GR.himmel(0, true); });
for (const [k, o] of Object.entries(MD.orte)) if (k !== 'theke' && k !== 'baecker') o.pos = W.freeNear(...o.pos, 1.3);
const place = (g, x, z) => g.position.set(x, W.groundH(x, z), z);
let player = null, rolle = RO.find(r => r.id === (Q.get('rolle') || localStorage.getItem('altingen.rolle'))) || RO[0];
const baker = person({ top: '#f0ede6', apron: true, hair: '#6a6a6a' }); scene.add(baker); place(baker, 249.17, -312.33); baker.rotation.y = Math.atan2(-.57, .822);
// Passanten laufen auf dem Gehweg der Schwedenstraße
const R = rng(4), walkers = Array.from({ length: 9 }, (_, i) => { const g = person({ top: [0x4d6b4f, 0x3a4a78, 0xc49a3a, 0x7a4a6d, 0xd8d5cc, 0x555a60][i % 6], legs: [0x2b3240, 0x5a4a3a, 0x1f1f24][i % 3], hair: [0x3a2618, 0x8a6a3a, 0x1a1512, 0xa8a49c][i % 4] }); scene.add(g); return { g, t: R() * (W.path.length - 2), d: i % 2 ? 1 : -1, v: 1.1 + R() * .5 }; });

const S = { x: 0, z: 0, yaw: 1.4, pitch: .16, vy: 0, y: 0, speed: 0, get geld() { return KA.Z.geld; }, set geld(v) { KA.Z.geld = Math.round(v * 100) / 100; }, get dinge() { return KA.Z.dinge; }, set dinge(v) { KA.Z.dinge = v; }, schub: 0, playing: false, auto: null, nass: 0, cd: 0 };
// Fahrzeuge stehen in der Welt, jeder darf einsteigen (F)
const autos = [['45er', -131, 216, 0], ['polizei', -152, 238, 1.2], ['feuerwehr', 582.7, -65.0, -.6985], ...W.geparkt.map(([x, z, r, c]) => ['pkw', x, z, r + Math.PI / 2, c])].map(([t, x, z, r, c]) => { const g = auto(t, c); if (!c) [x, z] = W.freeNear(x, z, AUTOS[t].L + .6); g.position.set(x, W.groundH(x, z), z); g.rotation.y = r; g.home = [x, z, r]; scene.add(g); return g; });
const TON = klang(S);

// ---------- Missionen (data/missions.json) ----------
const mk = new THREE.Group(); { const m = new THREE.MeshBasicMaterial({ color: 0xffc531, transparent: true, opacity: .38, side: 2, depthWrite: false, fog: false }); const c = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 1.2, 32, 1, true), m); c.position.y = .6; const b = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, 60, 12, 1, true), m.clone()); b.material.opacity = .22; b.position.y = 30; mk.add(c, b); scene.add(mk); }
let laeuft = null; // laufender Auftrag: Beginn, Sterne je Schritt, Zeilen für die Auswertung
let mi = null, step = -1, talk = null;
const P = partikel(scene);
const toast = t => { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => $('toast').classList.remove('on'), 4200); };
const VK = verkehr({ scene, W, S, TON });
const INV = inventar({ S, TON, toast, hud: () => hud() });
const GRUSS = ['Grüß Gott!', 'Morgâ! Au scho wach?', 'Schönes Wetter heut, gell?', 'Beim Gehr gibt’s frische Brezeln.', 'Pass auf den Verkehr auf!', 'Bisch du neu hier in Altingen?', 'I muss weiter, d’Kirch fängt a.'];
const getroffen = p => { const w = walkers.find(w => Math.hypot(w.g.position.x - p.x, w.g.position.z - p.z) < .9); if (w) { w.nass = 3; toast('„Hey! Jetzt bin i nass!“'); } };
const AUF = aufgaben({ scene, W, S, P, camera, klang: TON, getroffen, toast, rollen: RO, orte: MD.orte, autos, verkehr: VK, licht: GR.feuerlicht, werte: () => KA.werte(), zaehle: (a, n) => KA.zaehle(a, n), hud: () => hud(), spieler: () => player });
let gewaehlt = null; // im Menü oder mit N ausgesuchter Auftrag
// Vorschlag der Karriere, solange nichts ausgesucht ist
const next = () => gewaehlt && gewaehlt.rolle === rolle.id ? gewaehlt : KA.vorschlag(rolle.id);
const schritt = () => mi?.schritte[step];
const target = () => { const z = AUF.ziel(); if (z) return z; const o = mi ? schritt().ort : next()?.start; return o && MD.orte[o]; };
const MODI = ['kasse', 'wasserschlacht', 'fangen', 'fliehen', 'loeschen', 'sammeln', 'liefern', 'fahrt', 'blitzen'];
function beginne(m) { mi = KA.vorbereiten(m); gewaehlt = null; step = -1; laeuft = { t: 0, sterne: 3, zeilen: [], bonus: 0 }; toast(mi.titel); advance(); }
function advance() {
  if (step >= 0 && laeuft) { const w = AUF.wertung(); if (w) { laeuft.eigen = true; laeuft.sterne = Math.min(laeuft.sterne, w.sterne); laeuft.zeilen.push(...w.zeilen); laeuft.bonus += w.bonus || 0; if (schritt().typ === 'loeschen') KA.zaehle('feuer'); if (w.hydrant) KA.zaehle('hydrant'); } }
  AUF.stop(); step++; if (step >= mi.schritte.length) return fertig(); if (MODI.includes(schritt().typ)) AUF.start(schritt()); hud();
}
function fertig() {
  const m = mi, l = laeuft, p = m.par; if (p) l.sterne = Math.min(l.sterne, l.t <= p ? 3 : l.t <= p * 1.6 ? 2 : 1); const e = KA.abschluss(m, l.sterne, l.t, l.bonus); mi = null; laeuft = null; step = -1; if (e.aufstieg) kleiden(); hud(); ergebnis(m, l, e);
}
// Auswertung mit Sternen, Lohn und Aufstieg
let offen = false; const minuten = t => `${t / 60 | 0}:${String(Math.round(t) % 60).padStart(2, '0')} min`;
function ergebnis(m, l, e) {
  const X = $('ergebnis'), el = (t, k, x) => { const q = document.createElement(t); if (k) q.className = k; if (x != null) q.textContent = x; return q; }; offen = true; const g = sterne(l.sterne); g.classList.add('gross'); g.style.display = 'block'; const n = l.sterne; g.replaceChildren(...[0, 1, 2].map(i => { const q = el(i < n ? 'span' : 'i', '', '★'); q.style.animationDelay = .25 + i * .3 + 's'; if (i < n) setTimeout(() => TON.spiel('stern', { v: .5, r: 1 + i * .19 }), 300 + i * 300); return q; }));
  const t = el('table'), z = (a, b) => { const r = el('tr'); r.append(el('td', '', a), el('td', '', b)); t.append(r); }; z('Zeit', minuten(l.t) + (e.rekord ? ', Bestzeit' : '')); const gesehen = new Map(l.zeilen); for (const [a, b] of gesehen) z(a, b); z('Erfahrung', '+' + e.xp + ' EP'); z('Lohn', '+' + euro(e.geld));
  X.replaceChildren(el('h2', '', m.ende), g, t); const b = el('div', 'balken dunkel'), i = el('i'); i.style.width = Math.round((e.aufstieg ? 0 : e.vor.anteil) * 100) + '%'; i.style.transition = 'width .9s .5s'; b.append(i); X.append(el('span', '', `${e.nach.name}, ${e.nach.bis ? e.nach.xp + ' von ' + e.nach.bis + ' EP' : e.nach.xp + ' EP'}`), b); requestAnimationFrame(() => requestAnimationFrame(() => i.style.width = Math.round(e.nach.anteil * 100) + '%'));
  if (e.aufstieg) { const a = el('div', 'auf'); a.append(el('b', '', 'Befördert: ' + e.nach.name)); if (e.frei.length) a.append('Neu: ' + e.frei.map(q => q.titel).join(', ') + '. '); a.append('Du hast einen Punkt für dein Können bekommen.'); X.append(a); setTimeout(() => TON.spiel('rang', { v: .8 }), 1250); } else TON.spiel('gut', { v: .6 });
  for (const q of e.erfolge) X.append(el('p', '', `Erfolg: ${q.name}`)); X.append(el('p', 'tasten', 'E  Weiter        N  Nächster Auftrag')); X.hidden = false; $('karte').hidden = true; $('toast').classList.remove('on');
}
const schliesse = () => { offen = false; $('ergebnis').hidden = true; };
function abbrechen() { AUF.stop(); mi = null; laeuft = null; step = -1; talk = null; say(); S.dinge = S.dinge.filter(d => !['5 Brezeln', 'Brezelkorb'].includes(d)); hud(); }
function hud() { const g = KA.rang(rolle.id); $('money').textContent = euro(S.geld); $('role').textContent = `${rolle.name}, ${g.name}`; $('xpb').style.width = g.anteil * 100 + '%'; INV.zeig(); const n = next(); $('mtitle').textContent = mi ? mi.titel : n ? n.titel : 'Freies Erkunden'; $('mtext').textContent = mi ? AUF.text() || schritt().text : n ? `Geh zum Start (${MD.orte[n.start].name}) oder drück N` : 'Schau dich in Altingen um!'; $('hud').classList.toggle('leer', !E.hud); KA.sichern(); }
function say() { $('dialog').hidden = !talk; if (talk) { $('who').textContent = talk.s.wer; $('line').textContent = talk.s.dialog[talk.i]; } }
const gib = s => { if (s.kosten) TON.spiel('kasse', { v: .5 }); if (s.gibt || s.nimmt) TON.spiel('papier', { v: .5 }); if (s.kosten) S.geld -= s.kosten; if (s.gibt) S.dinge.push(s.gibt); if (s.nimmt) S.dinge = S.dinge.filter(d => d !== s.nimmt); };
function use() {
  if (offen) return schliesse();
  if (talk) { talk.i++; if (talk.i >= talk.s.dialog.length) { const s = talk.s; talk = null; gib(s); say(); advance(); } else say(); return; }
  if (INV.laden) return INV.schliessen();
  if (AUF.benutze()) return hud();
  if (!near() || S.auto && schritt()?.typ !== 'rede') { if (S.auto) return; if (amLaden()) { TON.spiel('ladenglocke', { v: .5 }); return INV.kaufen(); } const w = passant(); if (w) { w.steht = 3.5; w.g.rotation.y = Math.atan2(S.x - w.g.position.x, S.z - w.g.position.z); toast('„' + GRUSS[Math.random() * GRUSS.length | 0] + '“'); } return; }
  if (!mi) { const n = next(); if (n) beginne(n); return; }
  const s = schritt(); if (s.typ === 'rede') { if ((s.kosten || 0) > S.geld) return toast('Du hast nicht genug Geld.'); talk = { s, i: 0 }; say(); }
}
const amLaden = () => !['kasse', 'fliehen'].includes(schritt()?.typ) && !AUF.F.A && baker.visible && Math.hypot(S.x - baker.position.x, S.z - baker.position.z) < 4.2;
const passant = () => walkers.find(w => w.g.visible && Math.hypot(w.g.position.x - S.x, w.g.position.z - S.z) < 2.6);
const near = () => { const t = target(); return t && Math.hypot(S.x - t.pos[0], S.z - t.pos[1]) < (schritt()?.radius || 4); };
function missionTick(dt) {
  const r = AUF.tick(dt, K.Maus && S.playing && !offen); if (laeuft && S.playing) laeuft.t += dt; const jetzt = AUF.text(); if (jetzt && $('mtext').textContent !== jetzt) $('mtext').textContent = jetzt; if (r === 'fertig') { gib(schritt()); advance(); } else if (r === 'erwischt') { toast('Erwischt! Die Polizei bringt dich zurück zum Bahnhof.'); if (laeuft) { laeuft.sterne = Math.max(1, laeuft.sterne - 1); laeuft.eigen = true; } S.dinge = S.dinge.filter(d => d !== 'Brezelkorb'); setzen(...MD.orte.bahnhof.pos); AUF.stop(); step = -1; advance(); }
  const s = schritt(), n = near();
  if (n && s?.typ === 'gehe' && (!s.auto || S.auto)) { gib(s); TON.spiel('ladenglocke', { v: .3 }); advance(); return; }
  const h = AUF.hinweis(), a = !S.auto && autoNah(), p = h || (n && !talk && (!mi || s?.typ === 'rede') ? (mi ? 'E  Sprechen' : 'E  Auftrag starten') : a && !talk ? `F  ${AUTOS[a.typ].name} fahren` : !S.auto && !talk && !INV.laden && amLaden() ? 'E  Einkaufen' : !S.auto && !talk && passant() ? 'E  Grüßen' : '');
  $('prompt').hidden = !p; $('prompt').textContent = p; const t = target(); $('dist').textContent = [AUF.status(), t && !['fangen'].includes(s?.typ) ? Math.round(Math.hypot(S.x - t.pos[0], S.z - t.pos[1])) + ' m bis ' + t.name : ''].filter(Boolean).join(', ');
  mk.visible = !!t && S.playing && !offen && !['kasse', 'sammeln'].includes(s?.typ) && !(AUF.F.A && t.name === 'Einsatzort' && Math.hypot(S.x - t.pos[0], S.z - t.pos[1]) < 60); if (t) mk.position.set(t.pos[0], W.groundH(...t.pos), t.pos[1]);
  $('speed').textContent = S.auto ? Math.round(Math.abs(S.auto.v) * 3.6) + ' km/h' : ''; $('nass').style.opacity = Math.min(1, S.nass) * .6; $('cross').hidden = !!S.auto || !(s?.typ === 'wasserschlacht' || s?.typ === 'blitzen' || AUF.F.hand || INV.wurfbereit()); $('cross').className = AUF.X.visier() ? 'ziel' : ''; $('blitz').style.opacity = AUF.X.blitz * 2;
  const f = AUF.F.A; $('einsatz').hidden = !f || f.phase === 'anfahrt'; if (f && f.phase !== 'anfahrt') { const a = Math.min(100, Math.ceil(f.rest * 100)); $('feuerz').textContent = a ? a + ' %' : 'aus'; $('feuerb').firstChild.style.width = a + '%'; $('tankz').textContent = f.zu ? 'Hydrant' : Math.round(f.tank) + ' l'; $('tankb').firstChild.style.width = (f.zu ? 1 : f.tank / f.voll) * 100 + '%'; $('strahlz').textContent = f.voll_ ? 'Vollstrahl' : 'Sprühstrahl'; }
  GR.hitze(f && f.rest > .05 ? Math.max(0, 1 - Math.hypot(camera.position.x - f.x, camera.position.z - f.zz) / 14) : 0);
}
const setzen = (x, z) => { S.auto = null; if (player) player.sit = false; [S.x, S.z] = [x, z]; S.y = W.groundH(x, z); S.vy = 0; };
const autoNah = () => autos.find(g => Math.hypot(g.position.x - S.x, g.position.z - S.z) < AUTOS[g.typ].L + 1.9);
function einaus() { if (talk) return; if (S.auto) { const g = S.auto, a = AUTOS[g.typ]; if (Math.abs(g.v) > 3) return toast('Erst anhalten'); g.v = 0; TON.spiel('tuer', { v: .7 }); TON.stille('ich'); TON.martinshorn(false); g.sirene = false; const [x, z] = W.freeNear(g.position.x + Math.cos(g.rotation.y) * (a.R + .8), g.position.z - Math.sin(g.rotation.y) * (a.R + .8), .4); setzen(x, z); } else { const g = autoNah(); if (g && g.typ === 'feuerwehr' && AUF.F.sperrt()) return toast('Erst den Einsatz beenden: Der Schlauch ist noch angeschlossen.'); if (g) { S.auto = g; S.yaw = g.rotation.y; INV.schliessen(); TON.spiel('tuer', { v: .7 }); g.sirene = false; if (g.typ === 'polizei' || g.typ === 'feuerwehr') toast('Q  Blaulicht und Martinshorn'); } } }
const kleiden = () => { const v = player; player = person(KA.look(rolle)); if (v) { player.position.copy(v.position); player.rotation.copy(v.rotation); scene.remove(v); } scene.add(player); };
function rolleSetzen(r) { rolle = r; gewaehlt = null; laeuft = null; schliesse(); localStorage.setItem('altingen.rolle', r.id); AUF.stop(); mi = null; step = -1; talk = null; say(); TON.martinshorn(false); TON.stille('ich'); INV.start(r); kleiden(); autos.forEach(g => { g.v = 0; g.position.set(g.home[0], W.groundH(g.home[0], g.home[1]), g.home[1]); g.rotation.y = g.home[2]; }); const o = MD.orte[r.id === 'baeckerin' ? 'theke' : r.start].pos; setzen(...o); const q = W.path.reduce((a, b) => Math.hypot(b[0] - o[0], b[2] - o[1]) < Math.hypot(a[0] - o[0], a[2] - o[1]) ? b : a); S.yaw = Math.atan2(q[0] - o[0], q[2] - o[1]); baker.visible = r.id !== 'baeckerin'; hud(); }
const MN = menue({ KA, ES, TON, rollen: RO, aktuell: () => rolle, waehle: rolleSetzen, lage: () => mi && { m: MD.missionen.find(m => m.id === mi.id), rolle }, abbrechen, zurueckgesetzt: () => rolleSetzen(rolle),
  starte(r, m) { rolleSetzen(r); const o = MD.orte[m.start === 'baecker' && r.id === 'baeckerin' ? 'theke' : m.start].pos; if (m.rolle === 'feuerwehr') { const g = autos.find(a => a.typ === 'feuerwehr'); setzen(...W.freeNear(g.position.x + Math.cos(g.rotation.y) * 2.4, g.position.z - Math.sin(g.rotation.y) * 2.4, .5)); S.yaw = g.rotation.y; } else setzen(...o); start(); beginne(m); } });

// ---------- Eingabe ----------
const K = {}; let camD = 4.2;
const start = () => { last = performance.now(); TON.start(); TON.pause(false); S.playing = true; $('menu').hidden = true; $('hud').hidden = false; renderer.domElement.requestPointerLock?.()?.catch?.(() => { }); };
$('play').onclick = start;
renderer.domElement.addEventListener('click', () => { if (S.playing && !document.pointerLockElement) renderer.domElement.requestPointerLock?.()?.catch?.(() => { }); });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && S.playing && !Q.has('test')) { MN.malen(); KA.sichern(); S.playing = false; TON.pause(true); karteAn(false); for (const k in K) K[k] = false; $('menu').hidden = false; $('play').textContent = 'Weiterspielen'; } });
addEventListener('mousemove', e => { if (!document.pointerLockElement) return; const k = E.maus * camera.fov / 62; S.yaw -= e.movementX * .0023 * k; S.pitch = Math.max(-.75, Math.min(1.15, S.pitch + e.movementY * .0019 * k * (E.invertiert ? -1 : 1))); });
addEventListener('mousedown', e => { if (!S.playing || !document.pointerLockElement) return; if (e.button === 2) AUF.F.wechsel(); if (e.button) return; if (AUF.F.hand) K.Maus = true; else if (!AUF.X.klick()) wurf(); });
addEventListener('mouseup', () => K.Maus = false); addEventListener('contextmenu', e => { if (S.playing) e.preventDefault(); });
const wurf = () => { if (schritt()?.typ === 'wasserschlacht') AUF.wirf(); else if (INV.wurfbereit() && AUF.wirf()) INV.verbrauche('Wasserbombe'); };
addEventListener('wheel', e => camD = Math.max(1.6, Math.min(9, camD + e.deltaY * .003)));
addEventListener('keydown', e => { if (!S.playing) return; if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); if (!e.repeat) { if (e.code === 'KeyE') use(); if (e.code === 'KeyF') einaus(); if (e.code === 'KeyR') AUF.F.wechsel(); if (e.code === 'KeyN' && !mi) { schliesse(); const n = next(); if (n) beginne(n); } if (e.code === 'KeyH' && S.auto) TON.spiel('hupe', { v: S.auto.typ === 'feuerwehr' ? .9 : .6, r: { '45er': 1.35, pkw: 1, polizei: 1.08, feuerwehr: .62 }[S.auto.typ], echo: true }); if (e.code === 'KeyQ' && S.auto && ['polizei', 'feuerwehr'].includes(S.auto.typ)) TON.martinshorn(S.auto.sirene = !S.auto.sirene); if (e.code === 'KeyI' || e.code === 'Tab') { e.preventDefault(); INV.umschalten(); } if (e.code === 'KeyM') karteAn($('karte').hidden); if (/^Digit[1-9]$/.test(e.code)) { const n = +e.code[5] - 1; if (!INV.taste(n) && n < 4) AUF.taste(n); } } K[e.code] = true; });
addEventListener('keyup', e => K[e.code] = false); addEventListener('blur', () => { for (const k in K) K[k] = false; });

// ---------- Minikarte ----------
const mc = $('map'), mg = mc.getContext('2d'), mapImg = new Image(); mapImg.src = 'data/ortho.jpg'; let mapT = 0;
function drawMap() { const O = W.ortho, s = mc.width, r = 75, px = mapImg.width / O.w, py = mapImg.height / O.h; mg.save(); mg.clearRect(0, 0, s, s); mg.beginPath(); mg.arc(s / 2, s / 2, s / 2, 0, 7); mg.clip(); mg.fillStyle = '#5c6b48'; mg.fillRect(0, 0, s, s); mg.translate(s / 2, s / 2); mg.rotate(S.yaw + Math.PI); if (mapImg.complete) mg.drawImage(mapImg, (S.x - O.x0 - r * 1.5) * px, (S.z - O.z0 - r * 1.5) * py, r * 3 * px, r * 3 * py, -s * .75, -s * .75, s * 1.5, s * 1.5); const t = target(); if (t) { let a = (t.pos[0] - S.x) / r * s / 2, b = (t.pos[1] - S.z) / r * s / 2; const d = Math.hypot(a, b), m = s / 2 - 12; if (d > m) { a *= m / d; b *= m / d; } mg.fillStyle = '#ffc531'; mg.strokeStyle = '#222'; mg.lineWidth = 2; mg.beginPath(); mg.arc(a, b, 8, 0, 7); mg.fill(); mg.stroke(); } mg.restore(); mg.fillStyle = '#fff'; mg.strokeStyle = '#1b2a33'; mg.lineWidth = 2; mg.beginPath(); mg.moveTo(s / 2, s / 2 - 10); mg.lineTo(s / 2 + 7, s / 2 + 8); mg.lineTo(s / 2, s / 2 + 4); mg.lineTo(s / 2 - 7, s / 2 + 8); mg.closePath(); mg.fill(); mg.stroke(); }

// Große Karte (M)
const kc = $('karte'), kg = kc.getContext('2d');
function karteAn(an) { kc.hidden = !an; if (an) karteMalen(); }
function karteMalen() {
  const O = W.ortho, w = kc.width, h = kc.height, k = w / O.w, P = (x, z) => [(x - O.x0) * k, (z - O.z0) * k]; if (mapImg.complete) kg.drawImage(mapImg, 0, 0, w, h); kg.fillStyle = 'rgba(16,28,32,.28)'; kg.fillRect(0, 0, w, h);
  kg.lineCap = 'round'; for (const r of W.world.roads) { if (['footway', 'path', 'track', 'steps'].includes(r.kind)) continue; kg.strokeStyle = r.name === 'Schwedenstraße' ? '#ffe9a8' : '#f4f1e6'; kg.lineWidth = Math.max(2, r.w * k * .8); kg.beginPath(); r.p.forEach((p, i) => kg[i ? 'lineTo' : 'moveTo'](...P(p[0], p[2]))); kg.stroke(); }
  kg.font = '600 27px "Segoe UI",sans-serif'; kg.textBaseline = 'middle'; for (const [id, o] of Object.entries(MD.orte)) { if (id === 'theke') continue; const [x, y] = P(...o.pos); kg.fillStyle = '#1b2a28'; kg.beginPath(); kg.arc(x, y, 7, 0, 7); kg.fill(); kg.fillStyle = '#fff'; kg.beginPath(); kg.arc(x, y, 4, 0, 7); kg.fill(); const rechts = x > w - 170; kg.textAlign = rechts ? 'right' : 'left'; kg.lineWidth = 4; kg.strokeStyle = '#1b2a28'; kg.strokeText(o.name, x + (rechts ? -13 : 13), y); kg.fillText(o.name, x + (rechts ? -13 : 13), y); }
  const t = target(); if (t) { const [x, y] = P(...t.pos); kg.fillStyle = '#ffc531'; kg.strokeStyle = '#1b2a28'; kg.lineWidth = 3; kg.beginPath(); kg.arc(x, y, 11, 0, 7); kg.fill(); kg.stroke(); }
  const [x, y] = P(S.x, S.z); kg.save(); kg.translate(x, y); kg.rotate(Math.PI - S.yaw); kg.fillStyle = '#e8482f'; kg.strokeStyle = '#fff'; kg.lineWidth = 3; kg.beginPath(); kg.moveTo(0, -16); kg.lineTo(11, 12); kg.lineTo(0, 6); kg.lineTo(-11, 12); kg.closePath(); kg.fill(); kg.stroke(); kg.restore();
}

// ---------- Umgebungsgeräusche ----------
const BRUNNEN = [-121.2, 183.4], KIRCHE = [-103.6, 151.1], AMMER = W.world.lines.filter(l => l.k === 'waterway').flatMap(l => l.p); let glockeT = 25, schlag = 0, hoerT = 0, bachN = 0, bachP = 0;
const boden = () => { const t = W.roadsAt(S.x, S.z).filter(t => W.segD(S.x, S.z, t)[0] < t.r.w / 2 + 1.6)[0]; if (!t) return Math.hypot(S.x - BRUNNEN[0], S.z - BRUNNEN[1]) < 25 ? 'asphalt' : 'gras'; return ['path', 'track'].includes(t.r.kind) ? 'kies' : 'asphalt'; };
function hoeren(dt) {
  if (!TON.bereit) return; hoerT -= dt; glockeT -= dt;
  if (glockeT < 0) { if (!schlag) schlag = 4; TON.spiel('glocke', { v: .75, x: KIRCHE[0], z: KIRCHE[1], reich: 520, echo: true }); schlag--; glockeT = schlag ? 1.7 : 240; }
  if (S.auto) { const g = S.auto, gas = K.KeyW || K.ArrowUp; TON.motor('ich', g.typ, g.v, gas); if (K.Space && Math.abs(g.v) > 7 && !(g.quietsch > 0)) { TON.spiel('bremse', { v: .35 }); g.quietsch = .7; } g.quietsch = Math.max(0, (g.quietsch || 0) - dt); }
  if (hoerT > 0) return; hoerT = .12;
  TON.dauer('voegel', 'voegel', S.auto ? .35 : .85); TON.dauer('wind', 'wind', .05 + (S.auto ? Math.min(.35, Math.abs(S.auto.v) * .016) : S.speed * .006));
  { const [v, p] = TON.ort(...BRUNNEN, 28); TON.dauer('brunnen', 'brunnen', v * .5, 1, p); }
  { let d = 1e9, q; for (const a of AMMER) { const e = Math.hypot(a[0] - S.x, a[1] - S.z); if (e < d) { d = e; q = a; } } if (q) { const [v, p] = TON.ort(q[0], q[1], 34); bachN = v; bachP = p; } TON.dauer('bach', 'brunnen', bachN * .28, .72, bachP); }
  const A = AUF.F.A; if (A?.rest > .01) { const [v, p] = TON.ort(A.x, A.zz, 90); TON.dauer('feuer', 'feuer', v * (.5 + 1.4 * A.rest), .85, p); } else TON.dauer('feuer', 'feuer', 0); TON.dauer('strahl', 'strahl', A?.spritzt ? .55 : 0, A?.voll_ ? 1 : 1.35);
}

// ---------- Spielschleife ----------
const cp = new THREE.Vector3(); let last = performance.now(), fr = 0, ft = 0, wink = 0;
function fahren(dt) {
  const g = S.auto, a = AUTOS[g.typ], on = S.playing && !talk && !offen, f = on ? (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) : 0, r = on ? (K.KeyA || K.ArrowLeft ? 1 : 0) - (K.KeyD || K.ArrowRight ? 1 : 0) : 0;
  if (f) g.v += f * (Math.sign(f) !== Math.sign(g.v) && Math.abs(g.v) > .3 ? 11 : a.acc * KA.werte().fahren * (1 - Math.min(1, Math.abs(g.v) / a.vmax) ** 2)) * dt; else g.v -= Math.sign(g.v) * Math.min(Math.abs(g.v), 1.8 * dt); if (on && K.Space) g.v -= Math.sign(g.v) * Math.min(Math.abs(g.v), 14 * dt);
  g.v = Math.max(-5, Math.min(a.vmax, g.v)); g.steer += (r - g.steer) * Math.min(1, dt * 6); const dy = g.steer * g.v * dt / (a.L * 2.4) * .85 / (1 + Math.abs(g.v) * .055); g.rotation.y += dy; S.yaw += dy;
  const sx = Math.sin(g.rotation.y), cz = Math.cos(g.rotation.y); let x = g.position.x + sx * g.v * dt, z = g.position.z + cz * g.v * dt, X = 0, Z = 0;
  for (const o of [-1, 0, 1]) { const q = o * (a.L - a.R * .5), p = { x: x + sx * q, z: z + cz * q }, p0 = { ...p }; W.collide(p, a.R); if (Math.hypot(p.x - p0.x, p.z - p0.z) > Math.hypot(X, Z)) { X = p.x - p0.x; Z = p.z - p0.z; } }
  if (X || Z) { const l = Math.hypot(X, Z), into = -(X * sx + Z * cz) / l * Math.sign(g.v); if (into > 0) { if (Math.abs(g.v) > 2.5) TON.spiel('rumms', { v: Math.min(1, Math.abs(g.v) * .08) }); g.v *= 1 - into * .85; } x += X; z += Z; }
  x = Math.max(W.bounds.x0, Math.min(W.bounds.x1, x)); z = Math.max(W.bounds.z0, Math.min(W.bounds.z1, z)); const hv = W.groundH(x + sx * a.L, z + cz * a.L), hh = W.groundH(x - sx * a.L, z - cz * a.L);
  g.position.set(x, (hv + hh) / 2, z); g.rotation.order = 'YXZ'; g.rotation.x = Math.atan2(hh - hv, a.L * 2); S.x = x; S.z = z; S.y = g.position.y; const d = Math.atan2(Math.sin(g.rotation.y - S.yaw), Math.cos(g.rotation.y - S.yaw)); if (g.v > 2) S.yaw += d * Math.min(1, dt * .9);
}
function menueKamera(dt) {
  wink += dt; const g = S.auto || player, r = S.auto ? AUTOS[S.auto.typ].sicht * 1.1 : 3.5, h0 = g.rotation.y; let b = null; for (const o of [.35, -.35, .8, -.8, 1.3, -1.3, 2.2, -2.2, 3.1]) { const a = h0 + o; let d = 1; for (; d < r + .6; d += .3) if (W.buildingAt(S.x + Math.sin(a) * d, S.z + Math.cos(a) * d)) break; if (!b || d > b[1] + .5) b = [a, d]; if (d > r) break; }
  const a = b[0] + Math.sin(wink * .22) * .16, d = Math.max(1.4, Math.min(r, b[1] - .5)), x = S.x + Math.sin(a) * d, z = S.z + Math.cos(a) * d, y = Math.max(S.y + 1.5, W.groundH(x, z) + 1), breit = innerWidth > 820 ? .72 * d * Math.min(1.25, camera.aspect / 1.7) : 0; camera.position.set(x, y + (S.auto ? 1.4 : 0), z); { const rx = -Math.cos(a), rz = Math.sin(a); /* rechts im Bild */ camera.lookAt(S.x + rx * breit, S.y + 1.12, S.z + rz * breit); } player.visible = !S.auto || S.auto.typ === '45er';
}
function tick(dt) {
  if (S.auto) fahren(dt);
  else if (S.playing && !talk && !offen && !(S.nass > .6)) {
    const f = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0), r = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0), l = Math.hypot(f, r), v = l ? (K.ShiftLeft || K.ShiftRight ? 7.8 : 3.3) * (S.schub > 0 ? 1.18 : 1) * KA.werte().ausdauer * (AUF.F.hand ? .82 : 1) : 0;
    S.speed += (v - S.speed) * Math.min(1, dt * 10);
    if (l) { const sx = Math.sin(S.yaw), cx = Math.cos(S.yaw), dx = (sx * f - cx * r) / l, dz = (cx * f + sx * r) / l, p = { x: S.x + dx * S.speed * dt, z: S.z + dz * S.speed * dt }; W.collide(p, .35); for (const g of [...autos, ...VK.wagen]) { const s = Math.sin(g.rotation.y), c = Math.cos(g.rotation.y), a = AUTOS[g.typ], l = Math.max(-a.L + .5, Math.min(a.L - .5, (p.x - g.position.x) * s + (p.z - g.position.z) * c)), ex = p.x - g.position.x - s * l, ez = p.z - g.position.z - c * l, e = Math.hypot(ex, ez), R = a.R + .28; if (e < R && e > 1e-4) { p.x += ex / e * (R - e); p.z += ez / e * (R - e); } } S.x = Math.max(W.bounds.x0, Math.min(W.bounds.x1, p.x)); S.z = Math.max(W.bounds.z0, Math.min(W.bounds.z1, p.z)); let d = Math.atan2(dx, dz) - player.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); player.rotation.y += d * Math.min(1, dt * 11); }
    const g = W.groundH(S.x, S.z); if (K.Space && S.y <= g + .02) S.vy = 4.6; S.vy -= 12 * dt; S.y += S.vy * dt; if (S.y <= g || (S.vy <= 0 && S.y - g < .25)) { S.y = g; S.vy = 0; }
  } else S.speed = 0;
  if (S.auto) KA.zaehle('gefahren', Math.abs(S.auto.v) * dt); else KA.zaehle('gelaufen', S.speed * dt);
  S.schub = Math.max(0, S.schub - dt); if (!S.auto && S.y <= W.groundH(S.x, S.z) + .05) TON.schritt(dt, S.speed, boden()); VK.tick(dt, walkers, player.position); hoeren(dt);
  if (S.dreh != null) { player.rotation.y = S.dreh; S.dreh = null; }
  if (S.auto) { const g = S.auto, o = AUTOS[g.typ].sitz; player.sit = true; player.position.copy(g.position); if (o) player.position.y -= .32; player.rotation.y = g.rotation.y; } else { player.sit = false; player.position.set(S.x, S.y, S.z); }
  player.animate(dt, S.auto ? 0 : S.speed); baker.animate(dt, 0); autos.forEach(g => g.drehen(dt, S.auto === g && g.sirene || g.typ === 'feuerwehr' && AUF.F.A && AUF.F.A.phase !== 'anfahrt'));
  for (const w of walkers) { w.nass = Math.max(0, (w.nass || 0) - dt); if ((w.steht = Math.max(0, (w.steht || 0) - dt)) || w.nass) { if (w.nass) w.g.rotation.y += dt * 7; w.g.animate(dt, 0); continue; } w.t += w.d * w.v * dt / 3; if (w.t < 0 || w.t > W.path.length - 1.01) { w.d *= -1; w.t = Math.max(0, Math.min(W.path.length - 1.02, w.t)); } const i = w.t | 0, a = W.path[i], b = W.path[i + 1], f = w.t - i, l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, o = 4.1 * w.d, x = a[0] + (b[0] - a[0]) * f - (b[2] - a[2]) / l * o, z = a[2] + (b[2] - a[2]) * f + (b[0] - a[0]) / l * o; w.g.position.set(x, W.groundH(x, z) + .1, z); w.g.rotation.y = Math.atan2((b[0] - a[0]) * w.d, (b[2] - a[2]) * w.d); w.g.visible = Math.hypot(x - S.x, z - S.z) < 220; if (w.g.visible) w.g.animate(dt, w.v); }
  // Kamera hinter der Figur, weicht Häusern und Fahrzeugen aus
  const nahe = autos.filter(g => g !== S.auto && Math.abs(g.position.x - S.x) < 14 && Math.abs(g.position.z - S.z) < 14), imAuto = (x, y, z) => nahe.some(g => { const gross = g.typ === 'feuerwehr', dx = x - g.position.x, dz = z - g.position.z, c = Math.cos(g.rotation.y), n = Math.sin(g.rotation.y); return y < g.position.y + (gross ? 3.6 : 1.8) && Math.abs(dx * c - dz * n) < (gross ? 1.6 : 1.15) && Math.abs(dx * n + dz * c) < (gross ? 3.9 : 2.4); });
  const hx = S.x, hy = S.y + (S.auto?.typ === 'feuerwehr' ? 3 : 1.62), hz = S.z, cpP = Math.cos(S.pitch), bx = -Math.sin(S.yaw) * cpP, by = Math.sin(S.pitch), bz = -Math.cos(S.yaw) * cpP; const cd = S.auto ? AUTOS[S.auto.typ].sicht * camD / 4.2 : camD; let d = .5; for (; d < cd; d += .2) { const x = hx + bx * d, y = hy + by * d, z = hz + bz * d, b = W.buildingAt(x + bx * .3, z + bz * .3); if (b && y < b.y1 || y < W.groundH(x, z) + .25 || imAuto(x, y, z)) break; } d = Math.max(.4, Math.min(d, cd));
  const hand = AUF.F.hand; let side = S.auto ? 0 : (hand ? 1.15 : .45) * Math.min(1, d / 3); if (hand && (W.buildingAt(hx + bx * d - Math.cos(S.yaw) * side, hz + bz * d + Math.sin(S.yaw) * side) || imAuto(hx + bx * d - Math.cos(S.yaw) * side, hy + by * d, hz + bz * d + Math.sin(S.yaw) * side))) side = .3; cp.set(hx + bx * d - Math.cos(S.yaw) * side, hy + by * d, hz + bz * d + Math.sin(S.yaw) * side); if (W.buildingAt(cp.x, cp.z)) cp.set(hx + bx * d, hy + by * d, hz + bz * d);
  camera.position.copy(cp); camera.lookAt(cp.x - bx * 10, cp.y - by * 10, cp.z - bz * 10); player.visible = d > .9 && (!S.auto || S.auto.typ === '45er');
  // Im Menü: die gewählte Figur steht rechts im Bild, die Kamera schwenkt langsam
  if (!S.playing && !S.cam) menueKamera(dt);
  if (S.cam) { camera.position.set(...S.cam.slice(0, 3)); camera.lookAt(...S.cam.slice(3)); }
  const nz = E.schattenweite * .36, ziel = S.cam ? [S.cam[3], S.y, S.cam[5]] : S.playing ? [S.x + Math.sin(S.yaw) * nz, S.y, S.z + Math.cos(S.yaw) * nz] : [S.x, S.y, S.z];
  GR.tick(dt, S, ziel, W); P.tick(dt, 1 - GR.nacht * .93, GR.wetter.wind);
  mk.children[0].rotation.y += dt; missionTick(dt); mapT += dt; if (mapT > .06) { mapT = 0; drawMap(); if (!kc.hidden) karteMalen(); }
}
rolleSetzen(rolle); if (Q.has('pos')) { const [x, z, a, b] = Q.get('pos').split(',').map(Number); setzen(x, z); S.yaw = a; S.pitch = b; } MN.zeige('spielen');
$('loading').textContent = ''; $('play').disabled = false; $('play').textContent = 'Spielen'; const info = { calls: 0, triangles: 0 };
renderer.setAnimationLoop(now => {
  if (E.bildrate && now - last < 1000 / E.bildrate - 2) return; const roh = (now - last) / 1000, dt = Math.min(.05, roh); last = now; if (!window.__manual) { tick(dt); Object.assign(info, GR.rendern(scene, camera)); } fr++; ft += roh; if (ft > 1) { const v = fr / ft; $('fps').textContent = E.fps ? Math.round(v) + ' FPS' : ''; window.__fps = v; if (document.hasFocus() && !window.__manual && ft < 2) GR.messen(v); fr = 0; ft = 0; }
});
window.__game = { GR, ES, KA, MN, P, info, beginne, abbrechen, schliesse, camera, get ergebnis() { return offen; }, TON, INV, VK, walkers, karteAn, wurf, S, K, W, tick, start, use, near, AUF, autos, einaus, MD, RO, rolleSetzen, target, renderer, render: () => GR.rendern(scene, camera), state: () => ({ mission: mi?.id, step, geld: S.geld, dinge: S.dinge, zahl: Object.fromEntries(Object.entries(KA.Z.missionen).map(([k, v]) => [k, v.n])), talk: !!talk, status: AUF.status() }) };
