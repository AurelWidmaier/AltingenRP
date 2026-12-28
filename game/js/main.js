import * as THREE from 'three';
import { buildWorld, rng, UMWELT, wiegen } from './world.js';
import { streuung, pbrAlle } from './effekte.js';
import { person, auto, AUTOS, figurenLaden, SICHT } from './figuren.js';
import { streckeLaden, strecke } from './strecke.js';
import { bahn } from './bahn.js';
import { rosen13 } from './rosen13.js';
import { verbund } from './haeuser.js';
import { autohaus } from './autohaus.js';
import { rewe } from './rewe.js';
import { baecker } from './baecker.js';
import { bunker } from './bunker.js';
import { wohnen } from './wohnen.js';
import { leute } from './leute.js';
import { fundsachen } from './fundsachen.js';
import { nebenjobs } from './nebenjobs.js';
import { aufgaben } from './aufgaben.js';
import { klang } from './klang.js';
import { inventar } from './inventar.js';
import { verkehr } from './verkehr.js';
import { einstellungen, grafik } from './grafik.js';
import { partikel, FLAMME, DAMPF, SPLITTER, LAUB } from './partikel.js';
import { karriere } from './karriere.js';
import { menue, euro, sterne } from './menue.js';

const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search);
const ES = einstellungen(Q.get('q')), E = ES.E;
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(E.sichtfeld, 1, .1, 9000);
const GR = grafik({ scene, camera, renderer, E, klangRegen: r => TON.bereit && TON.dauer('regen', 'regen', BU.zone(S.x, S.z) ? 0 : r * (HS.innen(S.x, S.z) ? .22 : .5)) });

// ---------- Start ----------
const msg = t => $('loading').textContent = t;
const missionsP = fetch('data/missions.json').then(r => r.json()), rollenP = fetch('data/rollen.json').then(r => r.json());
const [ST] = await Promise.all([streckeLaden(), figurenLaden()]), W = await buildWorld(scene, E.stufe, msg, ST), MD = await missionsP, RO = await rollenP, KA = karriere(await fetch('data/karriere.json').then(r => r.json()), MD.missionen, RO);
const BA = bahn({ ST }), SK = strecke({ scene, W, ST, bahn: BA }); for (const [i, j] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0]]) if (!ST.drin(i * 500 + 250, j * 500 + 250)) for (const _ of BA.kachel(i, j, scene, true, W)); BA.zugBauen(scene, W);
scene.userData.gras = W.world.grassTiles; GR.anwenden(); GR.himmel(0, true); addEventListener('resize', GR.groesse);
ES.bei(k => { if (['tageszeit', 'wetter'].includes(k)) GR.himmel(0, true); GR.anwenden(); if (k === 'tageszeit') GR.himmel(0, true); });
for (const [k, o] of Object.entries(MD.orte)) if (!o.fest) o.pos = W.freeNear(...o.pos, 1.3);
const place = (g, x, z) => g.position.set(x, W.groundH(x, z), z);
let player = null, rolle = RO.find(r => r.id === (Q.get('rolle') || localStorage.getItem('altingen.rolle'))) || RO[0];
let baker = null;
// Passanten laufen auf dem Gehweg der Schwedenstraße
const R = rng(4), walkers = Array.from({ length: 9 }, (_, i) => { const g = person({ top: [0x4d6b4f, 0x3a4a78, 0xc49a3a, 0x7a4a6d, 0xd8d5cc, 0x555a60][i % 6], legs: [0x2b3240, 0x5a4a3a, 0x1f1f24][i % 3], hair: [0x3a2618, 0x8a6a3a, 0x1a1512, 0xa8a49c][i % 4] }); scene.add(g); return { g, t: R() * (W.path.length - 2), d: i % 2 ? 1 : -1, v: 1.1 + R() * .5 }; });

const S = { x: 0, z: 0, yaw: 1.4, pitch: .16, vy: 0, y: 0, speed: 0, get geld() { return KA.Z.geld; }, set geld(v) { KA.Z.geld = Math.round(v * 100) / 100; }, get dinge() { return KA.Z.dinge; }, set dinge(v) { KA.Z.dinge = v; }, schub: 0, playing: false, auto: null, nass: 0, cd: 0 };
// Fahrzeuge stehen in der Welt, jeder darf einsteigen (F)
const autos = [['45er', -131, 216, 0], ['polizei', -152, 238, 1.2], ['fahrrad', -136, 226, .4, '#2f7a4a'], ['fahrrad', 262, -309, 1.0, '#b5201c'], ['fahrrad', -118, 175, 2.0, '#24466e'], ['fahrrad', 826, 26, .5, '#d9b300'], ['fahrrad', 131, 14, 1.4, '#e9ebec'], ['motorrad', -120, 207, 2.4, '#a80d14'], ['motorrad', -240, 291, .3, '#0b3fa8'], ['motorrad', 45, -208, .9, '#1c1e21'], ['feuerwehr', 582.7, -65.0, -.6985], ...W.geparkt.map(([x, z, r, c]) => ['pkw', x, z, r + Math.PI / 2, c])].map(([t, x, z, r, c]) => { const g = auto(t, c); if (!c || AUTOS[t]?.offen) [x, z] = W.freeNear(x, z, AUTOS[t].L + .6); g.position.set(x, W.groundH(x, z), z); g.rotation.y = r; g.home = [x, z, r]; scene.add(g); return g; });
const TON = klang(S); S.meldung = t => toast(t);
BA.sagen = t => { toast(t); try { if (TON.laut > .02 && speechSynthesis) { const u = new SpeechSynthesisUtterance(t); u.lang = 'de-DE'; u.rate = .95; u.volume = Math.min(1, TON.laut); speechSynthesis.speak(u); } } catch { } };

// ---------- Missionen (data/missions.json) ----------
const mk = new THREE.Group(); { const m = new THREE.MeshBasicMaterial({ color: 0xffc531, transparent: true, opacity: .38, side: 2, depthWrite: false, fog: false }); const c = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 1.2, 32, 1, true), m); c.position.y = .6; const b = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, 60, 12, 1, true), m.clone()); b.material.opacity = .22; b.position.y = 30; mk.add(c, b); scene.add(mk); }
let laeuft = null; // laufender Auftrag: Beginn, Sterne je Schritt, Zeilen für die Auswertung
let mi = null, step = -1, talk = null;
const P = partikel(scene);
const toast = t => { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => $('toast').classList.remove('on'), 4200); };
// Eigene und Probewagen: neuesAuto stellt einen Wagen in die Welt
const neuesAuto = (n, f, x, z, r) => { const g = auto(n, f); g.position.set(x, W.groundH(x, z), z); g.rotation.y = r; g.home = [x, z, r]; scene.add(g); autos.push(g); return g; };
for (const e of KA.Z.autos || []) if (AUTOS[e.n]) neuesAuto(e.n, e.f, e.x, e.z, e.r).besitz = e;
const merken = g => { if (!g?.besitz) return; Object.assign(g.besitz, { x: +g.position.x.toFixed(2), z: +g.position.z.toFixed(2), r: +g.rotation.y.toFixed(3) }); g.home = [g.besitz.x, g.besitz.z, g.besitz.r]; KA.sichern(); };
const AH = autohaus({ scene, W, S, toast, klang: TON, KA, autos, neuesAuto, hud: () => hud() }); AH.aussteigen = () => einaus();
const R13 = rosen13({ scene, W, toast, klang: TON }), RW = rewe({ scene, W, S, toast, klang: TON, KA, hud: () => hud() });
// Hinsetzen, Überblenden an einen anderen Ort, Umziehen
const sitzen = q => { S.sitz = q; S.speed = 0; S.x = q.x; S.z = q.z; S.yaw = q.ry; player.rotation.y = q.ry; }, aufstehen = () => { const q = S.sitz; S.sitz = null; player.sit = false; if (q?.raus) [S.x, S.z] = q.raus; };
const blende = (fn, dauer = .5) => { const b = $('blende'); b.style.transition = 'none'; b.style.opacity = 1; fn(); void b.offsetWidth; b.style.transition = `opacity ${dauer}s .25s`; b.style.opacity = 0; };
const reise = (x, z, y, yaw, dann) => blende(() => { setzen(x, z); if (y != null) S.y = S.yv = y; S.yaw = yaw; player.rotation.y = yaw; S.cd_ = 1; dann?.(); });
const KLEIDER = [null, 'Male_Adult_01', 'Female_Adult_01', 'Male_Adult_16', 'Female_Adult_09', 'Male_Adult_08', 'Female_Adult_03', 'Business_Male_01', 'Business_Female_01', 'Female_Adult_12', 'Male_Adult_12'], umziehen = () => { KA.Z.outfit = ((KA.Z.outfit || 0) + 1) % KLEIDER.length; kleiden(); TON.spiel('papier', { v: .4 }); toast(KA.Z.outfit ? `Outfit ${KA.Z.outfit} von ${KLEIDER.length - 1}` : 'Kleidung deiner Rolle'); KA.sichern(); };
const BK = baecker({ scene, W, S, toast, klang: TON, KA, hud: () => hud(), sitzen }); baker = BK.wirt;
const BU = bunker({ scene, W, S, toast, klang: TON, KA, hud: () => hud(), reise, neuesAuto }), WO = wohnen({ scene, W, S, toast, klang: TON, KA, ES, hud: () => hud(), reise, sitzen, blende, neuesAuto, orte: MD.orte, umziehen }); WO.autos = () => autos;
Object.assign(MD.orte, { theke: { name: 'Theke', pos: BK.theke, verdeckt: true }, baecker: { name: 'Bäckerei Gehr', pos: BK.zuWelt(2.9, 1.5) }, backstube: { name: 'Backstube', pos: BK.zuWelt(2.9, 6.1), verdeckt: true }, platte: { name: 'Alte Grabplatte', pos: BU.platte, verdeckt: true }, bunker: { name: 'Raum unter der Kirche', pos: BU.wohnraum, unten: true, verdeckt: true }, falltuer: { name: 'Falltür an der Mühle', pos: BU.muehltor, verdeckt: true } });
const HS = verbund([R13, AH, RW, BK, BU, ...WO.teile]), PARKER = RW.parker.forEach(([x, z, r, c]) => { const g = auto('pkw', c); g.position.set(x, W.groundH(x, z), z); g.rotation.y = r; g.home = [x, z, r]; scene.add(g); autos.push(g); }), grund = () => HS.hoehe(S.x, S.z, S.y) ?? W.groundH(S.x, S.z);
const STREU = streuung({ scene, W, E, UMWELT, wiegen });
// Spiegelebene: Fliesen im Laden, sonst nasse Straße, sonst Bach in der Nähe
let wasserT = 0, wasserN = null; const spiegelEbene = (c, dt) => { const h = HS.spiegel(S.x, S.z) ?? HS.spiegel(c.x, c.z); if (h != null) return h === false ? null : { y: h, weit: 60, hoch: .06, an: 1 }; if (UMWELT.nass.value > .12 && !S.zug) return { y: S.y + .03, weit: 130, hoch: 1.4, an: UMWELT.nass.value }; if ((wasserT -= dt) < 0) { wasserT = .4; let d = 34 * 34; wasserN = null; for (const w of W.wasser) { const e = (w[0] - c.x) ** 2 + (w[2] - c.z) ** 2; if (e < d) { d = e; wasserN = w; } } } return wasserN && c.y > wasserN[1] + .2 ? { y: wasserN[1], weit: 120, hoch: .9, an: 1 } : null; };
{ let v; GR.ebene.vor = () => { v = player.visible; if (S.ego && !S.auto && !S.zug) player.visible = true; }; GR.ebene.nach = () => player.visible = v; }
const VK = verkehr({ scene, W, S, TON, stufe: E.stufe });
const FU = fundsachen({ scene, W, S, toast, klang: TON, KA, BA, R13, RW, AH, BK, BU, WO, hud: () => hud() }), LT = leute({ scene, W, S, toast, klang: TON, KA, P, hud: () => hud(), funde: FU });
const INV = inventar({ S, TON, toast, hud: () => hud() });
const GRUSS = ['Grüß Gott!', 'Morgâ! Au scho wach?', 'Schönes Wetter heut, gell?', 'Beim Gehr gibt’s frische Brezeln.', 'Pass auf den Verkehr auf!', 'Bisch du neu hier in Altingen?', 'I muss weiter, d’Kirch fängt a.'];
const getroffen = p => { const w = walkers.find(w => Math.hypot(w.g.position.x - p.x, w.g.position.z - p.z) < .9); if (w) { w.nass = 3; toast('„Hey! Jetzt bin i nass!“'); } };
const AUF = aufgaben({ scene, W, S, P, camera, klang: TON, getroffen, toast, rollen: RO, orte: MD.orte, autos, laden: BK, verkehr: VK, licht: GR.feuerlicht, werte: () => KA.werte(), zaehle: (a, n) => KA.zaehle(a, n), hud: () => hud(), spieler: () => player });
const NJ = nebenjobs({ scene, W, S, KA, AH, RW, VK, autos, neuesAuto, toast, klang: TON, hud: () => hud(), laeuftAuftrag: () => !!mi, einaus: () => einaus() });
let gewaehlt = null; // im Menü oder mit N ausgesuchter Auftrag
// Vorschlag der Karriere, solange nichts ausgesucht ist
const next = () => gewaehlt && gewaehlt.rolle === rolle.id ? gewaehlt : KA.vorschlag(rolle.id);
const schritt = () => mi?.schritte[step];
BK.tueren[0].auch = () => AUF.aktiv?.npcs.some(n => { const [u, v] = BK.zuLokal(n.x, n.z); return Math.hypot(u - 2.7, v) < 2; });
const fahrzeugZiel = typ => { let b = null, d = 1e9; for (const g of autos) if (g.typ === typ) { const e = Math.hypot(g.position.x - S.x, g.position.z - S.z); if (e < d) { d = e; b = g; } } return b && { name: AUTOS[typ].name, pos: [b.position.x, b.position.z] }; };
const target = () => { const s_ = schritt(), mit = typeof s_?.auto === 'string' ? s_.auto : s_?.mit; if (mit && S.auto?.typ !== mit) return fahrzeugZiel(mit); const z = AUF.ziel(); if (z) return z; if (NJ.aktiv) return NJ.ziel(); const o = mi ? schritt().ort : next()?.start; return o && MD.orte[o]; };
const MODI = ['backen', 'kasse', 'wasserschlacht', 'fangen', 'fliehen', 'loeschen', 'sammeln', 'liefern', 'fahrt', 'blitzen'];
function beginne(m) { NJ.ende(); mi = KA.vorbereiten(m); gewaehlt = null; step = -1; laeuft = { t: 0, sterne: 3, zeilen: [], bonus: 0 }; toast(mi.titel); advance(); }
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
function hud() { const g = KA.rang(rolle.id); $('money').textContent = euro(S.geld); $('role').textContent = `${rolle.name}, ${g.name}`; $('xpb').style.width = g.anteil * 100 + '%'; INV.zeig(); const n = next(); $('mtitle').textContent = NJ.aktiv ? NJ.titel() : mi ? mi.titel : n ? n.titel : 'Freies Erkunden'; $('mtext').textContent = NJ.aktiv ? NJ.text() : mi ? AUF.text() || schritt().text : n ? `Geh zum Start (${MD.orte[n.start].name}) oder drück N` : 'Schau dich in Altingen um!'; $('hud').classList.toggle('leer', !E.hud); KA.sichern(); }
function say() { $('dialog').hidden = !talk; if (talk) { $('who').textContent = talk.s.wer; $('line').textContent = talk.s.dialog[talk.i]; } }
const gib = s => { if (s.kosten) TON.spiel('kasse', { v: .5 }); if (s.gibt || s.nimmt) TON.spiel('papier', { v: .5 }); if (s.kosten) S.geld -= s.kosten; if (s.gibt) S.dinge.push(s.gibt); if (s.nimmt) S.dinge = S.dinge.filter(d => d !== s.nimmt); };
function use() {
  if (offen) return schliesse(); if (S.sitz) return aufstehen();
  if (talk) { talk.i++; if (talk.i >= talk.s.dialog.length) { const s = talk.s; talk = null; gib(s); say(); advance(); } else say(); return; }
  if (INV.laden) return INV.schliessen();
  if (S.zug) return imZugBenutzen(); if (AUF.benutze()) return hud(); if (NJ.benutze()) return; if (!S.auto && (!near() || schritt()?.typ === 'tat') && (HS.benutze(S) || FU.benutze())) return;
  { const d = !S.auto && BA.einstieg(S.x, S.z); if (d != null && d !== false) return einsteigen(d); }
  if (!near() && !S.auto && amBahnsteig()) { BA.vorspulen(amBahnsteig()); toast('Der Zug kommt gleich.'); return; }
  if (!near() || S.auto && schritt()?.typ !== 'rede') { if (S.auto) return; if (amLaden()) { TON.spiel('ladenglocke', { v: .5 }); return INV.kaufen(); } const w = passant(); if (w) { w.steht = 3.5; w.g.rotation.y = Math.atan2(S.x - w.g.position.x, S.z - w.g.position.z); toast('„' + GRUSS[Math.random() * GRUSS.length | 0] + '“'); return; } LT.benutze(); return; }
  if (!mi) { const n = next(); if (n) beginne(n); return; }
  const s = schritt(); if (s.typ === 'rede') { if ((s.kosten || 0) > S.geld) return toast('Du hast nicht genug Geld.'); talk = { s, i: 0 }; say(); }
}
// ---------- Mitfahren ----------
const amBahnsteig = () => { const b = BA.naechster(S.x, S.z); if (Math.hypot(b.p[0] - S.x, b.p[2] - S.z) > 75) return null; const [s, o] = BA.lage(S.x, S.z); return Math.abs(s - b.s) < 58 && o * b.seite > 1.4 && o * b.seite < 8 && Math.abs(BA.Z.s - b.s) > 340 ? b : null; };
function einsteigen(u) { const [, q] = BA.zugLage(S.x, S.z); S.zug = { u, x: Math.sign(q) * 1.05, sitz: null }; TON.spiel('tuer', { v: .3 }); S.camAlt = camD; camD = 1.5; toast('E  hinsetzen oder aussteigen, N  Zeit bis zum Halt überspringen, C  Außenansicht'); }
const freierSitz = () => { const w = BA.kasten(S.zug.u); let b = null, d = 1.1; for (const q of w.sitze) { const e = Math.hypot(q[1] + w.u - S.zug.u, q[0] - S.zug.x); if (!q.belegt && e < d && !BA.Z.gast.some(g => g.parent === w && Math.hypot(g.position.x - q[0], g.position.z - q[1]) < .3)) { d = e; b = [q, w]; } } return b; };
const zugHinweis = () => { const z = S.zug, B = BA.Z; if (B.fahrer) return B.halt > 0 ? 'Fahrgäste steigen ein …' : `W Fahren   S Bremsen   E Führerstand verlassen   Halt in ${Math.round(BA.rest())} m`; if (z.sitz) return 'E  Aufstehen'; if (B.tuer > .7 && BA.amTor(z.u) && Math.abs(z.x) > .5 && Math.sign(z.x) === -B.haltS.seite) return 'E  Aussteigen in ' + BA.name(BA.ST.indexOf(B.haltS)); if (Math.abs(z.u) > 32.2) return 'E  Selbst fahren'; const fu = FU.zugHinweis(); if (fu) return fu; if (freierSitz()) return 'E  Hinsetzen'; return ''; };
function imZugBenutzen() {
  const z = S.zug, B = BA.Z; if (B.fahrer) { B.fahrer = false; z.u -= Math.sign(z.u) * 1.2; return; } if (z.sitz) { z.sitz = null; z.x = Math.sign(z.x) * .2; return; }
  if (B.tuer > .7 && BA.amTor(z.u) && Math.abs(z.x) > .5 && Math.sign(z.x) === -B.haltS.seite) { const p = BA.imZug(z.u, Math.sign(z.x) * 2.5); S.zug = null; camD = S.camAlt || 4.2; setzen(p.x, p.z); return; }
  if (Math.abs(z.u) > 32.2) { B.fahrer = true; const vor = z.u > 0 ? 1 : -1; if (vor !== B.dir && B.v < .1) { B.dir = vor; const i = BA.ST.reduce((a, q, k) => (q.s - B.s) * vor > 5 && (a < 0 || Math.abs(q.s - B.s) < Math.abs(BA.ST[a].s - B.s)) ? k : a, -1); if (i >= 0) B.ziel = i; } else if (vor !== B.dir) { B.fahrer = false; return toast('Der Zug fährt in die andere Richtung. Geh ans andere Ende.'); } z.u = vor * 33.6; z.x = 0; toast('Halt an jedem Bahnhof genau auf Höhe der Markierung.'); return; }
  if (FU.imZug()) return; const f = freierSitz(); if (f) { z.sitz = f[0]; z.u = f[0][1] + f[1].u; z.x = f[0][0]; }
}
function zugfahrt(dt) {
  const z = S.zug, B = BA.Z, on = S.playing && !talk && !offen; if (!z.sitz && !B.fahrer && on) {
    const f = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0), r = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0), l = Math.hypot(f, r), v = l ? (K.ShiftLeft ? 3.4 : 1.9) : 0; S.speed += (v - S.speed) * Math.min(1, dt * 9);
    if (l) { const w = BA.kasten(z.u), a = S.yaw - w.rotation.y, dz = (Math.cos(a) * f + Math.sin(a) * r) / l, dx = (Math.sin(a) * f - Math.cos(a) * r) / l; z.u = Math.max(-33, Math.min(33, z.u + dz * S.speed * dt)); const m = BA.amTor(z.u) ? 1.12 : .24; z.x += dx * S.speed * dt; z.x = Math.abs(z.x) > m ? Math.sign(z.x) * Math.max(m, Math.abs(z.x) - dt * 3) : z.x; z.ry = Math.atan2(dx, dz); }
  } else S.speed = 0;
  const p = BA.imZug(z.u, z.x), w = BA.kasten(z.u); if (z.w != null) S.yaw += Math.atan2(Math.sin(w.rotation.y - z.w), Math.cos(w.rotation.y - z.w)); z.w = w.rotation.y; S.x = p.x; S.y = p.y; S.z = p.z; player.sit = !!z.sitz || B.fahrer; player.position.copy(p); if (player.sit) player.position.y -= .13; player.rotation.y = w.rotation.y + (z.sitz ? z.sitz[2] : B.fahrer ? (B.dir > 0 ? 0 : Math.PI) : z.ry || 0); KA.zaehle('gefahren', B.v * dt);
}
const amLaden = () => !['kasse', 'fliehen'].includes(schritt()?.typ) && !AUF.F.A && baker.visible && BK.innen(S.x, S.z) && Math.hypot(S.x - baker.position.x, S.z - baker.position.z) < 2.6;
const passant = () => walkers.find(w => w.g.visible && Math.hypot(w.g.position.x - S.x, w.g.position.z - S.z) < 2.6);
const near = () => { if (NJ.aktiv) return false; const t = target(); return t && !!t.unten === BU.zone(S.x, S.z) && !WO.haeuser.some(h => h.aktiv) && Math.hypot(S.x - t.pos[0], S.z - t.pos[1]) < (schritt()?.radius || 4); };
function missionTick(dt) {
  const r = AUF.tick(dt, K.Maus && S.playing && !offen); if (laeuft && S.playing) laeuft.t += dt; NJ.tick(dt); const jetzt = AUF.text() || NJ.text(); if (jetzt && $('mtext').textContent !== jetzt) $('mtext').textContent = jetzt; if (r === 'fertig') { gib(schritt()); advance(); } else if (r === 'erwischt') { toast('Erwischt! Die Polizei bringt dich zurück zum Bahnhof.'); if (laeuft) { laeuft.sterne = Math.max(1, laeuft.sterne - 1); laeuft.eigen = true; } S.dinge = S.dinge.filter(d => d !== 'Brezelkorb'); setzen(...MD.orte.bahnhof.pos); AUF.stop(); step = -1; advance(); }
  const s = schritt(), n = near();
  if (s?.typ === 'tat') { const [a, b] = s.wenn.split(':'), w = b ? KA.Z.stat[b] || 0 : KA.Z[a]; if (b ? w > (s.vorher ??= w) : w) { advance(); return; } }
  if (n && s?.typ === 'gehe' && (!s.auto || S.auto && (s.auto === true || S.auto.typ === s.auto))) { gib(s); TON.spiel('ladenglocke', { v: .3 }); advance(); return; }
  const h = S.zug ? zugHinweis() : AUF.hinweis() || NJ.hinweis() || (S.sitz ? 'E  Aufstehen' : !S.auto && (!n || s?.typ === 'tat') && (HS.hinweis(S) || FU.hinweis())) || (!S.auto && BA.einstieg(S.x, S.z) != null ? 'E  Einsteigen, RB 63 nach ' + BA.endziel() : !S.auto && !n && amBahnsteig() ? `E  Auf den Zug warten (${Math.ceil(BA.ankunft(BA.ST.indexOf(amBahnsteig()))[0] / 60)} min)` : ''), a = !S.auto && !S.zug && autoNah(), p = h || (n && !S.zug && !talk && (!mi || s?.typ === 'rede') ? (mi ? 'E  Sprechen' : 'E  Auftrag starten') : a && !talk ? `F  ${AUTOS[a.typ].name} ${VK.alle().includes(a) ? 'anhalten und nehmen' : 'fahren'}` : !S.auto && !talk && !INV.laden && amLaden() ? 'E  Einkaufen' : !S.auto && !talk && passant() ? 'E  Grüßen' : !S.auto && !talk ? LT.hinweis() : '');
  $('prompt').hidden = !p; $('prompt').textContent = p; const t = target(); $('dist').textContent = [AUF.status(), t && !['fangen'].includes(s?.typ) ? Math.round(Math.hypot(S.x - t.pos[0], S.z - t.pos[1])) + ' m bis ' + t.name : ''].filter(Boolean).join(', ');
  mk.visible = !!t && !!t.unten === BU.zone(S.x, S.z) && S.playing && !offen && !['kasse', 'sammeln'].includes(s?.typ) && !(AUF.F.A && t.name === 'Einsatzort' && Math.hypot(S.x - t.pos[0], S.z - t.pos[1]) < 60); if (t) mk.position.set(t.pos[0], t.unten ? BU.Y : W.groundH(...t.pos), t.pos[1]);
  $('speed').textContent = S.auto ? Math.round(Math.abs(S.auto.v) * 3.6) + ' km/h' : S.zug ? Math.round(BA.Z.v * 3.6) + ' km/h' : ''; $('nass').style.opacity = Math.min(1, S.nass) * .6; $('cross').hidden = !!S.auto || !(s?.typ === 'wasserschlacht' || s?.typ === 'blitzen' || AUF.F.hand || INV.wurfbereit()); $('cross').className = AUF.X.visier() ? 'ziel' : ''; $('blitz').style.opacity = AUF.X.blitz * 2;
  const f = AUF.F.A; $('einsatz').hidden = !f || f.phase === 'anfahrt'; if (f && f.phase !== 'anfahrt') { const a = Math.min(100, Math.ceil(f.rest * 100)); $('feuerz').textContent = a ? a + ' %' : 'aus'; $('feuerb').firstChild.style.width = a + '%'; $('tankz').textContent = f.zu ? 'Hydrant' : Math.round(f.tank) + ' l'; $('tankb').firstChild.style.width = (f.zu ? 1 : f.tank / f.voll) * 100 + '%'; $('strahlz').textContent = f.voll_ ? 'Vollstrahl' : 'Sprühstrahl'; }
  GR.hitze(f && f.rest > .05 ? Math.max(0, 1 - Math.hypot(camera.position.x - f.x, camera.position.z - f.zz) / 14) : 0);
}
const setzen = (x, z) => { S.auto = null; S.sitz = null; player?.absteigen(); if (S.zug) { BA.Z.fahrer = false; S.zug = null; camD = S.camAlt || 4.2; } S.mx = S.mz = 0; if (player) player.sit = false; [S.x, S.z] = [x, z]; S.y = W.groundH(x, z); S.vy = 0; };
const autoNah = () => { let b = null, d = 1e9; if (S.sitz || S.y < -2 && BU.zone(S.x, S.z)) return null; const s_ = schritt(), mit = s_ && (typeof s_.auto === 'string' ? s_.auto : s_.mit); for (const g of [...autos, ...VK.alle()]) { const a = AUTOS[g.typ], x = S.x - g.position.x, z = S.z - g.position.z; if (Math.abs(x) > 7 || Math.abs(z) > 7 || Math.abs(g.position.y - S.y) > 2.5 || Math.abs(g.v) > 4.5) continue; const s = Math.sin(g.rotation.y), c = Math.cos(g.rotation.y), l = Math.max(-a.L, Math.min(a.L, x * s + z * c)), e = Math.hypot(x - s * l, z - c * l) - a.R, w = g.typ === mit ? e - 5 : e; if (e < 1.75 && w < d) { d = w; b = g; } } return b; };
const geliehen = []; // genommene Wagen: die ältesten verschwinden wieder, sobald sie weit weg stehen
const ablegen = () => { while (geliehen.length > 7) { const i = geliehen.findIndex(g => g !== S.auto && !g.besitz && Math.hypot(g.position.x - S.x, g.position.z - S.z) > 120); if (i < 0) return; const [g] = geliehen.splice(i, 1); autos.splice(autos.indexOf(g), 1); scene.remove(g); } };
function einaus() { if (talk || S.zug) return; if (S.auto) { const g = S.auto, a = AUTOS[g.typ]; if (Math.abs(g.v) > 3) return toast('Erst anhalten'); g.v = 0; g.rotation.z = AUTOS[g.typ].offen ? .1 : g.rotation.z; g.wagen?.ego(false); merken(g); WO.abgestellt(g); player.absteigen(); if (!a.offen) TON.spiel('tuer', { v: .7 }); TON.stille('ich'); TON.martinshorn(false); g.sirene = false; const [x, z] = W.freeNear(g.position.x + Math.cos(g.rotation.y) * (a.R + .8), g.position.z - Math.sin(g.rotation.y) * (a.R + .8), .4); setzen(x, z); } else { const g = autoNah(); if (g && g.typ === 'feuerwehr' && AUF.F.sperrt()) return toast('Erst den Einsatz beenden: Der Schlauch ist noch angeschlossen.'); if (g && VK.alle().includes(g)) { VK.nimm(g); g.home = [g.position.x, g.position.z, g.rotation.y]; autos.push(g); geliehen.push(g); LT.fahrerRaus(g); KA.zaehle('genommen'); ablegen(); } if (g) { S.auto = g; S.yaw = g.rotation.y; INV.schliessen(); if (!AUTOS[g.typ].offen) TON.spiel('tuer', { v: .7 }); g.sirene = false; if (g.typ === 'polizei' || g.typ === 'feuerwehr') toast('Q  Blaulicht und Martinshorn'); } } }
const kleiden = () => { const v = player; const o = KLEIDER[KA.Z.outfit || 0]; player = person(o ? { wer: o } : KA.look(rolle)); if (v) { player.position.copy(v.position); player.rotation.copy(v.rotation); scene.remove(v); } scene.add(player); };
function rolleSetzen(r) { rolle = r; if (S.sitz) aufstehen(); WO.haeuser.forEach(h => h.aktiv = false); gewaehlt = null; laeuft = null; schliesse(); localStorage.setItem('altingen.rolle', r.id); AUF.stop(); mi = null; step = -1; talk = null; say(); TON.martinshorn(false); TON.stille('ich'); INV.start(r); kleiden(); autos.forEach(g => { g.v = 0; g.position.set(g.home[0], W.groundH(g.home[0], g.home[1]), g.home[1]); g.rotation.y = g.home[2]; }); const o = MD.orte[r.id === 'baeckerin' ? 'theke' : r.start].pos; setzen(...o); const q = W.path.reduce((a, b) => Math.hypot(b[0] - o[0], b[2] - o[1]) < Math.hypot(a[0] - o[0], a[2] - o[1]) ? b : a); S.yaw = Math.atan2(q[0] - o[0], q[2] - o[1]); baker.visible = r.id !== 'baeckerin'; hud(); }
const MN = menue({ KA, ES, TON, rollen: RO, aktuell: () => rolle, waehle: rolleSetzen, lage: () => mi && { m: MD.missionen.find(m => m.id === mi.id), rolle }, abbrechen, zurueckgesetzt: () => { WO.neu(); rolleSetzen(rolle); },
  starte(r, m) { rolleSetzen(r); const o = MD.orte[m.start === 'baecker' && r.id === 'baeckerin' ? 'theke' : m.start].pos; if (m.rolle === 'feuerwehr') { const g = autos.find(a => a.typ === 'feuerwehr'); setzen(...W.freeNear(g.position.x + Math.cos(g.rotation.y) * 2.4, g.position.z - Math.sin(g.rotation.y) * 2.4, .5)); S.yaw = g.rotation.y; } else setzen(...o); start(); beginne(m); } });

// ---------- Eingabe ----------
const K = {}; let camD = 4.2;
const ansicht = an => { S.ego = an; S.pitch = Math.max(-.6, Math.min(.6, S.pitch)); try { localStorage.setItem('altingen.ego', an ? '1' : ''); } catch { } toast(an ? 'Ego-Perspektive (V wechselt zurück)' : 'Schulterperspektive (V wechselt)'); }; try { S.ego = !!localStorage.getItem('altingen.ego'); } catch { }
const start = () => { last = performance.now(); TON.start(); TON.pause(false); S.playing = true; $('menu').hidden = true; $('hud').hidden = false; renderer.domElement.requestPointerLock?.()?.catch?.(() => { }); };
$('play').onclick = start;
renderer.domElement.addEventListener('click', () => { if (S.playing && !document.pointerLockElement) renderer.domElement.requestPointerLock?.()?.catch?.(() => { }); });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && S.playing && !Q.has('test')) { MN.malen(); KA.sichern(); S.playing = false; TON.pause(true); karteAn(false); for (const k in K) K[k] = false; $('menu').hidden = false; $('play').textContent = 'Weiterspielen'; } });
addEventListener('mousemove', e => { if (!document.pointerLockElement) return; const k = E.maus * camera.fov / 62; S.yaw -= e.movementX * .0023 * k; S.pitch = Math.max(S.ego ? -1.35 : -.75, Math.min(S.ego ? 1.35 : 1.15, S.pitch + e.movementY * .0019 * k * (E.invertiert ? -1 : 1))); });
addEventListener('mousedown', e => { if (!S.playing || !document.pointerLockElement) return; if (e.button === 2) AUF.F.wechsel(); if (e.button) return; if (AUF.F.hand) K.Maus = true; else if (!AUF.X.klick()) wurf(); });
addEventListener('mouseup', () => K.Maus = false); addEventListener('contextmenu', e => { if (S.playing) e.preventDefault(); });
const wurf = () => { if (schritt()?.typ === 'wasserschlacht') AUF.wirf(); else if (INV.wurfbereit() && AUF.wirf()) INV.verbrauche('Wasserbombe'); };
addEventListener('wheel', e => camD = Math.max(1.6, Math.min(9, camD + e.deltaY * .003)));
addEventListener('keydown', e => { if (!S.playing) return; if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); if (!e.repeat) { if (e.code === 'KeyE') use(); if (e.code === 'KeyV' && !S.zug) ansicht(!S.ego); if (e.code === 'KeyF') einaus(); if (e.code === 'KeyR') AUF.F.wechsel(); if (e.code === 'KeyC' && S.zug) S.zug.aussen = !S.zug.aussen; if (e.code === 'KeyN' && S.zug) { BA.vorspulen(null, true); return; } if (e.code === 'KeyN' && !mi) { schliesse(); const n = next(); if (n) beginne(n); } if (e.code === 'KeyH' && S.auto) TON.spiel(S.auto.typ === 'fahrrad' ? 'ladenglocke' : 'hupe', { v: S.auto.typ === 'feuerwehr' ? .9 : .6, r: { '45er': 1.35, motorrad: 1.5, polizei: 1.08, feuerwehr: .62 }[S.auto.typ] || 1, echo: true }); if (e.code === 'KeyQ' && S.auto && ['polizei', 'feuerwehr'].includes(S.auto.typ)) TON.martinshorn(S.auto.sirene = !S.auto.sirene); if (e.code === 'KeyI' || e.code === 'Tab') { e.preventDefault(); INV.umschalten(); } if (e.code === 'KeyM') karteAn($('karte').hidden); if (/^Digit[1-9]$/.test(e.code)) { const n = +e.code[5] - 1; if (!INV.taste(n) && n < 4) AUF.taste(n); } } K[e.code] = true; });
addEventListener('keyup', e => K[e.code] = false); addEventListener('blur', () => { for (const k in K) K[k] = false; });

// ---------- Minikarte ----------
const mc = $('map'), mg = mc.getContext('2d'), mapImg = new Image(); mapImg.src = 'data/ortho.jpg'; const umImg = new Image(); umImg.src = 'data/strecke/umland.jpg'; let mapT = 0;
function drawMap() { const O = W.ortho, s = mc.width, r = 75, px = mapImg.width / O.w, py = mapImg.height / O.h; mg.save(); mg.clearRect(0, 0, s, s); mg.beginPath(); mg.arc(s / 2, s / 2, s / 2, 0, 7); mg.clip(); mg.fillStyle = '#5c6b48'; mg.fillRect(0, 0, s, s); mg.translate(s / 2, s / 2); mg.rotate(S.yaw + Math.PI); if (umImg.complete) { const q = umImg.width / 10600; mg.drawImage(umImg, (S.x + 5200 - r * 1.5) * q, (S.z + 4700 - r * 1.5) * q, r * 3 * q, r * 3 * q, -s * .75, -s * .75, s * 1.5, s * 1.5); } if (mapImg.complete) mg.drawImage(mapImg, (S.x - O.x0 - r * 1.5) * px, (S.z - O.z0 - r * 1.5) * py, r * 3 * px, r * 3 * py, -s * .75, -s * .75, s * 1.5, s * 1.5); const t = target(); if (t) { let a = (t.pos[0] - S.x) / r * s / 2, b = (t.pos[1] - S.z) / r * s / 2; const d = Math.hypot(a, b), m = s / 2 - 12; if (d > m) { a *= m / d; b *= m / d; } mg.fillStyle = '#ffc531'; mg.strokeStyle = '#222'; mg.lineWidth = 2; mg.beginPath(); mg.arc(a, b, 8, 0, 7); mg.fill(); mg.stroke(); } mg.restore(); mg.fillStyle = '#fff'; mg.strokeStyle = '#1b2a33'; mg.lineWidth = 2; mg.beginPath(); mg.moveTo(s / 2, s / 2 - 10); mg.lineTo(s / 2 + 7, s / 2 + 8); mg.lineTo(s / 2, s / 2 + 4); mg.lineTo(s / 2 - 7, s / 2 + 8); mg.closePath(); mg.fill(); mg.stroke(); }

// Große Karte (M)
const kc = $('karte'), kg = kc.getContext('2d');
function karteAn(an) { kc.hidden = !an; if (an) karteMalen(); }
function streckenkarte() {
  const w = kc.width, h = kc.height, x0 = -4100, z0 = -4250, k = w / 8900, P = (x, z) => [(x - x0) * k, (z - z0) * k], q = umImg.width / 10600; kg.fillStyle = '#5c6b48'; kg.fillRect(0, 0, w, h); if (umImg.complete) kg.drawImage(umImg, (x0 + 5200) * q, (z0 + 4700) * q, 8900 * q, h / k * q, 0, 0, w, h); kg.fillStyle = 'rgba(16,28,32,.3)'; kg.fillRect(0, 0, w, h); kg.lineCap = 'round'; for (const [c, b] of [['#1b2a28', 9], ['#ffd400', 5]]) { kg.strokeStyle = c; kg.lineWidth = b; kg.beginPath(); ST.D.gleis.forEach((p, i) => i % 6 || kg[i ? 'lineTo' : 'moveTo'](...P(p[0], p[2]))); kg.stroke(); }
  kg.font = '600 30px "Segoe UI",sans-serif'; kg.textBaseline = 'middle'; kg.textAlign = 'left'; const pkt = (x, z, r, f) => { const [a, b] = P(x, z); kg.fillStyle = f; kg.strokeStyle = '#1b2a28'; kg.lineWidth = 4; kg.beginPath(); kg.arc(a, b, r, 0, 7); kg.fill(); kg.stroke(); return [a, b]; }; for (const [i, s] of BA.ST.entries()) { const [a, b] = pkt(s.p[0], s.p[2], 9, '#fff'); kg.lineWidth = 6; kg.strokeText(BA.name(i), a + 18, b - 4); kg.fillStyle = '#fff'; kg.fillText(BA.name(i), a + 18, b - 4); } { const p = BA.ort(BA.Z.s); pkt(p[0], p[2], 12, '#ffd400'); } pkt(S.x, S.z, 9, '#e8482f');
}
function karteMalen() {
  if (S.zug || !W.drinMain(S.x, S.z)) return streckenkarte(); const O = W.ortho, w = kc.width, h = kc.height, k = w / O.w, P = (x, z) => [(x - O.x0) * k, (z - O.z0) * k]; if (mapImg.complete) kg.drawImage(mapImg, 0, 0, w, h); kg.fillStyle = 'rgba(16,28,32,.28)'; kg.fillRect(0, 0, w, h);
  kg.lineCap = 'round'; for (const r of W.world.roads) { if (['footway', 'path', 'track', 'steps'].includes(r.kind)) continue; kg.strokeStyle = r.name === 'Schwedenstraße' ? '#ffe9a8' : '#f4f1e6'; kg.lineWidth = Math.max(2, r.w * k * .8); kg.beginPath(); r.p.forEach((p, i) => kg[i ? 'lineTo' : 'moveTo'](...P(p[0], p[2]))); kg.stroke(); }
  kg.font = '600 27px "Segoe UI",sans-serif'; kg.textBaseline = 'middle'; for (const [id, o] of Object.entries(MD.orte)) { if (o.verdeckt) continue; const [x, y] = P(...o.pos); kg.fillStyle = '#1b2a28'; kg.beginPath(); kg.arc(x, y, 7, 0, 7); kg.fill(); kg.fillStyle = '#fff'; kg.beginPath(); kg.arc(x, y, 4, 0, 7); kg.fill(); const rechts = x > w - 170; kg.textAlign = rechts ? 'right' : 'left'; kg.lineWidth = 4; kg.strokeStyle = '#1b2a28'; kg.strokeText(o.name, x + (rechts ? -13 : 13), y); kg.fillText(o.name, x + (rechts ? -13 : 13), y); }
  const t = target(); if (t) { const [x, y] = P(...t.pos); kg.fillStyle = '#ffc531'; kg.strokeStyle = '#1b2a28'; kg.lineWidth = 3; kg.beginPath(); kg.arc(x, y, 11, 0, 7); kg.fill(); kg.stroke(); }
  const [x, y] = P(S.x, S.z); kg.save(); kg.translate(x, y); kg.rotate(Math.PI - S.yaw); kg.fillStyle = '#e8482f'; kg.strokeStyle = '#fff'; kg.lineWidth = 3; kg.beginPath(); kg.moveTo(0, -16); kg.lineTo(11, 12); kg.lineTo(0, 6); kg.lineTo(-11, 12); kg.closePath(); kg.fill(); kg.stroke(); kg.restore();
}

// ---------- Umgebungsgeräusche ----------
const BRUNNEN = [-121.2, 183.4], KIRCHE = [-103.6, 151.1], AMMER = W.world.lines.filter(l => l.k === 'waterway').flatMap(l => l.p); let glockeT = 25, schlag = 0, hoerT = 0, bachN = 0, bachP = 0;
const boden = () => { if (HS.innen(S.x, S.z)) return 'asphalt'; const t = W.roadsAt(S.x, S.z).filter(t => W.segD(S.x, S.z, t)[0] < t.r.w / 2 + 1.6)[0]; if (!t) return Math.hypot(S.x - BRUNNEN[0], S.z - BRUNNEN[1]) < 25 ? 'asphalt' : 'gras'; return ['path', 'track'].includes(t.r.kind) ? 'kies' : 'asphalt'; };
function hoeren(dt) {
  if (!TON.bereit) return; hoerT -= dt; glockeT -= dt;
  if (glockeT < 0) { if (!schlag) schlag = 4; TON.spiel('glocke', { v: .75, x: KIRCHE[0], z: KIRCHE[1], reich: 520, echo: true }); schlag--; glockeT = schlag ? 1.7 : 240; }
  if (S.auto) { const g = S.auto, gas = K.KeyW || K.ArrowUp; if (g.typ !== 'fahrrad') TON.motor('ich', g.typ, g.v, gas); if (K.Space && Math.abs(g.v) > 7 && !(g.quietsch > 0)) { TON.spiel('bremse', { v: .35 }); g.quietsch = .7; } g.quietsch = Math.max(0, (g.quietsch || 0) - dt); }
  if (hoerT > 0) return; hoerT = .12;
  if (BU.zone(S.x, S.z)) { for (const [a, b] of [['voegel', 'voegel'], ['brunnen', 'brunnen'], ['bach', 'brunnen'], ['feuer', 'feuer'], ['strahl', 'strahl']]) TON.dauer(a, b, 0); TON.dauer('wind', 'wind', .1, .45); return; } const dumpf = HS.innen(S.x, S.z) ? .3 : 1;
  TON.dauer('voegel', 'voegel', (S.auto ? .35 : .85) * dumpf); TON.dauer('wind', 'wind', .05 * dumpf + (S.auto ? Math.min(.35, Math.abs(S.auto.v) * .016) : S.speed * .006));
  { const [v, p] = TON.ort(...BRUNNEN, 28); TON.dauer('brunnen', 'brunnen', v * .5, 1, p); }
  { let d = 1e9, q; for (const a of AMMER) { const e = Math.hypot(a[0] - S.x, a[1] - S.z); if (e < d) { d = e; q = a; } } if (q) { const [v, p] = TON.ort(q[0], q[1], 34); bachN = v; bachP = p; } TON.dauer('bach', 'brunnen', bachN * .28, .72, bachP); }
  const A = AUF.F.A; if (A?.rest > .01) { const [v, p] = TON.ort(A.x, A.zz, 90); TON.dauer('feuer', 'feuer', v * (.5 + 1.4 * A.rest), .85, p); } else TON.dauer('feuer', 'feuer', 0); TON.dauer('strahl', 'strahl', A?.spritzt ? .55 : 0, A?.voll_ ? 1 : 1.35);
}

// ---------- Spielschleife ----------
let erfT = 0; const cp = new THREE.Vector3(); let last = performance.now(), fr = 0, ft = 0, wink = 0;
function fahren(dt) {
  const g = S.auto, a = AUTOS[g.typ], on = S.playing && !talk && !offen, f = on ? (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) : 0, r = on ? (K.KeyA || K.ArrowLeft ? 1 : 0) - (K.KeyD || K.ArrowRight ? 1 : 0) : 0;
  // Längs: Motorkraft fällt mit dem Tempo, Bremse und Rollwiderstand. Quer: Reifen halten nur begrenzt, die Handbremse löst das Heck.
  const hand = on && K.Space, va = Math.abs(g.v), nass = 1 - UMWELT.nass.value * .28, v0 = g.v; let ax = f ? (Math.sign(f) !== Math.sign(g.v) && va > .3 ? 10.5 * nass : a.acc * KA.werte().fahren * (1 - Math.min(1, va / a.vmax) ** 1.6) * (f < 0 ? .7 : 1)) * f : 0;
  g.v += ax * dt; if (!f) g.v -= Math.sign(g.v) * Math.min(va, (.7 + va * .045) * dt); if (hand) g.v -= Math.sign(g.v) * Math.min(Math.abs(g.v), (Math.abs(g.q || 0) > 1.5 ? 4 : 9) * dt); g.v = Math.max(-6, Math.min(a.vmax, g.v));
  g.steer += (r * (1 - Math.min(.55, va * .012)) - g.steer) * Math.min(1, dt * (r ? 5.5 : 8)); const haft = (a.griff || 9.5) * nass * (hand ? .42 : 1), wmax = haft * 1.12 / Math.max(3, va), wz = Math.max(-wmax, Math.min(wmax, g.v * Math.tan(g.steer * .56) / (a.L * 1.42))); g.w = (g.w || 0) + (wz * (hand ? 1.5 : 1) - (g.w || 0)) * Math.min(1, dt * 7);
  const dy = g.w * dt; g.rotation.y += dy; S.yaw += dy; g.q = (g.q || 0) * Math.cos(dy) - g.v * Math.sin(dy); g.q -= Math.sign(g.q) * Math.min(Math.abs(g.q), haft * dt); if (Math.abs(g.q) > 3.2 && !(g.quietsch > 0)) { TON.spiel('bremse', { v: .3 }); g.quietsch = .6; }
  g.nick = (g.nick || 0) + (Math.max(-1, Math.min(1, (v0 - g.v) / Math.max(dt, .004) / 11)) * .034 - (g.nick || 0)) * Math.min(1, dt * 6); g.roll = (g.roll || 0) + (Math.max(-1, Math.min(1, g.v * g.w / 10)) * (a.wank || .05) - (g.roll || 0)) * Math.min(1, dt * 5);
  const sx = Math.sin(g.rotation.y), cz = Math.cos(g.rotation.y); let x = g.position.x + (sx * g.v + cz * g.q) * dt, z = g.position.z + (cz * g.v - sx * g.q) * dt, X = 0, Z = 0;
  if (Math.abs(g.v) > 2.2 && g.typ !== 'fahrrad') { const e = Math.sign(g.v) * a.L, f = W.brich({ x: x + sx * e, z: z + cz * e }, a.R); if (f) { g.v *= .9; TON.spiel('klirr', { v: .35, r: .6 }); const y = W.groundH(f.x, f.z); for (let i = 0; i < 14; i++) P.neu(f.art === 'hecke' ? LAUB : SPLITTER, f.x + Math.random() - .5, y + Math.random() * f.h, f.z + Math.random() - .5, sx * g.v * .6 + (Math.random() - .5) * 4, 1.5 + Math.random() * 3, cz * g.v * .6 + (Math.random() - .5) * 4, 1.1, .11, { g: 9 }); } }
  for (const o of [-1, 0, 1]) { const q = o * (a.L - a.R * .5), p = { x: x + sx * q, z: z + cz * q }, p0 = { ...p }; W.collide(p, a.R); if (Math.hypot(p.x - p0.x, p.z - p0.z) > Math.hypot(X, Z)) { X = p.x - p0.x; Z = p.z - p0.z; } }
  if (X || Z) { const l = Math.hypot(X, Z), into = -(X * sx + Z * cz) / l * Math.sign(g.v); if (into > 0) { if (Math.abs(g.v) > 2.5) TON.spiel('rumms', { v: Math.min(1, Math.abs(g.v) * .08) }); g.v *= 1 - into * .85; } g.q *= .5; x += X; z += Z; }
  if (!W.drin(x, z)) { x = g.position.x; z = g.position.z; g.v *= -.3; toast('Hier endet die Karte.'); } const hv = W.groundH(x + sx * a.L, z + cz * a.L), hh = W.groundH(x - sx * a.L, z - cz * a.L);
  g.position.set(x, (hv + hh) / 2, z); g.rotation.order = 'YXZ'; { const n = W.groundH(x + cz * a.R, z - sx * a.R), m = W.groundH(x - cz * a.R, z + sx * a.R), k = Math.min(1, dt * 9); g.rotation.x += (Math.atan2(hh - hv, a.L * 2) + g.nick - g.rotation.x) * k; g.rotation.z += (Math.atan2(n - m, a.R * 2) + g.roll - g.rotation.z) * k; } S.x = x; S.z = z; S.y = g.position.y; const d = Math.atan2(Math.sin(g.rotation.y - S.yaw), Math.cos(g.rotation.y - S.yaw)); if (g.v > 2) S.yaw += d * Math.min(1, dt * .9);
}
function menueKamera(dt) {
  wink += dt; const g = S.auto || player, r = S.auto ? AUTOS[S.auto.typ].sicht * 1.1 : 3.5, h0 = g.rotation.y; let b = null; for (const o of [.35, -.35, .8, -.8, 1.3, -1.3, 2.2, -2.2, 3.1]) { const a = h0 + o; let d = 1; for (; d < r + .6; d += .3) if (W.buildingAt(S.x + Math.sin(a) * d, S.z + Math.cos(a) * d)) break; if (!b || d > b[1] + .5) b = [a, d]; if (d > r) break; }
  const a = b[0] + Math.sin(wink * .22) * .16, d = Math.max(1.4, Math.min(r, b[1] - .5)), x = S.x + Math.sin(a) * d, z = S.z + Math.cos(a) * d, y = Math.max(S.y + 1.5, W.groundH(x, z) + 1), breit = innerWidth > 820 ? .72 * d * Math.min(1.25, camera.aspect / 1.7) : 0; camera.position.set(x, y + (S.auto ? 1.4 : 0), z); { const rx = -Math.cos(a), rz = Math.sin(a); /* rechts im Bild */ camera.lookAt(S.x + rx * breit, S.y + 1.12, S.z + rz * breit); } player.visible = !S.auto || S.auto.typ === '45er' || !!AUTOS[S.auto.typ].offen;
}
function tick(dt) {
  if ((erfT += dt) > 2) { erfT = 0; if (!offen && S.playing && !$('toast').classList.contains('on')) for (const e of KA.erfolge()) { toast(`Erfolg: ${e.name}`); TON.spiel('stern', { v: .5 }); } }
  BA.tick(dt, S, scene, W, K, TON); SK.tick(S.cam ? S.cam[0] : S.x, S.cam ? S.cam[2] : S.z, Math.min(1000, E.sicht * .55));
  if (S.zug) zugfahrt(dt); else if (S.auto) fahren(dt);
  else if (S.sitz) { S.speed = 0; if (S.playing && ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].some(k => K[k])) aufstehen(); }
  else if (S.playing && !talk && !offen && !(S.nass > .6)) {
    const f = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0), r = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0), l = Math.hypot(f, r), v = l ? (HS.innen(S.x, S.z) ? K.ShiftLeft || K.ShiftRight ? 3.6 : 2.1 : K.ShiftLeft || K.ShiftRight ? 7.8 : 3.3) * (S.schub > 0 ? 1.18 : 1) * KA.werte().ausdauer * (AUF.F.hand ? .82 : 1) : 0;
    S.speed += (v - S.speed) * Math.min(1, dt * (v ? 8 : 11));
    if (S.speed > .05) { const luft = S.y > grund() + .3; if (!l && S.speed < .3) S.speed = 0; const sx = Math.sin(S.yaw), cx = Math.cos(S.yaw), wx = l ? (sx * f - cx * r) / l : S.mx || 0, wz = l ? (cx * f + sx * r) / l : S.mz || 0, tr = Math.min(1, dt * (luft ? 2 : S.speed > 5 ? 9 : 14)); S.mx = (S.mx || 0) + (wx - (S.mx || 0)) * tr; S.mz = (S.mz || 0) + (wz - (S.mz || 0)) * tr; const ml = Math.hypot(S.mx, S.mz) || 1, dx = S.mx / Math.max(1, ml), dz = S.mz / Math.max(1, ml), p = { x: S.x + dx * S.speed * dt, z: S.z + dz * S.speed * dt }; S.ueber = Math.max(0, (S.ueber || 0) - dt); if (HS.schritt(S, p)) W.collide.niedrig = false; else W.collide(p, .33, S.ueber > 0 || luft);
      // Niedrige Zäune und Hecken: wer dagegenläuft, steigt darüber
      S.anZaun = l && W.collide.niedrig ? (S.anZaun || 0) + dt : 0; if (S.anZaun > .09 && !W.buildingAt(S.x + dx * 1.1, S.z + dz * 1.1)) { S.ueber = .75; S.anZaun = 0; S.vy = 4.3; S.speed = Math.max(S.speed, 2.6); }
      for (const g of BU.zone(p.x, p.z) ? [] : [...autos, ...VK.alle()]) { if (Math.abs(g.position.x - p.x) > 6 || Math.abs(g.position.z - p.z) > 6) continue; const s = Math.sin(g.rotation.y), c = Math.cos(g.rotation.y), a = AUTOS[g.typ], l = Math.max(-a.L + .5, Math.min(a.L - .5, (p.x - g.position.x) * s + (p.z - g.position.z) * c)), ex = p.x - g.position.x - s * l, ez = p.z - g.position.z - c * l, e = Math.hypot(ex, ez), R = a.R + .28; if (e < R && e > 1e-4) { p.x += ex / e * (R - e); p.z += ez / e * (R - e); } } if (W.drin(p.x, p.z)) { S.x = p.x; S.z = p.z; } { const [u, q] = BA.zugLage(S.x, S.z); if (Math.abs(u) < BA.HALB && Math.abs(q) < 1.75 && Math.abs(S.y - BA.ort(BA.Z.s)[1]) < 4) { const w = BA.imZug(u, (Math.sign(q) || 1) * 1.8); S.x = w.x; S.z = w.z; } } let d = Math.atan2(dx, dz) - player.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); player.rotation.y += d * Math.min(1, dt * 9); player.neige = S.speed > 5 ? .12 : 0; }
    const g = grund(); if (K.Space && S.y <= g + .02) S.vy = 4.6; S.vy -= 12 * dt; S.y += S.vy * dt; if (S.y <= g || (S.vy <= 0 && S.y - g < .25)) { S.y = g; S.vy = 0; }
  } else S.speed = 0;
  if (S.zug) { } else if (S.auto) KA.zaehle('gefahren', Math.abs(S.auto.v) * dt); else KA.zaehle('gelaufen', S.speed * dt);
  S.schub = Math.max(0, S.schub - dt); if (!S.auto && !S.zug && S.y <= grund() + .05) TON.schritt(dt, S.speed, boden()); VK.tick(dt, walkers, player.position); hoeren(dt);
  if (S.dreh != null) { player.rotation.y = S.dreh; S.dreh = null; }
  if (S.zug) { } else if (S.auto) { const g = S.auto, o = AUTOS[g.typ].sitz; if (o && AUTOS[g.typ].offen) player.reiten(g, dt); else { player.sit = true; player.position.copy(g.position); player.rotation.y = g.rotation.y; } } else if (S.sitz) { player.sit = true; player.position.set(S.sitz.x, S.sitz.y, S.sitz.z); player.rotation.y = S.sitz.ry; } else { player.sit = false; player.position.set(S.x, S.y, S.z); }
  if (!S.auto || !AUTOS[S.auto.typ].offen) player.animate(dt, S.auto ? 0 : S.speed); LT.tick(dt); FU.tick(dt); WO.tick(dt); baker.animate(dt, 0); autos.forEach(g => g.drehen(dt, S.auto === g && g.sirene || g.typ === 'feuerwehr' && AUF.F.A && AUF.F.A.phase !== 'anfahrt')); { const nacht = GR.nacht > .35; for (const g of autos) if (g.wagen) { const ich = S.auto === g, br = ich && (K.Space || g.v > .5 && (K.KeyS || K.ArrowDown)); g.wagen.licht(ich ? (br ? nacht ? 'beides' : 'bremse' : nacht ? 'an' : 'aus') : 'aus'); if (ich) g.wagen.ego(!!S.ego); } for (const g of VK.alle()) g.wagen?.licht(nacht ? 'an' : 'aus'); }
  for (const w of walkers) { w.nass = Math.max(0, (w.nass || 0) - dt); if ((w.steht = Math.max(0, (w.steht || 0) - dt)) || w.nass) { if (w.nass) w.g.rotation.y += dt * 7; w.g.animate(dt, 0); continue; } w.t += w.d * w.v * dt / 3; if (w.t < 0 || w.t > W.path.length - 1.01) { w.d *= -1; w.t = Math.max(0, Math.min(W.path.length - 1.02, w.t)); } const i = w.t | 0, a = W.path[i], b = W.path[i + 1], f = w.t - i, l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, o = 4.1 * w.d, x = a[0] + (b[0] - a[0]) * f - (b[2] - a[2]) / l * o, z = a[2] + (b[2] - a[2]) * f + (b[0] - a[0]) / l * o; w.g.position.set(x, W.groundH(x, z) + .1, z); w.g.rotation.y = Math.atan2((b[0] - a[0]) * w.d, (b[2] - a[2]) * w.d); w.g.visible = Math.hypot(x - S.x, z - S.z) < 220; if (w.g.visible) w.g.animate(dt, w.v); }
  // Kamera hinter der Figur, weicht Häusern und Fahrzeugen aus
  const nahe = autos.filter(g => g !== S.auto && Math.abs(g.position.x - S.x) < 14 && Math.abs(g.position.z - S.z) < 14), imAuto = (x, y, z) => nahe.some(g => { const gross = g.typ === 'feuerwehr', dx = x - g.position.x, dz = z - g.position.z, c = Math.cos(g.rotation.y), n = Math.sin(g.rotation.y); return y < g.position.y + (gross ? 3.6 : 1.8) && Math.abs(dx * c - dz * n) < (gross ? 1.6 : 1.15) && Math.abs(dx * n + dz * c) < (gross ? 3.9 : 2.4); });
  if (S.yv == null || Math.abs(S.yv - S.y) > .7 || S.vy) S.yv = S.y; else S.yv += (S.y - S.yv) * Math.min(1, dt * 13); if (!S.auto && !S.zug && !S.sitz) player.position.y = S.yv; let hx = S.x, hy = (S.auto || S.zug ? S.y : S.yv) + (S.zug ? (S.zug.aussen ? 2 : S.zug.sitz || BA.Z.fahrer ? 1.2 : 1.6) : S.auto?.typ === 'feuerwehr' ? 3 : S.sitz ? 1.22 : 1.62), hz = S.z; if (S.ego && S.auto) { const o = AUTOS[S.auto.typ].ego || [.36, 1.18, -.05], g = S.auto, c = Math.cos(g.rotation.y), n = Math.sin(g.rotation.y); hx = g.position.x + o[0] * c + o[2] * n; hz = g.position.z - o[0] * n + o[2] * c; hy = g.position.y + o[1]; } if (!S.auto && !S.zug) hy = HS.kopf(hx, hy, hz); const cpP = Math.cos(S.pitch), bx = -Math.sin(S.yaw) * cpP, by = Math.sin(S.pitch), bz = -Math.cos(S.yaw) * cpP; const haus = !S.zug && !S.auto && HS.zone(S.x, S.z), drin = haus && HS.innen(S.x, S.z), ego = S.ego && !S.zug, cd = ego ? .02 : drin ? Math.min(camD, 2.6) : S.zug ? (S.zug.aussen ? 26 * camD / 1.5 : S.zug.sitz || BA.Z.fahrer ? .05 : Math.min(1.5, camD)) : S.auto ? AUTOS[S.auto.typ].sicht * camD / 4.2 : camD; let d = S.zug || ego ? cd : haus ? HS.kamera(hx, hy, hz, [bx, by, bz], cd) : .5; if (!haus) for (; d < cd; d += .2) { const x = hx + bx * d, y = hy + by * d, z = hz + bz * d, b = W.buildingAt(x + bx * .3, z + bz * .3); if (b && y < b.y1 || y < W.groundH(x, z) + .25 || imAuto(x, y, z)) break; } if (haus && !drin) for (let t = .4; t < d; t += .2) if (hy + by * t < W.groundH(hx + bx * t, hz + bz * t) + .25) d = t; d = Math.max(S.zug ? .05 : ego || haus ? .02 : .4, Math.min(d, cd)); if (!S.zug) { S.cd_ = d < (S.cd_ ?? d) ? d : (S.cd_ ?? d) + (d - (S.cd_ ?? d)) * Math.min(1, dt * 4); d = S.cd_; } { { const n = haus || ego ? .04 : .1; if (camera.near !== n) { camera.near = n; camera.updateProjectionMatrix(); } } const w = (drin || ego ? Math.max(E.sichtfeld, 72) : E.sichtfeld) + (S.auto ? Math.min(14, Math.abs(S.auto.v) * .42) : S.speed > 5 ? 5 : 0); if (Math.abs(w - camera.fov) > .05) { camera.fov += (w - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); } }
  const hand = AUF.F.hand; let side = S.auto || S.zug || haus || ego ? 0 : (hand ? 1.15 : .45) * Math.min(1, d / 3); if (hand && (W.buildingAt(hx + bx * d - Math.cos(S.yaw) * side, hz + bz * d + Math.sin(S.yaw) * side) || imAuto(hx + bx * d - Math.cos(S.yaw) * side, hy + by * d, hz + bz * d + Math.sin(S.yaw) * side))) side = .3; cp.set(hx + bx * d - Math.cos(S.yaw) * side, hy + by * d, hz + bz * d + Math.sin(S.yaw) * side); if (!haus && !ego && W.buildingAt(cp.x, cp.z)) cp.set(hx + bx * d, hy + by * d, hz + bz * d);
  camera.position.copy(cp); camera.lookAt(cp.x - bx * 10, cp.y - by * 10, cp.z - bz * 10); if (S.zug) { if (!S.zug.aussen && d > .1) { const w = BA.kasten(S.zug.u), q = w.worldToLocal(cp.clone()); q.x = Math.max(-1.25, Math.min(1.25, q.x)); q.y = Math.max(.9, Math.min(2.85, q.y)); w.localToWorld(q); camera.position.copy(q); } player.visible = S.zug.aussen || d > .9; } else player.visible = !ego && d > (haus ? .62 : .9) && (!S.auto || S.auto.typ === '45er' || !!AUTOS[S.auto.typ].offen);
  // Im Menü: die gewählte Figur steht rechts im Bild, die Kamera schwenkt langsam
  if (!S.playing && !S.cam) menueKamera(dt);
  if (S.cam) { camera.position.set(...S.cam.slice(0, 3)); camera.lookAt(...S.cam.slice(3)); }
  const nz = E.schattenweite * .36, ziel = S.cam ? [S.cam[3], S.y, S.cam[5]] : S.playing ? [S.x + Math.sin(S.yaw) * nz, S.y, S.z + Math.cos(S.yaw) * nz] : [S.x, S.y, S.z];
  SICHT.copy(camera.position); GR.tick(dt, S, ziel, W); P.tick(dt, 1 - GR.nacht * .93, GR.wetter.wind);
  mk.children[0].rotation.y += dt; missionTick(dt); HS.tick(dt, S); GR.zimmer(HS.licht(S), S.cam ? HS.innen(S.cam[0], S.cam[2]) : haus); GR.effekte(dt, S.y, spiegelEbene(camera.position, dt)); STREU.tick(camera.position); mapT += dt; if (mapT > .06) { mapT = 0; drawMap(); if (!kc.hidden) karteMalen(); }
}
rolleSetzen(rolle); GR.anwenden(); if (Q.has('pos')) { const [x, z, a, b] = Q.get('pos').split(',').map(Number); setzen(x, z); S.yaw = a; S.pitch = b; await SK.sofort(x, z, 300); S.y = W.groundH(x, z); } MN.zeige('spielen');
msg('Grafik wird vorbereitet …'); tick(.001); pbrAlle(scene); STREU.vorab(); await GR.vorbereiten();
$('loading').textContent = ''; $('play').disabled = false; $('play').textContent = 'Spielen'; const info = { calls: 0, triangles: 0 };
renderer.setAnimationLoop(now => {
  if (E.bildrate && now - last < 1000 / E.bildrate - 2) return; const roh = (now - last) / 1000, dt = Math.min(.05, roh); last = now; if (!window.__manual) { tick(dt); Object.assign(info, GR.rendern(scene, camera)); } fr++; ft += roh; if (ft > 1) { const v = fr / ft; $('fps').textContent = E.fps ? Math.round(v) + ' FPS' : ''; window.__fps = v; if (document.hasFocus() && !window.__manual && ft < 2) GR.messen(v); fr = 0; ft = 0; }
});
window.__game = { BK, BU, WO, LT, FU, sitzen, aufstehen, advance, schritt, get player() { return player; }, R13, AH, RW, NJ, STREU, UMWELT, HS, autos, E, BA, SK, ST, einsteigen, GR, ES, KA, MN, P, info, beginne, abbrechen, schliesse, camera, get ergebnis() { return offen; }, TON, INV, VK, walkers, karteAn, wurf, S, K, W, tick, start, use, near, AUF, autos, einaus, MD, RO, rolleSetzen, target, renderer, render: () => GR.rendern(scene, camera), state: () => ({ mission: mi?.id, step, geld: S.geld, dinge: S.dinge, zahl: Object.fromEntries(Object.entries(KA.Z.missionen).map(([k, v]) => [k, v.n])), talk: !!talk, status: AUF.status() }) };
