// Spielmodi für den Mehrspieler: „Heißer Brezelwagen“ und „Räuber und Gendarm“. Wer den Raum leitet, wertet aus. Alle kennen den Stand, darum kann jeder die Leitung übernehmen.
import * as THREE from 'three';
import { AUTOS } from './figuren.js';
import { acker } from './acker.js';
const $ = id => document.getElementById(id), el = (t, k, x) => { const e = document.createElement(t); if (k) e.className = k; if (x != null) e.textContent = x; return e; };
const BEUTE = ['baecker', 'volksbank', 'sparkasse', 'leopold', 'pizzeria', 'kirche'], NOETIG = 4, ZIEL = 90, uhr = t => { t = Math.max(0, Math.ceil(t)); return (t / 60 | 0) + ':' + String(t % 60).padStart(2, '0'); };

export function modi({ MP, scene, W, S, TON, orte, autos, toast, setzen, aussteigen, spieler, abbrechen, hud }) {
  let Z = null, nr = 0, sendT = 0, seitT = 0, schutz = 0, war = 0, fern = {}, letzterStand = '';
  const leitet = () => MP.an && MP.ich === MP.leiter, alle = () => [MP.ich, ...MP.M.keys()], name = id => +id === MP.ich ? MP.name : MP.M.get(+id)?.name || '?', H = MP.hoerer;
  const ort = id => { if (id === MP.ich) return { x: S.x, z: S.z, auto: S.auto || S.sitz?.mit || null, v: S.auto ? Math.abs(S.auto.v) : S.speed || 0 }; const m = MP.M.get(+id); return m?.da ? { x: m.x, z: m.z, auto: m.wagen || m.mit, v: Math.abs(m.wagen ? m.wagen.v : 0) } : null; };
  const frei = (x, z, r = 4) => W.freeNear(x + (Math.random() - .5) * r * 2, z + (Math.random() - .5) * r * 2, .5), fahrer = g => S.auto === g ? MP.ich : g?.fremd || 0;

  const F = acker({ MP, scene, W, S, TON, orte, autos, toast, setzen, aussteigen, ort, name });

  // Zeichen in der Welt: Lichtsäule mit Ring, für den Wagen eine schwebende Brezel
  const saeule = f => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: f, transparent: true, opacity: .22, depthWrite: false, side: 2, blending: THREE.AdditiveBlending }), s = new THREE.Mesh(new THREE.CylinderGeometry(.8, .8, 26, 20, 1, true), m), r = new THREE.Mesh(new THREE.TorusGeometry(1.1, .07, 8, 32), new THREE.MeshBasicMaterial({ color: f })); s.position.y = 13; r.rotation.x = Math.PI / 2; r.position.y = .12; g.add(s, r); g.visible = false; scene.add(g); return g; };
  const beute = Array.from({ length: 5 }, () => { const g = saeule('#ffc531'), gold = new THREE.MeshStandardMaterial({ color: '#8a6238', roughness: .95 }), s = new THREE.Mesh(new THREE.SphereGeometry(.34, 18, 14), gold), k = new THREE.Mesh(new THREE.CylinderGeometry(.1, .2, .22, 12), gold); s.scale.set(1, .95, 1); s.position.y = .33; k.position.y = .7; g.add(s, k); s.castShadow = true; return g; }), versteck = saeule('#5cc8ff');
  const brezel = new THREE.Group(); { const c = new THREE.CatmullRomCurve3([[-.12, -.42], [.3, .02], [.52, .3], [.3, .5], [0, .22], [-.3, .5], [-.52, .3], [-.3, .02], [.12, -.42]].map(([x, y]) => new THREE.Vector3(x, y, 0))); brezel.add(new THREE.Mesh(new THREE.TubeGeometry(c, 60, .085, 10), new THREE.MeshStandardMaterial({ color: '#c97a2b', roughness: .4, emissive: '#ff9a2e', emissiveIntensity: .5 }))); brezel.visible = false; scene.add(brezel); }

  // ---------- Start ----------
  function starten(art) {
    if (!leitet()) return toast('Nur wer den Raum leitet, startet ein Spiel'); const L = alle(); if (L.length < 2) return toast('Dafür braucht ihr mindestens zwei Spieler'); nr = Date.now() % 1e9;
    if (F.ist(art)) { setze(F.neu(art, L, nr)); return senden(); }
    if (art === 'wagen') { const g = autos.filter(g => g.nid && g.wagen && !AUTOS[g.typ].offen && !g.fremd && g !== S.auto && !['feuerwehr', 'polizei', '45er'].includes(g.typ)).sort((a, b) => Math.hypot(a.position.x - S.x, a.position.z - S.z) - Math.hypot(b.position.x - S.x, b.position.z - S.z))[0]; if (!g) return toast('Kein freies Auto in der Nähe'); setze({ art, nr, t: 300, nid: g.nid, a: [g.typ, g.farbe, g.position.x, g.position.z, g.rotation.y], P: Object.fromEntries(L.map(i => [i, 0])) }); }
    else { const M = [...L].sort(() => Math.random() - .5), n = Math.max(1, Math.round(M.length / 3)), B = [...BEUTE].sort(() => Math.random() - .5).slice(0, 5); setze({ art, nr, t: 420, R: Object.fromEntries(M.map((i, k) => [i, k < n ? 'p' : 'r'])), B: B.map(o => [...orte[o].pos, 0, 0]), H: {} }); }
    senden();
  }
  const senden = () => MP.sende('spiel', { Z });
  // Neuer Stand, eigener oder empfangener
  function setze(n) {
    const neu = n && n.nr !== Z?.nr, alt = Z; Z = n; if (!n) return raeumen(alt); if (neu) { if (F.ist(alt?.art)) F.raeumen(alt.nr); fern = {}; war = 0; abbrechen(); if (S.zug) return; beginn(); }
    if (n.ende && !alt?.ende) schluss(); if (n.art === 'raub') { const h = n.H[MP.ich] > 0; if (h && !war) { const [x, z] = orte.rathaus.pos; if (S.auto || S.sitz) aussteigen(); setzen(...frei(x, z, 1.5)); toast('Geschnappt! Kurze Pause am Rathaus'); TON.spiel('bremse', { v: .3 }); } if (!h && war) toast('Du bist wieder frei'); war = h; }
  }
  function beginn() {
    TON.spiel('stern', { v: .7 }); if (F.ist(Z.art)) return F.beginn(Z); if (Z.art === 'wagen') { MP.holAuto(Z.nid, ...Z.a); toast('Heißer Brezelwagen! Wer ihn 90 Sekunden fährt, gewinnt.'); const g = MP.NID.get(Z.nid); if (g && Math.hypot(g.position.x - S.x, g.position.z - S.z) > 60) { if (S.auto || S.sitz) aussteigen(); setzen(...frei(g.position.x, g.position.z, 14)); } }
    else { const p = Z.R[MP.ich] === 'p'; if (S.auto || S.sitz) aussteigen(); setzen(...frei(...orte[p ? 'dorfplatz' : 'muehle'].pos, 5)); toast(p ? 'Du bist Gendarm: Komm den Räubern ganz nah, um sie zu schnappen!' : 'Du bist Räuber: Holt 4 Säcke und bringt sie zur Mühle!'); }
  }
  function schluss() { const g = Z.ende, ich = F.ist(Z.art) ? F.gewonnen(Z) : Z.art === 'raub' ? Z.R[MP.ich] === g : +g === MP.ich; toast(F.ist(Z.art) ? F.sieger(Z) : Z.art === 'raub' ? g === 'r' ? 'Die Räuber gewinnen!' : 'Die Gendarmen gewinnen!' : g === 'keiner' ? 'Niemand hat gewonnen' : `${name(g)} gewinnt den Brezelwagen!`); if (ich) { S.geld += 25; hud(); TON.spiel('stern', { v: .8 }); } }
  function raeumen(alt) { if (F.ist(alt?.art)) F.raeumen(alt.nr); for (const g of [...beute, versteck, brezel]) g.visible = false; $('mp').hidden = true; document.body.classList.remove('modus'); for (const m of MP.M.values()) { m.versteckt = false; m.sicht = 160; } war = 0; }

  // ---------- Auswertung, nur beim Leiter ----------
  function werten(dt) {
    if (Z.ende) { if ((Z.t -= dt) <= 0) { MP.sende('spiel', { Z: null }); setze(null); } return; }
    if (F.ist(Z.art)) return F.werten(Z, dt, beende, senden);
    if (Z.art === 'wagen') { const f = fahrer(MP.NID.get(Z.nid)); if (f && Z.P[f] != null) { Z.P[f] += dt; if (Z.P[f] >= ZIEL) return beende(f); } if (Z.t <= 0) { const b = Object.entries(Z.P).sort((a, b) => b[1] - a[1])[0]; beende(b?.[1] > 0 ? b[0] : 'keiner'); } return; }
    const [vx, vz] = orte.muehle.pos, P = Object.entries(Z.R).filter(([, r]) => r === 'p').map(([i]) => ort(+i)).filter(Boolean);
    for (const i in Z.H) { Z.H[i] -= dt; if (Z.H[i] <= -5) delete Z.H[i]; }
    for (const [i, r] of Object.entries(Z.R)) {
      if (r !== 'r' || Z.H[i] > 0) continue; const o = ort(+i); if (!o) continue; const sack = Z.B.find(b => b[2] === 1 && b[3] === +i);
      // Schnappen: ein Gendarm bleibt kurz ganz nah dran. Nach der Haft fünf Sekunden Schonzeit
      const nah = Z.H[i] == null && P.some(p => Math.hypot(p.x - o.x, p.z - o.z) < (p.auto || o.auto ? 4 : 2.4)); fern[i] = nah ? (fern[i] || 0) + dt : 0;
      if (fern[i] > .7) { fern[i] = 0; Z.H[i] = 20; if (sack) { sack[2] = sack[3] = 0; } senden(); setze({ ...Z }); continue; }
      if (sack) { if (Math.hypot(o.x - vx, o.z - vz) < 5) { sack[2] = 2; sack[3] = 0; senden(); } } else if (!o.auto) { const b = Z.B.find(b => !b[2] && Math.hypot(b[0] - o.x, b[1] - o.z) < 2.4); if (b) { b[2] = 1; b[3] = +i; senden(); } }
    }
    if (Z.B.filter(b => b[2] === 2).length >= NOETIG) beende('r'); else if (Z.t <= 0) beende('p');
  }
  function beende(g) { setze({ ...Z, ende: String(g), t: 9 }); senden(); }

  function zeigen(dt) {
    seitT += dt; const ich = MP.ich, F_ = $('mp'); if (F.ist(Z.art)) { F.zeigen(Z, dt, leitet()); F_.hidden = false; document.body.classList.add('modus'); return; }
    if (Z.art === 'wagen') { const g = MP.NID.get(Z.nid), f = fahrer(g); brezel.visible = !!g && !Z.ende; if (g) { brezel.position.set(g.position.x, g.position.y + 2.7 + Math.sin(seitT * 2.4) * .12, g.position.z); brezel.rotation.y += dt * 1.6; }
      const s = [uhr(Z.t), f, ...Object.values(Z.P).map(v => v | 0), Z.ende].join(); if (s !== letzterStand) { letzterStand = s; F_.replaceChildren(el('b', '', 'Heißer Brezelwagen'), el('span', '', Z.ende ? 'Vorbei' : `Noch ${uhr(Z.t)}. ${f ? f === ich ? 'Du fährst, halt durch!' : name(f) + ' fährt' : 'Der Wagen steht frei'}`), ...Object.entries(Z.P).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([i, v]) => { const d = el('div'), n = el('span', '', name(i)); n.style.color = MP.farbeVon(+i); d.append(n, el('span', '', `${v | 0} / ${ZIEL} s`)); return d; })); }
    } else { const p = Z.R[ich] === 'p', ge = Z.B.filter(b => b[2] === 2).length, mein = Z.B.some(b => b[2] === 1 && b[3] === ich);
      Z.B.forEach((b, i) => { const g = beute[i]; g.visible = b[2] === 0 && !Z.ende; if (g.visible) g.position.set(b[0], W.groundH(b[0], b[1]), b[1]); }); { const [x, z] = orte.muehle.pos; versteck.visible = !p && !Z.ende; versteck.position.set(x, W.groundH(x, z), z); }
      for (const m of MP.M.values()) { const gegner = Z.R[m.id] !== Z.R[ich], traegt = Z.B.some(b => b[2] === 1 && b[3] === m.id); m.versteckt = gegner && !traegt && Math.hypot(m.x - S.x, m.z - S.z) > 45; }
      if (Z.H[ich] > 0) { const [x, z] = orte.rathaus.pos, d = Math.hypot(S.x - x, S.z - z); if (d > 6) { S.x = x + (S.x - x) / d * 5.8; S.z = z + (S.z - z) / d * 5.8; if (S.auto) aussteigen(); } }
      const s = [uhr(Z.t), ge, mein, Math.ceil(Z.H[ich] || 0), Z.ende].join(); if (s !== letzterStand) { letzterStand = s; F_.replaceChildren(el('b', '', 'Räuber und Gendarm'), el('span', '', Z.ende ? 'Vorbei' : Z.H[ich] > 0 ? `Gefangen, noch ${Math.ceil(Z.H[ich])} s` : p ? 'Du bist Gendarm. Schnapp die Räuber!' : mein ? 'Bring den Sack zur Mühle!' : 'Du bist Räuber. Hol einen Sack!'), ...[['Zeit', uhr(Z.t)], ['Gesicherte Säcke', `${ge} von ${NOETIG}`], ['Gendarmen', Object.entries(Z.R).filter(([, r]) => r === 'p').map(([i]) => name(i)).join(', ')]].map(([a, b]) => { const d = el('div'); d.append(el('span', '', a), el('span', '', b)); return d; })); }
    }
    F_.hidden = false; document.body.classList.add('modus');
  }

  // ---------- Anschluss an den Raum ----------
  H.tick = dt => { schutz += S.auto && S.auto.nid === Z?.nid ? dt : -schutz; if (!Z) return; if (leitet()) { if (!Z.ende) Z.t -= dt; werten(dt); if (Z && (sendT += dt) > (Z.art === 'ball' ? .09 : .5)) { sendT = 0; senden(); } } else if (!Z.ende) Z.t -= dt; if (Z) zeigen(dt); };
  const gueltig = z => z === null || z && typeof z === 'object' && Number.isFinite(z.t) && Number.isFinite(z.nr) && (F.ist(z.art) ? F.gueltig(z) : z.art === 'wagen' ? typeof z.nid === 'string' && z.P && typeof z.P === 'object' && Array.isArray(z.a) : z.art === 'raub' && z.R && typeof z.R === 'object' && z.H && typeof z.H === 'object' && Array.isArray(z.B) && z.B.length === 5 && z.B.every(b => Array.isArray(b) && b.every(Number.isFinite)));
  H.nachricht = (m, q) => {
    if (m.t === 'spiel' && m.von === MP.leiter && gueltig(m.Z)) return setze(m.Z);
    if (m.t === 'stoss') { if (F.ist(Z?.art)) F.stoss(m); return; }
    if (m.t === 'greif') { const g = S.auto, warum = !g || g.nid !== Z?.nid ? 'Zu spät' : Math.abs(g.v) > 6 ? 'Zu schnell, bring ihn zum Stehen!' : schutz < 4 ? 'Noch geschützt' : ''; if (warum) return MP.sende('nein', { an: m.von, x: warum }); aussteigen(); MP.sende('gib', { an: m.von }); toast(`${q.name} hat dir den Brezelwagen abgenommen!`); return; }
    if (m.t === 'nein') return toast(String(m.x).slice(0, 60));
    if (m.t === 'gib') { const g = MP.NID.get(Z?.nid); if (!g || S.auto) return; q.wagen = null; g.fremd = 0; g.v = 0; S.auto = g; S.yaw = g.rotation.y; toast('Du hast den Brezelwagen!'); TON.spiel('tuer', { v: .7 }); }
  };
  H.greift = g => { if (Z?.art !== 'wagen' || Z.ende || g.nid !== Z.nid) return false; MP.sende('greif', { an: g.fremd }); return true; };
  H.greiftText = g => Z?.art === 'wagen' && !Z.ende && g.nid === Z.nid ? 'F  Den Brezelwagen abnehmen' : '';
  H.weg = id => { if (!Z || !leitet()) return; if (F.ist(Z.art)) { if (F.fort(Z, id)) beende(Z.art === 'acker' ? Object.keys(Z.R)[0] || 'keiner' : Object.values(Z.R)[0] ?? 'keiner'); return; } if (Z.P) delete Z.P[id]; if (Z.R) { delete Z.R[id]; delete Z.H[id]; Z.B.forEach(b => { if (b[3] === id) b[2] = b[3] = 0; }); const r = Object.values(Z.R); if (!Z.ende && (!r.includes('p') || !r.includes('r'))) beende(r[0] || 'keiner'); } };
  H.neu = id => { if (Z && leitet()) { if (F.ist(Z.art)) { F.dazu(Z, id); return senden(); } if (Z.P) Z.P[id] = 0; if (Z.R) Z.R[id] = 'r'; senden(); } };
  H.ende = () => { const alt = Z; Z = null; raeumen(alt); };
  H.menue = () => { const g = el('div', 'modi'); for (const [a, n, t] of [['wagen', 'Heißer Brezelwagen', 'Wer den Wagen zuerst 90 Sekunden fährt, gewinnt. Bringt ihn zum Stehen und nehmt ihn mit F ab.'], ['raub', 'Räuber und Gendarm', 'Räuber bringen 4 Säcke zur Mühle, Gendarmen schnappen sie vorher.'], ['ball', 'Traktor-Fußball', 'Zwei Mannschaften, ein riesiger Ball. Wer zuerst fünf Tore hat, gewinnt.'], ['acker', 'Letzter auf dem Acker', 'Schubst die anderen Traktoren aus dem Kreis, der immer kleiner wird.']]) { const b = el('button'); b.append(el('b', '', n), el('small', '', t)); b.disabled = !leitet() || MP.M.size < 1; b.onclick = () => { starten(a); MP.malen(); $('play').click(); }; g.append(b); } const E = [el('h3', '', leitet() ? 'Spiel starten' : 'Spiele startet, wer den Raum leitet'), g]; if (Z && leitet()) { const b = el('button', '', 'Laufendes Spiel beenden'); b.onclick = () => { MP.sende('spiel', { Z: null }); setze(null); MP.malen(); }; E.push(b); } return E; };
  function karte(P, c) { if (!Z || Z.ende || F.ist(Z.art)) return; const q = (x, z, f) => { const [a, b] = P(x, z); c.fillStyle = f; c.strokeStyle = '#10181a'; c.lineWidth = 2; c.beginPath(); c.rect(a - 6, b - 6, 12, 12); c.fill(); c.stroke(); }; if (Z.art === 'wagen') { const g = MP.NID.get(Z.nid); if (g) q(g.position.x, g.position.z, '#ff9a2e'); } else { Z.B.forEach(b => !b[2] && q(b[0], b[1], '#ffe08a')); if (Z.R[MP.ich] === 'r') q(...orte.muehle.pos, '#5cc8ff'); } }
  void spieler;
  return { starten, karte, get Z() { return Z; } };
}
