// Hauptmenü: Rollen, Karriere, Können, Einstellungen
import { FELDER } from './grafik.js';
const $ = id => document.getElementById(id), el = (t, k, txt) => { const e = document.createElement(t); if (k) e.className = k; if (txt != null) e.textContent = txt; return e; };
export const euro = v => v.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
export const sterne = n => { const s = el('span', 'sterne'); s.append('★'.repeat(n)); const i = el('i', '', '★'.repeat(3 - n)); s.append(i); s.setAttribute('aria-label', `${n} von 3 Sternen`); return s; };
export function menue({ KA, ES, TON, rollen, aktuell, waehle, starte, lage, abbrechen, zurueckgesetzt }) {
  let seite = 'spielen', kr = null, tab = 'Grafik';
  const zeige = s => { seite = s; document.querySelectorAll('.seite').forEach(e => e.hidden = e.id !== 's-' + s); document.querySelectorAll('#nav [data-seite]').forEach(b => b.dataset.seite === s ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); if (s === 'karriere') kr = aktuell().id; malen(); $('seiten').scrollTop = 0; };
  document.querySelectorAll('#nav [data-seite]').forEach(b => b.onclick = () => zeige(b.dataset.seite));
  const balken = (a, k = '') => { const b = el('div', 'balken ' + k), i = el('i'); i.style.width = Math.round(a * 100) + '%'; b.append(i); return b; };
  function malRollen() { $('rollen').replaceChildren(...rollen.map(r => { const g = KA.rang(r.id), b = el('button', 'rolle'); b.type = 'button'; b.setAttribute('aria-pressed', r.id === aktuell().id); const s = el('small'); s.append(el('span', '', g.name), el('span', '', g.bis ? `${g.xp} / ${g.bis} EP` : 'Höchster Rang')); b.append(el('b', '', r.name), el('span', '', r.info), s, balken(g.anteil)); b.onclick = () => { waehle(r); malen(); }; return b; })); }
  function malKarriere() {
    const S = $('s-karriere'), r = rollen.find(x => x.id === (kr ||= aktuell().id)), g = KA.rang(r.id), tabs = el('div', 'tabs'); rollen.forEach(x => { const b = el('button', '', x.name); b.setAttribute('aria-pressed', x === r); b.onclick = () => { kr = x.id; malen(); }; tabs.append(b); });
    const l = el('ol'); l.id = 'leiter'; KA.D.raenge[r.id].forEach((n, i) => { const li = el('li', (i <= g.i ? 'da ' : '') + (i === g.i ? 'jetzt' : ''), n); l.append(li); });
    const L = KA.von(r.id).map(m => { const o = KA.offen(m), i = KA.info(m), a = el('div', 'auftrag' + (o ? '' : ' zu')), t = el('div'), h = el('div', 'lohn'); t.append(el('h3', '', m.titel), el('p', '', m.info || '')); if (o) { if (i.n) h.append(sterne(i.sterne), el('br')); h.append(`${euro(m.belohnung)}, ${m.xp} EP`); const b = el('button', '', i.n ? 'Nochmal' : 'Starten'); b.onclick = () => starte(r, m); a.append(t, h, b); } else { h.textContent = 'ab ' + KA.D.raenge[r.id][m.rang]; a.append(t, h); } return a; });
    S.replaceChildren(el('h2', '', 'Karriere'), el('p', '', g.bis ? `${g.name} mit ${g.xp} Erfahrungspunkten. Noch ${g.bis - g.xp} bis ${g.naechster}.` : `${g.name} mit ${g.xp} Erfahrungspunkten. Weiter geht es nicht, du bist ganz oben.`), tabs, l, ...L);
  }
  function malKoennen() {
    const S = $('s-koennen'), p = KA.punkte(), k = el('div', 'koennen'); for (const d of KA.D.koennen) { const n = KA.stufe(d.id), c = el('div'), s = el('div', 'stufen'); for (let i = 0; i < 3; i++) s.append(el('i', i < n ? 'an' : '')); const b = el('button', '', n >= 3 ? 'Voll ausgebaut' : 'Verbessern'); b.disabled = n >= 3 || p < 1; b.onclick = () => { if (KA.lernen(d.id)) { TON.spiel('stern', { v: .6 }); malen(); } }; c.append(el('h3', '', d.name), el('p', '', d.info), s, b); k.append(c); }
    const E = KA.D.erfolge.map(e => { const v = KA.Z.stat[e.stat] || 0, da = KA.Z.erfolge.includes(e.id), z = el('div', 'erfolg' + (da ? ' da' : '')), km = e.ab >= 1000, f = x => km ? (x / 1000).toFixed(1).replace('.', ',') + ' km' : Math.floor(x); z.append(el('b', '', e.name), el('small', '', e.info), el('span', '', da ? 'geschafft' : `${f(Math.min(v, e.ab))} / ${f(e.ab)}`)); return z; });
    const h = el('h2', '', 'Erfolge'); h.style.margin = '0 0 12px'; S.replaceChildren(el('h2', '', 'Können'), el('p', '', p ? `Du hast ${p} ${p === 1 ? 'Punkt' : 'Punkte'} zu vergeben.` : 'Jeder neue Rang bringt einen Punkt. Das Können gilt in allen Rollen.'), k, h, ...E);
  }
  function malEinstellungen() {
    const S = $('s-einstellungen'), tabs = el('div', 'tabs'); for (const t of ['Grafik', 'Bild', 'Spiel', 'Ton']) { const b = el('button', '', t); b.setAttribute('aria-pressed', t === tab); b.onclick = () => { tab = t; malen(); }; tabs.append(b); }
    const zeile = (name, info, w) => { const z = el('div', 'zeile'), t = el('div', '', name); if (info) t.append(el('small', '', info)); z.append(t, w); return z; };
    const regler = (name, v, o, f) => { const r = el('div', 'regler'), i = el('input'), a = el('output', '', o.zeig(v)); Object.assign(i, { type: 'range', min: o.min, max: o.max, step: o.step }); i.value = v; i.setAttribute('aria-label', name); i.oninput = () => { a.textContent = o.zeig(+i.value); if (o.sofort) f(+i.value); }; i.onchange = () => f(+i.value); r.append(i, a); return r; };
    let L; if (tab === 'Ton') { const r = regler('Lautstärke', TON.laut, { min: 0, max: 1, step: .05, zeig: v => Math.round(v * 100) + ' %', sofort: true }, v => TON.lautstaerke(v)); r.firstChild.id = 'tonreg'; L = [zeile('Lautstärke', '', r)]; }
    else L = FELDER[tab].map(([k, name, info, w]) => { if (!Array.isArray(w)) return zeile(name, info, regler(name, ES.E[k], w, v => { ES.setze(k, v); if (tab === 'Grafik') malen(); })); const g = el('div', 'wahl'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', name); for (const [v, t] of w) { if (v === 'eigene' && ES.E.stufe !== 'eigene') continue; const b = el('button', '', t); b.dataset.k = k; b.dataset.v = v; b.setAttribute('aria-pressed', ES.E[k] === v); b.onclick = () => { if (v !== 'eigene') ES.setze(k, v); malen(); }; g.append(b); } return zeile(name, info, g); });
    if (tab === 'Spiel') { const b = el('button', 'gefahr', 'Spielstand löschen'); let sicher = false; b.onclick = () => { if (!sicher) { sicher = true; b.textContent = 'Wirklich alles löschen? Ränge, Geld und Erfolge sind dann weg'; return; } KA.neu(); zurueckgesetzt(); malen(); }; L.push(b); }
    S.replaceChildren(el('h2', '', 'Einstellungen'), el('p', '', 'Änderungen wirken sofort, du siehst sie im Hintergrund.'), tabs, ...L);
  }
  function malPause() { const l = lage(), P = $('pause'); P.hidden = !l; if (!l) return; const a = el('button', '', 'Neu anfangen'), b = el('button', '', 'Abbrechen'); a.onclick = () => starte(l.rolle, l.m); b.onclick = () => { abbrechen(); malen(); }; P.replaceChildren(el('b', '', 'Laufender Auftrag: ' + l.m.titel), a, b); }
  function malen() { malPause(); ({ spielen: malRollen, karriere: malKarriere, koennen: malKoennen, einstellungen: malEinstellungen })[seite]?.(); }
  return { malen, zeige };
}
