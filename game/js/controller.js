// Controller (Xbox, PlayStation und andere mit Standardbelegung): Sticks und Trigger wirken stufenlos über K.gx, K.gy, K.gt,
// Knöpfe lösen dieselben Tasten aus wie die Tastatur. In Menüs und Tafeln wandert die Auswahl mit Steuerkreuz oder linkem Stick.
const TOT = .16, W = 'padwahl', kl = (v, a, b) => Math.max(a, Math.min(b, v)), $ = id => document.getElementById(id), da = e => e.getClientRects().length > 0;
const stick = (x = 0, y = 0) => { const l = Math.hypot(x, y); if (l < TOT) return [0, 0]; const f = Math.min(1, (l - TOT) / (1 - TOT) * 1.06) / l; return [x * f, y * f]; };
// Xbox-Controller über Bluetooth kommen unter Windows oft roh an: rechter Stick auf Achse 2 und 5, Trigger auf 3 (LT) und 4 (RT) mit Ruhelage -1,
// Steuerkreuz als Richtung 0 bis 7 auf Achse 9 (losgelassen weit außerhalb), Knöpfe mit Lücken. Hier wird daraus die Standardbelegung.
const ROH = [0, 1, 3, 4, 6, 7, , , 10, 11, 13, 14, , , , , 12], KNOPF = v => ({ value: v, pressed: v > .3 });
function norm(g) {
  if (!g || g.mapping === 'standard' || g.axes.length < 10) return g; const a = g.axes, basis = { id: g.id, index: g.index, connected: g.connected, vibrationActuator: g.vibrationActuator, axes: [a[0], a[1], a[2], a[5]] };
  if (!/045e/i.test(g.id) || g.buttons.length < 15) return { ...basis, mapping: g.mapping, buttons: g.buttons };
  const h = (a[9] + 1) * 3.5, r = h > -.2 && h < 7.2 && Math.abs(h - Math.round(h)) < .2 ? Math.round(h) : -1, kreuz = { 12: [7, 0, 1], 13: [3, 4, 5], 14: [5, 6, 7], 15: [1, 2, 3] };
  return { ...basis, mapping: 'standard', buttons: Array.from({ length: 17 }, (_, i) => i === 6 || i === 7 ? KNOPF(Math.max(0, (a[i === 7 ? 4 : 3] + 1) / 2)) : kreuz[i] ? KNOPF(kreuz[i].includes(r) ? 1 : 0) : KNOPF(g.buttons[ROH[i]]?.pressed ? 1 : 0)) };
}
export function controller({ karteD, S, K, E, TON, toast, pause, start, klick, los, kasse, zeile }) {
  let alt = [], aktiv = false, sprint = false, da_ = null, wdh = 0, richt = '', wahl = null; const unten = new Map();
  const sende = (art, code) => document.body.dispatchEvent(new KeyboardEvent(art, { code, key: code, bubbles: true, cancelable: true })), tippe = c => { sende('keydown', c); sende('keyup', c); };
  const halte = (knopf, code) => { if (unten.has(knopf)) return; unten.set(knopf, code); sende('keydown', code); }, lass = knopf => { const c = unten.get(knopf); if (c) { unten.delete(knopf); sende('keyup', c); } };
  function schalte(an) { if (an === aktiv) return; aktiv = an; document.body.classList.toggle('pad', an); const w = document.querySelector('#dialog small'); if (w) w.textContent = an ? 'A  Weiter' : 'E  Weiter'; if (!an) { waehle(null); Object.assign(K, { gx: 0, gy: 0, gt: 0 }); } zeile(); }
  addEventListener('keydown', e => e.isTrusted && schalte(false), true); addEventListener('mousedown', e => e.isTrusted && schalte(false), true); addEventListener('mousemove', e => e.isTrusted && Math.abs(e.movementX) + Math.abs(e.movementY) > 6 && schalte(false), true);
  addEventListener('gamepadconnected', () => toast('Controller verbunden')); addEventListener('gamepaddisconnected', () => { loslassen(); if (aktiv && S.playing) { pause(); } schalte(false); });
  const loslassen = () => { for (const k of [...unten.keys()]) lass(k); if (K.Maus && aktiv) K.Maus = false; Object.assign(K, { gx: 0, gy: 0, gt: 0, ShiftLeft: false }); sprint = false; };
  function waehle(e) { if (wahl !== e) wahl?.classList.remove(W); wahl = e; if (e) { e.classList.add(W); e.scrollIntoView({ block: 'nearest' }); } }
  // Tafeln im Spiel (Handy, Läden, Autohaus, Garage …): alle zeigen ihre Tasten als <kbd>
  const zeilen = () => { const L = [...document.querySelectorAll('kbd')].filter(k => !k.closest('#menu') && da(k)); for (const k of L) if (k.textContent === 'E') { k.dataset.k = 'zu'; k.textContent = 'B'; } return L.filter(k => k.dataset.k !== 'zu'); };
  const CODE = t => /^\d$/.test(t) ? 'Digit' + t : /^[A-Z]$/.test(t) ? 'Key' + t : t;
  const knoepfe = () => [...document.querySelectorAll('#menu button,#menu input,#menu summary,#menu select,#menu a')].filter(e => !e.disabled && da(e));
  function naechster(L, r) { // nächstes Element in Richtung r, bevorzugt in derselben Reihe oder Spalte
    if (!L.length) return null; if (!L.includes(wahl)) return L.find(e => e.id === 'play') || L[0]; const a = wahl.getBoundingClientRect(), quer = r === 'l' || r === 'r', v = r === 'l' || r === 'o' ? -1 : 1; let b = null, bw = 1e9;
    for (const e of L) { if (e === wahl) continue; const q = e.getBoundingClientRect(), d = quer ? (v > 0 ? q.left - a.right : a.left - q.right) : (v > 0 ? q.top - a.bottom : a.top - q.bottom); if (d < -4) continue; const n = quer ? Math.max(0, q.top - a.bottom, a.top - q.bottom) : Math.max(0, q.left - a.right, a.left - q.right), w = Math.max(0, d) + n * 3 + (quer ? Math.abs(q.top - a.top) : Math.abs(q.left - a.left)) * .05; if (w < bw) { bw = w; b = e; } } return b || wahl;
  }
  function menue(r, neu) {
    const L = knoepfe(); if (!L.includes(wahl)) waehle(L.find(e => e.id === 'play') || L[0] || null);
    if (r) { if (wahl?.type === 'range' && (r === 'l' || r === 'r')) { wahl.value = +wahl.value + (r === 'l' ? -1 : 1) * (+wahl.step || 1); for (const t of ['input', 'change']) wahl.dispatchEvent(new Event(t, { bubbles: true })); } else waehle(naechster(L, r)); }
    if (neu(0) && wahl) { if (wahl.tagName === 'INPUT' && wahl.type !== 'checkbox' && wahl.type !== 'range') wahl.focus(); else { const i = L.indexOf(wahl); wahl.click(); if (!$('menu').hidden && !wahl.isConnected) { const M = knoepfe(); waehle(M[Math.min(i, M.length - 1)] || null); } } }
    if (neu(4) || neu(5)) { const N = [...document.querySelectorAll('#nav button[data-seite]')].filter(da), i = N.findIndex(b => b.getAttribute('aria-current') === 'page'), b = N[(i + (neu(5) ? 1 : -1) + N.length) % N.length]; if (b) { b.click(); waehle(b); } }
    if ((neu(9) || neu(1)) && los()) { waehle(null); start(); }
  }
  function spiel(dt, neu, P, ax) {
    if (!$('karte').hidden) { // Karte: linker oder rechter Stick verschiebt, Trigger zoomen
      const [x, y] = stick(ax[0], ax[1]), [u, v] = stick(ax[2], ax[3]); loslassen(); karteD.schieb(x + u, y + v, dt); if (P(7) > .1 || P(6) > .1) karteD.zoom(1 + (P(6) - P(7)) * 1.3 * dt); if (neu(0)) karteD.punkt(); if (neu(2)) karteD.leeren(); if (neu(1) || neu(8)) tippe('KeyM'); else if (neu(9)) pause(); return;
    }
    const Z = zeilen(), tafel = Z.length > 0; const [lx, ly] = tafel ? [0, 0] : stick(ax[0], ax[1]), [rx, ry] = stick(ax[2], ax[3]), rt = P(7), lt = P(6), flug = S.auto?.flug || S.schirm;
    K.gx = lx; K.gy = -ly; K.gt = rt - lt;
    const e = v => v * Math.abs(v) * .6 + v * .4; S.yaw -= e(rx) * 2.9 * E.maus * dt; S.pitch = kl(S.pitch + e(ry) * 1.9 * E.maus * dt * (E.invertiert ? -1 : 1), S.ego ? -1.35 : -.75, S.ego ? 1.35 : 1.15);
    // Rennen: linken Stick drücken (bis zum Stehenbleiben) oder RB halten
    if (neu(10)) sprint = true; if (Math.hypot(lx, ly) < .3) sprint = false; K.ShiftLeft = !S.auto && (sprint || P(5) > .5);
    const an = (i, code) => { if (neu(i)) halte(i, code); }; for (const i of [...unten.keys()]) if (!(P(i) > .5)) lass(i);
    if (tafel) { if (!Z.includes(wahl)) { waehle(Z[0]); richtung(dt, P, ax); } const r = richtung(dt, P, ax), i = Z.indexOf(wahl); if (r === 'u' || r === 'r') waehle(Z[(i + 1) % Z.length]); if (r === 'o' || r === 'l') waehle(Z[(i - 1 + Z.length) % Z.length]); if (neu(0)) { const c = CODE(wahl.textContent.trim()); tippe(c); const N = zeilen(); waehle(N[Math.min(i, N.length - 1)] || null); } if (neu(1)) { if ($('inv') && da($('inv'))) tippe('KeyI'); else tippe('Escape'); waehle(null); } }
    else { if (wahl) waehle(null); an(0, 'KeyE'); if (neu(1)) { if (!S.auto) tippe('KeyB'); } if (kasse()) [12, 15, 13, 14].forEach((i, n) => neu(i) && tippe('Digit' + (n + 1))); else { an(12, 'KeyP'); an(13, 'KeyJ'); an(14, S.zug || !$('ergebnis').hidden ? 'KeyN' : S.auto ? 'KeyQ' : 'KeyR'); an(15, 'KeyI'); } }
    an(2, 'Space'); if (S.auto && !flug) an(5, 'Space'); an(3, 'KeyF'); an(4, S.auto ? 'KeyH' : 'KeyG'); an(8, 'KeyM'); an(11, S.zug ? 'KeyC' : 'KeyV');
    if (!S.auto && !S.zug && !tafel) { if (rt > .5 && !(alt[7] > .5)) klick(); else if (rt < .4 && alt[7] >= .4) K.Maus = false; } else if (alt[7] > .5 && rt < .4) K.Maus = false;
    if (neu(9)) { loslassen(); pause(); }
  }
  function richtung(dt, P, ax) { const [x, y] = stick(ax[0], ax[1]), r = P(12) || y < -.55 ? 'o' : P(13) || y > .55 ? 'u' : P(14) || x < -.55 ? 'l' : P(15) || x > .55 ? 'r' : ''; wdh -= dt; if (r !== richt) { richt = r; wdh = .38; return r; } if (r && wdh < 0) { wdh = .12; return r; } return ''; }
  // Manche Tastaturen und Mäuse melden sich auch als Controller: es zählt das Gerät, das gerade benutzt wird, sonst das bisherige
  const regt = q => q.buttons.some(b => b.pressed) || q.mapping === 'standard' && [...q.axes].some(a => Math.abs(a) > .35);
  function geraet() { const L = [...(navigator.getGamepads?.() || [])].map(norm).filter(q => q?.connected && (q.mapping === 'standard' || q.buttons.length > 9)), b = L.find(q => q.index === da_?.index); return b && regt(b) ? b : L.find(regt) || b || L.find(q => q.mapping === 'standard') || L[0]; }
  let stand = null; function melde(g) { const t = g ? 'Controller erkannt: ' + (/045e/i.test(g.id) ? 'Xbox' : g.id.replace(/ *\(.*/, '')) + (g.mapping === 'standard' ? '' : ' (unbekannte Belegung, Knöpfe können vertauscht sein)') : 'Kein Controller erkannt. Einschalten, verbinden und einen Knopf drücken.'; if (t !== stand) { stand = t; const e = $('padstand'); if (e) e.textContent = t; } }
  function tick(dt) {
    const g = geraet(); melde(g); if (!g) return; if (da_ && da_.index !== g.index) { loslassen(); alt = []; } const P = i => g.buttons[i]?.value || (g.buttons[i]?.pressed ? 1 : 0), ax = g.axes, neu = i => P(i) > .5 && !(alt[i] > .5); da_ = g;
    if (g.buttons.some(b => b.pressed) || Math.hypot(ax[0], ax[1]) > .35 || Math.hypot(ax[2] || 0, ax[3] || 0) > .35) schalte(true);
    if (aktiv) { if (!$('menu').hidden) { if (unten.size) loslassen(); menue(richtung(dt, P, ax), neu); } else if (S.playing) spiel(dt, neu, P, ax); } alt = g.buttons.map((b, i) => P(i));
  }
  const spiele = TON.spiel; TON.spiel = (n, o = {}) => { if (aktiv && n === 'rumms' && !(o.x != null && Math.hypot(o.x - S.x, o.z - S.z) > 8)) da_?.vibrationActuator?.playEffect?.('dual-rumble', { duration: 180, strongMagnitude: Math.min(1, (o.v || .5) * 1.1), weakMagnitude: .4 })?.catch?.(() => { }); return spiele(n, o); };
  // Hinweise in Knöpfen statt Tasten
  const text = t => !aktiv || !t ? t : t.replace(/\bE(?= {2}| halten)/g, 'A').replace(/\bF(?= {2})/g, 'Y').replace(/\bN(?= {2})/g, 'Steuerkreuz links').replace(/\(F\)/g, '(Y)').replace(/\(W\)/g, S.auto?.typ === 'heli' ? '(linker Stick)' : '(RT)').replace(/\(Leertaste\)/g, S.auto?.typ === 'heli' ? '(RT)' : '(linker Stick zurück)').replace(/Leertaste:/g, 'X:').replace(/^P(?= Handy)/, 'Steuerkreuz hoch:').replace(/, I(?= Inventar)/, ', rechts:').replace(/\bE(?= halten)/g, 'A');
  return { tick, text, get aktiv() { return aktiv; }, get wahl() { return wahl; } };
}
