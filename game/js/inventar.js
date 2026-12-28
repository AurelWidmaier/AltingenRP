// Inventar (I), benutzbare Gegenstände (1 bis 9) und der Einkauf bei Gehr
import { ESSEN, ANKAUF } from './rewe.js';
export function inventar({ S, TON, toast, hud }) {
  const $ = id => document.getElementById(id);
  const DING = {
    Brezel: { preis: .9, info: 'Essen: eine Minute schneller laufen', essen: 60 }, Hefezopf: { preis: 5.5, info: 'Essen: drei Minuten schneller laufen', essen: 180 }, Bauernbrot: { preis: 4.2, info: 'Essen: zwei Minuten schneller laufen', essen: 120 }, Apfelschorle: { preis: 1.8, info: 'Trinken: eine Minute schneller laufen', essen: 60, trinken: true },
    Wasserbombe: { preis: .3, info: 'In die Hand nehmen, dann Linksklick zum Werfen' }, Handy: { info: 'Zeigt die große Karte (M)' }, '5 Brezeln': { info: 'Gehören zur Mission, nicht aufessen!' }, Brezelkorb: { info: 'Heiße Ware' },
  };
  for (const [d, s] of Object.entries(ESSEN)) DING[d] ||= { essen: s, info: `${s} Sekunden schneller laufen`, trinken: /Wasser|Cola|Energy|Milch|Kaffee/.test(d) }; for (const d of Object.keys(ANKAUF)) DING[d] ||= { info: 'Der Rewe am Hagenring kauft das an' };
  const WARE = ['Brezel', 'Hefezopf', 'Bauernbrot', 'Apfelschorle', 'Wasserbombe'], euro = v => v.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
  let hand = false, laden = false;
  const liste = () => { const m = new Map(); for (const d of S.dinge) m.set(d, (m.get(d) || 0) + 1); return [...m]; };
  const zeile = (nr, name, rechts, klein) => { const z = document.createElement('div'); z.className = 'ding'; const k = document.createElement('kbd'), b = document.createElement('b'), r = document.createElement('span'), s = document.createElement('small'); k.textContent = nr; b.textContent = name; r.textContent = rechts; s.textContent = klein; z.append(k, b, r, s); return z; };
  const titel = t => { const h = document.createElement('h2'); h.textContent = t; return h; };
  function zeig() {
    if (!S.dinge.includes('Wasserbombe')) hand = false; const L = liste();
    $('items').textContent = hand ? `Wasserbomben: ${S.dinge.filter(d => d === 'Wasserbombe').length}` : `I  Inventar (${S.dinge.length})`;
    $('inv').replaceChildren(titel('Inventar'), ...(L.length ? L.map(([d, n], i) => zeile(i + 1, d, d === 'Wasserbombe' && hand ? `${n} (in der Hand)` : String(n), DING[d]?.info || '')) : [document.createTextNode('Leer. Bei Gehr gibt es Brezeln.')]));
    $('laden').hidden = !laden; if (laden) { const e = document.createElement('small'); e.textContent = 'E  Fertig'; $('laden').replaceChildren(titel('Bäckerei Gehr'), ...WARE.map((d, i) => zeile(i + 1, d === 'Wasserbombe' ? '3 Wasserbomben' : d, euro(DING[d].preis * (d === 'Wasserbombe' ? 3 : 1)), DING[d].info)), e); }
  }
  function kauf(i) { const d = WARE[i]; if (!d) return; const n = d === 'Wasserbombe' ? 3 : 1, p = DING[d].preis * n; if (S.geld < p) { TON.spiel('klirr', { v: .3 }); return toast('Du hast nicht genug Geld.'); } S.geld = Math.round((S.geld - p) * 100) / 100; for (let k = 0; k < n; k++) S.dinge.push(d); TON.spiel('kasse', { v: .5 }); hud(); }
  const weg = d => { const i = S.dinge.indexOf(d); if (i >= 0) S.dinge.splice(i, 1); };
  function nutzen(i) {
    const e = liste()[i]; if (!e) return; const d = e[0], D = DING[d]; if (D?.essen) { weg(d); S.schub = Math.max(S.schub, 0) + D.essen; TON.spiel(D.trinken ? 'platsch1' : 'biss', { v: D.trinken ? .2 : .6, r: D.trinken ? 2 : 1 }); toast(D.trinken ? 'Erfrischt! Du läufst schneller.' : 'Lecker! Du läufst schneller.'); } else if (d === 'Wasserbombe') { hand = !hand; } else if (d === 'Handy') window.__game.karteAn(true); else toast(D?.info || d); zeig();
  }
  return {
    zeig, start() { hand = false; laden = false; $('inv').hidden = true; }, umschalten() { laden = false; $('inv').hidden = !$('inv').hidden; TON.spiel('papier', { v: .35 }); zeig(); },
    kaufen() { laden = true; $('inv').hidden = true; zeig(); }, schliessen() { if (laden) { laden = false; zeig(); } }, get laden() { return laden; }, taste(i) { if (laden) { kauf(i); return true; } if (!$('inv').hidden) { nutzen(i); return true; } return false; },
    wurfbereit: () => hand && !laden && S.dinge.includes('Wasserbombe'), verbrauche(d) { weg(d); hud(); },
  };
}
