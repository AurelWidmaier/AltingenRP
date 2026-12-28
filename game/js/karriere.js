// Karriere: Spielstand, Ränge, Sterne, Können und Erfolge. Alles liegt im Browser (localStorage).
const ORT = 'altingen.stand', NEU = () => ({ v: 1, geld: 20, dinge: ['Handy', 'Wasserbombe', 'Wasserbombe', 'Wasserbombe', 'Brezel'], xp: {}, koennen: {}, missionen: {}, stat: {}, erfolge: [] });
export function karriere(D, missionen, rollen) {
  let Z; try { Z = { ...NEU(), ...JSON.parse(localStorage.getItem(ORT) || 'null') }; } catch { Z = NEU(); }
  // Zähler aus der Zeit vor der Karriere übernehmen
  const alt = JSON.parse(localStorage.getItem('altingen.zahl') || 'null'); if (alt && !localStorage.getItem(ORT)) for (const [k, n] of Object.entries(alt)) Z.missionen[k] = { n, sterne: 1 };
  const sichern = () => localStorage.setItem(ORT, JSON.stringify(Z)), MAX = D.schwellen.length - 1;
  const rang = r => { const xp = Z.xp[r] || 0; let i = 0; while (i < MAX && xp >= D.schwellen[i + 1]) i++; const von = D.schwellen[i], bis = D.schwellen[i + 1] ?? null; return { i, xp, von, bis, name: D.raenge[r][i], anteil: bis ? (xp - von) / (bis - von) : 1, naechster: D.raenge[r][i + 1] }; };
  const verdient = () => rollen.reduce((a, r) => a + rang(r.id).i, 0), benutzt = () => Object.values(Z.koennen).reduce((a, b) => a + b, 0), punkte = () => verdient() - benutzt(), k = id => Z.koennen[id] || 0;
  const werte = () => ({ ausdauer: 1 + k('ausdauer') * .04, fahren: 1 + k('fahren') * .1, lohn: 1 + k('lohn') * .15, druck: k('druck'), tank: 1200 + k('tank') * 400, wurf: k('wurf') });
  const von = r => missionen.filter(m => m.rolle === r), offen = m => rang(m.rolle).i >= (m.rang || 0), info = m => Z.missionen[m.id] || { n: 0, sterne: 0 };
  // Vorschlag: freie Aufträge, die noch nie geschafft wurden, sonst der seltenste
  const vorschlag = r => von(r).filter(offen).sort((a, b) => info(a).n - info(b).n || (a.rang || 0) - (b.rang || 0))[0];
  // Wiederholte Aufträge werden größer ("steigt")
  const vorbereiten = m => ({ ...m, schritte: m.schritte.map(s => s.steigt ? { ...s, anzahl: Math.min(s.steigt.max, s.anzahl + Math.floor(info(m).n * s.steigt.anzahl)) } : s) });
  function erfolge() { const neu = []; for (const e of D.erfolge) if (!Z.erfolge.includes(e.id) && (Z.stat[e.stat] || 0) >= e.ab) { Z.erfolge.push(e.id); neu.push(e); } return neu; }
  function zaehle(s, n = 1) { Z.stat[s] = (Z.stat[s] || 0) + n; }
  function abschluss(m, sterne, zeit, bonus = 0) {
    const vor = rang(m.rolle), i = Z.missionen[m.id] ||= { n: 0, sterne: 0 }, w = werte(), xp = Math.round((m.xp || 40) * [0, .7, 1, 1.4][sterne]) + bonus, geld = Math.round((m.belohnung || 0) * w.lohn * [0, .8, 1, 1.25][sterne] * 100) / 100, rekord = i.zeit && zeit < i.zeit;
    i.n++; i.sterne = Math.max(i.sterne, sterne); i.zeit = Math.min(i.zeit || 1e9, Math.round(zeit)); Z.xp[m.rolle] = vor.xp + xp; Z.geld = Math.round((Z.geld + geld) * 100) / 100; zaehle('auftraege'); if (sterne === 3) zaehle('dreisterne'); Z.stat.rollen = rollen.filter(r => von(r.id).some(q => info(q).n)).length;
    const nach = rang(m.rolle); if (nach.i === MAX) Z.stat.spitze = 1; const frei = nach.i > vor.i ? von(m.rolle).filter(q => q.rang > vor.i && q.rang <= nach.i) : []; const e = erfolge(); sichern(); return { xp, geld, vor, nach, aufstieg: nach.i > vor.i, frei, erfolge: e, rekord };
  }
  const lernen = id => { if (punkte() < 1 || k(id) >= 3) return false; Z.koennen[id] = k(id) + 1; sichern(); return true; };
  const look = r => { let l = { ...r.look }; for (const [i, o] of Object.entries(D.kleidung[r.id] || {})) if (rang(r.id).i >= +i) l = { ...l, ...o }; return l; };
  return { D, get Z() { return Z; }, sichern, rang, punkte, stufe: k, werte, von, offen, info, vorschlag, vorbereiten, zaehle, erfolge, abschluss, lernen, look, neu() { Z = NEU(); localStorage.removeItem('altingen.zahl'); sichern(); } };
}
