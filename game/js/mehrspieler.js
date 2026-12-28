// Mehrspieler: Raum mit Code, Mitspieler zu Fuß und im Auto, Mitfahren, Chat. Jeder rechnet seine eigene Figur, die anderen werden 0,12 s versetzt weich nachgeführt.
import * as THREE from 'three';
import { person, AUTOS, LEUTE } from './figuren.js';
const VERSION = 1, STANDARD = 'wss://altingen-mehrspieler.aurelwidmaier.workers.dev', ZEICHEN = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', VERSATZ = 120;
const $ = id => document.getElementById(id), el = (t, k, x) => { const e = document.createElement(t); if (k) e.className = k; if (x != null) e.textContent = x; return e; };
const FARBEN = ['#ffc531', '#5cc8ff', '#ff7a6b', '#7be07b', '#d79bff', '#ff9ecb', '#ffa64d', '#8df0dc'], zahl = (v, m = 1e5) => Number.isFinite(v) && Math.abs(v) <= m, rund = v => Math.round(v * 100) / 100;
const FARBE = /^#[0-9a-f]{6}$/i, GRUND = { unbekannt: 'Diesen Raum gibt es nicht. Stimmt der Code?', belegt: 'Der Code ist schon vergeben, versuch es noch einmal.', voll: 'Der Raum ist voll (16 Spieler).', version: 'Eure Spielversionen passen nicht zusammen. Beide das Spiel neu starten.' };
const winkel = (a, b, f) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * f; };

export function mehrspieler({ scene, W, S, BA, KA, ES, GR, TON, HS, autos, neuesAuto, toast, spieler, aussehen, aussteigen, mission }) {
  let ws = null, ich = 0, leiter = 0, raum = '', sendT = 0, ruheT = 0, weltT = 0, bildT = 0, bild = '', zuletzt = '', nummer = 0, eigene = null, wieder = 0, gewollt = false, winkT = 0;
  const M = new Map(), NID = new Map(), hoerer = {}, name = () => { try { return localStorage.getItem('altingen.name') || ''; } catch { return ''; } };
  autos.forEach((g, i) => { if (!g.besitz) { g.nid = 'a' + i; g.fest_ = true; NID.set(g.nid, g); } });
  const an = () => !!ws && ich > 0, sende = (t, m = {}) => { if (an() && ws.readyState === 1) ws.send(JSON.stringify({ t, ...m })); };
  const farbeVon = id => FARBEN[[ich, ...M.keys()].sort((a, b) => a - b).indexOf(id) % FARBEN.length] || '#fff';

  // Namensschild mit Sprechblase
  function schild(m) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), zeilen = []; const f = '600 34px "Segoe UI",sans-serif'; g.font = f; if (m.sagt) { let z = ''; for (const w of m.sagt.split(' ')) { if (g.measureText(z + ' ' + w).width > 440 && z) { zeilen.push(z); z = w; } else z = z ? z + ' ' + w : w; } zeilen.push(z); }
    const b = Math.min(500, Math.max(g.measureText(m.name).width + 30, ...zeilen.map(z => g.measureText(z).width + 40))), h = zeilen.length * 42 + (zeilen.length ? 26 : 0); c.width = Math.ceil(b); c.height = h + 50; g.font = f; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (h) { g.fillStyle = '#f8f6ec'; g.beginPath(); g.roundRect(2, 2, b - 4, h - 14, 14); g.fill(); g.beginPath(); g.moveTo(b / 2 - 11, h - 13); g.lineTo(b / 2, h - 1); g.lineTo(b / 2 + 11, h - 13); g.fill(); g.fillStyle = '#1b2a28'; zeilen.forEach((z, i) => g.fillText(z, b / 2, 25 + i * 42, b - 20)); }
    g.lineWidth = 7; g.strokeStyle = '#10181a'; g.lineJoin = 'round'; g.strokeText(m.name, b / 2, h + 25); g.fillStyle = farbeVon(m.id); g.fillText(m.name, b / 2, h + 25);
    const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.generateMipmaps = false; x.minFilter = THREE.LinearFilter; m.schild.material.map?.dispose(); m.schild.material.map = x; m.schild.material.needsUpdate = true; m.schild.scale.set(c.width / 210, c.height / 210, 1); m.schild.center.set(.5, 0);
  }
  // Aussehen der anderen: nur bekannte Felder mit geprüften Werten
  const pruefBild = b => { const o = {}; if (!b || typeof b !== 'object') return o; if (LEUTE.includes(b.wer)) o.wer = b.wer; for (const k of ['hair', 'top', 'apron', 'krawatte', 'helm']) if (FARBE.test(b[k])) o[k] = b[k]; if (['schieber', 'polizei', 'helm', 'maske'].includes(b.hut)) o.hut = b.hut; if (b.zopf === true) o.zopf = true; return o; };
  function anziehen(m, b) { const alt = m.fig; m.fig = person(pruefBild(b)); if (alt) { m.fig.position.copy(alt.position); m.fig.rotation.copy(alt.rotation); scene.remove(alt); } scene.add(m.fig); m.fig.visible = m.da; }
  function dazu(id, n) { if (M.has(id) || !Number.isInteger(id)) return; const m = { id, name: String(n).slice(0, 16), P: [], da: false, fig: null, wagen: null, schild: new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, sizeAttenuation: true })) }; M.set(id, m); m.schild.visible = false; scene.add(m.schild); anziehen(m, null); for (const q of M.values()) schild(q); malen(); }
  function frei(m) { const g = m.wagen; m.wagen = null; if (!g) return; g.fremd = 0; g.v = 0; g.sirene = g.bremst = false; g.home = [g.position.x, g.position.z, g.rotation.y]; if (S.sitz?.mit === g) aussteigen(); }
  function fort(id) { const m = M.get(id); if (!m) return; frei(m); scene.remove(m.fig, m.schild); m.schild.material.map?.dispose(); m.schild.material.dispose(); M.delete(id); malen(); return m; }

  // ---------- Verbindung ----------
  function verbinde(code, neu) {
    gewollt = true; raum = code; sag('Verbinde …'); const n = name() || 'Gast', nb = btoa(String.fromCharCode(...new TextEncoder().encode(n))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), server = new URLSearchParams(location.search).get('server') || STANDARD;
    let w; try { w = new WebSocket(`${server}/raum/${code}?v=${VERSION}&name=${nb}${neu ? '&neu=1' : ''}`); } catch { return sag('Der Server ist nicht erreichbar.'); } ws = w; const zeit = setTimeout(() => { if (ws === w && !ich) w.close(); }, 9000);
    w.onmessage = e => { if (ws !== w) return; let m; try { m = JSON.parse(e.data); } catch { return; } try { lies(m); } catch (f) { console.warn('Nachricht verworfen', f); } };
    w.onclose = () => { clearTimeout(zeit); if (ws !== w) return; const war = ich; ws = null; aufraeumen(); if (war && gewollt && wieder < 4) { wieder++; sag('Verbindung verloren, neuer Versuch …'); toast('Verbindung verloren, neuer Versuch …'); setTimeout(() => { if (gewollt && !ws) verbinde(raum, false); }, 1200 * wieder); } else if (gewollt) { gewollt = false; sag(war ? 'Verbindung verloren.' : $('mpinfo')?.textContent.startsWith('Verbinde') ? 'Der Server ist nicht erreichbar. Hast du Internet? Ist das Tageslimit erreicht, geht es morgen wieder.' : $('mpinfo')?.textContent); malen(); } };
  }
  function aufraeumen() { ich = 0; leiter = 0; for (const id of [...M.keys()]) fort(id); if (S.sitz?.mit) aussteigen(); for (const [n, g] of NID) if (!g.fest_) { NID.delete(n); g.nid = null; if (g.fremdling && g !== S.auto) { autos.splice(autos.indexOf(g), 1); scene.remove(g); } g.fremdling = false; } if (eigene) { ES.setze('tageszeit', eigene[0]); ES.setze('wetter', eigene[1]); GR.anwenden(); eigene = null; } hoerer.ende?.(); $('mp').hidden = true; malen(); }
  function verlassen() { gewollt = false; const w = ws; ws = null; w?.close(); aufraeumen(); sag(''); }
  function lies(m) {
    if (m.t === 'fehler') { gewollt = false; const g = GRUND[m.grund] || 'Das hat nicht geklappt.', w = ws; ws = null; w.close(); sag(g); malen(); return; }
    if (m.t === 'da') { ich = m.id; leiter = m.leiter; wieder = 0; bild = zuletzt = ''; for (const a of m.alle) dazu(a.id, a.name); sag(''); toast(`Raum ${raum}: ${M.size ? M.size === 1 ? '1 Mitspieler ist' : M.size + ' Mitspieler sind' : 'noch niemand'} da`); malen(); return; }
    if (m.t === 'neu') { dazu(m.id, m.name); toast(`${m.name} ist dabei`); bild = ''; TON.spiel('stern', { v: .35 }); if (ich === leiter) { welt(m.id); const L = autos.filter(g => g.nid && !g.fremd && g !== S.auto && (!g.fest_ || g.bewegt)).slice(0, 60).map(lage); if (L.length) sende('autos', { an: m.id, L }); } hoerer.neu?.(m.id); return; }
    if (m.t === 'weg') { const q = fort(m.id); if (q) toast(`${q.name} ist gegangen`); hoerer.weg?.(m.id); return; }
    if (m.t === 'leiter') { leiter = m.id; if (leiter === ich) toast('Du leitest jetzt den Raum'); malen(); return; }
    const q = M.get(m.von); if (!q) return;
    if (m.t === 's') return stand(q, m.z);
    if (m.t === 'bild') return anziehen(q, m.b);
    if (m.t === 'sagt') { q.sagt = String(m.x || '').slice(0, 120); q.sagtT = 7; schild(q); zeile(q.name, q.sagt, farbeVon(q.id)); return; }
    if (m.t === 'winkt') { q.winkT = 2.6; return; }
    if (m.t === 'hupe') { const g = q.wagen; if (g) TON.spiel(g.typ === 'fahrrad' ? 'ladenglocke' : 'hupe', { v: .6, x: g.position.x, z: g.position.z, reich: 120, echo: true }); return; }
    if (m.t === 'park') return parke(m.L);
    if (m.t === 'autos' && m.von === leiter && Array.isArray(m.L)) return m.L.slice(0, 60).forEach(parke);
    if (m.t === 'welt' && m.von === leiter) { eigene ||= [ES.E.tageszeit, ES.E.wetter]; const neu = ES.E.tageszeit !== m.tag || ES.E.wetter !== m.wetter; if (['morgen', 'vormittag', 'abend', 'nacht', 'lauf'].includes(m.tag)) ES.E.tageszeit = m.tag; if (['klar', 'wolkig', 'regen', 'nebel'].includes(m.wetter)) ES.E.wetter = m.wetter; if (neu) GR.anwenden(); if (m.tag === 'lauf' && zahl(m.std, 24) && Math.abs(GR.stunde - m.std) > .05) GR.stunde = m.std; return; }
    if (m.t === 'zug') { const Z = BA.Z; if (Z.fahrer || !zahl(m.s) || !zahl(m.v, 60)) return; if (Math.abs(Z.s - m.s) > 6) Z.s = m.s; else Z.s += (m.s - Z.s) * .35; Z.v = m.v; for (const k of ['dir', 'ziel', 'halt', 'tuer', 'seite']) if (zahl(m[k], 1e4)) Z[k] = m[k]; return; }
    hoerer.nachricht?.(m, q);
  }

  // ---------- Zustände ----------
  const lage = g => [g.nid, g.typ, g.farbe || '#33373b', rund(g.position.x), rund(g.position.z), rund(g.rotation.y)];
  function holAuto(nid, typ, farbe, x, z, r) { let g = NID.get(nid); if (g) return g; if (typeof nid !== 'string' || nid.length > 24 || !Object.hasOwn(AUTOS, typ) || NID.size > 220) return null; g = neuesAuto(typ, FARBE.test(farbe) ? farbe : '#33373b', x, z, r); g.nid = nid; g.fremdling = true; NID.set(nid, g); return g; }
  function parke(L) { if (!Array.isArray(L) || !L.slice(3, 6).every(v => zahl(v))) return; const g = holAuto(...L); if (!g || g === S.auto) return; g.position.set(L[3], W.groundH(L[3], L[4]), L[4]); g.rotation.set(0, L[5], AUTOS[g.typ].offen ? .1 : 0); g.v = 0; g.bewegt = true; g.home = [L[3], L[4], L[5]]; }
  function stand(m, z) {
    if (!Array.isArray(z) || !z.slice(0, 6).every(v => zahl(v))) return; const w = z[6], jetzt = performance.now(); m.P.push({ t: jetzt, z }); while (m.P.length > 12) m.P.shift(); m.letzt = jetzt; m.schalter = z[5];
    if (Array.isArray(w) && w.slice(3, 11).every(v => zahl(v))) { const g = holAuto(w[0], w[1], w[2], z[0], z[2], z[3]); if (g && g !== m.wagen) { frei(m); if (g === S.auto) { if (m.id > ich) return; toast(`${m.name} war schneller am Steuer`); aussteigen(true); } if (g.fremd && g.fremd !== m.id) { const a = M.get(g.fremd); if (a) a.wagen = null; } m.wagen = g; g.fremd = m.id; g.bewegt = true; m.P.splice(0, m.P.length - 1); } } else if (m.wagen) { const g = m.wagen; frei(m); g.rotation.x = 0; g.rotation.z = AUTOS[g.typ].offen ? .1 : 0; }
    m.mit = typeof z[7] === 'string' ? NID.get(z[7]) || null : null;
  }
  function eigenerStand() {
    const p = spieler(), g = S.auto; if (g && !g.nid) { g.nid = `${ich}-${++nummer}`; NID.set(g.nid, g); } if (g) g.bewegt = true;
    const s = (S.sitz || g ? 1 : 0) | (!S.playing ? 4 : 0) | (BA.Z.fahrer ? 8 : 0) | (S.zug ? 16 : 0); let z = g ? [g.position.x, g.position.y, g.position.z, g.rotation.y, g.v, s, [g.nid, g.typ, g.farbe || '#33373b', g.v, g.steer || 0, g.rotation.x, g.rotation.z, (g.sirene ? 1 : 0) | (g.bremst_ ? 2 : 0), g.w || 0, 0, 0]] : [p.position.x, p.position.y, p.position.z, p.rotation.y, S.speed || 0, s, 0, S.sitz?.mit?.nid || 0];
    return z.map(v => typeof v === 'number' ? rund(v) : Array.isArray(v) ? v.map(q => typeof q === 'number' ? Math.round(q * 1000) / 1000 : q) : v);
  }
  let vorher = null; const welt = anId => { sende('welt', { ...(anId ? { an: anId } : {}), tag: ES.E.tageszeit, wetter: GR.himmelArt, std: rund(GR.stunde) }); };
  function tick(dt) {
    if (winkT > 0) { winkT -= dt; const p = spieler(); p.art = winkT > 0 && !S.speed ? 'wink' : null; }
    if (!an()) return; const jetzt = performance.now();
    // Eigene Bewegung: 15-mal in der Sekunde, im Stand seltener
    sendT += dt; ruheT += dt; if (sendT > 1 / 15.5) { sendT = 0; if (vorher && vorher !== S.auto && !vorher.fremd && vorher.nid) sende('park', { L: lage(vorher) }); vorher = S.auto; const z = JSON.stringify(eigenerStand()); if (z !== zuletzt || ruheT > 1.5) { zuletzt = z; ruheT = 0; sende('s', { z: JSON.parse(z) }); } }
    if ((bildT += dt) > 1) { bildT = 0; const b = JSON.stringify(aussehen()); if (b !== bild) { bild = b; sende('bild', { b: JSON.parse(b) }); } }
    if ((weltT += dt) > .5) { weltT = 0; if (ich === leiter && (nummer_ = (nummer_ + 1) % 10) === 0) welt(); const fremderFahrer = [...M.values()].some(m => m.schalter & 8); if (BA.Z.fahrer || ich === leiter && !fremderFahrer) { const Z = BA.Z; sende('zug', { s: rund(Z.s), v: rund(Z.v), dir: Z.dir, ziel: Z.ziel, halt: rund(+Z.halt || 0), tuer: rund(+Z.tuer || 0), seite: Z.seite }); } }
    for (const m of M.values()) {
      if (!m.P.length) continue; const T = jetzt - VERSATZ; while (m.P.length > 2 && m.P[1].t <= T) m.P.shift(); const a = m.P[0], b = m.P[1] || a, f = b.t > a.t ? Math.max(0, Math.min(1.35, (T - a.t) / Math.max(30, b.t - a.t))) : 0, z = i => a.z[i] + (b.z[i] - a.z[i]) * f, weit = Math.hypot(b.z[0] - a.z[0], b.z[2] - a.z[2]) > 25; const x = weit ? b.z[0] : z(0), y = weit ? b.z[1] : z(1), q = weit ? b.z[2] : z(2), r = winkel(a.z[3], b.z[3], Math.min(1, f)), F = m.fig, g = m.wagen;
      if (!m.da) { m.da = true; F.visible = m.schild.visible = true; }
      if (g) { const u = a.z[6], v = b.z[6]; g.position.set(x, y, q); if (Array.isArray(u) && Array.isArray(v)) { g.v = u[3] + (v[3] - u[3]) * Math.min(1, f); g.steer = u[4] + (v[4] - u[4]) * Math.min(1, f); g.rotation.order = 'YXZ'; g.rotation.set(u[5] + (v[5] - u[5]) * Math.min(1, f), r, u[6] + (v[6] - u[6]) * Math.min(1, f)); g.sirene = !!(v[7] & 1); g.bremst = !!(v[7] & 2); } const o = AUTOS[g.typ]; if (o.offen) { F.visible = true; F.reiten(g, dt); } else { F.visible = g.typ === '45er'; F.sit = true; F.position.copy(g.position); F.rotation.y = r; if (F.visible) F.animate(dt, 0); } }
      else { if (F.rotation.x || F.rotation.z) F.absteigen(); F.sit = !!(a.z[5] & 1); F.visible = !m.mit; F.position.set(x, y, q); F.rotation.y = r; m.winkT = Math.max(0, (m.winkT || 0) - dt); F.art = m.winkT ? 'wink' : a.z[5] & 4 ? 'tel' : null; const v = z(4); F.neige = v > 5 ? .12 : 0; F.animate(dt, F.sit ? 0 : v); }
      if (m.sagtT > 0 && (m.sagtT -= dt) <= 0) { m.sagt = ''; schild(m); }
      const d = Math.hypot(x - S.x, q - S.z), drin = !!HS.zone(x, q) !== !!HS.zone(S.x, S.z) && d > 9; m.x = x; m.y = y; m.z = q; m.schild.position.set(x, y + (g ? g.typ === 'feuerwehr' ? 3.7 : AUTOS[g.typ].offen ? 2.15 : 1.95 : m.mit ? 2.6 : F.sit ? 1.6 : 2.02), q); m.schild.visible = !drin && !m.versteckt && d < (m.sicht || 160) && Math.abs(y - S.y) < 40; const k = Math.max(1.35, d / 6.5), s = m.schild.material.map?.image; if (s) m.schild.scale.set(s.width / 210 * k, s.height / 210 * k, 1);
    }
    if (S.sitz?.mit) platz(S.sitz);
    hoerer.tick?.(dt);
  }
  let nummer_ = 8;

  // ---------- Mitfahren ----------
  const PLATZ = [[-.36, -.02], [-.36, -.95], [.36, -.95]];
  function platz(q) { const g = q.mit, [a, b] = PLATZ[q.nr], c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y), dr = g.rotation.y - q.ry; q.x = S.x = g.position.x + a * c + b * s; q.z = S.z = g.position.z - a * s + b * c; q.y = S.y = g.position.y - .02; q.ry = g.rotation.y; S.yaw += Math.atan2(Math.sin(dr), Math.cos(dr)); S.speed = 0; }
  function mitfahren(g) { const m = M.get(g.fremd); if (!m) return; if (AUTOS[g.typ].offen || g.typ === '45er') return toast('Hier ist nur ein Platz'); const belegt = [...M.values()].filter(q => q.mit === g).length; if (belegt >= PLATZ.length) return toast('Alle Plätze sind besetzt'); S.sitz = { mit: g, nr: belegt, ry: g.rotation.y, x: 0, y: 0, z: 0 }; S.yaw = g.rotation.y; platz(S.sitz); TON.spiel('tuer', { v: .7 }); toast(`Du fährst bei ${m.name} mit. F  Aussteigen`); }

  // ---------- Oberfläche ----------
  const sag = t => { if ($('mpinfo')) $('mpinfo').textContent = t || ''; };
  function malen() {
    const X = $('s-mehrspieler'), info = $('mpinfo')?.textContent || '', kopf = el('h2', '', 'Mehrspieler'), hin = el('p', '', 'Spielt zusammen im selben Altingen. Einer öffnet einen Raum und schickt den anderen den Code.'), i = el('div', 'mpinfo', info); i.id = 'mpinfo'; i.setAttribute('role', 'status');
    if (!an()) {
      const n = el('input'), c = el('input'), auf = el('button', '', 'Raum öffnen'), zu = el('button', '', 'Beitreten'), z1 = el('div', 'mpzeile'), z2 = el('div', 'mpzeile'), l1 = el('label', '', 'Dein Name'), l2 = el('label', '', 'Code'); n.maxLength = 16; n.value = name(); n.placeholder = 'So sehen dich die anderen'; n.id = 'mpname'; l1.htmlFor = 'mpname'; c.maxLength = 5; c.id = 'mpcode'; c.placeholder = 'ABCDE'; l2.htmlFor = 'mpcode'; c.autocomplete = n.autocomplete = 'off'; c.style.textTransform = 'uppercase'; c.value = raum;
      const merk = () => { try { localStorage.setItem('altingen.name', n.value.trim().slice(0, 16)); } catch { } if (n.value.trim()) return true; sag('Gib zuerst deinen Namen ein.'); n.focus(); }; n.onchange = merk; auf.onclick = () => { if (merk()) { let s = ''; for (const v of crypto.getRandomValues(new Uint8Array(5))) s += ZEICHEN[v % ZEICHEN.length]; verbinde(s, true); } }; const rein = () => { const s = c.value.trim().toUpperCase(); if (!merk()) return; if (!/^[A-HJKMNP-Z2-9]{5}$/.test(s)) return sag('Der Code hat 5 Zeichen.'); verbinde(s, false); }; zu.onclick = rein; c.onkeydown = e => { if (e.key === 'Enter') rein(); };
      z1.append(l1, n); z2.append(l2, c, zu, el('span', '', 'oder'), auf); X.replaceChildren(kopf, hin, z1, z2, i);
    } else {
      const k = el('div', 'mpcode'), ko = el('button', '', 'Code kopieren'), ra = el('button', 'gefahr', 'Raum verlassen'), L = el('ul', 'mpliste'); k.append(el('small', '', 'Raumcode'), el('b', '', raum), ko); ko.onclick = async () => { try { await navigator.clipboard.writeText(raum); ko.textContent = 'Kopiert'; } catch { ko.textContent = raum; } }; ra.onclick = verlassen;
      for (const [id, n] of [[ich, (name() || 'Gast') + ' (du)'], ...[...M.values()].map(m => [m.id, m.name])].sort((a, b) => a[0] - b[0])) { const li = el('li', '', n + (id === leiter ? ', leitet den Raum' : '')); li.style.borderColor = farbeVon(id); L.append(li); }
      X.replaceChildren(kopf, el('p', '', 'T öffnet den Chat, X winkt. Mit F steigst du bei anderen ein und fährst mit.'), k, i, el('h3', '', M.size ? `${M.size + 1} Spieler` : 'Warte auf Mitspieler'), L, ...(hoerer.menue?.() || []), ra);
    }
  }
  const zeile = (n, t, f) => { const z = el('div'), b = el('b', '', n + ': '); b.style.color = f; z.append(b, t); $('chatlog').append(z); while ($('chatlog').children.length > 6) $('chatlog').firstChild.remove(); setTimeout(() => z.remove(), 14000); };
  const ein = $('chatein'); function chat() { if (!an()) return; $('chat').classList.add('auf'); ein.hidden = false; ein.value = ''; ein.focus(); } const chatZu = () => { ein.hidden = true; $('chat').classList.remove('auf'); ein.blur(); };
  ein.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') chatZu(); if (e.key === 'Enter') { const t = ein.value.trim().slice(0, 120); chatZu(); if (t) { sende('sagt', { x: t }); zeile(name() || 'Gast', t, farbeVon(ich)); } } }); ein.addEventListener('keyup', e => e.stopPropagation()); ein.addEventListener('blur', chatZu);
  const winken = () => { if (S.auto || S.sitz || S.zug) return; winkT = 2.6; sende('winkt'); };
  // Mitspieler auf beiden Karten
  const punkt = (c, x, y, r, f) => { c.fillStyle = f; c.strokeStyle = '#10181a'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); };
  function karte(c, s, r) { if (!an()) return; const w = S.yaw + Math.PI, co = Math.cos(w), si = Math.sin(w); for (const m of M.values()) { if (!m.da || m.versteckt) continue; let a = (m.x - S.x) / r * s / 2, b = (m.z - S.z) / r * s / 2; const d = Math.hypot(a, b), g = s / 2 - 12; if (d > g) { a *= g / d; b *= g / d; } punkt(c, s / 2 + a * co - b * si, s / 2 + a * si + b * co, d > g ? 6 : 8, farbeVon(m.id)); } }
  function grossKarte(c, P) { if (!an()) return; for (const m of M.values()) { if (!m.da || m.versteckt) continue; const [x, y] = P(m.x, m.z); punkt(c, x, y, 11, farbeVon(m.id)); c.textAlign = 'left'; c.lineWidth = 4; c.strokeStyle = '#1b2a28'; c.strokeText(m.name, x + 17, y); c.fillStyle = '#fff'; c.fillText(m.name, x + 17, y); } }
  malen(); void KA; void mission;
  return { tick, verbinde, verlassen, chat, winken, mitfahren, karte, grossKarte, sende, hoerer, malen, M, NID, farbeVon, holAuto, hupe: () => sende('hupe'), get an() { return an(); }, get ich() { return ich; }, get leiter() { return leiter; }, get raum() { return raum; }, get name() { return name() || 'Gast'; } };
}
